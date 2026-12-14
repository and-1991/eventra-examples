# Eventra + AWS Lambda

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "In the docs"; this example runs it.

Two handlers in `src/handler.ts`: an API Gateway HTTP API handler and an SQS handler, plus `template.yaml` for AWS SAM (esbuild build, `nodejs22.x`). The tracker is made once per execution environment, outside the handlers.

## Run

```bash
cd examples/runtimes/aws-lambda
pnpm test                    # runs both handlers locally with sample events (src/invoke-local.ts)
sam build && sam deploy --guided   # real deploy, EventraApiKey as a parameter
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `lambda_export_clicked` | HTTP handler, route `POST /export` |
| `lambda_http_request` | HTTP handler, every request, user from the JWT `sub` claim |
| `lambda_sqs_message` | SQS handler, one per message |

## Notes

The SDK detects Lambda by `AWS_LAMBDA_FUNCTION_NAME` and starts a send on every `track()`, with retry. Each handler still awaits `tracker.flush()` before it returns: Lambda freezes the environment as soon as the handler resolves, and nothing else waits for that send. The local run sets `AWS_LAMBDA_FUNCTION_NAME` so the same code path is used.

## Eventra CLI

```bash
cd examples/runtimes/aws-lambda
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
