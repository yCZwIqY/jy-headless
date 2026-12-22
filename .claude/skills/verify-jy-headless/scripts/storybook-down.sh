#!/usr/bin/env bash
# Tear down only the Storybook instance this run started. Evidence survives.
# Usage: bash .claude/skills/verify-jy-headless/scripts/storybook-down.sh
set -uo pipefail

ROOT="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"
RUN_DIR="$ROOT/.verify"
PORT="$(cat "$RUN_DIR/storybook.port" 2>/dev/null || echo "${VERIFY_PORT:-6007}")"

port_pid() {
  # Storybook 8 bound 0.0.0.0; Storybook 11 binds 127.0.0.1. Match either, and
  # filter on LISTENING so TIME_WAIT rows (whose pid column is 0) never win.
  netstat -ano -p tcp 2>/dev/null | tr -d '\r' \
    | grep -E "^ +TCP +(0\.0\.0\.0|127\.0\.0\.1|\[::1?\]):${PORT} +.* LISTENING +" \
    | awk '{ print $NF }' | head -1
}

LISTEN="$(cat "$RUN_DIR/storybook.listen.pid" 2>/dev/null || true)"
WRAP="$(cat "$RUN_DIR/storybook.pid" 2>/dev/null || true)"

# The two pids live in different namespaces and need different killers:
#   storybook.listen.pid is a native Windows pid from netstat  -> taskkill //F //T
#   storybook.pid is the MSYS job pid from $!                   -> MSYS kill
# Never cross them: taskkill on an MSYS pid would hit an unrelated Windows process.
if [ -n "$LISTEN" ]; then
  if taskkill //F //T //PID "$LISTEN" >/dev/null 2>&1; then
    echo "killed windows pid $LISTEN and its children"
  else
    echo "windows pid $LISTEN was already gone"
  fi
fi

if [ -n "$WRAP" ] && kill -0 "$WRAP" 2>/dev/null; then
  kill -9 "$WRAP" 2>/dev/null && echo "killed shell job $WRAP"
fi

sleep 1
STILL="$(port_pid)"
if [ -n "$STILL" ]; then
  echo "WARNING: port $PORT is still held by pid $STILL." >&2
  echo "run state kept in $RUN_DIR so a retry can finish the job; do not start a new instance on $PORT." >&2
  exit 1
fi

rm -f "$RUN_DIR/storybook.pid" "$RUN_DIR/storybook.listen.pid" \
      "$RUN_DIR/storybook.port" "$RUN_DIR/storybook.log"

echo "port $PORT free, run state cleared"
echo "evidence kept: $RUN_DIR/evidence"
ls "$RUN_DIR/evidence" 2>/dev/null | sed 's/^/  /'
