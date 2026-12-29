import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export interface ToolVinesEdgeStackProps extends cdk.StackProps {
  apiDomainName: string;
  originVerifySecret: string;
  acmCertificateArn?: string;
  customDomains?: string[];
  wafWebAclArn?: string;
}

export class ToolVinesEdgeStack extends cdk.Stack {
  public readonly bucketName: string;
  public readonly distributionId: string;
  public readonly distributionDomainName: string;

  constructor(scope: Construct, id: string, props: ToolVinesEdgeStackProps) {
    super(scope, id, props);

    // 1. Private S3 Static Site Bucket (accessed solely via CloudFront OAC)
    const siteBucket = new s3.Bucket(this, 'StaticSiteBucket', {
      bucketName: `tv-static-${this.account}-${this.region}`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: true,
      enforceSSL: true,
      lifecycleRules: [
        {
          id: 'CleanupOldVersionsAndMultipart',
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(3),
          noncurrentVersionExpiration: cdk.Duration.days(30),
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    this.bucketName = siteBucket.bucketName;

    // 2. CloudFront KeyValueStore seeded with 301/308 redirects & subdomain maps
    const kvsSeedPath = path.resolve(__dirname, '../generated/kvs-seed.json');
    const kvsSeedExists = fs.existsSync(kvsSeedPath);
    const kvsSeedSource = kvsSeedExists
      ? cloudfront.ImportSource.fromAsset(kvsSeedPath)
      : undefined;
    // A KeyValueStore's import source can only be set when it is created, so any change
    // to the redirect map means a new store. CloudFormation cannot replace a named
    // resource under the same name, so the name carries a hash of the seed: a changed
    // map creates a new store, repoints the viewer-request function and removes the old one.
    const kvsSeedHash = kvsSeedExists
      ? crypto.createHash('sha256').update(fs.readFileSync(kvsSeedPath)).digest('hex').slice(0, 12)
      : 'empty';

    const edgeKvs = new cloudfront.KeyValueStore(this, 'EdgeRouterKvs', {
      keyValueStoreName: `tv-edge-router-${kvsSeedHash}`,
      comment: 'Subdomain rewrites and 301 redirects for ToolVines',
      ...(kvsSeedSource ? { source: kvsSeedSource } : {}),
    });

    // 3. CloudFront Functions (JS 2.0)
    const viewerRequestFn = new cloudfront.Function(this, 'ViewerRequestFn', {
      functionName: 'tv-viewer-request',
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      keyValueStore: edgeKvs,
      code: cloudfront.FunctionCode.fromFile({
        filePath: path.resolve(__dirname, '../edge/viewer-request.js'),
      }),
    });

    const viewerResponseFn = new cloudfront.Function(this, 'ViewerResponseFn', {
      functionName: 'tv-viewer-response',
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromFile({
        filePath: path.resolve(__dirname, '../edge/viewer-response.js'),
      }),
    });

    const blogViewerRequestFn = new cloudfront.Function(this, 'BlogViewerRequestFn', {
      functionName: 'tv-blog-viewer-request',
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromFile({
        filePath: path.resolve(__dirname, '../edge/blog-viewer-request.js'),
      }),
    });

    // 4. Content-Security-Policy Response Headers Policies (shared CSP helper)
    const buildSecurityHeaders = (policyId: string, policySuffix: string, frameAncestors: string, allowAds: boolean) =>
      new cloudfront.ResponseHeadersPolicy(this, policyId, {
        responseHeadersPolicyName: `tv-${policySuffix}-headers-${this.account}`,
        comment: `CSP and CORS headers (${frameAncestors}) for ToolVines static edge delivery`,
        corsBehavior: {
          accessControlAllowCredentials: false,
          accessControlAllowHeaders: ['*'],
          accessControlAllowMethods: ['GET', 'HEAD', 'OPTIONS'],
          accessControlAllowOrigins: ['*'],
          accessControlMaxAge: cdk.Duration.days(1),
          originOverride: false,
        },
        securityHeadersBehavior: {
          contentSecurityPolicy: {
            contentSecurityPolicy: [
              "default-src 'self'",
              "media-src 'self' blob: https:",
              `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://*.clarity.ms https://cdn.jsdelivr.net${allowAds ? ' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://partner.googleadservices.com https://www.googletagservices.com https://adservice.google.com https://www.google.com https://fundingchoicesmessages.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google' : ''}`,
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              "worker-src 'self' blob:",
              "frame-src 'self' blob: https:",
              `connect-src 'self' http://localhost:* https://toolvines.com https://*.toolvines.com wss://*.toolvines.com https://*.cloudfront.net https://open.er-api.com https://api.frankfurter.dev https://api.frankfurter.app https://www.google-analytics.com https://region1.analytics.google.com https://cdn.jsdelivr.net https://date.nager.at https://openholidaysapi.org https://raw.githubusercontent.com https://*.clarity.ms https://c.bing.com https://api.openai.com https://fdo.rocketlaunch.live https://ll.thespacedevs.com https://api.wheretheiss.at https://tle.ivanstanojevic.me https://freeipapi.com https://ipwho.is https://ipapi.co https://dns.google https://cloudflare-dns.com https://images.unsplash.com${allowAds ? ' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://googleads.g.doubleclick.net https://adservice.google.com https://fundingchoicesmessages.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google' : ''}`,
              `frame-ancestors ${frameAncestors}`,
            ].join('; '),
            override: true,
          },
          contentTypeOptions: { override: true },
          referrerPolicy: {
            referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
            override: true,
          },
          strictTransportSecurity: {
            accessControlMaxAge: cdk.Duration.seconds(63072000),
            includeSubdomains: true,
            preload: true,
            override: true,
          },
          ...(frameAncestors === "'self'"
            ? { frameOptions: { frameOption: cloudfront.HeadersFrameOption.SAMEORIGIN, override: true } }
            : {}),
        },
      });

    const htmlSecurityHeaders = buildSecurityHeaders('HtmlSecurityHeaders', 'security', "'self'", true);
    const embedSecurityHeaders = buildSecurityHeaders('EmbedSecurityHeaders', 'embed', '*', false);

    // 5. Origins
    // LIST lets S3 answer 404 (not 403) for a missing page, so only 404 needs the custom error page
    // and /api/* JSON 403 responses reach the browser unchanged (CloudFront error pages are
    // distribution-wide and cannot be limited to the S3 behaviors).
    const s3Origin = origins.S3BucketOrigin.withOriginAccessControl(siteBucket, {
      originAccessLevels: [cloudfront.AccessLevel.READ, cloudfront.AccessLevel.LIST],
    });
    const apiOrigin = new origins.HttpOrigin(props.apiDomainName, {
      protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
      readTimeout: cdk.Duration.seconds(60),
      customHeaders: {
        'x-tv-origin-secret': props.originVerifySecret,
      },
    });

    // /api/* origin request policy. The managed ALL_VIEWER_EXCEPT_HOST_HEADER policy forwards
    // client-controlled IP headers (x-real-ip, cf-connecting-ip, even a forged
    // cloudfront-viewer-address) and never adds the real CloudFront-Viewer-Address, so per-IP AI
    // limits could be bypassed. This allow list forwards only what the API reads; CloudFront itself
    // sets CloudFront-Viewer-Address/-Country, overwriting anything the viewer sent.
    // Max 10 headers per policy (CloudFront quota). Authorization cannot be listed here; it is
    // forwarded through apiCachePolicy below.
    const apiOriginRequestPolicy = new cloudfront.OriginRequestPolicy(this, 'ApiOriginRequestPolicy', {
      originRequestPolicyName: `${cdk.Stack.of(this).stackName}-api-origin`,
      comment: 'ToolVines /api/*: trusted viewer IP and only the headers the API reads',
      headerBehavior: cloudfront.OriginRequestHeaderBehavior.allowList(
        'CloudFront-Viewer-Address',
        'CloudFront-Viewer-Country',
        'origin',
        'referer',
        'sec-fetch-site',
        'content-type',
        'accept',
        'user-agent',
        'x-tv-viewer-host',
      ),
      // Cookies and query strings reach the API through apiCachePolicy's cache key.
      cookieBehavior: cloudfront.OriginRequestCookieBehavior.none(),
      queryStringBehavior: cloudfront.OriginRequestQueryStringBehavior.none(),
    });

    // /api/* cache policy: nothing is cached unless the API itself sends s-maxage (capped at 1s).
    // A cache policy (not CACHING_DISABLED) is needed only so the Authorization header reaches the
    // admin API; CloudFront refuses Authorization in an origin request policy. Cookies and query
    // strings are part of the key so a 1s cached answer can never be served to another session.
    const apiCachePolicy = new cloudfront.CachePolicy(this, 'ApiPassThroughCachePolicy', {
      cachePolicyName: `${cdk.Stack.of(this).stackName}-api-passthrough`,
      comment: 'ToolVines /api/*: no caching by default, forwards Authorization',
      defaultTtl: cdk.Duration.seconds(0),
      minTtl: cdk.Duration.seconds(0),
      maxTtl: cdk.Duration.seconds(1),
      headerBehavior: cloudfront.CacheHeaderBehavior.allowList('Authorization'),
      cookieBehavior: cloudfront.CacheCookieBehavior.all(),
      queryStringBehavior: cloudfront.CacheQueryStringBehavior.all(),
      enableAcceptEncodingGzip: false,
      enableAcceptEncodingBrotli: false,
    });

    // Optional validated ACM certificate (us-east-1) + custom domains
    const certificate = props.acmCertificateArn
      ? acm.Certificate.fromCertificateArn(this, 'ToolVinesCert', props.acmCertificateArn)
      : undefined;

    // Short edge cache policies for live SSR blog pages & dynamic sitemap
    const blogShortCachePolicy = new cloudfront.CachePolicy(this, 'BlogShortEdgeCachePolicy', {
      cachePolicyName: `tv-blog-short-cache-${this.account}`,
      comment: '30s edge cache for live Lambda SSR blog pages keyed by viewer host',
      minTtl: cdk.Duration.seconds(0),
      defaultTtl: cdk.Duration.seconds(30),
      maxTtl: cdk.Duration.seconds(60),
      headerBehavior: cloudfront.CacheHeaderBehavior.allowList('x-tv-viewer-host'),
      cookieBehavior: cloudfront.CacheCookieBehavior.none(),
      queryStringBehavior: cloudfront.CacheQueryStringBehavior.none(),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
    });

    const blogSitemapCachePolicy = new cloudfront.CachePolicy(this, 'BlogSitemapCachePolicy', {
      cachePolicyName: `tv-blog-sitemap-cache-${this.account}`,
      comment: '5m edge cache for dynamic XML blog sitemap',
      minTtl: cdk.Duration.seconds(0),
      defaultTtl: cdk.Duration.seconds(300),
      maxTtl: cdk.Duration.seconds(300),
      headerBehavior: cloudfront.CacheHeaderBehavior.none(),
      cookieBehavior: cloudfront.CacheCookieBehavior.none(),
      queryStringBehavior: cloudfront.CacheQueryStringBehavior.none(),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
    });

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: 'ToolVines Edge Distribution (S3 Static + Lambda Streaming API)',
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
      ...(props.wafWebAclArn ? { webAclId: props.wafWebAclArn } : {}),
      ...(certificate && props.customDomains?.length
        ? {
            certificate,
            domainNames: props.customDomains,
          }
        : {}),
      defaultBehavior: {
        origin: s3Origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: htmlSecurityHeaders,
        compress: true,
        functionAssociations: [
          {
            function: viewerRequestFn,
            eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
          },
          {
            function: viewerResponseFn,
            eventType: cloudfront.FunctionEventType.VIEWER_RESPONSE,
          },
        ],
      },
      additionalBehaviors: {
        '/api/*': {
          origin: apiOrigin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: apiCachePolicy,
          originRequestPolicy: apiOriginRequestPolicy,
          compress: false,
        },
        // Keep Next.js 16 static RSC .txt payloads on S3 while SSR document requests hit Lambda
        '/blog/*.txt': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          compress: true,
        },
        '/blog': {
          origin: apiOrigin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
          cachePolicy: blogShortCachePolicy,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          responseHeadersPolicy: htmlSecurityHeaders,
          compress: true,
          functionAssociations: [
            {
              function: blogViewerRequestFn,
              eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
            },
            {
              function: viewerResponseFn,
              eventType: cloudfront.FunctionEventType.VIEWER_RESPONSE,
            },
          ],
        },
        '/blog/*': {
          origin: apiOrigin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
          cachePolicy: blogShortCachePolicy,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          responseHeadersPolicy: htmlSecurityHeaders,
          compress: true,
          functionAssociations: [
            {
              function: blogViewerRequestFn,
              eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
            },
            {
              function: viewerResponseFn,
              eventType: cloudfront.FunctionEventType.VIEWER_RESPONSE,
            },
          ],
        },
        '/sitemaps/blog': {
          origin: apiOrigin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: blogSitemapCachePolicy,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          compress: true,
        },
        '/embed/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          responseHeadersPolicy: embedSecurityHeaders,
          compress: true,
          functionAssociations: [
            {
              function: viewerRequestFn,
              eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
            },
            {
              function: viewerResponseFn,
              eventType: cloudfront.FunctionEventType.VIEWER_RESPONSE,
            },
          ],
        },
        '/_next/static/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          compress: true,
        },
        '/libs/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          compress: true,
        },
        '/fonts/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          compress: true,
        },
        '/icons/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          compress: true,
        },
      },
      // Only 404: a 403 from S3 no longer means "missing page" (see s3Origin), and mapping 403 would
      // turn the API's JSON "forbidden" answers into an HTML page.
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 404,
          responsePagePath: '/404.html',
          ttl: cdk.Duration.minutes(5),
        },
      ],
    });

    this.distributionId = distribution.distributionId;
    this.distributionDomainName = distribution.distributionDomainName;

    new cdk.CfnOutput(this, 'StaticBucketName', { value: siteBucket.bucketName });
    new cdk.CfnOutput(this, 'CloudFrontDistributionId', { value: distribution.distributionId });
    new cdk.CfnOutput(this, 'CloudFrontDomainName', { value: distribution.distributionDomainName });
    new cdk.CfnOutput(this, 'EdgeKeyValueStoreArn', { value: edgeKvs.keyValueStoreArn });
  }
}
