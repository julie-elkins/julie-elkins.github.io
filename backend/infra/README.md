# AWS serverless deployment skeleton

This directory contains infrastructure code for the private trial. It is not
a deployment instruction by itself and it does not authorize live model calls;
the authorization is granted only by the reviewed CloudFormation change set.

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
- an API Gateway HTTP API with exact-origin CORS;
- a Cognito user pool with software-token MFA for named reviewers;
- metadata-only log groups with 14-day retention;
- disabled-by-default alarms and optional budget/email parameters.

The API routes require a Cognito JWT. There is no unauthenticated route.
That is private by authentication, not a network-private API; a later phase may
add a VPN if the reviewer group requires network-level isolation.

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
- The template requires a packaged Lambda artifact in S3 at deployment time.
  The package includes the AWS SDK clients needed for the optional Bedrock and
  durable-budget paths, but the default parameters keep both paths disabled.

The artifact preserves the repository-root layout because the backend imports
the public-safe training-coach records from `agent/`. A root-level
`lambda.mjs` entry shim forwards to the existing implementation under
`backend/src/`; the Lambda handler is therefore `lambda.handler`. Keeping the
application modules in their existing directory makes the package layout
explicit without changing their relative imports.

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

## Validation

Use a CloudFormation change set and pre-deployment validation before creating
anything. Do not deploy the template until the exact model, reviewer
authentication flow, alarm recipient, budget recipient, and live-trial
decision are recorded in the human checkpoint.
