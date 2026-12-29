import crypto from 'node:crypto';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import {
  dynamoGetCache,
  dynamoIncrBy,
  dynamoSetCache,
  isDynamoAiStateConfigured,
} from '@/lib/ai/dynamodb-store';
import { resolveClientIp, readBoundedJsonObject, RequestBodyTooLarge, validateAiRequestOrigin } from '@/lib/ai/http-security';
import { validateOutageEvent } from '@/lib/monitoring/telemetry-policy';
import { sha256 } from '@/lib/ai/rate-limiter-service';

let snsClient: SNSClient | null = null;
let cachedSnsRegion = '';

function getSnsClient(): SNSClient {
  const region = (
    process.env.OPS_ALERTS_SNS_REGION ||
    process.env.AWS_REGION ||
    process.env.BEDROCK_REGION ||
    'ap-south-1'
  ).trim();
  if (!snsClient || cachedSnsRegion !== region) {
    snsClient = new SNSClient({ region });
    cachedSnsRegion = region;
  }
  return snsClient;
}

export async function publishOpsAlert(subject: string, message: string): Promise<boolean> {
  const topicArn = (process.env.OPS_ALERTS_SNS_TOPIC_ARN || '').trim();
  if (!topicArn) return false;
  try {
    await getSnsClient().send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: subject.slice(0, 100),
        Message: message,
      }),
    );
    return true;
  } catch (err) {
    console.warn('[OPS ALERTS] SNS publish failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

export async function handleFeedback(request: Request): Promise<Response> {
  const requestStartTime = Date.now();

  try {
    let body: Record<string, any>;
    try {
      body = await readBoundedJsonObject(request, 3_145_728 /* 2 MiB image as base64 plus text */);
    } catch (err) {
      if (err instanceof RequestBodyTooLarge) {
        return Response.json({ success: false, error: 'Payload too large.' }, { status: 413 });
      }
      return Response.json({ success: false, error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { type, message, email, toolId, url, attachment } = body;

    const validTypes = ['issue', 'feature', 'tool_request'];
    if (!type || !validTypes.includes(type)) {
      return Response.json(
        { success: false, error: `Invalid feedback type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 },
      );
    }

    if (typeof message !== 'string' || !message.trim()) {
      return Response.json({ success: false, error: 'Feedback message is required.' }, { status: 400 });
    }

    if (message.length > 2000) {
      return Response.json(
        { success: false, error: 'Feedback message exceeds the maximum limit of 2000 characters.' },
        { status: 400 },
      );
    }

    if (email) {
      if (typeof email !== 'string' || email.length > 256) {
        return Response.json(
          { success: false, error: 'Email exceeds maximum allowed character limit.' },
          { status: 400 },
        );
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return Response.json({ success: false, error: 'Invalid email address format.' }, { status: 400 });
      }
    }

    console.info('[FEEDBACK SUBMISSION] Validated incoming request metadata:', {
      type,
      messageLength: message.length,
      emailLength: email ? email.length : 0,
      toolId: toolId || 'site-wide',
      url: url || 'none',
      timestamp: new Date().toISOString(),
    });

    const dynamoEnabled = isDynamoAiStateConfigured();
    if (dynamoEnabled && !process.env.VITEST) {
      const ipHash = await sha256(resolveClientIp(request));
      const hourBucket = new Date().toISOString().slice(0, 13);
      const count = await dynamoIncrBy(`fb_limit:${ipHash}:${hourBucket}`, 1, 3600).catch(() => 0);
      if (count > 5) {
        return Response.json(
          { success: false, error: 'Too many feedback submissions. Please try again in an hour.' },
          { status: 429, headers: { 'Retry-After': '3600' } },
        );
      }
    }

    const env =
      process.env.TOOLVINES_ENV ||
      process.env.VERCEL_ENV ||
      process.env.NEXT_PUBLIC_VERCEL_ENV ||
      (process.env.NODE_ENV === 'development' ? 'local' : 'production');

    const webhookUrl = (process.env.FEEDBACK_WEBHOOK_URL || '').trim();
    const snsTopicArn = (process.env.OPS_ALERTS_SNS_TOPIC_ARN || '').trim();

    if (!dynamoEnabled && !snsTopicArn && !webhookUrl) {
      console.warn('[FEEDBACK API] FEEDBACK_WEBHOOK_URL environment variable is missing. Skipping notification.');
      return Response.json({
        success: true,
        warning: 'Environment webhook URL is not configured. Feedback recorded in server logs.',
      });
    }

    const feedbackId = `fb_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const hasAttachment = Boolean(attachment && attachment.data);
    const attachmentFileName = attachment?.name || 'screenshot.png';

    let persisted = false;
    if (dynamoEnabled) {
      const attachmentStr = typeof attachment?.data === 'string' ? attachment.data : '';
      const feedbackRecord = {
        feedbackId,
        type,
        message: message.trim(),
        email: email || null,
        toolId: toolId || 'Global Site',
        url: url || null,
        env,
        hasAttachment,
        attachmentName: hasAttachment ? attachmentFileName : null,
        // Keep well under DynamoDB 400KB item ceiling
        attachmentPreview: hasAttachment && attachmentStr.length <= 120_000 ? attachmentStr : null,
        createdAt: new Date().toISOString(),
      };
      persisted = await dynamoSetCache(`feedback:${feedbackId}`, JSON.stringify(feedbackRecord), 365 * 86400);
      if (persisted) {
        try {
          const existingRaw = await dynamoGetCache('feedback:recent_index');
          const parsed = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
          const list = Array.isArray(parsed) ? parsed : [];
          const summaryItem = {
            feedbackId,
            type,
            toolId: toolId || 'Global Site',
            message: message.trim().slice(0, 220),
            email: email || null,
            url: url || null,
            createdAt: feedbackRecord.createdAt,
          };
          const next = [summaryItem, ...list].slice(0, 50);
          await dynamoSetCache('feedback:recent_index', JSON.stringify(next), 365 * 86400);
        } catch {
          // Non-fatal index update
        }
      }
    }

    let color = 6514417;
    let typeLabel = 'General Feedback';
    if (type === 'issue') {
      color = 15680580;
      typeLabel = 'Issue / Bug Report';
    } else if (type === 'feature') {
      color = 1096065;
      typeLabel = 'Feature Request';
    } else if (type === 'tool_request') {
      color = 6514417;
      typeLabel = 'New Tool Request';
    }

    const snsSubject = `ToolVines ${typeLabel}: ${toolId || 'Site-Wide'}`;
    const snsBody = [
      `Feedback ID: ${feedbackId}`,
      `Type: ${typeLabel}`,
      `Tool: ${toolId || 'Global Site'}`,
      `Environment: ${env.toUpperCase()}`,
      `Email: ${email || 'Anonymous'}`,
      `URL: ${url || 'Not captured'}`,
      `Attachment: ${hasAttachment ? attachmentFileName : 'None'}`,
      '',
      'Message:',
      message.trim(),
    ].join('\n');

    const alertedViaSns = await publishOpsAlert(snsSubject, snsBody);

    if (!webhookUrl) {
      console.info(`[FEEDBACK API] Saved ${feedbackId} in ${Date.now() - requestStartTime}ms (persisted=${persisted}, sns=${alertedViaSns})`);
      return Response.json({
        success: true,
        feedbackId,
        persisted,
        alerted: alertedViaSns,
      });
    }

    const discordPayload: Record<string, any> = {
      embeds: [
        {
          title: 'New Feedback Submitted',
          description: message,
          color,
          fields: [
            { name: 'Feedback Type', value: typeLabel, inline: true },
            { name: 'Tool Context', value: toolId || 'Global Site', inline: true },
            { name: 'Environment', value: env.toUpperCase(), inline: true },
            { name: 'Submitter Email', value: email || 'Anonymous (Not provided)', inline: true },
            { name: 'Page URL', value: url || 'Not captured', inline: false },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    };

    if (hasAttachment) {
      discordPayload.embeds[0].image = { url: `attachment://${attachmentFileName}` };
    }

    let fetchOptions: RequestInit;
    if (hasAttachment) {
      const formData = new FormData();
      formData.append('payload_json', JSON.stringify(discordPayload));
      const matches = String(attachment.data).match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const buffer = Buffer.from(matches[2], 'base64');
        formData.append('files[0]', new Blob([buffer], { type: matches[1] }), attachmentFileName);
      } else {
        const buffer = Buffer.from(String(attachment.data), 'base64');
        formData.append('files[0]', new Blob([buffer], { type: attachment.type || 'image/png' }), attachmentFileName);
      }
      fetchOptions = { method: 'POST', body: formData };
    } else {
      fetchOptions = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordPayload),
      };
    }

    let response: Response;
    try {
      response = await fetch(webhookUrl, fetchOptions);
    } catch (fetchError: unknown) {
      console.error(
        '[FEEDBACK API] Failed to contact Discord webhook endpoint:',
        fetchError instanceof Error ? fetchError.message : fetchError,
      );
      return Response.json(
        { success: false, error: 'Failed to contact Discord webhook API.' },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return Response.json(
        { success: false, error: `Discord rejected webhook call with status ${response.status}.` },
        { status: 502 },
      );
    }

    console.info(`[FEEDBACK API] Request processed successfully in ${Date.now() - requestStartTime}ms`);
    return Response.json({ success: true });
  } catch (error: unknown) {
    console.error('[FEEDBACK API] Unhandled route error:', error instanceof Error ? error.message : error);
    return Response.json(
      { success: false, error: 'Internal server error processing feedback.' },
      { status: 500 },
    );
  }
}

export async function handleTelemetryError(request: Request): Promise<Response> {
  if (!validateAiRequestOrigin(request).ok || request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ success: false }, { status: 403 });
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    return Response.json({ success: false }, { status: 415 });
  }
  let input: unknown;
  try {
    input = await readBoundedJsonObject(request, 1024);
  } catch (error) {
    return Response.json({ success: false }, { status: error instanceof RequestBodyTooLarge ? 413 : 400 });
  }
  const event = validateOutageEvent(input);
  if (!event) return Response.json({ success: false }, { status: 400 });

  // Shared limits are mandatory, even for installations with SNS/webhook only.
  // No independent local fallback and no raw IP or individual error sample.
  if (!isDynamoAiStateConfigured()) return Response.json({ success: true, suppressed: true });
  try {
    const time = new Date().toISOString();
    const minuteBucket = time.slice(0, 16);
    const date = time.slice(0, 10);
    // Per-client buckets first, so one client cannot crowd out real reports
    // or trigger an ops alert alone. Only a salted hash of the IP is stored.
    const client = (await sha256(`telemetry:${resolveClientIp(request)}`)).slice(0, 24);
    const clientMinute = await dynamoIncrBy(`telemetry_v2_client_rate:${minuteBucket}:${client}`, 1, 180);
    if (!Number.isSafeInteger(clientMinute) || clientMinute <= 0) throw new Error('Unavailable quota');
    if (clientMinute > 6) return Response.json({ success: false }, { status: 429 });
    const clientDay = await dynamoIncrBy(`telemetry_v2_client_day:${date}:${client}`, 1, 2 * 86400);
    if (!Number.isSafeInteger(clientDay) || clientDay <= 0) throw new Error('Unavailable quota');
    if (clientDay > 3) return Response.json({ success: true, suppressed: true });
    const rate = await dynamoIncrBy(`telemetry_v2_rate:${minuteBucket}`, 1, 180);
    if (!Number.isSafeInteger(rate) || rate <= 0) throw new Error('Unavailable quota');
    if (rate > 120) return Response.json({ success: false }, { status: 429 });
    const signature = `${event.endpoint}:${event.kind}:${event.status ?? 'none'}`;
    const count = await dynamoIncrBy(`telemetry_v2_count:${date}:${signature}`, 1, 30 * 86400);
    if (!Number.isSafeInteger(count) || count <= 0) throw new Error('Unavailable quota');
    // Browser reports are unverified, not an authoritative uptime measurement.
    // Aggregate across at least three reports, repeat only at milestones.
    if (![3, 50, 250].includes(count)) return Response.json({ success: true });
    const alertCount = await dynamoIncrBy(`telemetry_v2_alerts:${date}`, 1, 2 * 86400);
    if (!Number.isSafeInteger(alertCount) || alertCount <= 0) throw new Error('Unavailable quota');
    if (alertCount > 20) return Response.json({ success: true, suppressed: true });
    const text = `Unverified browser outage reports: ${event.endpoint}; ${event.kind}; HTTP ${event.status ?? 'none'}; count today: ${count}. Investigate using server-side monitoring.`;
    const alerted = await publishOpsAlert('ToolVines aggregate outage signal', text);
    const webhookUrl = (process.env.TELEMETRY_WEBHOOK_URL || '').trim();
    if (!webhookUrl) return Response.json({ success: true, alerted });
    const result = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(5000),
    });
    return Response.json({ success: result.ok }, { status: result.ok ? 200 : 502 });
  } catch {
    // Suppress all raw exceptions; they can contain provider URLs and credentials.
    return Response.json({ success: false }, { status: 503 });
  }
}
