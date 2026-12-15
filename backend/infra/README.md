# AWS serverless deployment skeleton

This directory contains infrastructure code for the private reviewer and
optional public learner route. It is not a deployment instruction by itself
and it does not authorize live model calls or public access; those decisions
are granted only by the reviewed CloudFormation change set.

`artifacts.yaml` is a separate, encrypted, versioned bucket stack used only
to hold the packaged Lambda artifact. It is intentionally separate from the
runtime stack so the runtime can be reviewed and replaced without coupling it
to the build artifact's lifecycle.

## What the template creates

The CloudFormation template describes:

- a dedicated VPC with two private subnets and no NAT gateway;
- a Bedrock runtime interface endpoint;
- a conditional DynamoDB gateway endpoint for the metadata-only budget ledger;
- a Lambda function running the offline coach by default, with a separately
  gated Bedrock path;
- an API Gateway HTTP API with exact-origin CORS and a conditional public
  learner route;
- a Cognito user pool with software-token MFA for named reviewers;
- metadata-only log groups with KMS encryption and 30-day retention;
- a separate us-east-1 edge stack with CloudFront and an AWS WAF boundary
  that blocks by default, allows only the bounded public learner path, and
  applies a per-IP rate rule to that path; the edge stack also sends a
  deployment-time origin-verification secret in an application-owned header
  that the Lambda boundary checks;
- CloudWatch Embedded Metric Format (EMF) alarms for provider errors,
  response-contract validation failures, budget blocks, browser fallback,
  high live latency, and failed live-evaluation cases;
- an optional metadata-only browser fallback telemetry route; and
- optional budget/email parameters.

The private reviewer routes require a Cognito JWT. The public learner route is
absent unless `PublicLearnerEnabled=true`; when enabled, it has no reviewer
authentication and is bounded by API Gateway throttling, Lambda source-address
limits, and a separate durable budget key prefix. That is public by
authentication, not a network-private API.

## Deliberate safety boundaries

- The Lambda environment defaults to `COACH_BACKEND_MODE=offline`.
- `COACH_LIVE_TRIAL_AUTHORIZED` defaults to `false`.
- The execution role has log permissions only until the live change set adds
  the exact Bedrock invocation policy.
- The Lambda security group permits HTTPS only to the Bedrock endpoint and
  the regional DynamoDB service prefix list, plus DNS queries only to the VPC
  resolver at `10.42.0.2`.
- The budget ledger uses a DynamoDB gateway endpoint on the private route table,
  so reservation metadata stays on the AWS network without requiring a NAT
  gateway or public egress.
- The Bedrock endpoint policy permits only the Lambda role to invoke the
  selected inference-profile and destination foundation-model ARNs.
- No Bedrock model-invocation permission is granted by the default
  configuration.
- The direct Lambda network diagnostic is disabled by default and never sends a
  model request. When temporarily enabled, it checks only DNS resolution and
  the private TLS handshake, then reports metadata-only results.
- No provider key, access token, email address, or user is stored in the
  repository.
- The public learner route accepts only a bounded question and cannot invoke
  tools, upload files, fetch arbitrary URLs, or take external actions.
- The public learner route requires the CloudFront origin-verification header
  in live mode, so the regional API hostname cannot bypass the edge boundary.
- The public fallback telemetry route accepts only the fixed
  `client_fallback` event and cannot receive question, answer, source,
  identity, or credential fields.
- The template requires a packaged Lambda artifact in S3 at deployment time.
  The package includes the AWS SDK clients needed for the optional Bedrock and
  durable-budget paths, but the default parameters keep both paths disabled.

The artifact preserves the repository-root layout because the backend imports
the public-safe training-coach records from `agent/`. A root-level
`lambda.mjs` entry shim forwards to the existing implementation under
`backend/src/`; the Lambda handler is therefore `lambda.handler`. Keeping the
application modules in their existing directory makes the package layout
explicit without changing their relative imports.

The regional runtime stack and edge stack are intentionally separate:

- [`template.yaml`](template.yaml) is deployed in the API and Bedrock region.
  It owns the API Gateway HTTP API, Lambda, VPC, budget ledger, alarms, and
  KMS-encrypted log groups.
- [`edge-template.yaml`](edge-template.yaml) is deployed in `us-east-1`, as
  required for a CloudFront-scope WAF web ACL. It owns the CloudFront
  distribution and the default-deny WAF boundary for the public learner path.
  CloudFront uses AWS-managed policies for disabled caching and API Gateway
  origin forwarding, so learner requests and model responses are not cached.

The edge stack is an additional boundary, not a replacement for the existing
API Gateway throttle, Lambda source-address limiter, input limits, budget
ledger, and kill switch. Keep all of those controls enabled.

Build the artifact with:

```text
bash backend/infra/package-lambda.sh /tmp/ai-training-coach.zip
```

The package includes a root `package.json` that marks the `.js` source records
as ES modules and pins the direct AWS SDK client versions. It contains no
credentials and no unpublished material.

The live-trial parameters are deliberately separate from artifact packaging:

- `BackendMode=offline` and `ModelProvider=none` remain the defaults.
- `LiveTrialAuthorized=false` keeps provider calls disabled.
- `BudgetLedgerTableName` must name a durable DynamoDB reservation ledger before
  a Bedrock trial can pass preflight.
- `MonthlyBudgetCents=1000` and `RequestReserveCents=50` implement the first
  pilot's $10 reservation ceiling and conservative 20-request allowance.
- `PublicLearnerEnabled=true` creates the public route only when the owner has
  chosen to expose it.
- `PublicMonthlyBudgetCents=4000` leaves a $10 headroom below the recommended
  $50 account-level AWS budget. Public reservations use the same DynamoDB
  table with a `public-YYYY-MM` key prefix.
- `PublicRequestsPerMinute=2` and `PublicMaxRateLimitKeys=5000` bound the
  Lambda-side public source-address limiter; API Gateway also applies a
  `0.2` requests-per-second route throttle with a burst of `2`.
- `ApprovedSourceProviders=AWS,Anthropic,OpenAI,Stripe` allows the live prompt
  context to use only the reviewed source records for those four providers.
  This is an evidence allowlist, not permission to call those providers.
- `DynamoDbPrefixListId` must be the AWS-managed DynamoDB prefix-list ID for
  the deployment region when the durable budget ledger is enabled. This keeps
  the ledger route private without allowing general HTTPS egress.
- `BedrockModelId` must be the exact owner-selected model or inference-profile
  ID before a live change set is considered.
- `BedrockAuthorizedResourceArns` must list the inference-profile ARN and all
  destination foundation-model ARNs returned by the profile lookup.
- `NetworkDiagnosticEnabled=true` is a temporary diagnostic switch for a
  direct owner-controlled Lambda invocation. It does not grant Bedrock
  permission or enable live mode.

The Lambda emits metadata-only CloudWatch Embedded Metric Format (EMF)
records. The custom metric namespace is `JulieElkins/AITrainingCoach`; the
service dimension is fixed to `AITrainingCoach`. The metrics show operational
state without making question, answer, or source-body text queryable:

- request, live-request, and provider-call counts;
- provider-error and response-contract validation-failure counts;
- budget-block and rate-limit rejection counts;
- browser fallback count;
- request and live-request latency; and
- synthetic live-evaluation run, case, pass, failure, provider-error, and
  latency counts.

Alarm resources exist even when no email destination is configured. An alarm
with no destination is still useful for owner inspection, but delivery is not
established until an owner supplies `AlarmEmail` and observes a test alarm.

## Validation

Use a CloudFormation change set and pre-deployment validation before creating
anything. Do not deploy the template until the exact model, reviewer
authentication flow, alarm recipient, budget recipient, and live-trial
decision are recorded in the human checkpoint.

For the edge stack, pass the regional API Gateway hostname without `https://`
or a path, for example `uf7wvi7u2m.execute-api.us-east-2.amazonaws.com`. After
the edge distribution is deployed, update the static learner page to use the
`PublicLearnerEndpoint` output from the edge stack. Do not put credentials or
private reviewer routes behind the public learner page.
