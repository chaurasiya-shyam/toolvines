import crypto from 'node:crypto';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import {
  dynamoGetCache,
  dynamoIncrBy,
  dynamoSetCache,
  isDynamoAiStateConfigured,
} from '@/lib/ai/dynamodb-store';
import { resolveClientIp } from '@/lib/ai/http-security';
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
      body = (await request.json()) as Record<string, any>;
    } catch {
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

export function isActionableTelemetryAlert(params: {
  errorType?: string;
  statusCode?: number | null;
  url?: string;
  message?: string;
}): boolean {
  const errorType = String(params.errorType || '').trim();
  const statusCode =
    typeof params.statusCode === 'number' && Number.isFinite(params.statusCode)
      ? params.statusCode
      : null;
  const rawUrl = String(params.url || '').trim();
  const message = String(params.message || '').trim();

  // Ignore aborts/cancellations and expected 429 throttles
  if (statusCode === 429 || /abort|cancell?ed/i.test(message)) {
    return false;
  }

  // Classify ToolVines URLs vs external API URLs
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl, 'https://toolvines.com');
      const host = parsed.hostname.toLowerCase();
      const isToolVinesHost =
        host === 'toolvines.com' ||
        host.endsWith('.toolvines.com') ||
        host === 'localhost' ||
        host === '127.0.0.1';

      if (isToolVinesHost) {
        // Ignore stale-client Next.js <Link> prefetch/navigation failures on HTML/RSC page routes
        if (!parsed.pathname.startsWith('/api/')) {
          if (errorType === 'API_NETWORK_FAILURE') return false;
          if (statusCode === 404 && parsed.pathname.endsWith('.txt')) return false;
        }

        // Ignore expected user validation / auth rejections on AI endpoints (empty input, blocked origin)
        if (
          parsed.pathname.startsWith('/api/ai/') &&
          statusCode !== null &&
          (statusCode === 400 || statusCode === 401 || statusCode === 403)
        ) {
          return false;
        }
      }
    } catch {
      // Unparseable URL string — continue default checks
    }
  }

  return true;
}

export async function handleTelemetryError(request: Request): Promise<Response> {
  try {
    let body: Record<string, any>;
    try {
      body = (await request.json()) as Record<string, any>;
    } catch {
      return Response.json({ success: false, error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { toolId, errorType, message, statusCode, url } = body;
    if (!message || typeof message !== 'string') {
      return Response.json({ success: false, error: 'Error message is required.' }, { status: 400 });
    }

    const actionable = isActionableTelemetryAlert({ errorType, statusCode, url, message });
    if (!actionable) {
      return Response.json({ success: true, suppressed: true });
    }

    const webhookUrl = (process.env.TELEMETRY_WEBHOOK_URL || process.env.FEEDBACK_WEBHOOK_URL || '').trim();
    const snsTopicArn = (process.env.OPS_ALERTS_SNS_TOPIC_ARN || '').trim();
    const dynamoEnabled = isDynamoAiStateConfigured();

    if (!dynamoEnabled && !snsTopicArn && !webhookUrl) {
      console.warn('[TELEMETRY API] Telemetry storage and webhooks are unconfigured. Skipping notification.');
      return Response.json({
        success: true,
        warning: 'Environment webhook URL is not configured. Telemetry recorded in server logs.',
      });
    }

    let persisted = false;
    let alertedViaSns = false;

    if (dynamoEnabled && !process.env.VITEST) {
      const ipHash = await sha256(resolveClientIp(request));
      const minuteBucket = new Date().toISOString().slice(0, 16);
      const reqCount = await dynamoIncrBy(`tele_limit:${ipHash}:${minuteBucket}`, 1, 120).catch(() => 0);
      if (reqCount > 30) {
        return Response.json({ success: true, throttled: true });
      }

      const dateStr = new Date().toISOString().slice(0, 10);
      const sigHash = (await sha256(`${toolId || 'earth-tools'}:${errorType || 'unknown'}:${statusCode || ''}`)).slice(0, 20);
      const occurrenceCount = await dynamoIncrBy(`telemetry_count:${dateStr}:${sigHash}`, 1, 30 * 86400).catch(() => 1);
      persisted = await dynamoSetCache(
        `telemetry_sample:${dateStr}:${sigHash}`,
        JSON.stringify({
          toolId: toolId || 'earth-tools',
          errorType: errorType || 'Unknown Alert',
          statusCode: statusCode || null,
          url: String(url || '').slice(0, 300),
          message: message.slice(0, 1000),
          occurrencesToday: occurrenceCount,
          lastSeenAt: new Date().toISOString(),
        }),
        30 * 86400,
      );

      // For transient single-client network failures, alert starting at 3 occurrences/day;
      // alert on the first 5xx/404/API HTTP error and repeat only at major milestones (50, 250).
      const shouldEmail =
        errorType === 'API_NETWORK_FAILURE'
          ? occurrenceCount === 3 || occurrenceCount === 50 || occurrenceCount === 250
          : occurrenceCount === 1 || occurrenceCount === 50 || occurrenceCount === 250;

      if (shouldEmail) {
        alertedViaSns = await publishOpsAlert(
          `ToolVines API Alert [${toolId || 'earth-tools'}]: ${errorType || 'Error'} (x${occurrenceCount})`,
          [
            `Tool ID: ${toolId || 'earth-tools'}`,
            `Error Type: ${errorType || 'Unknown Alert'}`,
            `Status Code: ${statusCode || 'N/A'}`,
            `Target URL: ${url || 'N/A'}`,
            `Occurrences Today: ${occurrenceCount}`,
            '',
            `Message:\n${message.slice(0, 1000)}`,
          ].join('\n'),
        );
      }
    } else if (snsTopicArn && !process.env.VITEST) {
      alertedViaSns = await publishOpsAlert(
        `ToolVines API Alert [${toolId || 'earth-tools'}]: ${errorType || 'Error'}`,
        `URL: ${url || 'N/A'}\nStatus: ${statusCode || 'N/A'}\nMessage: ${message.slice(0, 1000)}`,
      );
    }

    if (!webhookUrl) {
      return Response.json({ success: true, persisted, alerted: alertedViaSns });
    }

    const discordPayload = {
      username: 'Earth Telemetry Alerts',
      avatar_url: 'https://raw.githubusercontent.com/lucide-react/lucide/main/icons/globe.png',
      embeds: [
        {
          title: `API Outage / Error: ${errorType || 'Unknown Alert'}`,
          description: 'An error occurred while interacting with a third-party API dataset.',
          color: 15680580,
          fields: [
            { name: 'Tool ID', value: toolId || 'earth-tools', inline: true },
            { name: 'Status Code', value: String(statusCode || 'N/A'), inline: true },
            { name: 'Target URL', value: url || 'N/A', inline: false },
            { name: 'Error Message', value: `\`\`\`\n${message.substring(0, 1000)}\n\`\`\``, inline: false },
            { name: 'Environment', value: process.env.NODE_ENV || 'production', inline: true },
            { name: 'Timestamp', value: new Date().toISOString(), inline: true },
          ],
          footer: { text: 'System Telemetry Agent' },
        },
      ],
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordPayload),
    });

    if (!response.ok) {
      return Response.json(
        { success: false, error: `Discord rejected webhook with status ${response.status}` },
        { status: 502 },
      );
    }

    return Response.json({ success: true });
  } catch (error: unknown) {
    console.error('[TELEMETRY API] Error sending notification:', error);
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 },
    );
  }
}
