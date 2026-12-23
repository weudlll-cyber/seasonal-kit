# shellcheck shell=bash
# @file   ops/test/admin.lib.sh
# @brief  The stand-ins and the stand-in game of the admin command tests (split out of admin.test.sh, v0.67.1).
#
# Responsibility: sourced by ./admin.test.sh and ./admin-update.test.sh, never run alone: the temporary folder with a
#                 copy of ops/, the check helpers (`ok`, `bad`, `equals`, `said`, `called`, `uncalled`, `there`, `gone`),
#                 the `docker`, `systemctl`, `sleep`, `age` and PostgreSQL stand-ins that record their calls in $LOG,
#                 the stand-in game command that uses ops/lib/admin.sh, `fresh` (a server with prod and staging) and
#                 `game <args>` (its output in $work/out, its status in $status). The folder is removed on exit.

set -euo pipefail

kit=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
chmod 0755 "$work"
# A copy anyone may read: the check without root runs it, and a CI checkout lies in a home
# folder that other users cannot enter.
cp -R "$kit/ops" "$work/ops"
chmod -R a+rX "$work/ops"
export W=$work LOG=$work/calls

failures=0
ok() { printf '  ok   %s\n' "$1"; }
bad() { printf '  FAIL %s\n' "$1"; failures=$((failures + 1)); }
equals() { if [[ $2 == "$3" ]]; then ok "$1"; else bad "$1: got [$2]"; fi; }
# said <what> <text>: the last call's output holds the text.
said() { if grep -qF -e "$2" "$work/out"; then ok "$1"; else bad "$1: $(tr '\n' '|' <"$work/out")"; fi; }
called() { if grep -qF -e "$2" "$LOG"; then ok "$1"; else bad "$1: no call [$2]"; fi; }
uncalled() { if grep -qF -e "$2" "$LOG"; then bad "$1: [$2] was called"; else ok "$1"; fi; }
there() { if [[ -e $2 ]]; then ok "$1"; else bad "$1: $2 is gone"; fi; }
gone() { if [[ -e $2 ]]; then bad "$1: $2 is there"; else ok "$1"; fi; }

# The stand-ins. A file named fail.<what> in $W makes that tool fail.
mkdir "$work/bin"
stub() {
  {
    printf '#!/usr/bin/env bash\n'
    cat
  } >"$work/bin/$1"
  chmod 0755 "$work/bin/$1"
}
stub docker <<'EOF'
printf 'docker %s\n' "$*" >>"$LOG"
case "$*" in
  'image ls'*) cat "$W/images" 2>/dev/null ;;
  'image rm '*) sed -i "\|^${3}\$|d" "$W/images" ;;
  *' ps --format'*) printf 'SERVICE STATUS\napp Up\n' ;;
  *' exec -T app wget '*) [[ ! -e $W/fail.ready ]] ;;
  'exec '*' pg_isready '*) [[ ! -e $W/fail.pg ]] ;;
esac
EOF
stub systemctl <<'EOF'
printf 'systemctl %s\n' "$*" >>"$LOG"
case $1 in
  is-failed) [[ -e $W/fail.unit ]] ;;
  show) echo 'Fri 2026-11-27 03:30:00 UTC' ;;
esac
EOF
stub sleep <<'EOF'
:
EOF
stub age <<'EOF'
if [[ $1 == -d ]]; then cat "${@: -1}"; else cat; fi
EOF
stub pg_dump <<'EOF'
printf 'pg_dump\n' >>"$LOG"
printf 'dump'
EOF
stub pg_restore <<'EOF'
printf 'pg_restore\n' >>"$LOG"
[[ ! -e $W/fail.restore ]] || exit 1
cat >/dev/null
printf 'SELECT 1;\n'
EOF
stub psql <<'EOF'
cat >/dev/null
EOF
export PATH="$work/bin:$PATH"

# The stand-in game.
cat >"$work/game" <<EOF
#!/usr/bin/env bash
SK_ADMIN_NAME=game
SK_ADMIN_PREFIX=gm
SK_ADMIN_ETC=$work/srv/etc
SK_ADMIN_STATE=$work/srv/state
SK_ADMIN_ROOT=\${ROOT_OVERRIDE:-$work/srv/opt}
SK_ADMIN_IMAGE_REPO=gm-app
SK_ADMIN_IMAGE_KEY=GM_IMAGE
SK_ADMIN_REF_KEY=GM_REF
SK_ADMIN_DEFAULT_ENV=prod
SK_ADMIN_UNIT_DIR=$work/srv/units
SK_ADMIN_COMMAND=$work/srv/bin-game
SK_ADMIN_STACK_FILES=\${STACK_OVERRIDE:-compose.yml}
SK_ADMIN_WAIT_TRIES=2
game_compose() { local env=\$1; shift; docker compose -p "gm-\$env" "\$@"; }
game_backup_settings() {
  export SK_BACKUP_PREFIX=gm SK_BACKUP_ENV=\$1 SK_BACKUP_DIR=$work/srv/backups/\$1
  export SK_BACKUP_AGE_RECIPIENT=age1standin SK_BACKUP_DB_URL=postgresql://gm@db/gm
  export SK_BACKUP_PG_IMAGE=pg-stand-in
  export SK_BACKUP_START_CMD='echo app-started >>"\$LOG"'
  # The secret file the backup carries, and, when the test asks for it, where it is restored to.
  [[ ! -e \$W/secrets ]] || export SK_BACKUP_SECRET_FILES=\$W/secrets/seed.key
  [[ ! -e \$W/restore-secrets ]] || SK_ADMIN_SECRETS_DIR=\$W/restore-to/\$1
}
# Writes the secret files as a game does: its current key where a restore compares, when asked.
game_backup_secrets() {
  echo 'made for a backup' >"\$W/made-secret"
  [[ ! -e \$W/current-key ]] || install -D -m 0600 "\$W/current-key" "\$SK_ADMIN_SECRETS_DIR/seed.key"
}
game_build() { printf 'build %s\n' "\$2" >>"\$LOG"; SK_ADMIN_NEW_IMAGE=gm-app:\$2; echo "gm-app:\$2" >>"\$W/images"; }
game_migrations() { cat "\$W/migrations"; }
game_install_stack() { echo "stack of \$2" >"\$SK_ADMIN_ROOT/compose.yml"; }
game_status() { echo "players:     none (\$1)"; }
game_usage() { echo '  hello                          the game'\\''s own verb'; }
game_cmd_hello() { echo "hello \$*"; }
game_route_settings() {
  SK_ROUTE_MODE=nginx SK_ROUTE_FILE=$work/srv/routes/gm-\$1.conf
  SK_ROUTE_CHECK_CMD='[[ ! -e \$W/fail.nginx ]]' SK_ROUTE_RELOAD_CMD='echo proxy-reloaded >>"\$LOG"'
}
source "$work/ops/lib/admin.sh"
sk_admin_main "\$@"
EOF

# A fresh server with the environments prod and staging.
fresh() {
  rm -rf "${work:?}/srv" "${work:?}"/fail.* "$LOG"
  mkdir -p "$work/srv/etc" "$work/srv/state" "$work/srv/opt" "$work/srv/units" "$work/srv/routes"
  local env
  for env in prod staging; do
    printf "GM_IMAGE='gm-app:v1'\nSECRET='stays'\n" >"$work/srv/etc/$env.env"
    mkdir -p "$work/srv/backups/$env" "$work/srv/state/$env"
    : >"$work/srv/backups/$env/gm-$env-20261101T030000Z.tar.age"
    : >"$work/srv/routes/gm-$env.conf"
  done
  printf "GM_REF='v1'\n" >"$work/srv/etc/install.conf"
  echo 'stack of v1' >"$work/srv/opt/compose.yml"
  : >"$work/srv/units/gm-backup@.timer"
  : >"$work/srv/bin-game"
  echo 'gm-app:v1' >"$work/images"
  echo 3 >"$work/migrations"
  : >"$LOG"
}
# game <args…>: its output in $work/out, its status in $status. `answer` is typed at a question.
# shellcheck disable=SC2034 # status is read by the test files that source this one
game() {
  status=0
  printf '%s\n' "${answer:-}" | bash "$work/game" "$@" >"$work/out" 2>&1 || status=$?
}
