# Eventra + CI pipelines

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and the branch checks of `scripts/test-branches.sh`.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "In the docs" (GitHub Actions, GitLab CI, Bitbucket Pipelines, CircleCI, Buildkite); this example runs it.

A small app (`src/app.ts`) and a ready pipeline for each CI system the page lists. Each one runs `eventra check` (exit 1 when the code and `eventra.json` disagree) and, on `main`, `eventra send`.

| CI | File (copy it to your repository root) | Branch variable `send` reads |
|---|---|---|
| GitHub Actions | `pipelines/github/workflows/eventra.yml` → `.github/workflows/eventra.yml` | `GITHUB_REF_NAME` |
| GitLab CI | `pipelines/.gitlab-ci.yml` | `CI_COMMIT_REF_NAME` |
| Bitbucket Pipelines | `pipelines/bitbucket-pipelines.yml` | `BITBUCKET_BRANCH` |
| CircleCI | `pipelines/.circleci/config.yml` | `CIRCLE_BRANCH` |
| Buildkite | `pipelines/.buildkite/pipeline.yml` | `BUILDKITE_BRANCH` |

`EVENTRA_API_KEY` in CI must be a key with CLI access; an SDK key is refused with 403.

## Run

```bash
cd examples/tooling/ci
pnpm test                    # scripts/test-branches.sh
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `ci_checkout_started` | `onCheckout()` |
| `ci_export_clicked` | `onExport()` |

## Notes

`scripts/test-branches.sh` checks the claims without a CI account. It runs `eventra check` on this folder (passes) and on a copy with one event added in code but not in `eventra.json` (exits 1). Then it runs `eventra send` five times, each time with only one CI system's branch variable set, against its own listener on :4591 (`EVENTRA_ENDPOINT` from the environment, so no `--trust-endpoint` step), and compares the `branch` field the server received:

```
OK   eventra check: no drift
OK   eventra check: exit 1 on drift
OK   GITHUB_REF_NAME -> branch "from-GITHUB_REF_NAME"
OK   CI_COMMIT_REF_NAME -> branch "from-CI_COMMIT_REF_NAME"
OK   BITBUCKET_BRANCH -> branch "from-BITBUCKET_BRANCH"
OK   CIRCLE_BRANCH -> branch "from-CIRCLE_BRANCH"
OK   BUILDKITE_BRANCH -> branch "from-BUILDKITE_BRANCH"
```

The pipeline files themselves were not run on the CI services.

## Eventra CLI

```bash
cd examples/tooling/ci
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
