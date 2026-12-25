#!/bin/sh
# Offline release build for screenshots. Lighter to run than the dev server.
# The live database address is replaced with a dead local one.
# Usage: sh build.sh          then: sh build.sh start
# PORT picks another port than 3100, so the test server can run beside it.
root="$(cd "$(dirname "$0")/../../../.." && pwd -W 2>/dev/null || pwd)"
export TEMP="$root/qa/ink/tmp" TMP="$root/qa/ink/tmp" NEXT_TELEMETRY_DISABLED=1
export NEXT_PUBLIC_RENDER_TEST=1 NEXT_PUBLIC_INK_PREVIEW=1
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=offline-audit SUPABASE_SERVICE_ROLE_KEY=offline-audit
cd "$root/web" || exit 1
if [ "$1" = start ]; then exec node --max-old-space-size=512 node_modules/next/dist/bin/next start -H localhost -p "${PORT:-3100}"; fi
NODE_OPTIONS=--max-old-space-size=1536 node node_modules/next/dist/bin/next build --webpack
