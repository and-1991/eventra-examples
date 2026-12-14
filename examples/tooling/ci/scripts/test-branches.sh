#!/usr/bin/env bash
# For each CI system: set only its branch variable, run `eventra send`, and check the branch the server got.
# Uses its own listener on :4591 (scripts/capture-server.mjs), not the mock server.
set -uo pipefail
cd "$(dirname "$0")/.."
PORT=4591
OUT="$(mktemp)"
export EVENTRA_API_KEY="${EVENTRA_API_KEY:-test}"
export EVENTRA_ENDPOINT="http://127.0.0.1:$PORT/cli/events"  # from the environment, so no --trust-endpoint step
export EVENTRA_CONFIG_DIR="$(mktemp -d)"
unset GITHUB_REF_NAME CI_COMMIT_REF_NAME BRANCH_NAME BITBUCKET_BRANCH CIRCLE_BRANCH BUILDKITE_BRANCH VERCEL_GIT_COMMIT_REF

node scripts/capture-server.mjs "$PORT" "$OUT" &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; rm -rf "$OUT" "$EVENTRA_CONFIG_DIR"' EXIT
sleep 0.5
FAIL=0

if npx eventra check >/dev/null 2>&1; then echo "OK   eventra check: no drift"; else echo "FAIL eventra check"; FAIL=1; fi

# A copy of the app with one new event that is not in eventra.json: check must exit 1, as it would fail a pull request.
DRIFT="$(mktemp -d)"
cp -r src eventra.json tsconfig.json "$DRIFT"/
printf '\nexport const onNew = () => tracker.track("ci_new_event_not_synced");\n' >> "$DRIFT/src/app.ts"
(cd "$DRIFT" && npx --prefix "$OLDPWD" eventra check >/dev/null 2>&1); code=$?
rm -rf "$DRIFT"
if [ "$code" -eq 1 ]; then echo "OK   eventra check: exit 1 on drift"; else echo "FAIL eventra check on drift exited $code"; FAIL=1; fi

for var in GITHUB_REF_NAME CI_COMMIT_REF_NAME BITBUCKET_BRANCH CIRCLE_BRANCH BUILDKITE_BRANCH; do
  branch="from-$var"
  if ! env "$var=$branch" npx eventra send >/dev/null 2>&1; then echo "FAIL eventra send with $var"; FAIL=1; continue; fi
  got=$(tail -1 "$OUT" | cut -d' ' -f1)
  if [ "$got" = "$branch" ]; then echo "OK   $var -> branch \"$got\""; else echo "FAIL $var -> branch \"$got\" (expected $branch)"; FAIL=1; fi
done
exit $FAIL
