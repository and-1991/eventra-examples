#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export EVENTRA_API_KEY="${EVENTRA_API_KEY:-test}"  # mock key; eventra.json keeps apiKey empty
export PATH="$ROOT/node_modules/.bin:${PNPM_HOME:-$HOME/.local/share/pnpm}:$PATH"
command -v node >/dev/null || for n in "$HOME"/.nvm/versions/node/v2[0-9]*/bin; do [ -x "$n/node" ] && PATH="$n:$PATH"; done  # nvm fallback
command -v node >/dev/null || { echo "node not found"; exit 1; }
command -v fuser >/dev/null || echo "warning: fuser missing (psmisc) - port cleanup disabled"
TSX="$ROOT/examples/backend/express/node_modules/.bin/tsx"
MOCK_LOG="$(mktemp "${TMPDIR:-/tmp}/eventra-mock.XXXXXX")"
CLI_FAIL=0
SDK_FAIL=0

declare -A EXPECTED
EXPECTED[backend/express]="express_home express_request express_cast_tracker express_passed_tracker express_hook_member express_typed_event express_array_param express_args_index express_namespace_const express_import_star express_any_tracker"
EXPECTED[backend/node]="node_started node_cast_tracker node_passed_tracker node_hook_member node_typed_event node_array_param node_args_index node_namespace_const node_import_star node_any_tracker"
EXPECTED[backend/fastify]="fastify_home fastify_request fastify_response fastify_cast_tracker fastify_passed_tracker fastify_hook_member fastify_typed_event fastify_array_param fastify_args_index fastify_namespace_const fastify_import_star fastify_any_tracker"
EXPECTED[backend/hono]="hono_home hono_request hono_response hono_cast_tracker hono_passed_tracker hono_hook_member hono_typed_event hono_array_param hono_args_index hono_namespace_const hono_import_star hono_any_tracker"
EXPECTED[backend/nestjs]="nestjs_home nestjs_request nestjs_response nestjs_cast_tracker nestjs_passed_tracker nestjs_hook_member nestjs_typed_event nestjs_array_param nestjs_args_index nestjs_namespace_const nestjs_import_star nestjs_any_tracker"
EXPECTED[frontend/react]="react_page_view new_event check_mode react_click react_click_enum react_cast_tracker react_passed_tracker react_hook_member react_callback_prop react_array_param react_args_index react_namespace_const react_import_star react_any_tracker react_typed_event react_attribute_click"
EXPECTED[frontend/vue]="vue_page_view vue_click vue_secondary_click vue_dynamic_resolved vue_external_script_click vue_external_template_click vue_for_click vue_if_click vue_mixed_script_click vue_mixed_template_click vue_multi_a vue_multi_b vue_slot_click vue_cast_tracker vue_passed_tracker vue_hook_member vue_props_any_name vue_props_tsx_sfc vue_typed_event vue_array_param vue_args_index vue_namespace_const vue_import_star vue_any_tracker vue_attribute_click vue_attribute_bound"
EXPECTED[frontend/svelte]="svelte_page_view svelte_click svelte_direct_click svelte_inline_markup_click svelte_await_catch_click svelte_await_pending_click svelte_await_then_click svelte_button_click svelte_dynamic_attr_resolved svelte_each_click svelte_else_click svelte_elseif_click svelte_if_click svelte_key_click svelte_slot_default_click svelte_shorthand_attr_click a-y svelte_cast_tracker svelte_passed_tracker svelte_hook_member svelte_props_any_name svelte_typed_event svelte_array_param svelte_args_index svelte_namespace_const svelte_import_star svelte_any_tracker svelte_attribute_click svelte_attribute_bound"
EXPECTED[frontend/vanilla]="vanilla_page_view vanilla_click vanilla_cast_tracker vanilla_passed_tracker vanilla_hook_member vanilla_array_param vanilla_args_index vanilla_namespace_const vanilla_import_star vanilla_any_tracker vanilla_typed_event vanilla_attribute_click"
EXPECTED[frontend/next]="next_page_view next_click next_cast_tracker next_passed_tracker next_hook_member next_callback_prop next_with_request next_array_param next_args_index next_namespace_const next_import_star next_any_tracker next_typed_event next_attribute_click"
EXPECTED[frontend/nuxt]="nuxt_page_view nuxt_click nuxt_dynamic_feature nuxt_auto_import_click nuxt_cast_tracker nuxt_passed_tracker nuxt_hook_member nuxt_props_any_name nuxt_typed_event nuxt_array_param nuxt_args_index nuxt_namespace_const nuxt_import_star nuxt_any_tracker nuxt_attribute_click nuxt_attribute_bound nuxt_auto_component nuxt_lazy_component nuxt_kebab_component"
EXPECTED[frontend/astro]="astro_page_view astro_click astro_frontmatter_view astro_button_click astro_conditional_click astro_dynamic_resolved astro_interp_z astro_map_item_click astro_shorthand_event astro_cast_tracker astro_passed_tracker astro_hook_member astro_props_any_name astro_define_vars astro_typed_event astro_array_param astro_args_index astro_namespace_const astro_import_star astro_any_tracker astro_attribute_click astro_attribute_bound"
EXPECTED[frontend/angular]="angular_page_view angular_click angular_cast_tracker angular_passed_tracker angular_hook_member angular_aliased_component angular_array_param angular_args_index angular_namespace_const angular_import_star angular_any_tracker angular_typed_event angular_attribute_click angular_interpolated_attr angular_interpolated_step angular_input_any_name"
EXPECTED[runtimes/cloudflare]="cloudflare_request cloudflare_test cloudflare_after_timeout cloudflare_cast_tracker cloudflare_passed_tracker cloudflare_hook_member cloudflare_typed_event cloudflare_array_param cloudflare_args_index cloudflare_namespace_const cloudflare_import_star cloudflare_any_tracker"
EXPECTED[runtimes/vercel]="vercel_request vercel_api_hit vercel_cast_tracker vercel_passed_tracker vercel_hook_member vercel_with_request vercel_typed_event vercel_array_param vercel_args_index vercel_namespace_const vercel_import_star vercel_any_tracker"
EXPECTED[analytics/posthog]="pricing_viewed plan_selected checkout_completed checkout_api_called cast_capture_used passed_capture_used hook_member_used array_param_used rest_index_used namespace_const_used import_star_const_used any_tracker_used"
EXPECTED[analytics/segment]="Signed Up|Project Created|Invite Sent|Docs Opened|Cast Track Used|Passed Track Used|Hook Member Used|Array Param Used|Rest Index Used|Namespace Const Used|Import Star Const Used|Any Tracker Used"
EXPECTED[analytics/amplitude]="User Registered|Order Placed|Subscription Cancelled|Order Confirmation Emailed|Cast Track Used|Passed Track Used|Hook Member Used|Array Param Used|Rest Index Used|Namespace Const Used|Import Star Const Used|Any Tracker Used"
EXPECTED[analytics/ga4-script-tag]="ga4script_page_opened ga4script_newsletter_subscribed ga4script_price_list_downloaded ga4script_array_param_used ga4script_rest_index_used ga4script_faq_opened ga4script_contact_opened"
EXPECTED[analytics/openpanel]="openpanel_plan_viewed openpanel_plan_chosen openpanel_billing_toggled openpanel_annual_faq_opened openpanel_docs_opened openpanel_contact_clicked openpanel_array_param_used openpanel_rest_index_used openpanel_namespace_const_used openpanel_import_star_const_used openpanel_any_tracker_used"
EXPECTED[analytics/ga4]="add_to_cart begin_checkout purchase product_details_opened cast_event_used passed_event_used hook_member_used array_param_used rest_index_used namespace_const_used import_star_const_used any_tracker_used"
# Stacks the developers page listed as untested or docs-only (added in v1.8.0)
EXPECTED[backend/koa]="koa_error koa_export_clicked koa_home koa_request"
EXPECTED[backend/adonisjs]="adonis_export_clicked adonis_home adonis_report_exported_event adonis_request"
EXPECTED[runtimes/bun]="bun_export_clicked bun_not_found bun_request bun_script_ran"
EXPECTED[runtimes/deno]="deno_export_clicked deno_request deno_script_ran"
EXPECTED[runtimes/aws-lambda]="lambda_export_clicked lambda_http_request lambda_sqs_message"
EXPECTED[runtimes/netlify]="netlify_export_clicked netlify_function_hit netlify_scheduled_run"
EXPECTED[runtimes/electron]="electron_app_quit electron_app_ready electron_main_export electron_renderer_click electron_window_opened"
EXPECTED[frontend/preact]="preact_attr_click preact_counter_mounted preact_dynamic_attr_click preact_page_view preact_signal_increment"
EXPECTED[frontend/remix]="remix_action_export remix_attr_click remix_client_click remix_dynamic_attr_click remix_loader_view remix_page_view"
EXPECTED[frontend/solidstart]="solidstart_attr_click solidstart_dynamic_attr_click solidstart_page_view solidstart_server_export solidstart_signal_click"
EXPECTED[frontend/qwik]="qwik_action_export qwik_attr_click qwik_dynamic_attr_click qwik_loader_view qwik_page_view qwik_server_rpc qwik_signal_click"
EXPECTED[frontend/sveltekit]="sveltekit_action_export sveltekit_attr_click sveltekit_component_prop_click sveltekit_dynamic_attr_click sveltekit_load_view sveltekit_page_view sveltekit_rune_click sveltekit_server_request"
EXPECTED[frontend/gatsby]="gatsby_attr_click gatsby_dynamic_attr_click gatsby_export_clicked gatsby_function_export gatsby_route_update"
EXPECTED[mobile/react-native]="RN Amplitude Purchase|RN Segment Purchase|rn_app_opened|rn_export_pressed|rn_posthog_hook_pressed|rn_posthog_purchase|rn_signed_in|rn_signed_out"
EXPECTED[tooling/monorepo]="monorepo_api_inline monorepo_api_started monorepo_checkout_completed monorepo_web_checkout_button monorepo_web_posthog_purchase"
EXPECTED[tooling/ci]="ci_checkout_started ci_export_clicked"
EXPECTED[tools/analytics-fixture-posthog]="posthog_browser_loaded posthog_invoice_paid posthog_plan_changed posthog_upgrade_click posthog_share_click posthog_toolbar_save posthog_signup posthog_checkout_started posthog_search posthog_export_csv posthog_dual_event"
EXPECTED[tools/analytics-fixture-segment]="segment_browser_loaded segment_invoice_paid segment_upgrade_click segment_toolbar_save segment_signup segment_search segment_export_csv segment_audit_export segment_dual_event"
EXPECTED[tools/analytics-fixture-amplitude]="amplitude_browser_loaded amplitude_object_form amplitude_legacy_log_event amplitude_legacy_instance_event amplitude_legacy_client_event amplitude_invoice_paid amplitude_signup amplitude_checkout amplitude_export_csv amplitude_dual_event"
EXPECTED[tools/analytics-fixture-ga4]="ga4_gtag_literal ga4_window_gtag ga4_react_ga_string ga4_react_ga_object ga4_next_click ga4_toolbar_save ga4_vue_gtag_event ga4_vue_this_gtag_event ga4_signup ga4_checkout ga4_search ga4_export_csv ga4_dual_event ga4_purchase"

kill_port() {
  fuser -k "$1/tcp" 2>/dev/null || true
  sleep 0.3
}

wait_mock() {
  for _ in $(seq 1 30); do
    curl -sf http://localhost:4000/ >/dev/null && return 0
    sleep 0.2
  done
  echo "Mock server did not start"; cat "$MOCK_LOG"; exit 1
}

hits() {
  { grep -c "TRACK HIT" "$MOCK_LOG" 2>/dev/null || true; } | head -1
}

sdk_ok() {
  local name="$1"
  shift
  local before after
  before=$(hits)
  "$@" || true
  sleep 1.5
  after=$(hits)
  if [ "${after:-0}" -gt "${before:-0}" ] 2>/dev/null; then
    echo "SDK OK   $name"
  else
    echo "SDK FAIL $name (hits $before -> $after)"
    SDK_FAIL=$((SDK_FAIL + 1))
  fi
}

echo "=== Versions ==="
echo "CLI: $(node -p "require('$ROOT/node_modules/@eventra_dev/eventra-cli/package.json').version")"
echo "SDK: $(node -p "require('$ROOT/examples/backend/express/node_modules/@eventra_dev/eventra-sdk/package.json').version")"

echo ""
echo "=== Mock server ==="
kill_port 4000
node "$ROOT/tools/mock-server/index.js" >"$MOCK_LOG" 2>&1 &
MOCK_PID=$!
trap 'kill $MOCK_PID 2>/dev/null; kill_port 3000; kill_port 4000' EXIT
wait_mock
echo "Mock OK"

echo ""
echo "=== CLI sync + check ==="
# Nuxt auto-imports are resolved from the generated .nuxt/imports.d.ts
[ -f "$ROOT/examples/frontend/sveltekit/.svelte-kit/tsconfig.json" ] || (cd "$ROOT/examples/frontend/sveltekit" && pnpm exec svelte-kit sync >/dev/null 2>&1) || echo "warning: svelte-kit sync failed"
[ -f "$ROOT/examples/frontend/nuxt/.nuxt/imports.d.ts" ] || (cd "$ROOT/examples/frontend/nuxt" && pnpm exec nuxt prepare >/dev/null 2>&1) || echo "warning: nuxt prepare failed"
for key in $(echo "${!EXPECTED[@]}" | tr ' ' '\n' | sort); do
  case "$key" in tools/*) dir="$ROOT/$key" ;; *) dir="$ROOT/examples/$key" ;; esac
  cd "$dir"
  if ! eventra sync >/dev/null 2>&1; then
    echo "CLI FAIL $key (sync)"; CLI_FAIL=$((CLI_FAIL+1)); continue
  fi
  # exit code 0 = events match (cli >= 2.6 prints "No drift, but the scan was not clean" when dynamic names exist; older: "All good")
  if ! eventra check >/dev/null 2>&1; then
    echo "CLI FAIL $key (check)"; CLI_FAIL=$((CLI_FAIL+1)); continue
  fi
  found=$(node -e "console.log((require('./eventra.json').events||[]).sort().join(' '))")
  exp="${EXPECTED[$key]}"; missing=""
  if [[ "$exp" == *"|"* ]]; then IFS='|' read -ra evs <<< "$exp"; else read -ra evs <<< "$exp"; fi
  for ev in "${evs[@]}"; do echo " $found " | grep -qF " $ev " || missing="$missing $ev"; done
  if [ -n "$missing" ]; then echo "CLI FAIL $key missing:$missing"; CLI_FAIL=$((CLI_FAIL+1))
  else echo "CLI OK   $key"; fi
done

if [ "${VERIFY_MODE:-all}" = "cli" ]; then
  echo ""; echo "(VERIFY_MODE=cli: SDK smoke skipped)"
else
echo ""
echo "=== SDK smoke (mock :4000/track) ==="

sdk_ok node timeout 8 bash -c "cd \"$ROOT/examples/backend/node\" && \"$TSX\" src/index.ts"

kill_port 3000
sdk_ok express bash -c "cd \"$ROOT/examples/backend/express\" && \"$TSX\" src/index.ts & sleep 3 && curl -sf http://localhost:3000/ >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"

kill_port 3000
sdk_ok hono bash -c "cd \"$ROOT/examples/backend/hono\" && \"$TSX\" src/server.node.ts & sleep 3 && curl -sf http://localhost:3000/ >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"

kill_port 3000
sdk_ok fastify bash -c "cd \"$ROOT/examples/backend/fastify\" && \"$TSX\" src/server.ts & sleep 3 && curl -sf http://localhost:3000/ >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"

kill_port 3000
sdk_ok nestjs bash -c "cd \"$ROOT/examples/backend/nestjs\" && pnpm exec nest start & sleep 8 && curl -sf http://localhost:3000/ >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"

sdk_ok cloudflare timeout 15 bash -c "cd \"$ROOT/examples/runtimes/cloudflare\" && \"$TSX\" src/test.ts"

sdk_ok react timeout 8 bash -c "cd \"$ROOT/examples/frontend/react\" && \"$TSX\" -e \"import { trackReactPageView } from './src/events.ts'; trackReactPageView();\""
sdk_ok vue timeout 8 bash -c "cd \"$ROOT/examples/frontend/vue\" && \"$TSX\" -e \"import { trackFeature } from './src/tracker.ts'; trackFeature('vue_page_view');\""
sdk_ok svelte timeout 8 bash -c "cd \"$ROOT/examples/frontend/svelte\" && \"$TSX\" -e \"import { trackSveltePageView } from './src/lib/events.ts'; trackSveltePageView();\""
sdk_ok vanilla timeout 8 bash -c "cd \"$ROOT/examples/frontend/vanilla\" && \"$TSX\" -e \"import { trackVanillaPageView } from './src/events.ts'; trackVanillaPageView();\""
sdk_ok next timeout 8 bash -c "cd \"$ROOT/examples/frontend/next\" && \"$TSX\" -e \"import { trackNextPageView } from './lib/events.ts'; trackNextPageView();\""
sdk_ok nuxt timeout 8 bash -c "cd \"$ROOT/examples/frontend/nuxt\" && \"$TSX\" -e \"import { trackFeature } from './utils/tracker.ts'; trackFeature('nuxt_page_view');\""
sdk_ok astro timeout 8 bash -c "cd \"$ROOT/examples/frontend/astro\" && \"$TSX\" -e \"import { trackAstroPageView } from './src/events.ts'; trackAstroPageView();\""
sdk_ok angular timeout 8 bash -c "cd \"$ROOT/examples/frontend/angular\" && \"$TSX\" -e \"import { trackAngularPageView } from './src/app/events.ts'; trackAngularPageView();\""

kill_port 3000
sdk_ok vercel bash -c "cd \"$ROOT/examples/runtimes/vercel\" && pnpm exec next dev -p 3000 & sleep 14 && curl -sf http://localhost:3000/api/track >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"

# Stacks added in v1.8.0
kill_port 3000
sdk_ok koa bash -c "cd \"$ROOT/examples/backend/koa\" && \"$TSX\" src/index.ts & sleep 3 && curl -sf http://localhost:3000/ >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"
kill_port 3000
sdk_ok adonisjs bash -c "cd \"$ROOT/examples/backend/adonisjs\" && \"$TSX\" bin/server.ts & sleep 5 && curl -sf http://localhost:3000/ >/dev/null && sleep 2; fuser -k 3000/tcp 2>/dev/null || true"
sdk_ok aws-lambda timeout 15 bash -c "cd \"$ROOT/examples/runtimes/aws-lambda\" && \"$TSX\" src/invoke-local.ts"
sdk_ok netlify timeout 15 bash -c "cd \"$ROOT/examples/runtimes/netlify\" && \"$TSX\" scripts/invoke-local.ts"
sdk_ok deno timeout 60 bash -c "cd \"$ROOT/examples/runtimes/deno\" && ./node_modules/.bin/deno run --allow-net --allow-env --allow-read src/script.ts"
if command -v bun >/dev/null; then sdk_ok bun timeout 15 bash -c "cd \"$ROOT/examples/runtimes/bun\" && bun run src/script.ts"; else echo "SKIP bun (not installed)"; fi
sdk_ok react-native timeout 15 bash -c "cd \"$ROOT/examples/mobile/react-native\" && \"$TSX\" scripts/smoke.mts"
sdk_ok monorepo timeout 15 bash -c "cd \"$ROOT/examples/tooling/monorepo\" && \"$TSX\" apps/api/src/index.ts"
sdk_ok preact timeout 8 bash -c "cd \"$ROOT/examples/frontend/preact\" && \"$TSX\" -e \"import { trackFeature } from './src/tracker.ts'; trackFeature('preact_page_view');\""
sdk_ok remix timeout 8 bash -c "cd \"$ROOT/examples/frontend/remix\" && \"$TSX\" -e \"import { serverTracker } from './app/lib/tracker.server.ts'; serverTracker.track('remix_loader_view', { userId: 'remix_user' });\""
sdk_ok solidstart timeout 8 bash -c "cd \"$ROOT/examples/frontend/solidstart\" && \"$TSX\" -e \"import { trackFeature } from './src/lib/tracker.ts'; trackFeature('solidstart_page_view');\""
sdk_ok qwik timeout 8 bash -c "cd \"$ROOT/examples/frontend/qwik\" && \"$TSX\" -e \"import { trackFeature } from './src/lib/tracker.ts'; trackFeature('qwik_page_view');\""
sdk_ok sveltekit timeout 8 bash -c "cd \"$ROOT/examples/frontend/sveltekit\" && \"$TSX\" -e \"import { trackFeature } from './src/lib/tracker.ts'; trackFeature('sveltekit_page_view');\""
sdk_ok gatsby timeout 8 bash -c "cd \"$ROOT/examples/frontend/gatsby\" && \"$TSX\" -e \"import { trackFeature } from './src/lib/tracker.ts'; trackFeature('gatsby_route_update');\""
if [ -n "${DISPLAY:-}" ]; then sdk_ok electron timeout 60 bash -c "cd \"$ROOT/examples/runtimes/electron\" && pnpm smoke"; else echo "SKIP electron (no DISPLAY)"; fi

fi

echo ""
echo "=== Summary ==="
echo "CLI failures: $CLI_FAIL"
echo "SDK failures: $SDK_FAIL"
echo "TRACK HIT total: $(hits)"
[ "$CLI_FAIL" -eq 0 ] && [ "$SDK_FAIL" -eq 0 ] && echo "ALL PASSED" && exit 0
exit 1
