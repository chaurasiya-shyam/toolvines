import * as cdk from 'aws-cdk-lib';
import { ToolVinesBackendStack } from '../lib/backend-stack';
import { ToolVinesEdgeStack } from '../lib/edge-stack';

const app = new cdk.App();

const account = process.env.CDK_DEFAULT_ACCOUNT;
const region = process.env.CDK_DEFAULT_REGION || 'ap-south-1';

const originVerifySecret =
  process.env.TV_ORIGIN_VERIFY_SECRET ||
  String(app.node.tryGetContext('originVerifySecret') || '').trim();

const adminAnalyticsSecret =
  process.env.TV_ADMIN_ANALYTICS_SECRET ||
  String(app.node.tryGetContext('adminAnalyticsSecret') || '').trim() ||
  undefined;

const aiSessionSecretInput =
  process.env.TV_AI_SESSION_SECRET ||
  String(app.node.tryGetContext('aiSessionSecret') || '').trim();
if (!aiSessionSecretInput) {
  console.warn(
    'TV_AI_SESSION_SECRET is not set: AI session cookies are signed with the origin-verify secret. ' +
      'scripts/deploy-aws.mjs sets a separate secret from SSM.',
  );
}

const geminiApiKey = (process.env.TV_GEMINI_API_KEY || '').trim() || undefined;
const groqApiKey = (process.env.TV_GROQ_API_KEY || '').trim() || undefined;

if (!originVerifySecret) {
  throw new Error(
    'Missing TV_ORIGIN_VERIFY_SECRET env or -c originVerifySecret=... context value.',
  );
}

// The runtime refuses signing secrets shorter than 32 bytes in production
// (AI sessions and admin login would answer 503), so fail the deploy instead.
const MIN_SECRET_BYTES = 32;
if (Buffer.byteLength(originVerifySecret) < MIN_SECRET_BYTES) {
  throw new Error(
    `TV_ORIGIN_VERIFY_SECRET must be at least ${MIN_SECRET_BYTES} bytes.`,
  );
}
const aiSessionSecret = aiSessionSecretInput || originVerifySecret;
if (Buffer.byteLength(aiSessionSecret) < MIN_SECRET_BYTES) {
  throw new Error(`TV_AI_SESSION_SECRET must be at least ${MIN_SECRET_BYTES} bytes.`);
}
if (adminAnalyticsSecret && Buffer.byteLength(adminAnalyticsSecret) < MIN_SECRET_BYTES) {
  throw new Error(`TV_ADMIN_ANALYTICS_SECRET must be at least ${MIN_SECRET_BYTES} bytes.`);
}

const allowedAiHostsRaw =
  process.env.TV_ALLOWED_AI_HOSTS ||
  String(app.node.tryGetContext('allowedAiHosts') || '').trim();

const allowedAiHosts = allowedAiHostsRaw
  ? allowedAiHostsRaw.split(',').map((s) => s.trim()).filter(Boolean)
  : undefined;

const acmCertificateArn =
  process.env.TV_ACM_CERT_ARN ||
  String(app.node.tryGetContext('acmCertArn') || '').trim() ||
  undefined;

const customDomainsRaw =
  process.env.TV_CUSTOM_DOMAINS ||
  String(app.node.tryGetContext('customDomains') || '').trim();

const customDomains = customDomainsRaw
  ? customDomainsRaw.split(',').map((s) => s.trim()).filter(Boolean)
  : acmCertificateArn
    ? ['toolvines.com', '*.toolvines.com']
    : undefined;

const budgetAlertEmail =
  process.env.TV_BUDGET_EMAIL ||
  String(app.node.tryGetContext('budgetAlertEmail') || '').trim() ||
  undefined;

const dailyAiBudgetRaw = Number(
  process.env.TV_AI_DAILY_USD_CAP ||
    String(app.node.tryGetContext('dailyAiBudgetUsd') || '12'),
);
const dailyAiBudgetUsd =
  Number.isFinite(dailyAiBudgetRaw) && dailyAiBudgetRaw > 0 ? dailyAiBudgetRaw : 12;

// Off by default. Lambda refuses a reservation that would leave the account with
// fewer than 10 unreserved executions, and new accounts often have a total of 10,
// so a fixed default fails the whole deploy. Set TV_API_RESERVED_CONCURRENCY only
// after checking the account's concurrency quota (total minus 10 is the maximum).
const reservedConcRaw = Number(
  process.env.TV_API_RESERVED_CONCURRENCY ||
    String(app.node.tryGetContext('apiReservedConcurrency') || '0'),
);
const reservedConcurrentExecutions =
  Number.isFinite(reservedConcRaw) && reservedConcRaw > 0 ? Math.round(reservedConcRaw) : undefined;

const wafWebAclArn =
  process.env.TV_WAF_WEB_ACL_ARN ||
  String(app.node.tryGetContext('wafWebAclArn') || '').trim() ||
  undefined;

const adsEnabled = (process.env.TV_ADS_ENABLED || process.env.NEXT_PUBLIC_ADS_ENABLED) === 'true';
const googleCmpEnabled = process.env.NEXT_PUBLIC_GOOGLE_CMP_ENABLED === 'true';
const adsenseClientId =
  (process.env.TV_ADSENSE_CLIENT_ID || process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || '').trim() || undefined;
const adsenseSlotBlog =
  (process.env.TV_ADSENSE_SLOT_BLOG || process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG || '').trim() || undefined;

const env: cdk.Environment = account ? { account, region } : { region };

const backend = new ToolVinesBackendStack(app, 'ToolVinesBackendStack', {
  env,
  description: 'ToolVines DynamoDB AI State, Bedrock Guardrails, and Hono Streaming Lambda API',
  originVerifySecret,
  aiSessionSecret,
  adminAnalyticsSecret,
  geminiApiKey,
  groqApiKey,
  allowedAiHosts,
  adsEnabled,
  adsenseClientId,
  googleCmpEnabled,
  adsenseSlotBlog,
  budgetAlertEmail,
  dailyAiBudgetUsd,
  dailyAwsAlertUsd: Math.min(15, Math.max(dailyAiBudgetUsd, dailyAiBudgetUsd + 2)),
  reservedConcurrentExecutions,
});

new ToolVinesEdgeStack(app, 'ToolVinesEdgeStack', {
  env,
  description: 'ToolVines Private S3 Static Site, CloudFront Functions/KVS, and CDN Distribution',
  apiDomainName: backend.apiDomainName,
  originVerifySecret,
  acmCertificateArn,
  customDomains,
  wafWebAclArn,
});
