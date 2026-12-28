import type { ZodError } from 'zod';
import {
  checkAiRateLimit,
  checkSessionRateLimit,
  getAiRateLimitStatus,
  sha256,
} from '@/lib/ai/rate-limiter-service';
import {
  acquireInFlightLock,
  checkGlobalAiBudget,
  checkShortBurstLimit,
  checkSubnetDailyLimit,
  releaseInFlightLock,
} from '@/lib/ai/cost-guard';
import {
  createSignedAiSessionCookie,
  extractSignedAiSessionId,
  hasSessionSigningSecret,
} from '@/lib/ai/session-token';
import { AI_UNAVAILABLE_MESSAGE, aiService } from '@/lib/ai/orchestrator';
import { logStructured } from '@/lib/ai/types';
import { getBedrockRegion } from '@/lib/ai/providers/bedrock-provider';
import { BEDROCK_TIER_PROFILES, getAiTaskSpec } from '@/lib/ai/task-specs';
import { getDynamoAiTableName, isDynamoAiStateConfigured } from '@/lib/ai/dynamodb-store';
import {
  aiProcessRequestSchema,
  checkBodySizeLimit,
  readBoundedJson,
  RequestBodyTooLarge,
  resolveClientIp,
  sanitizePromptText,
  validateAiRequestOrigin,
  verifyOptionalTurnstile,
} from '@/lib/ai/http-security';

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(body, { status, headers: extraHeaders });
}

/** Says which part of the request was refused, so a mismatch is never hidden behind a vague error. */
function describeInvalidRequest(error: ZodError): string {
  const issue = error.issues[0];
  const field = issue?.path.join('.');
  return `The request was not accepted${field ? ` (${field})` : ''}: ${issue?.message ?? 'unknown reason'}`;
}

function sseLine(event: string, payload: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function buildRateHeaders(quota: { limit: number; remaining: number; reset: number }): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(quota.limit),
    'X-RateLimit-Remaining': String(quota.remaining),
    'X-RateLimit-Reset': String(Math.ceil(quota.reset / 1000)),
  };
}

async function enforceAiUsageShield(params: {
  request: Request;
  clientIp: string;
  sessionId: string | null;
  tool: string;
  prompt: string;
}): Promise<
  | { allowed: true; quota: { limit: number; remaining: number; reset: number }; dedupKey: string }
  | { allowed: false; response: Response }
> {
  const { clientIp, sessionId, tool, prompt } = params;
  const spec = getAiTaskSpec(tool);
  const costWeight = BEDROCK_TIER_PROFILES[spec.tier].creditCost;

  // 1. In-flight duplicate click / double-submit guard
  const dedupKey = await sha256(`${clientIp}:${sessionId || ''}:${tool}:${prompt.slice(0, 500)}`);
  if (!acquireInFlightLock(dedupKey, 6000)) {
    return {
      allowed: false,
      response: jsonResponse(
        {
          success: false,
          message: 'A matching AI request is already running. Please wait a moment for the current draft.',
        },
        429,
        { 'Retry-After': '3' },
      ),
    };
  }

  try {
    // 2. Short-window burst guard (stops tight automation loops immediately)
    const burst = await checkShortBurstLimit(`${clientIp}:${sessionId || ''}`);
    if (!burst.allowed) {
      releaseInFlightLock(dedupKey);
      return {
        allowed: false,
        response: jsonResponse(
          {
            success: false,
            message: `Too many rapid AI requests. Please wait ${burst.retryAfterSec}s before generating again.`,
          },
          429,
          { 'Retry-After': String(burst.retryAfterSec) },
        ),
      };
    }

    // 3. Per-IP daily weighted credit limit + optional signed browser session limit + subnet cap
    const ipQuota = await checkAiRateLimit(clientIp, costWeight);
    const sidQuota = sessionId ? await checkSessionRateLimit(sessionId, costWeight) : null;
    const subnetQuota = await checkSubnetDailyLimit(clientIp);

    const effectiveRemaining = sidQuota
      ? Math.min(ipQuota.remaining, sidQuota.remaining)
      : ipQuota.remaining;
    const mergedQuota = {
      allowed: ipQuota.allowed && (sidQuota ? sidQuota.allowed : true) && subnetQuota.allowed,
      limit: ipQuota.limit,
      remaining: effectiveRemaining,
      reset: ipQuota.reset,
    };

    if (!mergedQuota.allowed) {
      releaseInFlightLock(dedupKey);
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: !subnetQuota.allowed ? 'subnet_rate_limit_exceeded' : 'rate_limit_exceeded',
        tool,
        ip: clientIp,
      });

      const retryAfter = Math.max(1, Math.ceil((mergedQuota.reset - Date.now()) / 1000));
      const positiveLimitMessage = !subnetQuota.allowed
        ? 'Your network has used its shared free AI requests for today. They start again at 00:00 UTC (5:30 am in India).'
        : `You have used your ${mergedQuota.limit} free AI credits for today. They start again at 00:00 UTC (5:30 am in India).`;
      return {
        allowed: false,
        response: jsonResponse(
          {
            success: false,
            message: positiveLimitMessage,
            quotaRemaining: 0,
            quotaLimit: mergedQuota.limit,
          },
          429,
          {
            'Retry-After': String(retryAfter),
            ...buildRateHeaders({ ...mergedQuota, remaining: 0 }),
          },
        ),
      };
    }

    return { allowed: true, quota: mergedQuota, dedupKey };
  } catch (err) {
    releaseInFlightLock(dedupKey);
    throw err;
  }
}

export async function handleAiStatus(request: Request): Promise<Response> {
  if (!hasSessionSigningSecret()) return jsonResponse({ success: false, message: AI_UNAVAILABLE_MESSAGE }, 503);
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonResponse({ ok: false, message: originCheck.message }, originCheck.status);
  }

  const clientIp = resolveClientIp(request);
  const existingSid = extractSignedAiSessionId(request);
  const issuedCookie = existingSid ? null : createSignedAiSessionCookie();
  const activeSid = existingSid || issuedCookie!.id;
  const setCookieHeader = issuedCookie?.cookieHeader;

  const [summary, quota, globalBudget] = await Promise.all([
    Promise.resolve(aiService.getActiveProviderSummary()),
    getAiRateLimitStatus(clientIp, existingSid),
    checkGlobalAiBudget(),
  ]);

  return jsonResponse(
    {
      ok: true,
      configured: summary.configured && !globalBudget.exceeded,
      primaryProvider: globalBudget.exceeded ? 'none' : summary.primaryProvider,
      bedrockEnabled: summary.bedrockEnabled && !globalBudget.exceeded,
      budgetShieldActive: globalBudget.exceeded,
      nextResetAt: globalBudget.nextResetAt,
      ...(globalBudget.exceeded && globalBudget.reason ? { message: globalBudget.reason } : {}),
      stateBackend: isDynamoAiStateConfigured() ? 'dynamodb' : 'redis_or_memory',
      dynamoTableConfigured: Boolean(getDynamoAiTableName()),
      region: summary.bedrockEnabled ? getBedrockRegion() : undefined,
      tiers: summary.bedrockEnabled
        ? {
            micro: BEDROCK_TIER_PROFILES.micro.label,
            lite: BEDROCK_TIER_PROFILES.lite.label,
            haiku: BEDROCK_TIER_PROFILES.haiku.label,
          }
        : undefined,
      quota: {
        allowed: quota.allowed,
        limit: quota.limit,
        remaining: quota.remaining,
        reset: quota.reset,
      },
      tierCredits: {
        micro: BEDROCK_TIER_PROFILES.micro.creditCost,
        lite: BEDROCK_TIER_PROFILES.lite.creditCost,
        haiku: BEDROCK_TIER_PROFILES.haiku.creditCost,
      },
    },
    200,
    {
      'Cache-Control': 'no-store',
      ...buildRateHeaders(quota),
      ...(setCookieHeader ? { 'Set-Cookie': setCookieHeader } : {}),
    },
  );
}

export async function handleAiProcess(request: Request): Promise<Response> {
  if (!hasSessionSigningSecret()) return jsonResponse({ success: false, message: AI_UNAVAILABLE_MESSAGE }, 503);
  const requestTime = Date.now();
  let clientIp = '127.0.0.1';
  let dedupKey = '';

  try {
    if (!checkBodySizeLimit(request)) {
      return jsonResponse({ success: false, message: 'Payload too large (max 100 KB).' }, 413);
    }

    const originCheck = validateAiRequestOrigin(request);
    if (!originCheck.ok) {
      return jsonResponse({ success: false, message: originCheck.message }, originCheck.status);
    }

    clientIp = resolveClientIp(request);
    const existingSid = extractSignedAiSessionId(request);
    const issuedCookie = existingSid ? null : createSignedAiSessionCookie();
    const sessionId = existingSid || issuedCookie!.id;
    const setCookieHeader = issuedCookie?.cookieHeader;

    let body: unknown;
    try {
      body = await readBoundedJson(request);
    } catch (error) {
      if (error instanceof RequestBodyTooLarge) return jsonResponse({ success: false, message: 'Payload too large (max 100 KB).' }, 413);
      return jsonResponse({ success: false, message: 'Invalid JSON request payload.' }, 400);
    }

    const validationResult = aiProcessRequestSchema.safeParse(body);
    if (!validationResult.success) {
      return jsonResponse(
        { success: false, message: describeInvalidRequest(validationResult.error) },
        400,
      );
    }

    const { tool, prompt, mode, options, messages, initialDraft, turnstileToken } = validationResult.data;
    const rawPrompt = prompt || messages?.at(-1)?.content || '';
    const requestedPrompt = sanitizePromptText(rawPrompt);

    const turnstileOk = await verifyOptionalTurnstile(request, turnstileToken);
    if (!turnstileOk) {
      return jsonResponse({ success: false, message: 'Bot verification failed.' }, 403);
    }

    const sanitizedMessages = messages?.map((m) => ({
      role: m.role,
      content: sanitizePromptText(m.content),
    }));
    const cleanInitialDraft = initialDraft ? sanitizePromptText(initialDraft) : undefined;

    // Cache-first check: serve deterministic repeated prompts at $0 Bedrock cost and ZERO quota charge
    const cachedHit = await aiService.peekCache({
      tool,
      prompt: requestedPrompt,
      mode,
      options,
      messages: sanitizedMessages,
      initialDraft: cleanInitialDraft,
    });
    if (cachedHit) {
      const readStatus = await getAiRateLimitStatus(clientIp, sessionId);
      return jsonResponse(
        {
          success: true,
          provider: cachedHit.provider,
          providerType: cachedHit.providerType,
          model: cachedHit.model,
          cached: true,
          quotaRemaining: readStatus.remaining,
          quotaLimit: readStatus.limit,
          data: cachedHit.data,
          ...(cachedHit.structuredData ? { structuredData: cachedHit.structuredData } : {}),
        },
        200,
        buildRateHeaders(readStatus),
      );
    }

    // Multi-layer quota + burst + subnet shield
    const guard = await enforceAiUsageShield({
      request,
      clientIp,
      sessionId,
      tool,
      prompt: requestedPrompt,
    });
    if (!guard.allowed) {
      return guard.response;
    }
    dedupKey = guard.dedupKey;

    const result = await aiService.processRequest({
      tool,
      prompt: requestedPrompt,
      mode,
      options,
      messages: sanitizedMessages,
      initialDraft: cleanInitialDraft,
    });

    if (!result.success || !result.data) {
      return jsonResponse(
        {
          success: false,
          message: result.message ?? AI_UNAVAILABLE_MESSAGE,
          budgetShieldActive: result.budgetShieldActive,
          quotaRemaining: guard.quota.remaining,
          quotaLimit: guard.quota.limit,
        },
        503,
        buildRateHeaders(guard.quota),
      );
    }

    return jsonResponse(
      {
        success: true,
        provider: result.provider,
        providerType: result.providerType,
        model: result.model,
        cached: result.cached,
        quotaRemaining: guard.quota.remaining,
        quotaLimit: guard.quota.limit,
        data: result.data,
        ...(result.structuredData ? { structuredData: result.structuredData } : {}),
        ...(result.usage ? { usage: result.usage } : {}),
      },
      200,
      {
        ...buildRateHeaders(guard.quota),
        ...(setCookieHeader ? { 'Set-Cookie': setCookieHeader } : {}),
      },
    );
  } catch (error: unknown) {
    const durationMs = Date.now() - requestTime;
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      event: 'api_route_uncaught_error',
      durationMs,
      error: error instanceof Error ? error.message : String(error),
      ip: clientIp,
    });

    return jsonResponse({ success: false, message: AI_UNAVAILABLE_MESSAGE }, 500);
  } finally {
    if (dedupKey) releaseInFlightLock(dedupKey);
  }
}

export async function handleAiStream(request: Request): Promise<Response> {
  if (!hasSessionSigningSecret()) return jsonResponse({ success: false, message: AI_UNAVAILABLE_MESSAGE }, 503);
  if (!checkBodySizeLimit(request)) {
    return jsonResponse({ success: false, message: 'Payload too large (max 100 KB).' }, 413);
  }

  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonResponse({ success: false, message: originCheck.message }, originCheck.status);
  }

  const clientIp = resolveClientIp(request);
  const existingSid = extractSignedAiSessionId(request);
  const issuedCookie = existingSid ? null : createSignedAiSessionCookie();
  const sessionId = existingSid || issuedCookie!.id;
  const setCookieHeader = issuedCookie?.cookieHeader;

  let body: unknown;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) return jsonResponse({ success: false, message: 'Payload too large (max 100 KB).' }, 413);
    return jsonResponse({ success: false, message: 'Invalid JSON request payload.' }, 400);
  }

  const validationResult = aiProcessRequestSchema.safeParse(body);
  if (!validationResult.success) {
    return jsonResponse(
      { success: false, message: describeInvalidRequest(validationResult.error) },
      400,
    );
  }

  const { tool, prompt, mode, options, messages, initialDraft, turnstileToken } = validationResult.data;
  const sanitizedPrompt = sanitizePromptText(prompt || messages?.at(-1)?.content || '');
  const sanitizedMessages = messages?.map((m) => ({
    role: m.role,
    content: sanitizePromptText(m.content),
  }));
  const cleanInitialDraft = initialDraft ? sanitizePromptText(initialDraft) : undefined;

  const turnstileOk = await verifyOptionalTurnstile(request, turnstileToken);
  if (!turnstileOk) {
    return jsonResponse({ success: false, message: 'Bot verification failed.' }, 403);
  }

  // Zero-cost cache-hit SSE shortcut without consuming daily user quota
  const cachedHit = await aiService.peekCache({
    tool,
    prompt: sanitizedPrompt,
    mode,
    options,
    messages: sanitizedMessages,
    initialDraft: cleanInitialDraft,
  });
  if (cachedHit && cachedHit.data) {
    const readStatus = await getAiRateLimitStatus(clientIp, sessionId);
    const cachedStream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          sseLine('meta', {
            type: 'meta',
            provider: cachedHit.provider || 'bedrock',
            providerType: cachedHit.providerType || 'bedrock',
            model: cachedHit.model,
            cached: true,
            quotaRemaining: readStatus.remaining,
            quotaLimit: readStatus.limit,
          }),
        );
        controller.enqueue(sseLine('delta', { text: cachedHit.data }));
        controller.enqueue(
          sseLine('done', {
            type: 'done',
            text: cachedHit.data,
            provider: cachedHit.provider || 'bedrock',
            providerType: cachedHit.providerType || 'bedrock',
            model: cachedHit.model,
            cached: true,
            quotaRemaining: readStatus.remaining,
            quotaLimit: readStatus.limit,
          }),
        );
        controller.close();
      },
    });
    return new Response(cachedStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
        ...buildRateHeaders(readStatus),
      },
    });
  }

  const guard = await enforceAiUsageShield({
    request,
    clientIp,
    sessionId,
    tool,
    prompt: sanitizedPrompt,
  });
  if (!guard.allowed) {
    return guard.response;
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of aiService.streamRequest({
          tool,
          prompt: sanitizedPrompt,
          mode,
          options,
          messages: sanitizedMessages,
          initialDraft: cleanInitialDraft,
        })) {
          if (chunk.type === 'meta') {
            controller.enqueue(
              sseLine('meta', {
                ...chunk,
                quotaRemaining: guard.quota.remaining,
                quotaLimit: guard.quota.limit,
              }),
            );
          } else if (chunk.type === 'delta') {
            controller.enqueue(sseLine('delta', { text: chunk.text }));
          } else if (chunk.type === 'done') {
            controller.enqueue(
              sseLine('done', {
                ...chunk,
                quotaRemaining: guard.quota.remaining,
                quotaLimit: guard.quota.limit,
              }),
            );
          } else if (chunk.type === 'error') {
            controller.enqueue(sseLine('error', { message: chunk.message }));
          }
        }
      } catch (err: unknown) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'ERROR',
          event: 'ai_stream_uncaught_error',
          tool,
          error: err instanceof Error ? err.message : String(err),
        });
        controller.enqueue(
          sseLine('error', {
            message: AI_UNAVAILABLE_MESSAGE,
          }),
        );
      } finally {
        releaseInFlightLock(guard.dedupKey);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...buildRateHeaders(guard.quota),
      ...(setCookieHeader ? { 'Set-Cookie': setCookieHeader } : {}),
    },
  });
}
