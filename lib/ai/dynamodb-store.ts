import { gunzipSync, gzipSync } from 'node:zlib';
import {
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';
import { logStructured } from './types';

const GZIP_CACHE_PREFIX = '__gz__:';
const COMPRESS_THRESHOLD_BYTES = 150_000;
const DYNAMODB_SAFE_ITEM_BYTES = 385_000;

let dynamoClient: DynamoDBClient | null = null;
let cachedRegion = '';

export function getDynamoAiTableName(): string {
  return (
    process.env.DYNAMODB_AI_TABLE ||
    process.env.AI_STATE_DYNAMODB_TABLE ||
    ''
  ).trim();
}

export function isDynamoAiStateConfigured(): boolean {
  return Boolean(getDynamoAiTableName());
}

function getDynamoRegion(): string {
  return (
    process.env.DYNAMODB_REGION ||
    process.env.AWS_REGION ||
    process.env.BEDROCK_REGION ||
    'ap-south-1'
  ).trim();
}

function getClient(): DynamoDBClient {
  const region = getDynamoRegion();
  if (!dynamoClient || cachedRegion !== region) {
    dynamoClient = new DynamoDBClient({ region });
    cachedRegion = region;
  }
  return dynamoClient;
}

export function resetDynamoClientForTests(): void {
  dynamoClient = null;
  cachedRegion = '';
}

export async function dynamoGetCache(key: string): Promise<string | null> {
  const tableName = getDynamoAiTableName();
  if (!tableName) return null;

  try {
    const res = await getClient().send(
      new GetItemCommand({
        TableName: tableName,
        Key: { pk: { S: key } },
      }),
    );

    const item = res?.Item;
    if (!item?.value?.S) return null;

    const expiresAt = Number.parseInt(item.expiresAt?.N || '0', 10);
    if (expiresAt > 0 && expiresAt <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    const raw = item.value.S;
    if (raw.startsWith(GZIP_CACHE_PREFIX)) {
      return gunzipSync(Buffer.from(raw.slice(GZIP_CACHE_PREFIX.length), 'base64')).toString('utf8');
    }
    return raw;
  } catch (err: unknown) {
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      event: 'dynamodb_cache_get_failed',
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export async function dynamoSetCache(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<boolean> {
  const tableName = getDynamoAiTableName();
  if (!tableName) return false;

  const expiresAt = Math.floor(Date.now() / 1000) + Math.max(1, ttlSeconds);

  try {
    let encodedValue = value;
    if (Buffer.byteLength(value, 'utf8') > COMPRESS_THRESHOLD_BYTES) {
      encodedValue = GZIP_CACHE_PREFIX + gzipSync(Buffer.from(value, 'utf8')).toString('base64');
    }
    const approxBytes = Buffer.byteLength(key, 'utf8') + Buffer.byteLength(encodedValue, 'utf8') + 64;
    if (approxBytes > DYNAMODB_SAFE_ITEM_BYTES) {
      return false;
    }

    await getClient().send(
      new PutItemCommand({
        TableName: tableName,
        Item: {
          pk: { S: key },
          value: { S: encodedValue },
          expiresAt: { N: String(expiresAt) },
        },
      }),
    );
    return true;
  } catch (err: unknown) {
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      event: 'dynamodb_cache_set_failed',
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

export async function dynamoIncrBy(
  key: string,
  delta: number,
  ttlSeconds: number,
): Promise<number> {
  const tableName = getDynamoAiTableName();
  if (!tableName) return 0;

  const safeDelta = Math.max(1, Math.round(delta));
  const expiresAt = Math.floor(Date.now() / 1000) + Math.max(60, ttlSeconds);

  const res = await getClient().send(
    new UpdateItemCommand({
      TableName: tableName,
      Key: { pk: { S: key } },
      UpdateExpression: 'ADD reqCount :inc SET expiresAt = if_not_exists(expiresAt, :ttl)',
      ExpressionAttributeValues: {
        ':inc': { N: String(safeDelta) },
        ':ttl': { N: String(expiresAt) },
      },
      ReturnValues: 'UPDATED_NEW',
    }),
  );

  const rawCount = res?.Attributes?.reqCount?.N;
  return rawCount ? Math.max(0, Number.parseInt(rawCount, 10) || 0) : 0;
}

export async function dynamoIncrRateLimit(
  key: string,
  ttlSeconds: number,
): Promise<number> {
  return dynamoIncrBy(key, 1, ttlSeconds);
}

/**
 * Atomically reserves `delta` against an upper bound `maxTotal` using a single conditional
 * DynamoDB UpdateItem call so concurrent Lambda invocations cannot race past the daily ceiling.
 */
export async function dynamoTryReserveBudget(
  key: string,
  delta: number,
  maxTotal: number,
  ttlSeconds: number,
): Promise<{ allowed: boolean; newValue: number }> {
  const safeDelta = Math.max(1, Math.round(delta));
  const safeMax = Math.max(0, Math.round(maxTotal));
  if (safeDelta > safeMax) {
    return { allowed: false, newValue: safeMax };
  }

  const tableName = getDynamoAiTableName();
  if (!tableName) {
    return { allowed: true, newValue: safeDelta };
  }

  const expiresAt = Math.floor(Date.now() / 1000) + Math.max(60, ttlSeconds);
  const maxBefore = safeMax - safeDelta;

  try {
    const res = await getClient().send(
      new UpdateItemCommand({
        TableName: tableName,
        Key: { pk: { S: key } },
        UpdateExpression: 'ADD reqCount :inc SET expiresAt = if_not_exists(expiresAt, :ttl)',
        ConditionExpression: 'attribute_not_exists(reqCount) OR reqCount <= :maxBefore',
        ExpressionAttributeValues: {
          ':inc': { N: String(safeDelta) },
          ':maxBefore': { N: String(maxBefore) },
          ':ttl': { N: String(expiresAt) },
        },
        ReturnValues: 'UPDATED_NEW',
      }),
    );
    const rawCount = res?.Attributes?.reqCount?.N;
    return {
      allowed: true,
      newValue: rawCount ? Math.max(0, Number.parseInt(rawCount, 10) || 0) : safeDelta,
    };
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'name' in err && err.name === 'ConditionalCheckFailedException') {
      return { allowed: false, newValue: safeMax };
    }
    throw err;
  }
}

/**
 * Applies a signed adjustment to a DynamoDB counter without allowing negative totals.
 */
export async function dynamoAdjustBy(
  key: string,
  signedDelta: number,
  ttlSeconds: number,
): Promise<number> {
  const rounded = Math.round(signedDelta);
  if (rounded === 0) return 0;
  if (rounded > 0) {
    return dynamoIncrBy(key, rounded, ttlSeconds);
  }

  const tableName = getDynamoAiTableName();
  if (!tableName) return 0;

  const absDelta = Math.abs(rounded);
  try {
    const res = await getClient().send(
      new UpdateItemCommand({
        TableName: tableName,
        Key: { pk: { S: key } },
        UpdateExpression: 'ADD reqCount :dec',
        ConditionExpression: 'reqCount >= :absDelta',
        ExpressionAttributeValues: {
          ':dec': { N: String(-absDelta) },
          ':absDelta': { N: String(absDelta) },
        },
        ReturnValues: 'UPDATED_NEW',
      }),
    );
    const rawCount = res?.Attributes?.reqCount?.N;
    return rawCount ? Math.max(0, Number.parseInt(rawCount, 10) || 0) : 0;
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'name' in err && err.name === 'ConditionalCheckFailedException') {
      return 0;
    }
    throw err;
  }
}

export async function dynamoGetRateLimitCount(key: string): Promise<number | null> {
  const tableName = getDynamoAiTableName();
  if (!tableName) return null;

  const res = await getClient().send(
    new GetItemCommand({
      TableName: tableName,
      Key: { pk: { S: key } },
    }),
  );

  const item = res?.Item;
  if (!item?.reqCount?.N) return null;

  const expiresAt = Number.parseInt(item.expiresAt?.N || '0', 10);
  if (expiresAt > 0 && expiresAt <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  return Math.max(0, Number.parseInt(item.reqCount.N, 10) || 0);
}
