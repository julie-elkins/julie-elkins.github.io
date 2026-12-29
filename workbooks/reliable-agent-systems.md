# Building Reliable Agent Systems & Infrastructure

Use synthetic metadata only. Do not add prompts, tool arguments, model output,
credentials, private paths, unpublished exam content, or personal information.

## 1. Read the system

System path: local synthetic harness → IAM-signed API request → API Gateway → Lambda
evaluator → DynamoDB audit record → CloudWatch execution record.

Control plane: the service that decides whether evidence remains valid. It is not the
runtime that executes an agent or calls a model.

Required boundary: identifiers, statuses, digests, timestamps, and bounded usage metadata
only.

## 2. Pass the local gate

- [ ] Repository tests pass
- [ ] Boundary and dependency checks pass
- [ ] SAM template validates and builds
- [ ] Synthetic hosted-control-plane smoke test passes

## 3. Review the change set

Expected resources:

- IAM-authenticated API Gateway REST API
- Lambda evaluator
- Encrypted DynamoDB audit table
- Service-managed execution log

Reject the change if it introduces a public unauthenticated route, provider credentials,
model calls, raw content storage, EC2, GPUs, EKS, a NAT Gateway, or an unexpected
permission.

Observation:

## 4. Run the evidence path

- [ ] Current revisions return `reauthorized`
- [ ] Changed revisions return `reauthorization_required`
- [ ] Unsigned requests are rejected
- [ ] Audit records contain metadata only
- [ ] TTL, encryption, and recovery settings are verified from AWS
- [ ] Logs contain no raw request or response content

## 5. Break and recover

Failure case:

Observed state and decision:

What this infrastructure evidence does not prove:

## 6. Explain the work

What did you build?

What could go wrong?

How did you detect and contain it?

What remains unproven?
