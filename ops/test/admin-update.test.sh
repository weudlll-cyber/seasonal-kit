#!/usr/bin/env bash
# @file   ops/test/admin-update.test.sh
# @brief  The shared admin command: update, rollback, confirm and an uninstall that removes one environment and nothing
#         else (K87; split out of admin.test.sh, v0.67.1).
#
# Responsibility: the stand-in game of ./admin.lib.sh: update with its refusals, confirm, rollback with and without a
#                 schema change (stack files put back by renaming, one not kept left); uninstall asking for the name,
#                 refusing unknown options, keeping backups, the other environment and the game until its last one
#                 goes. Needs Linux as root, no Docker, no database. Run: sudo bash ops/test/admin-update.test.sh
#                 (CI job `ops`). The folder is removed.
# shellcheck disable=SC2154
# shellcheck source=SCRIPTDIR/admin.lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/admin.lib.sh"

# A stack name the update could not keep stays, and a file is put back by renaming (v0.36.0).
fresh
export STACK_OVERRIDE='compose.yml tool.sh'
game update v2
said 'a name not installed yet is said' 'tool.sh is not installed yet'
echo 'the new tool' >"$work/srv/opt/tool.sh"
exec 7<"$work/srv/opt/compose.yml"
game --yes rollback
equals 'the rollback ends well' "$status" 0
said 'a name that was not kept is said, not failed on' 'the update kept no tool.sh: the installed one stays'
equals 'it stays' "$(cat "$work/srv/opt/tool.sh")" 'the new tool'
equals 'the kept file is back' "$(cat "$work/srv/opt/compose.yml")" 'stack of v1'
equals 'by renaming: the file that was open is not written into' "$(cat <&7)" 'stack of v2'
exec 7<&-
unset STACK_OVERRIDE

fresh
game update
said 'update needs a ref' 'usage: game update <git ref>'
game update v2
equals 'update ends well' "$status" 0
said 'it names the backup' "Backup before the update: $work/srv/backups/prod/gm-prod-"
said 'and the new image' 'Updated to v2 (gm-app:v2).'
equals 'the settings name the new image, the rest stays' "$(cat "$work/srv/etc/prod.env")" \
  "SECRET='stays'
GM_IMAGE='gm-app:v2'"
equals 'the rollback data' "$(cat "$work/srv/state/prod/rollback.conf")" \
  "PREVIOUS_IMAGE=gm-app:v1
PREVIOUS_REF=v1
MIGRATIONS_BEFORE=3"
there 'the plain dump is kept' "$work/srv/state/prod/pre-update.dump"
called 'the stack starts' 'compose -p gm-prod up -d'
equals 'the previous image is not pruned' "$(grep -c gm-app:v1 "$work/images")" 1
game update v3
said 'a second update is refused' 'STOP: the last update is not confirmed yet'

: >"$LOG"
answer=no game rollback
said 'rollback asks' 'The data stays as it is. Type yes to go on:'
said 'no: nothing changes' 'STOP: stopped; nothing changed'
uncalled 'not even a backup' 'pg_dump'
answer=yes game rollback
said 'rolled back' 'Rolled back to gm-app:v1 (ref v1).'
uncalled 'the data is untouched' 'pg_restore'
equals 'the old stack is back' "$(cat "$work/srv/opt/compose.yml")" 'stack of v1'
gone 'no rollback data is left' "$work/srv/state/prod/rollback.conf"

# A dump that fails or comes out empty stops the update and leaves no file behind (dump_database).
fresh
touch "$work/fail.dump"
game update v2
equals 'a failing dump stops the update' "$status" 1
said 'saying so' 'pg_dump failed'
gone 'no half dump is left' "$work/srv/state/prod/pre-update.dump.partial"
rm "$work/fail.dump"
touch "$work/empty.dump"
game update v2
said 'an empty dump stops it too' 'pg_dump wrote nothing'
gone 'and no dump is kept' "$work/srv/state/prod/pre-update.dump"
rm "$work/empty.dump"

fresh
game update v2
echo 4 >"$work/migrations"
: >"$LOG"
touch "$work/fail.restore"
game --yes rollback
equals 'a failing restore fails the rollback' "$status" 1
said 'the app is started again' 'starting the app of prod again'
said 'and the state of the data is said' 'the data is as it was before this rollback'
called 'after it was stopped' 'compose -p gm-prod stop app'
called 'and started' 'compose -p gm-prod start app'
there 'the rollback is still possible' "$work/srv/state/prod/rollback.conf"
equals 'the image stays the new one' "$(grep -c gm-app:v2 "$work/srv/etc/prod.env")" 1
rm "$work/fail.restore"
: >"$LOG"
game --yes rollback
said 'with a schema change the dump is restored' 'Restoring the dump taken before the update.'
called 'by the kit'\''s restore' 'pg_restore'

fresh
game update v2
game --yes confirm
said 'confirm' 'Update confirmed'
gone 'the dump goes' "$work/srv/state/prod/pre-update.dump"
equals 'the old image goes' "$(grep -c gm-app:v1 "$work/images")" 1
game confirm
said 'nothing to confirm twice' 'STOP: no update waiting for confirmation'

fresh
answer=staging game uninstall
said 'it asks for the name' 'Type the environment name (prod) to remove it:'
said 'another name removes nothing' 'STOP: nothing removed'
there 'the settings stay' "$work/srv/etc/prod.env"
uncalled 'no container is touched' 'down'
game --yes uninstall --purge
said 'an unknown option removes nothing' 'unknown option --purge: nothing removed'
there 'still all there' "$work/srv/etc/prod.env"
answer=prod game uninstall
equals 'uninstall ends well' "$status" 0
said 'it says what it keeps' "It keeps the backups in $work/srv/backups/prod."
called 'its containers and volumes' 'compose -p gm-prod down --volumes --remove-orphans'
called 'its timer' 'disable --now gm-backup@prod.timer'
called 'the proxy is reloaded' 'proxy-reloaded'
gone 'its settings' "$work/srv/etc/prod.env"
gone 'its state' "$work/srv/state/prod"
gone 'its route file' "$work/srv/routes/gm-prod.conf"
there 'its backups stay' "$work/srv/backups/prod"
there 'the other environment stays' "$work/srv/etc/staging.env"
there 'and its route' "$work/srv/routes/gm-staging.conf"
there 'and its state' "$work/srv/state/staging"
there 'the units stay while one environment is left' "$work/srv/units/gm-backup@.timer"
there 'and the command' "$work/srv/bin-game"
uncalled 'no image is removed yet' 'image rm'
uncalled 'staging is never touched' 'gm-staging'

touch "$work/fail.nginx"
: >"$LOG"
game --env staging --yes uninstall --purge-backups
equals 'the last environment goes too' "$status" 0
said 'a failing proxy check is said' 'check it, then reload it'
uncalled 'and not reloaded' 'proxy-reloaded'
gone 'its backups, as asked' "$work/srv/backups/staging"
there 'the other backups stay' "$work/srv/backups/prod"
gone 'the units' "$work/srv/units/gm-backup@.timer"
gone 'the command' "$work/srv/bin-game"
gone 'the settings folder' "$work/srv/etc"
gone 'the game folder' "$work/srv/opt"
called 'the images' 'image rm gm-app:v1'
called 'systemd reread' 'daemon-reload'

finish
