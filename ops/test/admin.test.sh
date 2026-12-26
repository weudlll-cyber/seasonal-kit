#!/usr/bin/env bash
# @file   ops/test/admin.test.sh
# @brief  The shared admin command: its verbs, status, logs, backup and restore (K87).
#
# Responsibility: a stand-in game command in a temporary folder uses ops/lib/admin.sh (./admin.lib.sh): root and the
#                 environment are required, exit codes and the game's own verbs; status healthy and not; backup and
#                 restore through the kit's script, secret files written for a backup and before a restore compares
#                 them, the app started again when a restore fails. Update, rollback and uninstall are
#                 ./admin-update.test.sh. Needs Linux as root, no Docker, no database.
#                 Run: sudo bash ops/test/admin.test.sh (CI job `ops`). The folder is removed.
# shellcheck disable=SC2154
# shellcheck source=SCRIPTDIR/admin.lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/admin.lib.sh"

fresh
status=0
setpriv --reuid=65534 --regid=65534 --clear-groups bash "$work/game" status >"$work/out" 2>&1 || status=$?
equals 'not as root: stops' "$status" 1
said 'saying how' 'STOP: run as root: sudo game status'
game --env nowhere status
equals 'an unknown environment stops' "$status" 1
game --env ../etc status
equals 'a name that is a path stops' "$status" 1
game
equals 'no command: the usage, exit 2' "$status" 2
game wipe
equals 'an unknown command: exit 2' "$status" 2
said 'the usage lists the verbs' 'uninstall [--purge-backups]'
said 'and the game'\''s own' "the game's own verb"
game hello you
said 'a game verb runs with the environment' 'hello prod you'
ROOT_OVERRIDE=/ game status
said 'a folder that is the whole disk is refused' 'STOP: SK_ADMIN_ROOT is not a folder of its own'

game status
equals 'status ends well' "$status" 0
for line in 'environment: prod' 'image:       gm-app:v1 (ref v1)' 'health:      ready' \
  'gm-prod-20261101T030000Z.tar.age' 'next backup: Fri 2026-11-27' 'players:     none (prod)'; do
  said "status says: $line" "$line"
done
touch "$work/fail.ready" "$work/fail.unit"
game status
equals 'not ready: still exit 0' "$status" 0
said 'and says so' 'health:      NOT READY (game logs app)'
said 'a failed backup is warned of' 'WARNING: the scheduled backup FAILED'

fresh
game logs app
called 'logs follows the service' 'compose -p gm-prod logs -f --tail=200 app'
game backup
said 'backup writes through the kit' 'backup written: gm-prod-'
game restore --nonsense x
equals 'restore refuses an unknown option' "$status" 1
backup=$(find "$work/srv/backups/prod" -name '*.tar.age' -size +0 | head -n 1)
game --yes restore "$backup" --identity "$work/game"
said 'restore goes through the kit' "restored $(basename "$backup")"
# The restore is asked once, in the admin's wording; the backup script is told --yes and does not ask again.
: >"$LOG"
answer=no game restore "$backup" --identity "$work/game"
said 'a restore asks in the admin wording' 'over the live prod data? Everything since that backup is lost. Type yes to go on:'
said 'no: nothing is restored' 'STOP: stopped; nothing changed'
uncalled 'the data is untouched' 'pg_restore'
answer=yes game restore "$backup" --identity "$work/game"
said 'yes: it restores, asked once' "restored $(basename "$backup")"
equals 'and the backup script did not ask again' "$(grep -c '\[y/N\]' "$work/out")" 0
# The drill's throw-away database is ready only over TCP: while a new one is being set up, its
# first server answers on the socket alone (v0.39.0). The stand-ins restore no table.
: >"$LOG"
game restore --drill "$backup" --identity "$work/game"
called 'the drill asks over TCP' 'pg_isready -h 127.0.0.1 -U drill -d drill'
touch "$work/fail.pg"
: >"$LOG"
game restore --drill "$backup" --identity "$work/game"
said 'a database that never answers ends the drill' 'the throw-away database did not start within 60 s'
uncalled 'before anything is restored into it' 'pg_restore -U drill'
rm "$work/fail.pg"

# The backup's secret files: only named without the setting, put there with it (v0.34.0).
fresh
mkdir -p "$work/secrets"
echo 'seed-test-only' >"$work/secrets/seed.key"
game backup
backup=$(find "$work/srv/backups/prod" -name '*.tar.age' -size +0 | head -n 1)
game --yes restore "$backup" --identity "$work/game"
said 'without the setting the secret is only named' 'pass --secrets-to <folder> to restore it'
equals 'and nothing is written' "$([[ -e $work/restore-to ]] && echo written)" ''
touch "$work/restore-secrets"
game --yes restore "$backup" --identity "$work/game"
said 'with it the secret is restored' "the secret file seed.key is restored to $work/restore-to/prod"
equals 'byte for byte' "$(cat "$work/restore-to/prod/seed.key")" 'seed-test-only'
echo 'another key' >"$work/restore-to/prod/seed.key"
: >"$LOG"
game --yes restore "$backup" --identity "$work/game"
equals 'a differing secret stops the restore' "$status" 1
uncalled 'before the data is touched' 'pg_restore'
game --yes restore "$backup" --identity "$work/game" --force-env
equals 'forced, it is replaced' "$(cat "$work/restore-to/prod/seed.key")" 'seed-test-only'
# A restore that fails after the app was stopped starts it again and says the data's state.
touch "$work/fail.restore"
: >"$LOG"
game --yes restore "$backup" --identity "$work/game" --force-env
equals 'a failing restore ends with an error' "$status" 1
said 'saying the data is as it was' 'it is one transaction, so the database, the volumes and the secret files are as they were'
said 'and that it starts the app' 'backup: starting the app again'
called 'which it does' 'app-started'
rm "$work/fail.restore"

# The game writes its secret files before a restore compares them (v0.39.0): with none written
# yet, or an old one, the server's key of now must meet the backup's.
rm -rf "$work/restore-to"
echo 'the key of now' >"$work/current-key"
: >"$LOG"
game --yes restore "$backup" --identity "$work/game"
equals 'a restore compares against the keys of now' "$status" 1
said 'saying which differs' 'the backup'\''s seed.key differs from'
uncalled 'before the data is touched' 'pg_restore'
echo 'seed-test-only' >"$work/current-key"
echo 'a key left from before' >"$work/restore-to/prod/seed.key"
game --yes restore "$backup" --identity "$work/game"
equals 'and not against a file left from before' "$status" 0
rm -rf "$work/secrets" "$work/restore-secrets" "$work/restore-to" "$work/current-key"

# Only a backup and a restore write secret files.
fresh
rm -f "$work/made-secret"
game status
gone 'status writes no secret file' "$work/made-secret"
game backup
there 'a backup has the game write it first' "$work/made-secret"

[[ $failures -eq 0 ]] || { echo "$failures checks failed"; exit 1; }
echo 'all checks passed'
