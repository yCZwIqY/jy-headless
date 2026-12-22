#!/usr/bin/env bash
# Start the verification Storybook instance and wait until it actually serves stories.
# Usage: bash .claude/skills/verify-jy-headless/scripts/storybook-up.sh [port]
set -euo pipefail

PORT="${1:-${VERIFY_PORT:-6007}}"
ROOT="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"
RUN_DIR="$ROOT/.verify"
mkdir -p "$RUN_DIR/evidence"

listening_pid() {
  # `|| true`: grep exits 1 when the port is free, and this script runs under
  # `set -e -o pipefail`, so without it an empty result would abort the script.
  # Storybook 8 bound 0.0.0.0; Storybook 11 binds 127.0.0.1. Match either, and
  # filter on LISTENING so TIME_WAIT rows (whose pid column is 0) never win.
  netstat -ano -p tcp 2>/dev/null | tr -d '\r' \
    | grep -E "^ +TCP +(0\.0\.0\.0|127\.0\.0\.1|\[::1?\]):${PORT} +.* LISTENING +" \
    | awk '{ print $NF }' | head -1 || true
}

if [ -f "$RUN_DIR/storybook.pid" ] && kill -0 "$(cat "$RUN_DIR/storybook.pid")" 2>/dev/null; then
  LIVE_PORT="$(cat "$RUN_DIR/storybook.port" 2>/dev/null || echo "")"
  if [ "$LIVE_PORT" = "$PORT" ]; then
    echo "already started by this run: pid $(cat "$RUN_DIR/storybook.pid") on port $PORT"
    exit 0
  fi
  # Exiting 0 here would be a false green: the caller asked for $PORT, would be
  # told "fine", and would then drive a server on a DIFFERENT port without ever
  # knowing. Only the port the caller asked for counts as success.
  echo "refusing to start: this run already owns port $LIVE_PORT (pid $(cat "$RUN_DIR/storybook.pid")), not the $PORT you asked for." >&2
  echo "run storybook-down.sh first, or drive $LIVE_PORT instead." >&2
  exit 1
fi

OTHER="$(listening_pid)"
if [ -n "$OTHER" ]; then
  echo "refusing to start: port $PORT is held by pid $OTHER, which this run did not start." >&2
  echo "that is probably the human's 'pnpm storybook'. use another port: $0 6008" >&2
  exit 1
fi

cd "$ROOT"
# --ci already suppresses the browser. `--no-open` was removed in Storybook 11.
pnpm exec storybook dev -p "$PORT" --ci > "$RUN_DIR/storybook.log" 2>&1 &
echo $! > "$RUN_DIR/storybook.pid"
echo "$PORT" > "$RUN_DIR/storybook.port"

# Ready means it serves the story index, not just that the port answers.
for _ in $(seq 1 120); do
  if curl -fsS "http://localhost:$PORT/index.json" 2>/dev/null | grep -q '"entries"'; then
    listening_pid > "$RUN_DIR/storybook.listen.pid"
    echo "ready: http://localhost:$PORT  (wrapper pid $(cat "$RUN_DIR/storybook.pid"), listening pid $(cat "$RUN_DIR/storybook.listen.pid"))"
    echo "story iframe: http://localhost:$PORT/iframe.html?id=<story-id>&viewMode=story"
    exit 0
  fi
  if ! kill -0 "$(cat "$RUN_DIR/storybook.pid")" 2>/dev/null; then
    echo "storybook exited during startup. last lines of $RUN_DIR/storybook.log:" >&2
    tail -20 "$RUN_DIR/storybook.log" >&2
    exit 1
  fi
  sleep 1
done

echo "storybook did not become ready in 120s. see $RUN_DIR/storybook.log" >&2
exit 1
