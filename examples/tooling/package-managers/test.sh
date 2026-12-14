#!/usr/bin/env bash
# Installs template/ with npm, yarn, pnpm and bun (whichever are on PATH), each in a fresh temporary folder,
# then runs `eventra check` and the SDK script against the mock server. Needs the network and the mock (pnpm dev:mock).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export EVENTRA_API_KEY="${EVENTRA_API_KEY:-test}"
FAIL=0

run() {
  local pm="$1" install="$2" exec="$3"
  if ! command -v "$pm" >/dev/null; then echo "SKIP $pm (not installed)"; return; fi
  local dir; dir="$(mktemp -d)"
  cp -r "$HERE/template/." "$dir/"
  (
    cd "$dir" || exit 1
    $install >"$dir/install.log" 2>&1 || { echo "FAIL $pm install"; tail -5 "$dir/install.log"; exit 1; }
    $exec eventra check >/dev/null 2>&1 || { echo "FAIL $pm: eventra check"; exit 1; }
    out=$(PM="$pm" node src/index.js 2>&1) || { echo "FAIL $pm: SDK run"; echo "$out"; exit 1; }
    echo "OK   $pm ($($pm --version)): install, eventra check, SDK -> $out"
  ) || FAIL=1
  rm -rf "$dir"
}

run npm  "npm install --no-audit --no-fund"          "npx"
run yarn "yarn install --ignore-engines"             "yarn"
run pnpm "pnpm install --ignore-workspace"           "pnpm exec"
run bun  "bun install"                               "bunx"
exit $FAIL
