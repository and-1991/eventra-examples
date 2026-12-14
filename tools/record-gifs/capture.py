"""Capture real `eventra sync` / `check` / event list / SDK-to-mock runs for every example.

usage: python3 -I capture.py <repo root> <work dir> [example keys like frontend/vue ...]
Writes <work dir>/cap/<group>_<name>.json (steps for gifr.build). Needs the mock server port 4000
and port 3000 free. Servers are started in their own process group and killed by group.
"""
import glob
import json
import os
import re
import shlex
import subprocess
import sys
import time

R = sys.argv[1]
S = sys.argv[2]
TSX = shlex.quote(f"{R}/examples/backend/express/node_modules/.bin/tsx")


def tsx_e(imp, call):
    return f"{TSX} -e \"import {{ {imp} }} from '{call[0]}'; {call[1]}\""


def srv(cmd, wait=3):
    return (f"setsid {cmd} >/dev/null 2>&1 & P=$!; sleep {wait} && curl -sf http://localhost:3000/ >/dev/null; "
            f"sleep 6; kill -9 -- -$P 2>/dev/null || kill -9 $P 2>/dev/null || true")


def srv3300(cmd, wait=3):
    return (f"setsid bash -c {shlex.quote(cmd)} >/dev/null 2>&1 & P=$!; sleep {wait} && curl -sf http://localhost:3300/ >/dev/null; "
            f"sleep 6; kill -INT -- -$P 2>/dev/null; sleep 2; kill -9 -- -$P 2>/dev/null || true")


SDK = {
    'backend/node': ('tsx src/index.ts', f'timeout 8 {TSX} src/index.ts'),
    'backend/express': ('tsx src/index.ts & curl localhost:3000', srv(f'{TSX} src/index.ts')),
    'backend/hono': ('tsx src/server.node.ts & curl localhost:3000', srv(f'{TSX} src/server.node.ts')),
    'backend/fastify': ('tsx src/server.ts & curl localhost:3000', srv(f'{TSX} src/server.ts')),
    'backend/nestjs': ('nest start & curl localhost:3000', srv('pnpm exec nest start', 8)),
    'runtimes/cloudflare': ('tsx src/test.ts', f'timeout 15 {TSX} src/test.ts'),
    'runtimes/vercel': ('next dev & curl localhost:3000/api/track',
                        "setsid pnpm exec next dev -p 3000 >/dev/null 2>&1 & P=$!; sleep 14 && curl -sf http://localhost:3000/api/track >/dev/null; "
                        "sleep 6; kill -9 -- -$P 2>/dev/null || kill -9 $P 2>/dev/null || true"),
    'identity/anonymous-merge': ("node server.js & curl -b eventra_aid=anon_demo_0123456789 -d '{\"userId\":\"user_42\"}' :3100/login",
                                 "setsid node server.js >/dev/null 2>&1 & P=$!; sleep 3 && curl -sf -b 'eventra_aid=anon_demo_0123456789' -H 'content-type: application/json' "
                                 "-d '{\"userId\":\"user_42\"}' http://localhost:3100/login >/dev/null; sleep 6; kill -9 -- -$P 2>/dev/null || kill -9 $P 2>/dev/null || true"),
    'frontend/react': ('trackReactPageView()', tsx_e('trackReactPageView', ('./src/events.ts', 'trackReactPageView();'))),
    'frontend/vue': ("trackFeature('vue_page_view')", tsx_e('trackFeature', ('./src/tracker.ts', "trackFeature('vue_page_view');"))),
    'frontend/svelte': ('trackSveltePageView()', tsx_e('trackSveltePageView', ('./src/lib/events.ts', 'trackSveltePageView();'))),
    'frontend/vanilla': ('trackVanillaPageView()', tsx_e('trackVanillaPageView', ('./src/events.ts', 'trackVanillaPageView();'))),
    'frontend/next': ('trackNextPageView()', tsx_e('trackNextPageView', ('./lib/events.ts', 'trackNextPageView();'))),
    'frontend/nuxt': ("trackFeature('nuxt_page_view')", tsx_e('trackFeature', ('./utils/tracker.ts', "trackFeature('nuxt_page_view');"))),
    'frontend/astro': ('trackAstroPageView()', tsx_e('trackAstroPageView', ('./src/events.ts', 'trackAstroPageView();'))),
    'frontend/angular': ('trackAngularPageView()', tsx_e('trackAngularPageView', ('./src/app/events.ts', 'trackAngularPageView();'))),
    # Stacks added in v1.8.0 (servers use $PORT so they also run when 3000 is taken)
    'backend/koa': ('PORT=3300 tsx src/index.ts & curl localhost:3300', srv3300(f'PORT=3300 {TSX} src/index.ts')),
    'backend/adonisjs': ('PORT=3300 tsx bin/server.ts & curl localhost:3300', srv3300(f'PORT=3300 {TSX} bin/server.ts', 6)),
    'runtimes/aws-lambda': ('tsx src/invoke-local.ts', f'timeout 15 {TSX} src/invoke-local.ts'),
    'runtimes/netlify': ('tsx scripts/invoke-local.ts', f'timeout 15 {TSX} scripts/invoke-local.ts'),
    'runtimes/bun': ('bun run src/script.ts', 'timeout 15 bun run src/script.ts'),
    'runtimes/deno': ('deno run src/script.ts', 'timeout 60 ./node_modules/.bin/deno run --allow-net --allow-env --allow-read src/script.ts'),
    'runtimes/electron': ('pnpm smoke   # hidden window, clicks both buttons', 'timeout 60 pnpm smoke'),
    'mobile/react-native': ('tsx scripts/smoke.mts', f'timeout 15 {TSX} scripts/smoke.mts'),
    'tooling/monorepo': ('tsx apps/api/src/index.ts', f'timeout 15 {TSX} apps/api/src/index.ts'),
    'tooling/ci': ('bash scripts/test-branches.sh', 'bash scripts/test-branches.sh'),
    'frontend/preact': ("trackFeature('preact_page_view')", tsx_e('trackFeature', ('./src/tracker.ts', "trackFeature('preact_page_view');"))),
    'frontend/remix': ("serverTracker.track('remix_loader_view')", tsx_e('serverTracker', ('./app/lib/tracker.server.ts', "serverTracker.track('remix_loader_view', { userId: 'remix_user' });"))),
    'frontend/solidstart': ("trackFeature('solidstart_page_view')", tsx_e('trackFeature', ('./src/lib/tracker.ts', "trackFeature('solidstart_page_view');"))),
    'frontend/qwik': ("trackFeature('qwik_page_view')", tsx_e('trackFeature', ('./src/lib/tracker.ts', "trackFeature('qwik_page_view');"))),
    'frontend/sveltekit': ("trackFeature('sveltekit_page_view')", tsx_e('trackFeature', ('./src/lib/tracker.ts', "trackFeature('sveltekit_page_view');"))),
    'frontend/gatsby': ("trackFeature('gatsby_route_update')", tsx_e('trackFeature', ('./src/lib/tracker.ts', "trackFeature('gatsby_route_update');"))),
}
env = dict(os.environ, EVENTRA_API_KEY='test')


def sh(cmd, cwd):
    try:
        p = subprocess.run(['bash', '-c', cmd], cwd=cwd, env=env, capture_output=True, text=True, timeout=90)
    except subprocess.TimeoutExpired:
        return 'TIMEOUT', 124
    return (p.stdout + p.stderr).rstrip('\n'), p.returncode


mocklog = f'{S}/mock-cap.log'
mock = subprocess.Popen(['node', f'{R}/tools/mock-server/index.js'], stdout=open(mocklog, 'w'), stderr=subprocess.STDOUT, env=env)
time.sleep(1.5)
os.makedirs(f'{S}/cap', exist_ok=True)
only = sys.argv[3:]
try:
    for d in sorted(glob.glob(f'{R}/examples/*/*')):
        key = '/'.join(d.split('/')[-2:])
        if only and key not in only:
            continue
        if not os.path.exists(f'{d}/eventra.json'):  # tooling/package-managers: its project is in template/
            continue
        steps = []
        for disp, cmd in [('eventra sync', 'eventra sync'), ('eventra check', 'eventra check'),
                          ("node -p \"require('./eventra.json').events.join(' ')\"", "node -p \"require('./eventra.json').events.join(' ')\"")]:
            out, ec = sh(cmd, d)
            steps.append({'cmd': disp, 'out': out, 'ec': ec})
        if key in SDK:
            before = len(open(mocklog).read())
            disp, cmd = SDK[key]
            out, ec = sh(cmd, d)
            time.sleep(1.5)
            new = open(mocklog).read()[before:]
            names = [n for n in dict.fromkeys(re.findall(r'"name": "([^"]+)"', new)) if n != '@eventra_dev/eventra-sdk']
            hits = new.count('TRACK HIT')
            lines = [f'TRACK HIT x{hits}  events: ' + ', '.join(names)] if hits else ['(no TRACK HIT)']
            if key == 'tooling/ci':  # no SDK send here: show the branch checks themselves
                steps.append({'cmd': disp, 'out': out, 'ec': ec})
            else:
                steps.append({'cmd': disp + '   # → mock :4000', 'out': '\n'.join(lines), 'ec': 0})
        json.dump(steps, open(f'{S}/cap/{key.replace("/", "_")}.json', 'w'))
        print(key, [s['ec'] for s in steps], steps[-1]['out'][:70].replace('\n', ' | '), flush=True)
finally:
    mock.terminate()
