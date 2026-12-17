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
    const kvsSeedSource = fs.existsSync(kvsSeedPath)
      ? cloudfront.ImportSource.fromAsset(kvsSeedPath)
      : undefined;

    const edgeKvs = new cloudfront.KeyValueStore(this, 'EdgeRouterKvs', {
      keyValueStoreName: `tv-edge-router-kvs-${this.account}`,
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

    // 4. Content-Security-Policy Response Headers Policies (shared CSP helper)
    const buildSecurityHeaders = (policyId: string, policySuffix: string, frameAncestors: string) =>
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
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://*.clarity.ms https://cdn.jsdelivr.net",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              "worker-src 'self' blob:",
              "connect-src 'self' http://localhost:* https://toolvines.com https://*.toolvines.com wss://*.toolvines.com https://*.cloudfront.net https://open.er-api.com https://api.frankfurter.app https://www.google-analytics.com https://region1.analytics.google.com https://cdn.jsdelivr.net https://date.nager.at https://openholidaysapi.org https://restcountries.com https://api.restcountries.com https://raw.githubusercontent.com https://*.clarity.ms https://c.bing.com https://api.openai.com https://api.groq.com https://generativelanguage.googleapis.com https://fdo.rocketlaunch.live https://ll.thespacedevs.com https://api.wheretheiss.at https://freeipapi.com https://ipwho.is https://ipapi.co https://dns.google https://cloudflare-dns.com https://images.unsplash.com",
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

    const htmlSecurityHeaders = buildSecurityHeaders('HtmlSecurityHeaders', 'security', "'self'");
    const embedSecurityHeaders = buildSecurityHeaders('EmbedSecurityHeaders', 'embed', '*');

    // 5. Origins
    const s3Origin = origins.S3BucketOrigin.withOriginAccessControl(siteBucket);
    const apiOrigin = new origins.HttpOrigin(props.apiDomainName, {
      protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
      readTimeout: cdk.Duration.seconds(60),
      customHeaders: {
        'x-tv-origin-secret': props.originVerifySecret,
      },
    });

    // Optional validated ACM certificate (us-east-1) + custom domains
    const certificate = props.acmCertificateArn
      ? acm.Certificate.fromCertificateArn(this, 'ToolVinesCert', props.acmCertificateArn)
      : undefined;

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: 'ToolVines Edge Distribution (S3 Static + Lambda Streaming API)',
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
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
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          compress: false,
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
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 404,
          responsePagePath: '/404.html',
          ttl: cdk.Duration.minutes(5),
        },
        {
          httpStatus: 403,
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
