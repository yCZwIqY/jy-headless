#!/usr/bin/env bash
# Read-only: is the verification Storybook instance worth driving?
# Usage: bash .claude/skills/verify-jy-headless/scripts/storybook-doctor.sh
set -uo pipefail

ROOT="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"
RUN_DIR="$ROOT/.verify"
PORT="$(cat "$RUN_DIR/storybook.port" 2>/dev/null || echo "${VERIFY_PORT:-6007}")"
CANARY="components-input-textinput--with-max-length"
fail=0

ok()  { echo "  ok   $*"; }
bad() { echo "  FAIL $*"; fail=1; }

echo "doctor: port $PORT"

PID="$(cat "$RUN_DIR/storybook.pid" 2>/dev/null || true)"
if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null; then
  ok "wrapper process alive (pid $PID)"
else
  bad "no live process recorded in $RUN_DIR/storybook.pid — run storybook-up.sh"
fi

# Storybook 8 bound 0.0.0.0; Storybook 11 binds 127.0.0.1. Match either, and
# filter on LISTENING so TIME_WAIT rows (whose pid column is 0) never win.
NOW_PID="$(netstat -ano -p tcp 2>/dev/null | tr -d '\r' \
  | grep -E "^ +TCP +(0\.0\.0\.0|127\.0\.0\.1|\[::1?\]):${PORT} +.* LISTENING +" \
  | awk '{ print $NF }' | head -1)"
WANT_PID="$(cat "$RUN_DIR/storybook.listen.pid" 2>/dev/null || true)"
if [ -z "$NOW_PID" ]; then
  bad "nothing is listening on port $PORT"
elif [ "$NOW_PID" = "$WANT_PID" ]; then
  ok "port $PORT owned by this run (pid $NOW_PID)"
else
  bad "port $PORT held by pid $NOW_PID but this run started $WANT_PID — do not drive it"
fi

INDEX="$(curl -fsS "http://localhost:$PORT/index.json" 2>/dev/null || true)"
if [ -z "$INDEX" ]; then
  bad "index.json not served"
else
  REPORT="$(printf '%s' "$INDEX" | node -e '
    let s = "";
    process.stdin.on("data", d => s += d).on("end", () => {
      const j = JSON.parse(s);
      const ids = Object.keys(j.entries);
      const titles = new Set(Object.values(j.entries).map(e => e.title));
      console.log(j.v, ids.length, titles.size, ids.includes(process.argv[1]) ? "yes" : "no");
    });
  ' "$CANARY" 2>/dev/null)"
  if [ -z "$REPORT" ]; then
    bad "index.json did not parse"
  else
    set -- $REPORT
    V="$1"; COUNT="$2"; TITLES="$3"; HAS_CANARY="$4"
    [ "$V" = "5" ] && ok "index format v$V" || bad "unexpected index format v$V"
    [ "$COUNT" -gt 0 ] && ok "$COUNT story entries" || bad "index has no stories"
    [ "$HAS_CANARY" = "yes" ] && ok "canary story present ($CANARY)" || bad "canary story missing ($CANARY)"
    # One title per source file that declares one. Story files declare it in
    # `meta.title`; a standalone docs page declares it in its `<Meta title>`.
    # Counting only *.stories.tsx made the Introduction page look like drift.
    FILES="$(ls "$ROOT"/src/stories/*.stories.tsx "$ROOT"/src/stories/*.mdx 2>/dev/null | wc -l | tr -d ' ')"
    if [ "$TITLES" = "$FILES" ]; then
      ok "serving this working tree ($TITLES titles = $FILES title-declaring files)"
    else
      bad "$TITLES titles served but $FILES title-declaring files on disk — stale server or a page that fails to load"
    fi
  fi
fi

if [ "$fail" -eq 0 ]; then
  echo "doctor: healthy"
else
  echo "doctor: unhealthy — tear down with storybook-down.sh and start again" >&2
fi
exit "$fail"
