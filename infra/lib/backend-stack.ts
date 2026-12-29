import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import * as bedrock from 'aws-cdk-lib/aws-bedrock';
import * as budgets from 'aws-cdk-lib/aws-budgets';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as cloudwatchActions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as snsSubscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export interface ToolVinesBackendStackProps extends cdk.StackProps {
  originVerifySecret: string;
  /** Signs AI session cookies; separate from the origin-verify header secret. */
  aiSessionSecret: string;
  adminAnalyticsSecret?: string;
  /** Optional fallback providers when Bedrock fails; read from SSM by scripts/deploy-aws.mjs. */
  geminiApiKey?: string;
  groqApiKey?: string;
  allowedAiHosts?: string[];
  adsEnabled?: boolean;
  adsenseClientId?: string;
  /** Google's certified consent message is live in AdSense for European visitors. */
  googleCmpEnabled?: boolean;
  adsenseSlotBlog?: string;
  budgetAlertEmail?: string;
  dailyAiBudgetUsd?: number;
  dailyAwsAlertUsd?: number;
  monthlyBudgetUsd?: number;
  reservedConcurrentExecutions?: number;
}

export class ToolVinesBackendStack extends cdk.Stack {
  public readonly apiDomainName: string;
  public readonly apiFunctionUrl: string;
  public readonly tableName: string;
  public readonly guardrailId: string;
  public readonly guardrailVersion: string;

  constructor(scope: Construct, id: string, props: ToolVinesBackendStackProps) {
    super(scope, id, props);

    // 1. DynamoDB Table for AI daily quotas and 24h semantic/response cache
    const aiStateTable = new dynamodb.Table(this, 'AiStateTable', {
      tableName: 'tv-ai-state',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'expiresAt',
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    this.tableName = aiStateTable.tableName;

    // 2. Amazon Bedrock Guardrail + immutable Version
    const guardrail = new bedrock.CfnGuardrail(this, 'ToolVinesGuardrail', {
      name: 'tv-prod-guardrail',
      description: 'Content safety and prompt injection protection for ToolVines Bedrock AI tools.',
      blockedInputMessaging: 'Sorry, this request cannot be processed under ToolVines AI usage policies.',
      blockedOutputsMessaging: 'Sorry, this response could not be generated safely.',
      contentPolicyConfig: {
        filtersConfig: [
          { type: 'HATE', inputStrength: 'HIGH', outputStrength: 'HIGH' },
          { type: 'VIOLENCE', inputStrength: 'HIGH', outputStrength: 'HIGH' },
          { type: 'INSULTS', inputStrength: 'MEDIUM', outputStrength: 'MEDIUM' },
          { type: 'SEXUAL', inputStrength: 'HIGH', outputStrength: 'HIGH' },
          { type: 'MISCONDUCT', inputStrength: 'MEDIUM', outputStrength: 'MEDIUM' },
          { type: 'PROMPT_ATTACK', inputStrength: 'HIGH', outputStrength: 'NONE' },
        ],
      },
    });

    const guardrailVersion = new bedrock.CfnGuardrailVersion(this, 'ToolVinesGuardrailVersion', {
      guardrailIdentifier: guardrail.attrGuardrailId,
      description: 'Production guardrail v1',
    });

    this.guardrailId = guardrail.attrGuardrailId;
    this.guardrailVersion = guardrailVersion.attrVersion;

    // 3. Hono Streaming API Lambda (Node 22 ARM64, RESPONSE_STREAM)
    const allowedHosts = props.allowedAiHosts?.length
      ? props.allowedAiHosts.join(',')
      : '';

    const apiLogGroup = new logs.LogGroup(this, 'ApiLogGroup', {
      logGroupName: '/aws/lambda/tv-api',
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const dailyAiBudgetUsd =
      typeof props.dailyAiBudgetUsd === 'number' && props.dailyAiBudgetUsd > 0
        ? props.dailyAiBudgetUsd
        : 12.0;
    const dailyAwsAlertUsd =
      typeof props.dailyAwsAlertUsd === 'number' && props.dailyAwsAlertUsd > 0
        ? props.dailyAwsAlertUsd
        : 14.0;
    const monthlyBudgetUsd =
      typeof props.monthlyBudgetUsd === 'number' && props.monthlyBudgetUsd > 0
        ? props.monthlyBudgetUsd
        : Math.max(150, Math.round(dailyAiBudgetUsd * 30));

    // AWS-native feedback & error telemetry notifications (no third-party webhook required)
    const opsAlertsTopic = new sns.Topic(this, 'OpsAlertsTopic', {
      topicName: 'tv-ops-alerts',
      displayName: 'ToolVines Feedback & Ops Alerts',
    });
    if (props.budgetAlertEmail) {
      opsAlertsTopic.addSubscription(new snsSubscriptions.EmailSubscription(props.budgetAlertEmail));
    }

    const apiFn = new lambda.Function(this, 'ApiFunction', {
      functionName: 'tv-api',
      description: 'ToolVines Hono API with Amazon Bedrock SSE streaming & DynamoDB quotas',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.resolve(__dirname, '../../services/api/dist')),
      memorySize: 1024,
      timeout: cdk.Duration.seconds(60),
      ...(typeof props.reservedConcurrentExecutions === 'number' && props.reservedConcurrentExecutions > 0
        ? { reservedConcurrentExecutions: Math.round(props.reservedConcurrentExecutions) }
        : {}),
      logGroup: apiLogGroup,
      environment: {
        NODE_ENV: 'production',
        APP_ENV: 'production',
        TOOLVINES_ENV: 'production',
        BEDROCK_ENABLED: 'true',
        BEDROCK_REGION: this.region,
        BEDROCK_MODEL_MICRO: 'apac.amazon.nova-micro-v1:0',
        BEDROCK_MODEL_LITE: 'apac.amazon.nova-lite-v1:0',
        BEDROCK_MODEL_HAIKU: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
        BEDROCK_MODEL_PRO: 'apac.amazon.nova-pro-v1:0',
        DYNAMODB_AI_TABLE: aiStateTable.tableName,
        DYNAMODB_REGION: this.region,
        BEDROCK_GUARDRAIL_ID: guardrail.attrGuardrailId,
        BEDROCK_GUARDRAIL_VERSION: guardrailVersion.attrVersion,
        OPS_ALERTS_SNS_TOPIC_ARN: opsAlertsTopic.topicArn,
        OPS_ALERTS_SNS_REGION: this.region,
        ORIGIN_VERIFY_SECRET: props.originVerifySecret,
        AI_SESSION_SECRET: props.aiSessionSecret,
        ...(props.geminiApiKey ? { GEMINI_API_KEY: props.geminiApiKey } : {}),
        ...(props.groqApiKey ? { GROQ_API_KEY: props.groqApiKey } : {}),
        ...(props.adminAnalyticsSecret ? { ADMIN_ANALYTICS_SECRET: props.adminAnalyticsSecret } : {}),
        ...(props.adsEnabled ? { ADS_ENABLED: 'true' } : {}),
        ...(props.adsenseClientId ? { ADSENSE_CLIENT_ID: props.adsenseClientId } : {}),
        ...(props.googleCmpEnabled ? { NEXT_PUBLIC_GOOGLE_CMP_ENABLED: 'true' } : {}),
        ...(props.adsenseSlotBlog ? { ADSENSE_SLOT_BLOG: props.adsenseSlotBlog } : {}),
        AI_DAILY_LIMIT: '20',
        AI_DAILY_USER_LIMIT: '20',
        AI_BURST_LIMIT_PER_MIN: '5',
        AI_SUBNET_DAILY_LIMIT: '100',
        AI_GLOBAL_DAILY_USD_CAP: dailyAiBudgetUsd.toFixed(2),
        AI_GLOBAL_DAILY_REQ_CAP: '8000',
        ...(allowedHosts ? { ALLOWED_AI_HOSTS: allowedHosts } : {}),
      },
    });

    // Least-privilege IAM permissions
    aiStateTable.grantReadWriteData(apiFn);
    opsAlertsTopic.grantPublish(apiFn);

    apiFn.addToRolePolicy(
      new iam.PolicyStatement({
        sid: 'AllowBedrockApprovedTiersAndGuardrails',
        actions: [
          'bedrock:InvokeModel',
          'bedrock:InvokeModelWithResponseStream',
          'bedrock:ApplyGuardrail',
        ],
        resources: [
          `arn:aws:bedrock:*:${this.account}:inference-profile/*.amazon.nova-micro-*`,
          `arn:aws:bedrock:*:${this.account}:inference-profile/*.amazon.nova-lite-*`,
          `arn:aws:bedrock:*:${this.account}:inference-profile/*.amazon.nova-pro-*`,
          `arn:aws:bedrock:*:${this.account}:inference-profile/*.anthropic.claude-*haiku*`,
          'arn:aws:bedrock:*::foundation-model/amazon.nova-micro-*',
          'arn:aws:bedrock:*::foundation-model/amazon.nova-lite-*',
          'arn:aws:bedrock:*::foundation-model/amazon.nova-pro-*',
          'arn:aws:bedrock:*::foundation-model/anthropic.claude-*haiku*',
          guardrail.attrGuardrailArn,
        ],
      }),
    );

    const fnUrl = apiFn.addFunctionUrl({
      authType: lambda.FunctionUrlAuthType.NONE,
      invokeMode: lambda.InvokeMode.RESPONSE_STREAM,
    });

    this.apiFunctionUrl = fnUrl.url;
    this.apiDomainName = cdk.Fn.select(2, cdk.Fn.split('/', fnUrl.url));

    // 4. SSM Parameter configuration reference
    new ssm.StringParameter(this, 'DynamoTableParam', {
      parameterName: '/toolvines/prod/dynamodb-ai-table',
      stringValue: aiStateTable.tableName,
    });

    new ssm.StringParameter(this, 'GuardrailIdParam', {
      parameterName: '/toolvines/prod/bedrock-guardrail-id',
      stringValue: guardrail.attrGuardrailId,
    });

    new ssm.StringParameter(this, 'ApiUrlParam', {
      parameterName: '/toolvines/prod/api-function-url',
      stringValue: fnUrl.url,
    });

    new ssm.StringParameter(this, 'OpsAlertsTopicParam', {
      parameterName: '/toolvines/prod/ops-alerts-topic-arn',
      stringValue: opsAlertsTopic.topicArn,
    });

    // 5. Daily & Monthly Cost Budgets (track gross usage even when AWS Credits offset net invoice)
    // CloudFormation replaces a budget when its subscribers change, and the replacement cannot reuse
    // the old name. Whenever the alert email changes, change both budgetName values too.
    if (props.budgetAlertEmail) {
      const grossCostTypes: budgets.CfnBudget.CostTypesProperty = {
        includeCredit: false,
        includeDiscount: true,
        includeOtherSubscription: true,
        includeRecurring: true,
        includeRefund: false,
        includeSubscription: true,
        includeSupport: true,
        includeTax: true,
        includeUpfront: true,
        useAmortized: false,
        useBlended: false,
      };

      new budgets.CfnBudget(this, 'DailyAiCostBudget', {
        budget: {
          budgetName: 'toolvines-daily-aws-cost',
          budgetType: 'COST',
          timeUnit: 'DAILY',
          budgetLimit: { amount: dailyAwsAlertUsd, unit: 'USD' },
          costTypes: grossCostTypes,
        },
        notificationsWithSubscribers: [
          {
            notification: {
              notificationType: 'ACTUAL',
              comparisonOperator: 'GREATER_THAN',
              threshold: 80,
              thresholdType: 'PERCENTAGE',
            },
            subscribers: [{ subscriptionType: 'EMAIL', address: props.budgetAlertEmail }],
          },
          {
            notification: {
              notificationType: 'ACTUAL',
              comparisonOperator: 'GREATER_THAN',
              threshold: 100,
              thresholdType: 'PERCENTAGE',
            },
            subscribers: [{ subscriptionType: 'EMAIL', address: props.budgetAlertEmail }],
          },
        ],
      });

      new budgets.CfnBudget(this, 'MonthlyBudget', {
        budget: {
          budgetName: 'toolvines-monthly-aws-cost',
          budgetType: 'COST',
          timeUnit: 'MONTHLY',
          budgetLimit: { amount: monthlyBudgetUsd, unit: 'USD' },
          costTypes: grossCostTypes,
        },
        notificationsWithSubscribers: [
          {
            notification: {
              notificationType: 'ACTUAL',
              comparisonOperator: 'GREATER_THAN',
              threshold: 80,
              thresholdType: 'PERCENTAGE',
            },
            subscribers: [{ subscriptionType: 'EMAIL', address: props.budgetAlertEmail }],
          },
          {
            notification: {
              notificationType: 'FORECASTED',
              comparisonOperator: 'GREATER_THAN',
              threshold: 100,
              thresholdType: 'PERCENTAGE',
            },
            subscribers: [{ subscriptionType: 'EMAIL', address: props.budgetAlertEmail }],
          },
        ],
      });
    }

    // 6. Operational CloudWatch Alarms -> SNS tv-ops-alerts
    const snsAlarmAction = new cloudwatchActions.SnsAction(opsAlertsTopic);

    const apiErrorsAlarm = new cloudwatch.Alarm(this, 'ApiErrorsAlarm', {
      alarmName: 'tv-api-errors-high',
      alarmDescription: 'Lambda tv-api recorded more than 5 errors in 5 minutes.',
      metric: apiFn.metricErrors({ period: cdk.Duration.minutes(5), statistic: 'Sum' }),
      threshold: 5,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    apiErrorsAlarm.addAlarmAction(snsAlarmAction);

    const apiThrottlesAlarm = new cloudwatch.Alarm(this, 'ApiThrottlesAlarm', {
      alarmName: 'tv-api-throttles',
      alarmDescription: 'Lambda tv-api experienced concurrency throttling.',
      metric: apiFn.metricThrottles({ period: cdk.Duration.minutes(5), statistic: 'Sum' }),
      threshold: 0,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    apiThrottlesAlarm.addAlarmAction(snsAlarmAction);

    const apiDurationAlarm = new cloudwatch.Alarm(this, 'ApiDurationP95Alarm', {
      alarmName: 'tv-api-duration-p95-high',
      alarmDescription: 'Lambda tv-api p95 duration exceeded 15s for 10 consecutive minutes.',
      metric: apiFn.metricDuration({ period: cdk.Duration.minutes(5), statistic: 'p95' }),
      threshold: 15000,
      evaluationPeriods: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    apiDurationAlarm.addAlarmAction(snsAlarmAction);

    const dynamoThrottleMetric = new cloudwatch.MathExpression({
      expression: 'r + w',
      label: 'DynamoDB Read+Write Throttle Events',
      period: cdk.Duration.minutes(5),
      usingMetrics: {
        r: aiStateTable.metric('ReadThrottleEvents', {
          period: cdk.Duration.minutes(5),
          statistic: 'Sum',
        }),
        w: aiStateTable.metric('WriteThrottleEvents', {
          period: cdk.Duration.minutes(5),
          statistic: 'Sum',
        }),
      },
    });
    const dynamoThrottleAlarm = new cloudwatch.Alarm(this, 'DynamoThrottleAlarm', {
      alarmName: 'tv-ai-state-throttles',
      alarmDescription: 'DynamoDB tv-ai-state reported read or write throttle events.',
      metric: dynamoThrottleMetric,
      threshold: 0,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    dynamoThrottleAlarm.addAlarmAction(snsAlarmAction);

    new cdk.CfnOutput(this, 'AiStateTableName', { value: aiStateTable.tableName });
    new cdk.CfnOutput(this, 'BedrockGuardrailId', { value: guardrail.attrGuardrailId });
    new cdk.CfnOutput(this, 'BedrockGuardrailVersion', { value: guardrailVersion.attrVersion });
    new cdk.CfnOutput(this, 'ApiFunctionUrl', { value: fnUrl.url });
    new cdk.CfnOutput(this, 'OpsAlertsTopicArn', { value: opsAlertsTopic.topicArn });
    new cdk.CfnOutput(this, 'DailyAiUsdCap', { value: dailyAiBudgetUsd.toFixed(2) });
  }
}
