import * as cdk from 'aws-cdk-lib';
import { ToolVinesBackendStack } from '../lib/backend-stack';
import { ToolVinesEdgeStack } from '../lib/edge-stack';

const app = new cdk.App();

const account = process.env.CDK_DEFAULT_ACCOUNT;
const region = process.env.CDK_DEFAULT_REGION || 'ap-south-1';

const originVerifySecret =
  process.env.TV_ORIGIN_VERIFY_SECRET ||
  String(app.node.tryGetContext('originVerifySecret') || '').trim();

if (!originVerifySecret) {
  throw new Error(
    'Missing TV_ORIGIN_VERIFY_SECRET env or -c originVerifySecret=... context value.',
  );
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
    ? [
        'toolvines.com',
        'www.toolvines.com',
        'image.toolvines.com',
        'pdf.toolvines.com',
        'finance.toolvines.com',
        'developer.toolvines.com',
        'space.toolvines.com',
        'image-resizer.toolvines.com',
      ]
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

const reservedConcRaw = Number(
  process.env.TV_API_RESERVED_CONCURRENCY ||
    String(app.node.tryGetContext('apiReservedConcurrency') || '0'),
);
const reservedConcurrentExecutions =
  Number.isFinite(reservedConcRaw) && reservedConcRaw > 0 ? Math.round(reservedConcRaw) : undefined;

const env: cdk.Environment = account ? { account, region } : { region };

const backend = new ToolVinesBackendStack(app, 'ToolVinesBackendStack', {
  env,
  description: 'ToolVines DynamoDB AI State, Bedrock Guardrails, and Hono Streaming Lambda API',
  originVerifySecret,
  allowedAiHosts,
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
});
