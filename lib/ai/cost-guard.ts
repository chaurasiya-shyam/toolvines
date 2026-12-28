import { redisClient } from './redis';
import {
  dynamoAdjustBy,
  dynamoGetRateLimitCount,
  dynamoIncrBy,
  dynamoTryReserveBudget,
  isDynamoAiStateConfigured,
} from './dynamodb-store';
import { sha256 } from './rate-limiter-service';
import { logStructured } from './types';

export const COMMUNITY_DAILY_POOL_FULL_MESSAGE =
  'Today\'s free AI capacity is used up. It starts again at 00:00 UTC (5:30 am in India).';

// USD rates per 1M tokens (input / output)
const MODEL_RATES_USD_PER_1M: { match: string; inUsd: number; outUsd: number }[] = [
  { match: 'nova-micro', inUsd: 0.035, outUsd: 0.14 },
  { match: 'nova-lite', inUsd: 0.06, outUsd: 0.24 },
  { match: 'nova-2-lite', inUsd: 0.06, outUsd: 0.24 },
  { match: 'nova-pro', inUsd: 0.8, outUsd: 3.2 },
  { match: 'claude-haiku', inUsd: 1.0, outUsd: 5.0 },
  { match: 'claude-3-5-haiku', inUsd: 0.8, outUsd: 4.0 },
  { match: 'claude-3-5-sonnet', inUsd: 3.0, outUsd: 15.0 },
  { match: 'claude-3-7-sonnet', inUsd: 3.0, outUsd: 15.0 },
  { match: 'claude-sonnet', inUsd: 3.0, outUsd: 15.0 },
  // Paid-tier list prices checked 28 Dec 2026 (ai.google.dev/gemini-api/docs/pricing,
  // console.groq.com model pages). More specific ids must come first.
  { match: 'gemini-2.5-flash-lite', inUsd: 0.1, outUsd: 0.4 },
  { match: 'gemini-2.5-flash', inUsd: 0.3, outUsd: 2.5 },
  { match: 'gpt-oss-120b', inUsd: 0.33, outUsd: 0.71 },
  { match: 'gpt-oss-20b', inUsd: 0.17, outUsd: 0.36 },
];

function knownModelRate(modelId: string | undefined) {
  const lower = (modelId || '').toLowerCase();
  return MODEL_RATES_USD_PER_1M.find((r) => lower.includes(r.match));
}

export function estimateCostMicroUsd(
  modelId: string | undefined,
  _provider: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const safeIn = Math.max(0, inputTokens);
  const safeOut = Math.max(0, outputTokens);
  if (safeIn === 0 && safeOut === 0) return 0;

  const matched = knownModelRate(modelId);
  // Unknown or changed provider tariffs use the highest configured rate floor.
  // This is still an estimate; provider budgets and invoice reconciliation are mandatory.
  const inRate = matched?.inUsd ?? 3.0;
  const outRate = matched?.outUsd ?? 15.0;

  // microUSD = USD * 1,000,000 => (tokens * usdPer1M) gives exact microUSD directly!
  return Math.max(1, Math.ceil(safeIn * inRate + safeOut * outRate));
}

export function getGlobalDailyUsdCapMicro(): number {
  const raw = Number(process.env.AI_GLOBAL_DAILY_USD_CAP || '12.0');
  const usd = Number.isFinite(raw) && raw > 0 ? raw : 12.0;
  return Math.round(usd * 1_000_000);
}

export function getGlobalDailyRequestCap(): number {
  const raw = Number(process.env.AI_GLOBAL_DAILY_REQ_CAP || '8000');
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 8000;
}

export function getNextUtcResetIso(): string {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0),
  ).toISOString();
}

export function estimateMaxRequestMicroUsd(params: {
  provider: string;
  model?: string;
  inputChars?: number;
  inputBytes?: number;
  fallbackModel?: string;
  maxOutputTokens?: number;
}): number {
  if (params.provider === 'heuristic' || params.provider === 'heuristic_engine' || params.provider === 'byok') {
    return 0;
  }
  // Byte-based estimate accounts for Devanagari and other multibyte scripts.
  // Callers pass the actual UTF-8 envelope; legacy character-only callers use
  // a conservative three-byte-per-UTF-16-code-unit upper estimate.
  const estimatedInputTokens = Math.max(150, Math.ceil(params.inputBytes ?? (params.inputChars ?? 1000) * 3) + 512);
  const maxOutTokens = Math.max(100, params.maxOutputTokens ?? 600);
  return Math.max(
    estimateCostMicroUsd(params.model, params.provider, estimatedInputTokens, maxOutTokens),
    params.fallbackModel ? estimateCostMicroUsd(params.fallbackModel, params.provider, estimatedInputTokens, maxOutTokens) : 0,
  );
}

export function getBurstLimitPerMinute(): number {
  const raw = Number(process.env.AI_BURST_LIMIT_PER_MIN || '5');
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 5;
}

export function getSubnetDailyCap(): number {
  const raw = Number(process.env.AI_SUBNET_DAILY_LIMIT || '100');
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 100;
}

/** Extracts /24 IPv4 prefix or /48 IPv6 prefix so IP rotation inside one VPN/NAT subnet still hits a shared cap. */
export function extractSubnetPrefix(ip: string): string {
  const clean = ip.trim();
  const v4 = clean.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}$/);
  if (v4?.[1]) return `v4:${v4[1]}.0/24`;

  if (clean.includes(':')) {
    const groups = clean.split(':').filter(Boolean);
    if (groups.length >= 3) {
      return `v6:${groups.slice(0, 3).join(':')}::/48`;
    }
  }
  return `host:${clean}`;
}

// Local in-memory store fallback
const localCounters = new Map<string, { value: number; expiresAtMs: number }>();
const inFlightLocks = new Map<string, number>();

export function resetCostGuardMemoryForTests(): void {
  localCounters.clear();
  inFlightLocks.clear();
}

async function atomicIncrCounter(
  key: string,
  delta: number,
  ttlSeconds: number,
): Promise<number> {
  if (isDynamoAiStateConfigured()) {
    try {
      const val = await dynamoIncrBy(key, delta, ttlSeconds);
      if (val > 0) return val;
    } catch {
      // fall through
    }
  }

  if (redisClient.hasConfig()) {
    try {
      if (delta === 1) {
        const val = await redisClient.incr(key);
        if (val > 0) {
          if (val === 1) await redisClient.expire(key, ttlSeconds);
          return val;
        }
      } else {
        const raw = await redisClient.get(key);
        const next = (Number.parseInt(raw || '0', 10) || 0) + Math.max(1, delta);
        await redisClient.set(key, String(next), ttlSeconds);
        return next;
      }
    } catch {
      // fall through
    }
  }

  const now = Date.now();
  const existing = localCounters.get(key);
  if (!existing || now > existing.expiresAtMs) {
    const nextVal = Math.max(1, Math.round(delta));
    localCounters.set(key, { value: nextVal, expiresAtMs: now + ttlSeconds * 1000 });
    return nextVal;
  }
  existing.value += Math.max(1, Math.round(delta));
  return existing.value;
}

async function readCounter(key: string): Promise<number> {
  if (isDynamoAiStateConfigured()) {
    try {
      const val = await dynamoGetRateLimitCount(key);
      if (val !== null) return val;
    } catch {
      // fall through
    }
  }

  if (redisClient.hasConfig()) {
    try {
      const raw = await redisClient.get(key);
      if (raw !== null) {
        return Math.max(0, Number.parseInt(raw, 10) || 0);
      }
    } catch {
      // fall through
    }
  }

  const rec = localCounters.get(key);
  if (!rec || Date.now() > rec.expiresAtMs) return 0;
  return rec.value;
}

function getTodayUtcDateStr(): string {
  return new Date().toISOString().split('T')[0];
}

function secondsUntilMidnightUtc(): number {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0),
  );
  return Math.max(60, Math.ceil((next.getTime() - now.getTime()) / 1000));
}

export async function checkShortBurstLimit(
  identity: string,
  maxPerMin = getBurstLimitPerMinute(),
): Promise<{ allowed: boolean; count: number; limit: number; retryAfterSec: number }> {
  const hashed = await sha256(identity);
  const minuteBucket = Math.floor(Date.now() / 60000);
  const key = `ai_burst:${hashed}:${minuteBucket}`;
  const secLeft = 60 - (Math.floor(Date.now() / 1000) % 60);
  const count = await atomicIncrCounter(key, 1, 65);
  return {
    allowed: count <= maxPerMin,
    count,
    limit: maxPerMin,
    retryAfterSec: Math.max(1, secLeft),
  };
}

export async function checkSubnetDailyLimit(
  ip: string,
): Promise<{ allowed: boolean; count: number; limit: number }> {
  const limit = getSubnetDailyCap();
  const subnet = extractSubnetPrefix(ip);
  const hashed = await sha256(subnet);
  const key = `ai_subnet:${hashed}:${getTodayUtcDateStr()}`;
  const count = await atomicIncrCounter(key, 1, secondsUntilMidnightUtc());
  return { allowed: count <= limit, count, limit };
}

async function atomicAdjustCounter(key: string, signedDelta: number, ttlSeconds: number): Promise<number> {
  const rounded = Math.round(signedDelta);
  if (rounded === 0) return readCounter(key);
  if (rounded > 0) return atomicIncrCounter(key, rounded, ttlSeconds);

  if (isDynamoAiStateConfigured()) {
    try {
      return await dynamoAdjustBy(key, rounded, ttlSeconds);
    } catch {
      // fall through
    }
  }

  if (redisClient.hasConfig()) {
    try {
      const raw = await redisClient.get(key);
      const next = Math.max(0, (Number.parseInt(raw || '0', 10) || 0) + rounded);
      await redisClient.set(key, String(next), ttlSeconds);
      return next;
    } catch {
      // fall through
    }
  }

  const now = Date.now();
  const existing = localCounters.get(key);
  if (!existing || now > existing.expiresAtMs) return 0;
  existing.value = Math.max(0, existing.value + rounded);
  return existing.value;
}

export function resetGlobalBudgetCountersForTests(): void {
  localCounters.clear();
  inFlightLocks.clear();
}

export async function checkGlobalAiBudget(): Promise<{
  exceeded: boolean;
  reason?: string;
  spentMicroUsd: number;
  capMicroUsd: number;
  requestsToday: number;
  reqCap: number;
  nextResetAt: string;
}> {
  const dateStr = getTodayUtcDateStr();
  const [spentMicroUsd, requestsToday] = await Promise.all([
    readCounter(`ai_global_usd:${dateStr}`),
    readCounter(`ai_global_reqs:${dateStr}`),
  ]);
  const capMicroUsd = getGlobalDailyUsdCapMicro();
  const reqCap = getGlobalDailyRequestCap();
  const nextResetAt = getNextUtcResetIso();

  if (spentMicroUsd >= capMicroUsd) {
    return {
      exceeded: true,
      reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
      spentMicroUsd,
      capMicroUsd,
      requestsToday,
      reqCap,
      nextResetAt,
    };
  }
  if (requestsToday >= reqCap) {
    return {
      exceeded: true,
      reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
      spentMicroUsd,
      capMicroUsd,
      requestsToday,
      reqCap,
      nextResetAt,
    };
  }
  return {
    exceeded: false,
    spentMicroUsd,
    capMicroUsd,
    requestsToday,
    reqCap,
    nextResetAt,
  };
}

/**
 * Atomically reserves estimated request spend BEFORE invoking cloud LLMs so
 * concurrent admissions cannot push the reservation ledger past its configured ceiling.
 * This is an estimate, not a hard provider invoice cap (retries, pricing, tokenization and
 * unreported usage vary).
 */
export async function tryReserveGlobalAiBudget(params: {
  tool: string;
  provider: string;
  model?: string;
  inputChars?: number;
  inputBytes?: number;
  fallbackModel?: string;
  maxOutputTokens?: number;
}): Promise<{
  allowed: boolean;
  dateStr: string;
  reservedMicroUsd: number;
  spentMicroUsd: number;
  capMicroUsd: number;
  reason?: string;
}> {
  const dateStr = getTodayUtcDateStr();
  const capMicroUsd = getGlobalDailyUsdCapMicro();
  const reqCap = getGlobalDailyRequestCap();

  if (params.provider === 'heuristic' || params.provider === 'heuristic_engine' || params.provider === 'byok') {
    return {
      allowed: true,
      dateStr,
      reservedMicroUsd: 0,
      spentMicroUsd: 0,
      capMicroUsd,
    };
  }

  const reservedMicroUsd = estimateMaxRequestMicroUsd(params);
  const usdKey = `ai_global_usd:${dateStr}`;
  const reqsKey = `ai_global_reqs:${dateStr}`;
  const ttl = secondsUntilMidnightUtc() + 3600;

  if (reservedMicroUsd > capMicroUsd) {
    return {
      allowed: false,
      dateStr,
      reservedMicroUsd: 0,
      spentMicroUsd: capMicroUsd,
      capMicroUsd,
      reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
    };
  }

  if (isDynamoAiStateConfigured()) {
    try {
      const usdRes = await dynamoTryReserveBudget(usdKey, reservedMicroUsd, capMicroUsd, ttl);
      if (!usdRes.allowed) {
        return {
          allowed: false,
          dateStr,
          reservedMicroUsd: 0,
          spentMicroUsd: usdRes.newValue,
          capMicroUsd,
          reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
        };
      }
      const reqRes = await dynamoTryReserveBudget(reqsKey, 1, reqCap, ttl);
      if (!reqRes.allowed) {
        await dynamoAdjustBy(usdKey, -reservedMicroUsd, ttl).catch(() => {});
        return {
          allowed: false,
          dateStr,
          reservedMicroUsd: 0,
          spentMicroUsd: usdRes.newValue,
          capMicroUsd,
          reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
        };
      }
      return {
        allowed: true,
        dateStr,
        reservedMicroUsd,
        spentMicroUsd: usdRes.newValue,
        capMicroUsd,
      };
    } catch {
      // Never switch to an independent budget ledger after a shared reservation
      // fails: the first update may have succeeded before a transport failure.
      return { allowed: false, dateStr, reservedMicroUsd: 0, spentMicroUsd: 0,
        capMicroUsd, reason: 'Free AI is temporarily unavailable. Please try again later.' };
    }
  }

  if (redisClient.hasConfig()) {
    try {
      const result = await redisClient.reserveBudget(usdKey, reqsKey, reservedMicroUsd, capMicroUsd, reqCap, ttl);
      if (result) return { allowed: result.allowed, dateStr,
        reservedMicroUsd: result.allowed ? reservedMicroUsd : 0, spentMicroUsd: result.spent, capMicroUsd,
        ...(result.allowed ? {} : { reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE }) };
    } catch {
      // Do not retry a possibly committed reservation on an independent ledger.
    }
    return { allowed: false, dateStr, reservedMicroUsd: 0, spentMicroUsd: 0, capMicroUsd,
      reason: 'Free AI is temporarily unavailable. Please try again later.' };
  }

  // A process-local counter cannot enforce a global ceiling across production instances.
  if (process.env.NODE_ENV === 'production' && !process.env.VITEST) {
    return { allowed: false, dateStr, reservedMicroUsd: 0, spentMicroUsd: 0,
      capMicroUsd, reason: 'Free AI is temporarily unavailable. Please try again later.' };
  }

  return tryReserveLocalCountersSync(
    usdKey,
    reqsKey,
    reservedMicroUsd,
    capMicroUsd,
    reqCap,
    ttl,
    dateStr,
  );
}

function tryReserveLocalCountersSync(
  usdKey: string,
  reqsKey: string,
  reservedMicroUsd: number,
  capMicroUsd: number,
  reqCap: number,
  ttlSeconds: number,
  dateStr: string,
): {
  allowed: boolean;
  dateStr: string;
  reservedMicroUsd: number;
  spentMicroUsd: number;
  capMicroUsd: number;
  reason?: string;
} {
  const now = Date.now();
  const usdRec = localCounters.get(usdKey);
  const currentUsd = usdRec && now <= usdRec.expiresAtMs ? usdRec.value : 0;
  const reqsRec = localCounters.get(reqsKey);
  const currentReqs = reqsRec && now <= reqsRec.expiresAtMs ? reqsRec.value : 0;

  if (currentUsd + reservedMicroUsd > capMicroUsd || currentReqs + 1 > reqCap) {
    return {
      allowed: false,
      dateStr,
      reservedMicroUsd: 0,
      spentMicroUsd: currentUsd,
      capMicroUsd,
      reason: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
    };
  }

  const nextUsd = currentUsd + Math.max(1, Math.round(reservedMicroUsd));
  const nextReqs = currentReqs + 1;
  const expMs = now + ttlSeconds * 1000;
  localCounters.set(usdKey, { value: nextUsd, expiresAtMs: expMs });
  localCounters.set(reqsKey, { value: nextReqs, expiresAtMs: expMs });

  return {
    allowed: true,
    dateStr,
    reservedMicroUsd,
    spentMicroUsd: nextUsd,
    capMicroUsd,
  };
}

/**
 * Reconciles a model attempt with validated usage. An attempt the provider
 * refused before doing any work (`notBilled`) releases its reservation; timeouts,
 * errors, missing metering or unknown pricing are ambiguous and keep it.
 */
export async function reconcileGlobalAiSpend(params: {
  tool: string;
  dateStr: string;
  reservedMicroUsd: number;
  provider: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  failed?: boolean;
  notBilled?: boolean;
}): Promise<number> {
  if (params.reservedMicroUsd <= 0) return 0;
  let actualMicroUsd: number;
  if (params.notBilled && !params.failed) {
    actualMicroUsd = 0;
  } else {
    if (params.failed || !knownModelRate(params.model) ||
        !Number.isSafeInteger(params.inputTokens) || !Number.isSafeInteger(params.outputTokens) ||
        (params.inputTokens ?? 0) <= 0 || (params.outputTokens ?? 0) <= 0) return params.reservedMicroUsd;
    actualMicroUsd = estimateCostMicroUsd(params.model, params.provider, params.inputTokens!, params.outputTokens!);
  }
  const diff = actualMicroUsd - params.reservedMicroUsd;
  const ttl = secondsUntilMidnightUtc() + 3600;
  const usdKey = `ai_global_usd:${params.dateStr}`;

  try {
    const adjust = async (key: string, delta: number) => {
      if (isDynamoAiStateConfigured()) return dynamoAdjustBy(key, delta, ttl);
      if (redisClient.hasConfig()) {
        const result = await redisClient.adjustBudget(key, delta, ttl);
        if (result === null) throw new Error('Budget reconciliation unavailable');
        return result;
      }
      return atomicAdjustCounter(key, delta, ttl);
    };
    if (diff !== 0) await adjust(usdKey, diff);
    // A refused attempt also gives back its slot in the daily request cap.
    if (actualMicroUsd === 0) await adjust(`ai_global_reqs:${params.dateStr}`, -1);

  } catch (err: unknown) {
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      event: 'global_spend_reconcile_failed',
      tool: params.tool,
      error: err instanceof Error ? err.message : String(err),
    });
  }
  return actualMicroUsd;
}

export async function recordGlobalAiSpend(params: {
  tool: string;
  provider: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
}): Promise<number> {
  if (params.provider === 'heuristic' || params.provider === 'heuristic_engine' || params.provider === 'byok') {
    return 0;
  }

  if (!Number.isSafeInteger(params.inputTokens) || !Number.isSafeInteger(params.outputTokens) ||
      (params.inputTokens ?? 0) < 0 || (params.outputTokens ?? 0) < 0) {
    throw new Error('Actual usage is required for spend recording.');
  }
  const inTok = params.inputTokens!;
  const outTok = params.outputTokens!;
  const microUsd = estimateCostMicroUsd(params.model, params.provider, inTok, outTok);
  const dateStr = getTodayUtcDateStr();
  const ttl = secondsUntilMidnightUtc() + 3600;

  try {
    await Promise.all([
      atomicIncrCounter(`ai_global_usd:${dateStr}`, microUsd, ttl),
      atomicIncrCounter(`ai_global_reqs:${dateStr}`, 1, ttl),
    ]);
  } catch (err: unknown) {
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      event: 'global_spend_tracking_failed',
      tool: params.tool,
      error: err instanceof Error ? err.message : String(err),
    });
  }
  return microUsd;
}

export function acquireInFlightLock(dedupKey: string, ttlMs = 6000): boolean {
  const now = Date.now();
  // Prune expired entries occasionally
  if (inFlightLocks.size > 500) {
    for (const [k, exp] of inFlightLocks.entries()) {
      if (now > exp) inFlightLocks.delete(k);
    }
  }
  const existingExp = inFlightLocks.get(dedupKey);
  if (existingExp && now < existingExp) {
    return false;
  }
  inFlightLocks.set(dedupKey, now + ttlMs);
  return true;
}

export function releaseInFlightLock(dedupKey: string): void {
  inFlightLocks.delete(dedupKey);
}
