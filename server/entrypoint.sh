#!/bin/bash
# Entry of the image: the Node server with the PostgreSQL 17 that lives in the
# image and keeps its data in /data/postgres, or the server alone on the
# DATABASE_URL given (compose.yaml). Nothing here runs as root.
set -euo pipefail

DATA=/data
PGDATA="$DATA/postgres"
PG_BIN=/usr/lib/postgresql/17/bin
PG_PORT=5432
APP_ROLE=pixel_siege
APP_DB=pixel_siege
SOCKET_DIR="${TMPDIR:-/tmp}/pixel-siege-pg"
LOCK="$DATA/postgres.lock"

PG_PID=""
NODE_PID=""

say() { echo "[entry] $*"; }

# A database given from outside (the compose file): the embedded one stays off.
if [ -n "${DATABASE_URL:-}" ]; then
  say "DATABASE_URL is set: the PostgreSQL inside the image stays off"
  exec "$@"
fi

# One container at a time on /data/postgres: Coolify's rolling update starts the
# new container before stopping the old one, and two servers on one cluster
# would corrupt it. The lock lives as long as this script does: the container.
# The children close its descriptor, so the lock is held by PID 1 alone.
exec 9>"$LOCK"
if ! flock -n 9; then
  echo "[entry] another container already holds $DATA: this one stops without touching the database." >&2
  echo "[entry] In Coolify, set Advanced > Container > Container naming to 'Consistent name (no rolling updates)' for this application, then deploy again (docs/hosting.md)." >&2
  exit 78
fi

stop_node() {
  local status=0
  if [ -n "$NODE_PID" ] && kill -0 "$NODE_PID" 2>/dev/null; then
    kill -TERM "$NODE_PID" 2>/dev/null || true
    for _ in $(seq 1 150); do
      kill -0 "$NODE_PID" 2>/dev/null || break
      sleep 0.1
    done
    if kill -0 "$NODE_PID" 2>/dev/null; then
      say "the server did not stop in 15 seconds: killing it"
      kill -KILL "$NODE_PID" 2>/dev/null || true
    fi
  fi
  if [ -n "$NODE_PID" ]; then
    wait "$NODE_PID" 2>/dev/null || status=$?
  fi
  return "$status"
}

stop_pg() {
  if [ -n "$PG_PID" ] && kill -0 "$PG_PID" 2>/dev/null; then
    say "stopping PostgreSQL 17"
    if ! "$PG_BIN/pg_ctl" -D "$PGDATA" -m fast -w -t 30 stop >/dev/null 2>&1; then
      kill -INT "$PG_PID" 2>/dev/null || true
      for _ in $(seq 1 100); do
        kill -0 "$PG_PID" 2>/dev/null || break
        sleep 0.1
      done
      kill -KILL "$PG_PID" 2>/dev/null || true
    fi
  fi
  if [ -n "$PG_PID" ]; then
    wait "$PG_PID" 2>/dev/null || true
  fi
}

# SIGTERM or SIGINT: the server first, then PostgreSQL, and the container stops.
on_signal() {
  trap - TERM INT
  local status=0
  say "stopping the server"
  stop_node || status=$?
  stop_pg
  # A server stopped by the signal sent to it (143, 130) or on its own terms is a clean stop.
  case "$status" in 0 | 130 | 143) exit 0 ;; esac
  exit "$status"
}
trap on_signal TERM INT

mkdir -p "$SOCKET_DIR" && chmod 700 "$SOCKET_DIR"
mkdir -p "$PGDATA" && chmod 700 "$PGDATA"

if [ ! -f "$PGDATA/PG_VERSION" ]; then
  # No cluster yet, or a first start interrupted before it finished: start afresh.
  say "initialising PostgreSQL 17 in $PGDATA"
  find "$PGDATA" -mindepth 1 -delete
  "$PG_BIN/initdb" -D "$PGDATA" -U postgres -E UTF8 --locale=C.UTF-8 --auth-local=trust --auth-host=scram-sha-256 >/dev/null
fi

# The password of the application role, drawn once and kept with the cluster.
PASSWORD_FILE="$PGDATA/password"
if [ ! -s "$PASSWORD_FILE" ]; then
  say "drawing the password of $APP_ROLE"
  ( umask 077; od -An -N32 -tx1 /dev/urandom | tr -d ' \n' > "$PASSWORD_FILE" )
fi
chmod 600 "$PASSWORD_FILE"
APP_PASSWORD="$(cat "$PASSWORD_FILE")"

say "starting PostgreSQL 17"
"$PG_BIN/postgres" -D "$PGDATA" \
  -c listen_addresses=127.0.0.1 \
  -c port="$PG_PORT" \
  -c unix_socket_directories="$SOCKET_DIR" \
  -c shared_buffers=128MB \
  -c max_connections=40 9>&- &
PG_PID=$!

# Wait until it takes connections; 60 seconds is plenty for a cluster on the volume.
READY=0
for _ in $(seq 1 120); do
  if ! kill -0 "$PG_PID" 2>/dev/null; then
    say "PostgreSQL stopped before it was ready"
    wait "$PG_PID" || true
    exit 1
  fi
  if "$PG_BIN/pg_isready" -q -h 127.0.0.1 -p "$PG_PORT"; then
    READY=1
    break
  fi
  sleep 0.5
done
if [ "$READY" != 1 ]; then
  say "PostgreSQL did not answer in 60 seconds"
  stop_pg
  exit 1
fi

# The role and the database, each only if missing, and the password of the
# file always put back on the role: a first start interrupted between them
# finishes here at the next one. Everything goes through the socket, trusted.
admin() { "$PG_BIN/psql" -h "$SOCKET_DIR" -p "$PG_PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -qtA "$@"; }

if [ "$(admin -c "SELECT 1 FROM pg_roles WHERE rolname = '$APP_ROLE'")" != 1 ]; then
  say "creating the role $APP_ROLE"
  printf "CREATE ROLE %s LOGIN PASSWORD '%s';\n" "$APP_ROLE" "$APP_PASSWORD" | admin >/dev/null
else
  printf "ALTER ROLE %s PASSWORD '%s';\n" "$APP_ROLE" "$APP_PASSWORD" | admin >/dev/null
fi
if [ "$(admin -c "SELECT 1 FROM pg_database WHERE datname = '$APP_DB'")" != 1 ]; then
  say "creating the database $APP_DB"
  printf "CREATE DATABASE %s OWNER %s;\n" "$APP_DB" "$APP_ROLE" | admin >/dev/null
else
  # The role may have been re-created while the database stayed: it owns it again.
  admin -c "ALTER DATABASE $APP_DB OWNER TO $APP_ROLE" >/dev/null
fi

export DATABASE_URL="postgres://$APP_ROLE:$APP_PASSWORD@127.0.0.1:$PG_PORT/$APP_DB"
say "PostgreSQL 17 is ready on 127.0.0.1:$PG_PORT, starting the server"

# The server starts in its own process, watched: if either dies, the container stops.
"$@" 9>&- &
NODE_PID=$!

while true; do
  if ! kill -0 "$NODE_PID" 2>/dev/null; then
    STATUS=0
    wait "$NODE_PID" || STATUS=$?
    # A server gone on its own is never a clean stop, even when it says 0.
    [ "$STATUS" != 0 ] || STATUS=1
    say "the server stopped (status $STATUS): stopping PostgreSQL"
    stop_pg
    exit "$STATUS"
  fi
  if ! kill -0 "$PG_PID" 2>/dev/null; then
    STATUS=0
    wait "$PG_PID" || STATUS=$?
    say "PostgreSQL stopped (status $STATUS): stopping the server"
    stop_node || true
    exit 1
  fi
  sleep 0.2
done
