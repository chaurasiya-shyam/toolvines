import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const infraDir = resolve(repoRoot, 'infra');
const cdkBin = resolve(infraDir, 'node_modules', 'aws-cdk', 'bin', 'cdk');
const outDir = resolve(repoRoot, 'out');

const hasAmbientAwsCreds = Boolean(
  process.env.GITHUB_ACTIONS ||
    process.env.AWS_WEB_IDENTITY_TOKEN_FILE ||
    process.env.AWS_ACCESS_KEY_ID,
);
const region = process.env.AWS_REGION || 'ap-south-1';
const profile = (process.env.AWS_PROFILE || (hasAmbientAwsCreds ? '' : 'toolvines')).trim();
const profileArgs = profile ? ['--profile', profile] : [];
const acmCertArn = (process.env.TV_ACM_CERT_ARN || '').trim();
const customDomains = (process.env.TV_CUSTOM_DOMAINS || 'toolvines.com,*.toolvines.com').trim();
const budgetEmail = (process.env.TV_BUDGET_EMAIL || 'support@neelstack.com').trim();

function runOrThrow(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: opts.cwd || repoRoot,
    encoding: 'utf8',
    shell: false,
    stdio: opts.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    env: {
      ...process.env,
      ...(profile ? { AWS_PROFILE: profile } : {}),
      AWS_REGION: region,
      ...(opts.env || {}),
    },
  });
  if (res.status !== 0) {
    if (res.error) console.error(res.error);
    if (opts.capture && (res.stderr || res.stdout)) {
      console.error(res.stderr || res.stdout);
    }
    throw new Error(`Command failed: ${cmd} ${args.join(' ')}`);
  }
  return res.stdout || '';
}

function runCdk(args, env) {
  return runOrThrow(process.execPath, [cdkBin, ...args], {
    cwd: infraDir,
    env,
  });
}

function aws(args, opts = {}) {
  const fullArgs = [...profileArgs, '--region', region, ...args];
  return runOrThrow('aws', fullArgs, { capture: true, ...opts });
}

function invalidateCloudFront(distId) {
  const maxAttempts = 4;
  const delaysMs = [4000, 8000, 15000];
  const args = [
    ...profileArgs,
    '--region',
    region,
    '--cli-connect-timeout',
    '10',
    '--cli-read-timeout',
    '15',
    'cloudfront',
    'create-invalidation',
    '--distribution-id',
    distId,
    '--paths',
    '/*',
  ];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = spawnSync('aws', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        ...(profile ? { AWS_PROFILE: profile } : {}),
        AWS_REGION: region,
      },
    });
    if (res.status === 0) {
      if (res.stdout) process.stdout.write(res.stdout);
      return true;
    }

    const detail = `${res.stderr || ''}\n${res.stdout || ''}`.trim();
    const isTransient =
      /ServiceUnavailable|Throttling|RequestTimeout|ConnectTimeout|timed out|Temporary failure|503/i.test(
        detail,
      );
    if (!isTransient) {
      if (detail) console.error(detail);
      throw new Error(`CloudFront invalidation failed for ${distId}: ${detail || 'non-zero exit'}`);
    }

    if (attempt < maxAttempts) {
      const waitMs = delaysMs[attempt - 1] ?? 15000;
      console.warn(
        `CloudFront invalidation attempt ${attempt}/${maxAttempts} hit transient AWS error; retrying in ${Math.round(waitMs / 1000)}s...`,
      );
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, waitMs);
    } else {
      const firstLine = detail.split(/\r?\n/)[0] || 'ServiceUnavailable';
      console.warn(
        `::warning::CloudFront invalidation for ${distId} deferred after ${maxAttempts} transient AWS failures (${firstLine}). CDK & S3 sync are already live.`,
      );
      return false;
    }
  }
  return false;
}

const STATIC_CHUNK_RETENTION_DAYS = 30;

function listLocalFiles(rootDir) {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(relative(rootDir, full).split(sep).join('/'));
    }
  };
  if (existsSync(rootDir)) walk(rootDir);
  return files;
}

/**
 * Deletes _next/static objects that the current build no longer references AND that are older
 * than STATIC_CHUNK_RETENTION_DAYS, so pages cached from recent deploys keep working.
 * Never throws: a failed prune only leaves extra immutable files in the bucket.
 */
function pruneOldStaticChunks(bucketName, localStaticDir) {
  try {
    const current = new Set(listLocalFiles(localStaticDir).map((f) => `_next/static/${f}`));
    const cutoff = Date.now() - STATIC_CHUNK_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const raw = aws([
      's3api',
      'list-objects-v2',
      '--bucket',
      bucketName,
      '--prefix',
      '_next/static/',
      '--query',
      'Contents[].[Key,LastModified]',
      '--output',
      'json',
    ]);
    const rows = JSON.parse(raw || '[]') || [];
    const stale = rows
      .filter(([key, lastModified]) => !current.has(key) && Date.parse(lastModified) < cutoff)
      .map(([key]) => key);
    if (stale.length === 0) {
      console.log('No expired _next/static chunks to prune.');
      return;
    }
    for (let i = 0; i < stale.length; i += 1000) {
      const batch = stale.slice(i, i + 1000).map((Key) => ({ Key }));
      aws([
        's3api',
        'delete-objects',
        '--bucket',
        bucketName,
        '--delete',
        JSON.stringify({ Objects: batch, Quiet: true }),
      ]);
    }
    console.log(`Pruned ${stale.length} _next/static objects older than ${STATIC_CHUNK_RETENTION_DAYS} days.`);
  } catch (err) {
    console.warn(`::warning::Skipped pruning old _next/static chunks: ${err instanceof Error ? err.message : err}`);
  }
}

function getOrCreateSsmSecret(paramName, byteLength = 32, label = paramName) {
  try {
    const existing = aws(['ssm', 'get-parameter', '--name', paramName, '--with-decryption', '--query', 'Parameter.Value', '--output', 'text']).trim();
    if (existing) {
      console.log(`Loaded existing ${label} from SSM ${paramName}.`);
      return existing;
    }
  } catch {
    // Parameter does not exist yet
  }
  const secret = randomBytes(byteLength).toString('base64url');
  aws(['ssm', 'put-parameter', '--name', paramName, '--type', 'SecureString', '--value', secret, '--overwrite']);
  console.log(`Created new ${label} in SSM ${paramName}.`);
  return secret;
}

function getOrCreateOriginSecret() {
  return getOrCreateSsmSecret('/toolvines/prod/origin-verify-secret', 32, 'origin verify secret');
}

function getOrCreateAiSessionSecret() {
  // Signs AI session cookies. Kept separate from the origin-verify header secret so a leak of one
  // (the origin header is visible in CloudFront config) cannot forge the other.
  // If the deploy role may not read or create this parameter, keep the old behaviour (sessions signed
  // with the origin-verify secret) instead of failing the deploy.
  try {
    return getOrCreateSsmSecret('/toolvines/prod/ai-session-secret', 48, 'AI session signing secret');
  } catch (err) {
    console.warn(
      `::warning::Could not read or create SSM /toolvines/prod/ai-session-secret (${err instanceof Error ? err.message : err}); ` +
        'AI sessions stay signed with the origin-verify secret. Allow ssm:GetParameter/PutParameter on it to separate them.',
    );
    return '';
  }
}

/** Reads an optional SecureString (e.g. a provider API key you created by hand). Never creates it. */
function readOptionalSsmSecret(paramName, label = paramName) {
  try {
    const value = aws(['ssm', 'get-parameter', '--name', paramName, '--with-decryption', '--query', 'Parameter.Value', '--output', 'text']).trim();
    if (value && value !== 'None') {
      console.log(`Loaded ${label} from SSM ${paramName}.`);
      return value;
    }
  } catch {
    // Not configured: the matching fallback provider stays off.
  }
  console.log(`${label} not set in SSM ${paramName}; that AI fallback provider stays off.`);
  return '';
}

function getOrCreateAdminSecret() {
  return getOrCreateSsmSecret('/toolvines/prod/admin-analytics-secret', 32, 'admin analytics secret');
}

function getStackOutputs(stackName) {
  const raw = aws(['cloudformation', 'describe-stacks', '--stack-name', stackName, '--query', 'Stacks[0].Outputs', '--output', 'json']);
  const list = JSON.parse(raw);
  const map = {};
  for (const item of list || []) {
    map[item.OutputKey] = item.OutputValue;
  }
  return map;
}

function ensureAcmCertificate() {
  if (acmCertArn) {
    return { certArn: acmCertArn, status: 'ISSUED (env)', options: [] };
  }

  const awsWithTimeout = (args) =>
    aws(['--cli-connect-timeout', '10', '--cli-read-timeout', '15', ...args]);

  let certs;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const certsRaw = awsWithTimeout([
        '--region',
        'us-east-1',
        'acm',
        'list-certificates',
        '--query',
        'CertificateSummaryList',
        '--output',
        'json',
      ]);
      certs = JSON.parse(certsRaw);
      break;
    } catch (err) {
      if (attempt === 3) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000 * attempt);
    }
  }

  const existing = certs.find((c) => c.DomainName === 'toolvines.com');
  let certArn = existing?.CertificateArn;

  if (!certArn) {
    const reqRaw = awsWithTimeout([
      '--region',
      'us-east-1',
      'acm',
      'request-certificate',
      '--domain-name',
      'toolvines.com',
      '--subject-alternative-names',
      '*.toolvines.com',
      '--validation-method',
      'DNS',
      '--output',
      'json',
    ]);
    certArn = JSON.parse(reqRaw).CertificateArn;
    console.log(`Requested new us-east-1 ACM certificate: ${certArn}`);
  }

  // Wait briefly for AWS ACM to populate DomainValidationOptions CNAMEs
  let options = [];
  for (let i = 0; i < 6; i++) {
    const descRaw = awsWithTimeout([
      '--region',
      'us-east-1',
      'acm',
      'describe-certificate',
      '--certificate-arn',
      certArn,
      '--output',
      'json',
    ]);
    const cert = JSON.parse(descRaw).Certificate;
    options = cert.DomainValidationOptions || [];
    if (options.some((o) => o.ResourceRecord)) {
      return { certArn, status: cert.Status, options };
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
  }
  return { certArn, status: 'PENDING_VALIDATION', options };
}

async function main() {
  const identity = JSON.parse(aws(['sts', 'get-caller-identity', '--output', 'json']));
  const accountId = identity.Account;
  console.log(`Deploying ToolVines to AWS Account ${accountId} (profile=${profile || 'ambient'}, region=${region})`);

  // 1. Get or create secrets in SSM + resolve existing issued ACM cert
  const originVerifySecret = getOrCreateOriginSecret();
  const adminAnalyticsSecret = getOrCreateAdminSecret();
  const aiSessionSecret = getOrCreateAiSessionSecret();
  const geminiApiKey = readOptionalSsmSecret('/toolvines/prod/gemini-api-key', 'Gemini API key');
  const groqApiKey = readOptionalSsmSecret('/toolvines/prod/groq-api-key', 'Groq API key');
  const certInfo = ensureAcmCertificate();
  const resolvedCertArn =
    acmCertArn || (certInfo.status === 'ISSUED' ? certInfo.certArn : '');

  const baseCdkEnv = {
    CDK_DEFAULT_ACCOUNT: accountId,
    CDK_DEFAULT_REGION: region,
    TV_ORIGIN_VERIFY_SECRET: originVerifySecret,
    TV_ADMIN_ANALYTICS_SECRET: adminAnalyticsSecret,
    ...(aiSessionSecret ? { TV_AI_SESSION_SECRET: aiSessionSecret } : {}),
    ...(geminiApiKey ? { TV_GEMINI_API_KEY: geminiApiKey } : {}),
    ...(groqApiKey ? { TV_GROQ_API_KEY: groqApiKey } : {}),
    ...(process.env.NEXT_PUBLIC_ADS_ENABLED ? { TV_ADS_ENABLED: process.env.NEXT_PUBLIC_ADS_ENABLED } : {}),
    ...(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ? { TV_ADSENSE_CLIENT_ID: process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID } : {}),
    ...(process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG ? { TV_ADSENSE_SLOT_BLOG: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG } : {}),
    ...(resolvedCertArn ? { TV_ACM_CERT_ARN: resolvedCertArn, TV_CUSTOM_DOMAINS: customDomains } : {}),
    ...(budgetEmail ? { TV_BUDGET_EMAIL: budgetEmail } : {}),
  };

  // 2. Check/bootstrap CDKToolkit
  try {
    aws(['cloudformation', 'describe-stacks', '--stack-name', 'CDKToolkit', '--query', 'Stacks[0].StackStatus', '--output', 'text']);
    console.log('CDKToolkit already bootstrapped.');
  } catch {
    console.log(`Bootstrapping CDK in aws://${accountId}/${region}...`);
    runCdk(['bootstrap', `aws://${accountId}/${region}`, ...profileArgs], baseCdkEnv);
  }

  // 3. Deploy BackendStack & EdgeStack
  console.log('Deploying ToolVinesBackendStack and ToolVinesEdgeStack...');
  runCdk(
    ['deploy', 'ToolVinesBackendStack', 'ToolVinesEdgeStack', '--require-approval', 'never', ...profileArgs],
    baseCdkEnv,
  );

  const edgeOutputs = getStackOutputs('ToolVinesEdgeStack');
  const bucketName = edgeOutputs.StaticBucketName;
  const distId = edgeOutputs.CloudFrontDistributionId;
  const cfDomain = edgeOutputs.CloudFrontDomainName;

  // 4. Sync CloudFront staging domain into Lambda ALLOWED_AI_HOSTS via BackendStack update
  console.log(`Allowing staging CloudFront origin host (${cfDomain}) in Lambda API...`);
  runCdk(
    ['deploy', 'ToolVinesBackendStack', '--require-approval', 'never', '--exclusively', ...profileArgs],
    {
      ...baseCdkEnv,
      TV_ALLOWED_AI_HOSTS: cfDomain,
    },
  );

  // 5. Sync static export to private S3 bucket with tailored cache headers and MIME types
  console.log(`Syncing static files from ${outDir} to s3://${bucketName}...`);

  // Pass A: long-lived immutable bundles (exclude *.wasm so Pass C sets application/wasm explicitly).
  // _next/static is content-hashed and is NOT synced with --delete: HTML cached at the edge (or an
  // open tab) from the previous deploy still requests the previous chunks. Old chunks are pruned
  // separately once they are older than STATIC_CHUNK_RETENTION_DAYS (see pruneOldStaticChunks).
  for (const dir of ['_next/static', 'libs', 'fonts', 'icons']) {
    const localDir = resolve(outDir, dir);
    if (!existsSync(localDir)) continue;
    runOrThrow('aws', [
      ...profileArgs,
      '--region',
      region,
      's3',
      'sync',
      localDir,
      `s3://${bucketName}/${dir}`,
      ...(dir === '_next/static' ? [] : ['--delete']),
      '--exclude',
      '*.wasm',
      '--cache-control',
      'public, max-age=31536000, immutable',
    ]);
  }

  // Pass B: HTML/JSON/robots/root assets (short client cache, 24h CDN edge cache)
  runOrThrow('aws', [
    ...profileArgs,
    '--region',
    region,
    's3',
    'sync',
    outDir,
    `s3://${bucketName}/`,
    '--delete',
    '--exclude',
    '_next/static/*',
    '--exclude',
    'libs/*',
    '--exclude',
    'fonts/*',
    '--exclude',
    'icons/*',
    '--exclude',
    'sitemaps/*',
    '--exclude',
    '*.xml',
    '--exclude',
    '*.webmanifest',
    '--cache-control',
    'public, max-age=0, s-maxage=86400, must-revalidate',
  ]);

  // Pass C: explicit MIME types for extensionless sitemaps, XML, WASM, and webmanifest
  const sitemapsDir = resolve(outDir, 'sitemaps');
  if (existsSync(sitemapsDir)) {
    runOrThrow('aws', [
      ...profileArgs,
      '--region',
      region,
      's3',
      'sync',
      sitemapsDir,
      `s3://${bucketName}/sitemaps`,
      '--delete',
      '--content-type',
      'application/xml; charset=utf-8',
      '--metadata-directive',
      'REPLACE',
      '--cache-control',
      'public, max-age=0, s-maxage=86400, must-revalidate',
    ]);
  }

  const typedMimeRules = [
    { glob: '*.wasm', contentType: 'application/wasm', cacheControl: 'public, max-age=31536000, immutable' },
    { glob: '*.xml', contentType: 'application/xml; charset=utf-8', cacheControl: 'public, max-age=0, s-maxage=86400, must-revalidate' },
    { glob: '*.webmanifest', contentType: 'application/manifest+json; charset=utf-8', cacheControl: 'public, max-age=0, s-maxage=86400, must-revalidate' },
  ];
  for (const rule of typedMimeRules) {
    runOrThrow('aws', [
      ...profileArgs,
      '--region',
      region,
      's3',
      'sync',
      outDir,
      `s3://${bucketName}/`,
      '--exclude',
      '*',
      '--include',
      rule.glob,
      '--content-type',
      rule.contentType,
      '--metadata-directive',
      'REPLACE',
      '--cache-control',
      rule.cacheControl,
    ]);
  }

  // 6. Report ACM cert & invalidate CloudFront edge cache (with retry on transient 503s)
  const invalidated = invalidateCloudFront(distId);

  // 7. Prune _next/static chunks that are unused by this build and older than the retention window
  pruneOldStaticChunks(bucketName, resolve(outDir, '_next/static'));

  const backendOutputs = getStackOutputs('ToolVinesBackendStack');
  console.log('\n=== ToolVines AWS Deployment Complete ===');
  console.log(`Account:            ${accountId}`);
  console.log(`CloudFront Staging: https://${cfDomain}`);
  console.log(`CloudFront Dist ID: ${distId} (invalidation=${invalidated ? 'created' : 'deferred'})`);
  console.log(`S3 Static Bucket:   ${bucketName}`);
  console.log(`DynamoDB Table:     ${backendOutputs.AiStateTableName}`);
  console.log(`Bedrock Guardrail:  ${backendOutputs.BedrockGuardrailId} (v${backendOutputs.BedrockGuardrailVersion})`);
  console.log(`Lambda FunctionURL: ${backendOutputs.ApiFunctionUrl}`);
  console.log(`ACM Cert (us-east-1): ${certInfo.certArn} (${certInfo.status})`);
  for (const opt of certInfo.options) {
    if (opt.ResourceRecord) {
      console.log(`  DNS CNAME [${opt.DomainName}]: ${opt.ResourceRecord.Name} -> ${opt.ResourceRecord.Value}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
