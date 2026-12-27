# Operations: backups, restore, the drill and the move into the website

How a game wires the kit's `ops/backup.sh` (since v0.21.0, DECISIONS K61). The script is shipped in
the package (`node_modules/@seasonal/kit/ops/backup.sh`), changes nothing on install, and runs only
when the game's server runs it. Since v0.25.0 its functions are in `ops/lib/` beside it (K71), so a
game calls the script from the package, or copies the kit's whole `ops/` folder, keeping its
layout. It is Bingo Royale's rehearsed backup, made to take its settings
from variables, with Mini Games' restore drill; what stays in a game is listed at the end.

**Copying it elsewhere** (out of an image to the server, say): copy the kit's whole `ops/` folder,
keeping its layout. `ops/backup.sh` loads `ops/lib/backup-core.sh` and `ops/lib/backup-restore.sh`
from beside itself, so a copy of `backup.sh` alone fails.

## What a backup is

One file, `<prefix>-<env>-<UTC time>.tar.age`, written into `SK_BACKUP_DIR` (mode 0640, folder 0750,
group `SK_BACKUP_GROUP` if set): a tar encrypted with [age](https://age-encryption.org) to the
operator's **public** key, so the server never holds the key that opens it. It holds, and only holds:

- `db.dump`: `pg_dump -Fc` of the database;
- `vol-<name>.tar`: one tar per Docker volume the game names (its uploads), without the live-state
  files the game excludes (a maintenance flag, a feed's status: a restore must not bring them back);
- `secret-<file>`: the secret files the game names (its seed and recovery keys), because a database
  restored without them cannot open what it sealed; they are inside the encryption and are never
  printed;
- `manifest.txt`: the prefix, the environment, the time and the names of the parts. No secret.

It is written as `.partial` and renamed when complete. Afterwards the folder is pruned: the 14
newest are kept, and of the older ones the newest of each of 8 weeks. Another environment's files
(another `<env>` in the name) are never touched.

## The settings

Every setting is an environment variable; put them in one env file, mode 0600, read by the timer.

| Variable                    | Needed for        | Meaning                                                                                                                                                |
| --------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SK_BACKUP_PREFIX`          | every command     | The game's prefix in file names, e.g. `sbr`. Letters, digits, `-` and `_`.                                                                             |
| `SK_BACKUP_ENV`             | every command     | The environment, default `prod`. A restore of another environment's backup is refused.                                                                 |
| `SK_BACKUP_DIR`             | backup            | Where the backups land, e.g. `/var/backups/sbr/prod`.                                                                                                  |
| `SK_BACKUP_AGE_RECIPIENT`   | backup            | The operator's age **public** key (`age1…`).                                                                                                           |
| `SK_BACKUP_DB_CONTAINER`    | the database      | The Docker container that runs PostgreSQL; the client commands run inside it. Use this or `SK_BACKUP_DB_URL`.                                          |
| `SK_BACKUP_DB_USER`         | with a container  | The database user for `pg_dump` and `psql`.                                                                                                            |
| `SK_BACKUP_DB_NAME`         | with a container  | The database name.                                                                                                                                     |
| `SK_BACKUP_DB_URL`          | the database      | A connection string for clients on the host (a game's `DATABASE_URL`). A password in it is passed on as `PGPASSWORD`, never on a command line (K75).   |
| `SK_BACKUP_DB_SCHEMA`       | restore, optional | A schema to drop before the restore, inside the same transaction (Bingo's `sbr`); without it `pg_restore --clean --if-exists` drops what it recreates. |
| `SK_BACKUP_VOLUMES`         | optional          | Docker volume names to include, separated by spaces.                                                                                                   |
| `SK_BACKUP_VOLUME_EXCLUDES` | optional          | Live-state files to leave out of a volume and to leave alone on restore, as `./name`, separated by spaces.                                             |
| `SK_BACKUP_HELPER_IMAGE`    | with volumes      | An image with `sh`, `tar` and `find`, pinned by digest (the game's own image will do); it reads and refills the volumes.                               |
| `SK_BACKUP_SECRET_FILES`    | optional          | Files kept inside the encryption (the seed and recovery keys), separated by spaces. Only their names are ever said.                                    |
| `SK_BACKUP_GROUP`           | optional          | A group that may read the backups, so a user in it can pull them without root.                                                                         |
| `SK_BACKUP_KEEP_DAILY`      | optional          | How many of the newest to keep, default 14.                                                                                                            |
| `SK_BACKUP_KEEP_WEEKS`      | optional          | How many older weeks keep their newest file, default 8.                                                                                                |
| `SK_BACKUP_STOP_CMD`        | restore, optional | A command that stops the app before the restore (run with `bash -c`).                                                                                  |
| `SK_BACKUP_START_CMD`       | restore, optional | A command that starts it again.                                                                                                                        |
| `SK_BACKUP_PG_IMAGE`        | drill             | The PostgreSQL image for the throw-away container, pinned by digest, the same as production's.                                                         |
| `SK_BACKUP_ENV_FILE`        | print-units       | The env file path the timer's service reads.                                                                                                           |
| `SK_BACKUP_SOURCE_ONLY`     | tests             | `1` sources the script for its functions instead of running it.                                                                                        |

## Wiring it

1. Install `age` on the server and generate the operator's key **on the operator's own computer**
   (`age-keygen -o key.txt`); give the server only the public key (`age-keygen -y key.txt`).
2. Write the env file with the settings above.
3. Print the units and install them, then enable the timer. Call the script through the package's
   link, `node_modules/@seasonal/kit/ops/backup.sh print-units`: the service runs it by the path
   you called, and a path inside the pnpm store is refused, because it changes with every kit
   update. It writes a `…-backup@.service`, a `…-backup-failed@.service` (it logs
   a failed backup) and a `…-backup@.timer` for 03:30. Put them in `/etc/systemd/system/`, then
   `systemctl daemon-reload` and `systemctl enable --now <prefix>-backup@<env>.timer`.
4. Run one by hand first: `ops/backup.sh backup`.

## Pulling the backups to your own computer

The files stay encrypted. On Linux or macOS:
`ops/pull-backups.sh <user@server> <remote folder> <prefix> [target]` (rsync over SSH; a cut-off
copy never counts). On Windows:
`powershell -ExecutionPolicy Bypass -File ops\pull-backups.ps1 -Server <user@server> -RemoteDir <remote folder> -Prefix <prefix> -LocalDir <folder>`
(scp; a file counts only when its size equals the server's). The SSH user needs only the backup
group, no root. On the owner's Windows PC every product is pulled by the standard below.

## Backups on the owner's PC (since v0.45.0, K133)

Owner decision of 2026-12-01, for every game and the website. Every command here is typed in a
**PC window** (PowerShell on the owner's own computer), never on a server.

**Who does it.** CC sets up and changes the owner's PC backup tasks and folders (the scheduled
tasks, `SeasonalBackups\` and `SeasonalBackupTools\`), in a task on the owner's PC, in a PC window;
the owner never types such changes. The commands below stay in full so that the same setup
can be repeated on a new PC. A game's task that registers its scheduled task reports the task
name, the time and the folder in its sheet.

**Bingo.** Bingo Royale's own `ops/pull-backups.ps1` (merged 2026-12-01, PR #85, `bbd2973`)
already has `-Keep` and `-LogFile` and pulls into `SeasonalBackups\bingo`; Bingo moves to the kit's
`ops/pull-backups.ps1` with its next task.

**The standard**

| What                          | Rule                                                                                                                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Folders                       | One folder `C:\Users\<owner>\SeasonalBackups\`, one subfolder per product: `website\`, `bingo\`, later `mini-games\`, `cases\`, `party\`. A staging environment gets `<name>-staging\`.                                                                        |
| Each pull                     | Keeps the 30 newest backups of its product and deletes only older ones **on the PC**, never on the server. Writes its own log, `download.log` in its subfolder. Lets a file arrive under a temporary name and renames it only when complete; sweeps leftovers. |
| Exit code                     | 0 when every file was fetched, 1 when any failed (a failed run deletes nothing).                                                                                                                                                                               |
| Scheduled tasks               | One daily Windows task per product, staggered, with `StartWhenAvailable` so a PC that was off catches up (table below).                                                                                                                                        |
| Scripts                       | In `C:\Users\<owner>\SeasonalBackupTools\`.                                                                                                                                                                                                                    |
| Who pulls                     | The website with its own read-only user. A game with its backup user (Bingo Royale: `backup-pull` in the group `sbr-backup`).                                                                                                                                  |
| A key that is not the default | Through an SSH host alias in `C:\Users\<owner>\.ssh\config`, and `-Server backup-pull@<alias>`. With the address instead, the pull fails with `Permission denied (publickey)` (seen on 2026-12-01).                                                            |

| Product           | Task name          | Time                        | Subfolder  |
| ----------------- | ------------------ | --------------------------- | ---------- |
| Website           | `Seasonal backups` | 09:00                       | `website\` |
| Bingo             | `Bingo backups`    | 09:05                       | `bingo\`   |
| The next game     | `<Game> backups`   | 09:10                       | `<game>\`  |
| Each further game | `<Game> backups`   | five minutes after the last | `<game>\`  |

**The website's task line today** (the website's own script, `deploy/pc/Get-SeasonalBackups.ps1` in
the website's repository), to point at its folder of the standard:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$HOME\SeasonalBackupTools\Get-SeasonalBackups.ps1" -Server <website address> -KeyFile "$HOME\.ssh\seasonal-backup" -LocalDir "$HOME\SeasonalBackups\website"
```

**A game's pull, once by hand** (PC window), with the kit's script copied from
`node_modules\@seasonal\kit\ops\pull-backups.ps1` into `SeasonalBackupTools`:

```powershell
New-Item -ItemType Directory -Force "$HOME\SeasonalBackupTools" | Out-Null
Copy-Item .\node_modules\@seasonal\kit\ops\pull-backups.ps1 "$HOME\SeasonalBackupTools\"
powershell -ExecutionPolicy Bypass -File "$HOME\SeasonalBackupTools\pull-backups.ps1" `
  -Server backup-pull@<alias> -RemoteDir /var/backups/<prefix>/prod -Prefix <prefix> `
  -LocalDir "$HOME\SeasonalBackups\<game>"
```

The alias, where the key is not the default one (`C:\Users\<owner>\.ssh\config`):

```
Host <alias>
    HostName <server address>
    User backup-pull
    IdentityFile C:\Users\<owner>\.ssh\<key file>
    IdentitiesOnly yes
```

**The daily task of a game** (PC window; the same block with the game's name, time and folder):

```powershell
$script = "$HOME\SeasonalBackupTools\pull-backups.ps1"
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument (
  "-NoProfile -ExecutionPolicy Bypass -File `"$script`" -Server backup-pull@<alias> " +
  "-RemoteDir /var/backups/<prefix>/prod -Prefix <prefix> -LocalDir `"$HOME\SeasonalBackups\<game>`"")
$trigger = New-ScheduledTaskTrigger -Daily -At 09:05
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable
Register-ScheduledTask -TaskName '<Game> backups' -Action $action -Trigger $trigger -Settings $settings
```

Check: `Get-ScheduledTaskInfo -TaskName '<Game> backups'` (`LastTaskResult` 0 is fine, 1 means a file
failed) and `Get-Content "$HOME\SeasonalBackups\<game>\download.log" -Tail 10`.

**`ops/pull-backups.ps1`'s parameters:** `-Server` (`user@host` or `user@alias`), `-RemoteDir`,
`-Prefix`, `-LocalDir` (the old name `-Target` still works), `-KeyFile` (optional; passed to
ssh and scp, never written to the log), `-Keep` (default 30), `-LogFile` (default `download.log`
in `-LocalDir`), and `-SshCommand` and `-ScpCommand` (the programs to run; the tests give them
fakes). A run that fetched everything keeps the newest `-Keep` by name (the names carry the UTC
time) and deletes the older ones on the PC; a run that missed a file deletes nothing, because the
older copies may be all there is. Its tests, with a fake server and Pester, are
`ops/test/pull-backups.Tests.ps1` (CI job `ops`).

## The drill: does the last backup restore?

`ops/backup.sh drill <file> --identity key.txt` starts a **throw-away** PostgreSQL container from
`SK_BACKUP_PG_IMAGE`, restores the dump into it, and for every table compares the rows it holds with
the rows the dump carries (counted in the dump's own `COPY` blocks, so a database that has moved on
does not matter). It prints each table's count and "drill passed", or fails if one differs. It
removes its container. Run it after the first backup, and now and then (monthly) on the newest.

`backup` needs Linux: in Git Bash on Windows its `install -m` and `chmod` calls fail. A drill on a
Windows computer, backup included, runs in a Linux container.

## Restoring

`ops/backup.sh restore <file> --identity key.txt [--secrets-to <folder>] [--force-env] [--yes]`

- It refuses a file of another prefix or environment, by its name and by its manifest, unless
  `--force-env`.
- It refuses to unpack an archive with a member it does not know, or one that is not a plain file (a link, a folder).
- **Every refusal is decided before anything is stopped or replaced** (since v0.33.0): the
  manifest, the database address and schema name, the volume settings, a `--secrets-to` that is no
  folder, and a secret file that differs from the one there (unless `--force-env`). Without
  `--secrets-to` the secret files are only named, also before the question.
- It asks before it replaces live data (`--yes` skips the question).
- It runs `SK_BACKUP_STOP_CMD`, replaces the database **in one transaction** (the live data goes only
  when the restore succeeded), refills the volumes (leaving the excluded live-state files as they
  are), puts the secret files into `--secrets-to`, and runs `SK_BACKUP_START_CMD`.
- **A restore that fails after the app was stopped starts it again** and says the data's state
  (since v0.36.0): the database restore is one transaction, so after its failure nothing changed;
  after a failure in the volumes the database holds the backup's data and a volume may be empty or
  half filled, and the secret files are the earlier ones: restore again.
- A game whose app reads its keys from its env file takes them from the restored secret file in
  its start command, e.g.
  `SK_BACKUP_START_CMD='sed -i "s|^SEED_KEY=.*|SEED_KEY=$(cat /etc/game/keys/seed.key)|" /etc/game/prod.env && docker compose -p game-prod up -d'`.
- It reads **only backups made by this script**. A backup made by a game's own earlier script needs
  that game's documented rewrite, or ages out (decided 2026-11-25).

## Restoring onto a new server (a server move)

A new server has its own keys: the install made them. So the restore there **stops, as it should**,
with "the backup's <name> differs from <file>" (the admin command writes the server's keys first,
then compares). `--force-env` is the expected step, after checking that the backup is the right one:

1. Install the game on the new server and copy the backup file there. The age key file stays with
   the operator until the restore, and leaves the server afterwards.
2. **Check the backup before forcing anything**, because `--force-env` also lifts the refusal of
   another environment's backup: the file's name is `<prefix>-<environment>-<UTC time>.tar.age`, so
   it must name this game, this environment and the time you mean; then
   `<command> restore --drill <file> --identity key.txt` restores it into a throw-away database and
   compares every table's rows.
3. `<command> restore <file> --identity key.txt` stops and names the differing key. Nothing has
   changed.
4. `<command> restore <file> --identity key.txt --force-env`: the data is replaced and the backup's
   keys take the place of the new server's. A game whose app reads its keys from its env file takes
   them over in its start command (above).
5. Check `<command> status`, sign in, and take a backup on the new server.

## Moving a game into the website (since v0.45.0)

For a game that comes to live inside the Seasonal Entertainment website, on the server where the
website already runs. Every game's go-live guide points here; the worked example is Bingo Royale's
[docs/GO-LIVE.md](https://github.com/weudlll-cyber/seasonal-bingo-royale/blob/829864a/docs/GO-LIVE.md)
(rehearsed on 2026-12-01 and then done for real). Each step names where it is typed: **server
window** (SSH on the VPS), **PC window** (PowerShell on the owner's computer) or **browser**.

1. **Server window: the website first.** Update the website with its installer and the game's flag
   (Bingo: `sudo /opt/seasonal-entertainment/deploy/install.sh --update --bingo`) and answer
   **yes** to its question about embedding the game. Then
   `sudo /opt/seasonal-entertainment/deploy/install.sh --status`: containers healthy, the new
   commit. The game's installer checks that the website knows the game and **stops before any
   change** if not, so a "no" or a forgotten flag costs nothing except this step.
2. **Server window: a clone left from a stopped first try.** Check it before the next try. Look at:
   - the folder (Bingo: `sbr` in the login's home): `git -C <folder> describe --tags` and
     `git -C <folder> status` say which version it is and whether anything in it was edited;
   - whether anything was installed from it: the game's folder (`ls /opt/<prefix>`), its settings
     (`ls /etc/<prefix>`), its command (`command -v <command>`), its containers
     (`docker ps -a`), its route file (`ls /etc/seasonal/routes`).
     Removing the clone (`rm -rf <folder>`) is safe **only if nothing was installed from it**. If
     something was, run the game's own `<command> status`, and if that install is to go,
     `sudo <command> uninstall`, before cloning again.
3. **Server window: install the game** with its one command (the clone of the release tag and the
   installer, `--type website`). Read the line "checked through the website's proxy: …".
4. **Server window: check the game.** `sudo <command> status`: sign-in is the website's, the
   authorize endpoint answers 204, the feed follows the website's account changes.
5. **Browser, the website's admin:** the game's card in Admin → Games (`coming_soon` while you test),
   and "May host" per member in Admin → Users.
6. **Browser: first checks.** Signed out, signed in, a short match with a second browser.
7. **Server window, then PC window: the first backup.** `sudo <command> backup` on the server, then
   the game's pull on the PC as in "Backups on the owner's PC", and its daily task.
8. **If a step fails:** the installer names the check that failed; `sudo <command> uninstall`
   removes only the game and the website keeps running.

## What is never done

No command prints a secret, a key, or the content of a dump: only file names, table names and
counts. The restore trusts only names it knows (`db.dump`, `manifest.txt`, `vol-…`, `secret-…`).
The private key is never on the server. The kit's tests (`ops/test/backup.test.sh`, CI job `ops`)
check each of these on a real PostgreSQL container, with the same image digest the games use.

## What stays in each game

Its compose files and env file, the seed-key check after a drill (Bingo's `check-seed-key`), the
database roles it re-grants after a restore (Bingo's `apply_db_roles`), and the words of its operator
guide. A game that needs a step the script does not have runs it in `SK_BACKUP_STOP_CMD` or
`SK_BACKUP_START_CMD`, or after the restore.

## The website's route file (since v0.25.0, K72)

`ops/lib/website-route.sh` is the installer's route-file step of a website install. A game's
installer sources it from the package, sets the variables and calls `sk_route_install`; or prints
the content with `sk_route_nginx` / `sk_route_caddy`. It writes only the game's own file, mode
0600 (it holds the proxy secret), into the folder the website's proxy already imports, checks the
proxy, puts the earlier file back when the proxy refuses it, and reloads. Every value is checked
first, so none can add a directive; the secret is never printed.

| Variable                    | Meaning                                                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SK_ROUTE_GAME`             | The game's slug at the website, e.g. `mini-games`.                                                                                                |
| `SK_ROUTE_BASE`             | The path it is served under, e.g. `/games/mini-games`.                                                                                            |
| `SK_ROUTE_SECRET_HEADER`    | The header that carries the proxy secret, e.g. `X-Smg-Proxy-Secret`.                                                                              |
| `SK_ROUTE_SECRET`           | The proxy secret (letters, digits and `._~+/=-`); read it from the env file, never type it on a command line.                                     |
| `SK_ROUTE_APP`              | The app as the proxy reaches it, `host:port`.                                                                                                     |
| `SK_ROUTE_WEBSITE`          | The website as the proxy reaches it, `host:port`.                                                                                                 |
| `SK_ROUTE_AUTHORIZE`        | Optional: the website's authorize path, default `/api/games/<game>/authorize`.                                                                    |
| `SK_ROUTE_TRUSTED`          | optional                                                                                                                                          | The addresses or networks the app trusts the proxy from, commas between them: written into the file as a comment, nothing else. |
| `SK_ROUTE_IDENTITY_HEADERS` | Optional: the identity headers passed on, default every header `identityFrom` reads (ten). A list that leaves one out is refused (since v0.57.1). |
| `SK_ROUTE_MODE`             | `nginx` or `caddy` (for `sk_route_install`).                                                                                                      |
| `SK_ROUTE_FILE`             | The route file's absolute path, ending `.conf` or `.caddy`.                                                                                       |
| `SK_ROUTE_CHECK_CMD`        | The proxy's own check, e.g. `nginx -t -q`, or `docker exec <caddy> caddy validate --config /etc/caddy/Caddyfile`.                                 |
| `SK_ROUTE_RELOAD_CMD`       | The proxy's reload, e.g. `systemctl reload nginx`.                                                                                                |

The game keeps its end-of-install check through the website and its own compose names.

## The operator's address

One contact address for a server, used by every Seasonal installer for the TLS certificates (ACME)
and as the operator's contact (K85). It is never in a repository.

- **The file:** `/etc/seasonal/operator.env`, owned by root, mode 0644 (the address is no secret).
- **The key:** `SK_OPERATOR_EMAIL=<address>`, a plain address. Other lines are left as they are.
- **Who reads it:** an installer that sources `ops/lib/operator.sh` and calls
  `email=$(sk_operator_email "$EMAIL_FLAG")`. The website's installer may read the same file; that
  is the website's own decision.

`sk_operator_email` prints the address:

1. one passed to it (the installer's `--email`) wins, and is written to the file if the file has
   none;
2. else the file's;
3. else, at a terminal, it asks once and writes the answer;
4. else it stops and names the file and the key.

It says "using <address> from <file>" and no other line with an address.

| Variable          | Needed for | Meaning                                                                 |
| ----------------- | ---------- | ----------------------------------------------------------------------- |
| `SK_OPERATOR_DIR` | optional   | The folder holding `operator.env`, default `/etc/seasonal` (for tests). |

## The admin command

`ops/lib/admin.sh` gives every game's own command (`sbr`, `smg`, …) the same verbs with the same
meaning and output (K87). The game's command sets the settings, defines its hooks, sources the
library and calls it:

```sh
#!/usr/bin/env bash
SK_ADMIN_NAME=game SK_ADMIN_PREFIX=gm
SK_ADMIN_ETC=/etc/game SK_ADMIN_STATE=/var/lib/game SK_ADMIN_ROOT=/opt/game
SK_ADMIN_IMAGE_REPO=game-app SK_ADMIN_IMAGE_KEY=GAME_IMAGE SK_ADMIN_REF_KEY=GAME_REF
game_compose() { local env=$1; shift; docker compose -p "game-$env" --env-file "/etc/game/$env.env" "$@"; }
game_backup_settings() { export SK_BACKUP_PREFIX=gm SK_BACKUP_ENV=$1 …; }
source /opt/game/kit/ops/lib/admin.sh
sk_admin_main "$@"
```

Copy the kit's whole `ops/` folder, keeping its layout.

| Command                         | What it does                                                                                                                                                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`                        | Environment, image and ref, containers, `/readyz`, last and next backup, a failed backup, a pending rollback. Exit 0 also when not ready.                                                                                                                        |
| `update <git ref>`              | Builds the ref, backs up, keeps a plain dump, installs the new stack files, starts, waits for `/readyz`. Refused while the last update is unconfirmed.                                                                                                           |
| `confirm`                       | Deletes the dump and the rollback data.                                                                                                                                                                                                                          |
| `rollback`                      | Asks, backs up, restores the dump in one transaction only if the schema migrated, puts back image, ref, settings and stack files.                                                                                                                                |
| `backup`, `restore [--drill] f` | `ops/backup.sh` with the game's settings. A backup carries the server's keys: on another server `restore` stops until `--force-env` ("Restoring onto a new server").                                                                                             |
| `logs [service]`                | Follows the logs.                                                                                                                                                                                                                                                |
| `uninstall [--purge-backups]`   | Removes one environment: containers, volumes, backup timer, route file, rollback data, settings. Asks for the environment's name. With the last environment also the images, units, command and folders. **The backups stay** unless `--purge-backups` is given. |

`--env <name>` and `--yes` may stand anywhere. Messages: plain lines, `WARNING: …`, and `STOP: …`
with exit 1; an unknown command prints the usage and exits 2. Root only. Any other command runs the
game's `game_cmd_<word> <env> …`.

| Setting                | Needed   | Meaning                                                                                                                                                                                                                                   |
| ---------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SK_ADMIN_NAME`        | yes      | The command's name, in messages.                                                                                                                                                                                                          |
| `SK_ADMIN_PREFIX`      | yes      | The backup units' prefix (`<prefix>-backup@<env>.timer`, as `print-units` names them).                                                                                                                                                    |
| `SK_ADMIN_ETC`         | yes      | The settings folder: `<env>.env` per environment and `install.conf`.                                                                                                                                                                      |
| `SK_ADMIN_STATE`       | yes      | Per environment: the rollback data.                                                                                                                                                                                                       |
| `SK_ADMIN_ROOT`        | yes      | The installed files.                                                                                                                                                                                                                      |
| `SK_ADMIN_IMAGE_REPO`  | yes      | The image's repository name; unused images of it are removed.                                                                                                                                                                             |
| `SK_ADMIN_IMAGE_KEY`   | yes      | The key of `<env>.env` naming the running image.                                                                                                                                                                                          |
| `SK_ADMIN_REF_KEY`     | yes      | The key of `install.conf` naming the installed git ref.                                                                                                                                                                                   |
| `SK_ADMIN_DEFAULT_ENV` | optional | The environment without `--env`.                                                                                                                                                                                                          |
| `SK_ADMIN_APP_SERVICE` | optional | The app's Compose service, default `app`.                                                                                                                                                                                                 |
| `SK_ADMIN_READY_URL`   | optional | Default `http://127.0.0.1:3000/readyz`, asked inside the app's container.                                                                                                                                                                 |
| `SK_ADMIN_WAIT_TRIES`  | optional | Two-second tries for the app to be ready, default 90.                                                                                                                                                                                     |
| `SK_ADMIN_STACK_FILES` | optional | Files under the root an update replaces; kept for a rollback.                                                                                                                                                                             |
| `SK_ADMIN_BACKUP`      | optional | The backup script, default `../backup.sh` beside the library.                                                                                                                                                                             |
| `SK_ADMIN_SECRETS_DIR` | optional | Where a restore puts the backup's secret files (`--secrets-to`), set for all environments or by `game_backup_settings`. A differing file stops the restore before anything changes, unless `--force-env`. Without it they are only named. |
| `SK_ADMIN_UNIT_DIR`    | optional | Default `/etc/systemd/system`.                                                                                                                                                                                                            |
| `SK_ADMIN_COMMAND`     | optional | The command's link to remove, default `/usr/local/bin/<name>`.                                                                                                                                                                            |

| Hook                              | Needed for              | What it does                                                                                                                                                                           |
| --------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game_compose <env> …`            | every command           | Docker Compose for the environment.                                                                                                                                                    |
| `game_backup_settings <env>`      | every command           | Exports the `SK_BACKUP_*` settings and writes nothing: `status` calls it too. The start command of a restore must run `up -d`, not `start`, where a service re-applies database roles. |
| `game_backup_secrets <env>`       | optional                | Writes the secret files a backup carries, as they are now; called before a backup, and before a restore compares them (since v0.39.0). No other verb calls it.                         |
| `game_build <env> <ref>`          | update                  | Builds the image and sets `SK_ADMIN_NEW_IMAGE`.                                                                                                                                        |
| `game_migrations <env>`           | update, rollback        | Prints how many migrations the database holds.                                                                                                                                         |
| `game_before_update <env> <ref>`  | optional                | Before the backup: wait for running rounds, or refuse.                                                                                                                                 |
| `game_install_stack <env> <ref>`  | optional                | Installs the ref's stack files and command.                                                                                                                                            |
| `game_before_start <env> <ref>`   | optional                | Before the new image starts; may keep the old settings as `<state>/<env>/env.before`.                                                                                                  |
| `game_after_restore <env> <0\|1>` | optional                | In a rollback, before the start (1: the database was restored).                                                                                                                        |
| `game_status <env>`               | optional                | The game's own status lines.                                                                                                                                                           |
| `game_usage`                      | optional                | The game's own usage lines.                                                                                                                                                            |
| `game_route_settings <env>`       | uninstall, website mode | Sets `SK_ROUTE_MODE`, `_FILE`, `_CHECK_CMD`, `_RELOAD_CMD`; no file, no route.                                                                                                         |
| `game_uninstall_extra <env>`      | optional                | Removes what only the game knows.                                                                                                                                                      |

## The host baseline

`ops/lib/host-baseline.sh` gives a **standalone** game's server (Ubuntu 24.04) its basic security
(K88). The installer sources it and calls `sk_host_baseline standalone`, or `website`, where it
says that the website's installer owns the host and changes nothing.

It only adds, never removes, and skips each step already in place with a sentence:

1. **Firewall (ufw):** allows the ports SSH really uses (every `port` of `sshd -T`, and the port of
   the operator's own connection), 80 and 443, **then** turns ufw on. Without an SSH port, or if a
   rule cannot be added, ufw is not turned on.
2. **Automatic security updates:** installs `unattended-upgrades` and, if they are off, writes
   `/etc/apt/apt.conf.d/52seasonal-auto-upgrades`.
3. **fail2ban:** installs it and writes the SSH jail `/etc/fail2ban/jail.d/seasonal-sshd.conf` for
   those ports.

It **never changes the SSH configuration**: it reports whether root and password login are allowed,
with advice. A firewall at the hosting provider must allow the same ports. Ports a game publishes
through Docker bypass ufw, so a game publishes its app on loopback only.

| Variable           | Needed for | Meaning                                         |
| ------------------ | ---------- | ----------------------------------------------- |
| `SK_HOST_APT_CONF` | optional   | Default `/etc/apt/apt.conf.d` (for the tests).  |
| `SK_HOST_JAIL_DIR` | optional   | Default `/etc/fail2ban/jail.d` (for the tests). |

## Waiting for the database

A new database's container runs a first, temporary server while it sets itself up, which answers on
the Unix socket and then shuts down. A check that asks over the socket calls it ready too early, and
the next step of an install fails on that shutdown. So a game's Compose health check, and any wait of
its own, asks over TCP:

```yaml
healthcheck:
  test: ['CMD', 'pg_isready', '-h', '127.0.0.1', '-U', 'game', '-d', 'game']
  interval: 2s
  retries: 60
```

The kit's drill waits the same way (since v0.39.0), 60 s at most.

## Container hardening

Every game's app and database containers carry these settings (K89). The app's are Bingo Royale's
and Mini Games'; the database's capabilities were measured on `postgres:17-alpine` (first start and
restart with everything else dropped, 2026-11-26): without any one of the four it does not start.

```yaml
services:
  app: # and every service that runs the game's code, such as a migration
    read_only: true
    tmpfs: [/tmp]
    security_opt: ['no-new-privileges:true']
    cap_drop: [ALL]
  postgres:
    read_only: true
    tmpfs: [/tmp, /var/run/postgresql]
    security_opt: ['no-new-privileges:true']
    cap_drop: [ALL]
    cap_add: [CHOWN, DAC_OVERRIDE, SETGID, SETUID]
    volumes: ['pgdata:/var/lib/postgresql/data']
```

A game holds its file to this with a test of its own:

```ts
import { execFileSync } from 'node:child_process';
import { findWeakContainers } from '@seasonal/kit/testing';

const compose = JSON.parse(
  execFileSync('docker', ['compose', '-f', 'ops/compose.yml', 'config', '--format', 'json'], {
    encoding: 'utf8',
  }),
) as unknown;
expect(findWeakContainers(compose, { services: { app: 'app', postgres: 'database' } })).toEqual([]);
```

Every service of the file is named: `app`, `database` or `{ unchecked: 'why' }`. A capability a
service is shown to need beyond its role's goes into `capabilities`, with the reason in a comment.
A parsed YAML file works in place of `docker compose config`.

## Database roles

A game's database has two roles beside the superuser (K90): an **owner** that runs the migrations and
an **app** role the running game connects as, which only reads and writes rows. Neither is a
superuser or may create roles or databases. Only the owner may create in the database, temporary
tables included (K97); the app role creates nothing.

1. `ops/lib/db-roles.sh`, sourced by the installer or the admin command, sends
   `ops/lib/db-roles.sql` to a superuser's psql, on install, once when an older install is converted,
   and after every restore (a restored dump belongs to the superuser):

   ```sh
   source "$KIT/ops/lib/db-roles.sh"
   sk_db_roles_apply game_compose "$env" exec -T postgres psql -X -q -v ON_ERROR_STOP=1 -U super -d game
   ```

2. The migration step connects as the owner and, after migrating, grants the app role:

   ```ts
   import { grantAppRole } from '@seasonal/kit/server';

   await grantAppRole(ownerPool, {
     schema: 'game',
     role: 'gm_app',
     appendOnly: ['audit_log'],
     readOnly: ['schema_migrations'],
   });
   ```

Because the kit's restore brings back no ownership or grants, a restore's start command must run the
migration step again (`up -d` where a migrate service runs first, not `start`), after the roles.

| Variable               | Needed for | Meaning                                                             |
| ---------------------- | ---------- | ------------------------------------------------------------------- |
| `SK_DB_PREFIX`         | yes        | The roles are `<prefix>_owner` and `<prefix>_app`.                  |
| `SK_DB_SCHEMA`         | optional   | The game's schema, default the prefix.                              |
| `SK_DB_OWNER_PASSWORD` | yes        | 16 to 128 letters, digits, `-` or `_`; sent on standard input only. |
| `SK_DB_APP_PASSWORD`   | yes        | The same.                                                           |

## Security scans (since v0.35.0, K108)

Every project calls the kit's reusable workflow instead of its own scan jobs. It builds the image
from the caller's checkout, runs Trivy over the image and the lockfile (HIGH and CRITICAL with a
fix available), starts the app and runs a ZAP baseline against it. It reports into a job summary
and one artifact and never fails the run. It blocks before a game's first production, on high and
critical findings only (K113). `blocking: true` (since v0.47.0) fails the run on a high or
critical finding of Trivy, on a high-risk alert of ZAP (its `riskcode` 3) and on a scan that could
not run. ZAP's other alerts, which its exit codes 1 and 2 count too, are `warnings`: they are
reported as warnings and in the summary and never fail the run.

No image comes from Docker Hub, which limits a shared runner's pulls (since v0.64.5, K191): the scan and
the release image send the project's own Docker Hub pulls (`FROM`, compose services) through
`mirror.gcr.io`. A project's own workflows and compose files name the mirror themselves
(`mirror.gcr.io/library/postgres:<tag>`).

```yaml
jobs:
  scan:
    uses: weudlll-cyber/seasonal-kit/.github/workflows/scan.yml@v0.67.6
    permissions:
      contents: read
    with:
      image: game-app:ci
      # An app that needs its database: its own command, then where it answers.
      start: docker compose -f ops/compose.ci.yml up -d
      url: http://localhost:3000/games/game/
```

| Input         | Default                  | Meaning                                                         |
| ------------- | ------------------------ | --------------------------------------------------------------- |
| `image`       | required                 | The image's name.                                               |
| `build`       | `true`                   | Build it from the checkout; `false` pulls it.                   |
| `dockerfile`  | `Dockerfile`             |                                                                 |
| `context`     | `.`                      |                                                                 |
| `lockfile`    | `pnpm-lock.yaml`         | The lockfile Trivy reads (`package-lock.json` for the website). |
| `build-args`  | none                     | The build's arguments, one `NAME=value` a line; never a secret. |
| `start`       | runs the image           | The command that starts the app, on the runner's network.       |
| `url`         | `http://localhost:3000/` | Where ZAP begins.                                               |
| `blocking`    | `false`                  | Fail the run on findings or a scan that did not run.            |
| `report-name` | `security-scan`          | The artifact's name, for more than one call.                    |

The default `start` runs the image on the runner's network with no settings; an app that needs
settings or a database passes `start`. Settings in that command are made up for the run: no real
secret goes into a scan.

**A game that takes the scan report-only keeps its own blocking image check** (its Trivy step, for
example) until it turns the kit's scan to blocking. Report-only blocks nothing, so removing the
game's own check first would leave the image unchecked. The order of the switch, one step per
pull request, so there is never a moment without a blocking check:

1. Take `scan.yml` with `blocking: false`. The game's own check stays, and stays required.
2. Read the kit scan's summary on a few runs against the game's own check: it must report what the
   game's check reports (high and critical, a fix available), and a scan that could not run must
   show as failed in the summary, not as clean.
3. Set `blocking: true`, and add the scan's job (as GitHub names it, `scan / scan` when the game's
   job is called `scan`) to the branch's required checks once that run is green on the branch.
4. Only then remove the game's own image check and take its name off the required checks (a
   required check that no longer runs waits for ever).

## Signed release images (since v0.35.0, K109)

Before a game goes to production its server pulls a signed release image instead of building. Two
parts; nothing changes in a game until it takes them.

**1. The release**, on a version tag, calls the kit's workflow. It builds and pushes the image to
the GitHub container registry, writes a CycloneDX SBOM, and signs both with cosign keyless: the
run's GitHub identity is the proof, and no key exists.

```yaml
on:
  push:
    tags: ['v*.*.*']
permissions:
  contents: read
jobs:
  release:
    uses: weudlll-cyber/seasonal-kit/.github/workflows/release-image.yml@v0.67.6
    permissions:
      contents: read
      packages: write
      id-token: write
```

Inputs, all optional: `image` (default `ghcr.io/<owner>/<repository>`), `dockerfile`, `context`,
`build-args` (one `NAME=value` a line, never a secret), `platforms` (default amd64 and arm64; the
SBOM describes the amd64 one), `version` (default the
tag without its `v`; a dry run's is `dry-run`) and `dry_run` (since v0.48.0, below). Output:
`reference`, the image as `name@sha256:…`, empty for a dry run.

**A dry run (since v0.48.0)** tries the release before there is a tag. With `dry_run: true` the
workflow runs on any ref, builds the same image from the caller's Dockerfile and build arguments,
writes the same CycloneDX SBOM and checks that it lists components, and then stops: it does not log
in to the registry, push, sign or attest, and it writes no tag or release. The linux/amd64 image is
built and loaded into the runner for the SBOM; with more platforms, the others are built too, to
prove they build, and thrown away. `reference` is empty, and the job summary says it was a dry run.
Give it the same `permissions` as a release (the called job asks for them). A game calls it from a
manual workflow, so a Dockerfile or build-argument mistake shows before a tag exists:

```yaml
name: Release dry run
on:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  dry:
    uses: weudlll-cyber/seasonal-kit/.github/workflows/release-image.yml@v0.67.6
    permissions:
      contents: read
      packages: write
      id-token: write
    with:
      dry_run: true
```

Run it from the Actions tab, on a branch or on master. **Only a workflow that is on the default
branch, or that has run once, is offered there and by `gh workflow run`** (GitHub answers 404
otherwise, also for a workflow that exists on your branch), so the first run needs another way in:
a `pull_request` trigger on the game's release workflow itself, path-filtered to the workflow, the
Dockerfile and what it copies, in dry-run mode. The branch that adds the workflow runs it from its
pull request; once it is merged (or has run), `workflow_dispatch` works as above.

```yaml
on:
  workflow_dispatch:
  pull_request:
    paths:
      - '.github/workflows/release-dry.yml'
      - 'Dockerfile'
# …the job as above, with `dry_run: true`: nothing is pushed, signed or tagged on a pull request.
```

The kit proves the dry run on its own
pull requests with the test image (`release-image-dry-test.yml`): it fails if a package of the dry
image exists afterwards. (A tag cannot be written: the workflows hold `contents: read`.)

**Public or private** is one setting, the package's visibility in the registry (the package's
settings page). A private image needs a `docker login ghcr.io` on the server with a token that may
read packages. Either way the signature is entered in Sigstore's public log, which names the
repository and the workflow.

**2. The installer** installs cosign and verifies before it pulls (`ops/lib/image.sh`):

```sh
source "$KIT/ops/lib/image.sh"
sk_cosign_install || exit 1
commit=$(git -C "$SOURCE" rev-parse 'v1.2.0^{commit}')
image=$(SK_IMAGE_REPOSITORY=owner/game SK_IMAGE_COMMIT=$commit \
  sk_image_verify ghcr.io/owner/game:1.2.0) || exit 1
docker pull "$image"
```

`sk_cosign_install` (root, curl) downloads the pinned cosign from its GitHub release over https
and installs it to `/usr/local/bin` (`SK_COSIGN_DIR`) only where it carries the release's
published SHA-256, which the kit pins; already installed, it does nothing. With
`SK_IMAGE_COMMIT` the signature's certificate must name that commit as the one the release ran
from; without it the commit is not compared. Keyless throughout: no signing key exists.

It prints the image by digest only when that digest carries a signature of the kit's release
workflow, at a version tag or a full commit, run in that repository. So a project calls the
workflow at a tag (`@v0.35.0`) or a commit, not at a branch. Anything else stops with one
sentence.

## The ops bundle: `image.sh` on a server that builds nothing (since v0.48.0)

A game's installer needs `sk_cosign_install` and `sk_image_verify` on the server **before** it has
an image, and a server that only pulls has no `node_modules`. Each kit release (from v0.48.0)
therefore carries two files as release assets:

- `seasonal-kit-ops-vX.Y.Z.tar.gz`: `ops/lib/image.sh` and every file it sources (none today),
  under the same relative paths as in the package;
- `seasonal-kit-ops-vX.Y.Z.tar.gz.sha256`: its SHA-256, in `sha256sum -c` form.

The archive is reproducible (`scripts/ops-bundle.sh`: sorted names, fixed times, owner and modes,
no time in the gzip header), so a game can compute the checksum itself from a checkout of the tag
instead of trusting the asset, and the checksum stays the same across the tags where `image.sh`
does not change. Since v0.49.1 the modes are the bundle's own (scripts `rwxr-xr-x`, other files
`rw-r--r--`), not the checkout's: before it, git's 644 on a Windows or Linux checkout and the
755 of the asset gave two checksums for one content. **The value is `69701f77…`, the one the
v0.48.0, v0.48.1 and v0.49.0 assets carry** (they were built with 755): a game that pinned an
asset's checksum keeps its pin; only a game that pinned a value computed from a Linux checkout
(644) changes it to this one, once. `ops/test/ops-bundle.test.sh` builds it from two
checkouts with different modes and compares.

**The script ships in the package (since v0.49.1).** A game that checks its pin in its own
`verify` calls the kit's script instead of rebuilding the `tar` line (the call is in ADOPTION,
"Checking the ops bundle's pin"): `bash node_modules/@seasonal/kit/scripts/ops-bundle.sh vX.Y.Z
"$(mktemp -d)"`. It needs GNU tar, gzip and sha256sum (a Linux runner has them). Nothing is signed and no key exists (K109): **the installer pins the checksum**. The pin is
a line in the game's own repository, changed in the same reviewed PR that moves the kit's version,
so a changed bundle is a change someone read. A download is only as trusted as that pin. The lines also refuse a pin that is not one
64-digit checksum, give up after two minutes and take no more than a megabyte.

The installer's lines (fetch by tag over https, check, refuse on a mismatch), tested by
`ops/test/ops-bundle.test.sh` with a local file server, a wrong checksum, an archive that changed
after the pin and a plain-http address, exactly as they stand here:

<!-- sk-fetch-ops:start -->

```sh
# Set by the game, as part of its kit move: SK_OPS_TAG=v0.48.0, SK_OPS_SHA256=<64 hex digits>.
base=${SK_OPS_BASE:-https://github.com/weudlll-cyber/seasonal-kit/releases/download}
proto='=https'
# The kit's own test serves the bundle from this machine; nothing else may use plain http.
[[ $base =~ ^http://127\.0\.0\.1:[0-9]+$ ]] && proto='=http,https'
# The pin is one checksum and nothing more: sha256sum would skip a malformed line.
[[ $SK_OPS_SHA256 =~ ^[0-9a-f]{64}$ ]] || {
  echo 'ops bundle: the pinned checksum is not 64 hex digits.' >&2
  exit 1
}
archive=$(mktemp) || exit 1
curl -fsSL --proto "$proto" --proto-redir '=https' --tlsv1.2 --max-time 120 --max-filesize 1048576 \
  -o "$archive" "$base/$SK_OPS_TAG/seasonal-kit-ops-$SK_OPS_TAG.tar.gz" 2>/dev/null || {
  rm -f "$archive"
  echo 'ops bundle: it could not be downloaded.' >&2
  exit 1
}
# Checked before anything is unpacked, let alone sourced.
if ! printf '%s  %s
' "$SK_OPS_SHA256" "$archive" | sha256sum -c --status 2>/dev/null; then
  rm -f "$archive"
  echo 'ops bundle: its checksum is not the pinned one, so it is not used.' >&2
  exit 1
fi
KIT=$(mktemp -d) || { rm -f "$archive"; exit 1; }
tar -xzf "$archive" -C "$KIT" --no-same-owner || { rm -rf "$KIT" "$archive"; exit 1; }
rm -f "$archive"
source "$KIT/ops/lib/image.sh"
```

<!-- sk-fetch-ops:end -->

After them the installer goes on as in "Signed release images": `sk_cosign_install`, then
`sk_image_verify`. The repository is public, so no token is needed; the redirect GitHub answers
with stays on https (`--proto-redir`). To read the checksum of a version without the asset, on a
checkout of its tag: `bash scripts/ops-bundle.sh vX.Y.Z "$(mktemp -d)"` and read the `.sha256` it
writes. Cutting a release attaches the two files (docs/RELEASING.md).

## The local website-mode preview (since v0.40.0, K124)

Website-mode parts (the back link, the step badges, the header, the shared call's slot) show only
behind the website. `sk-preview` puts the kit's stand-in website in front of a game's running dev
server, on this computer only, with test members signed in, so the owner can look before a merge.

Each game uses a port of its own (`--port`, in its [ADOPTION.md](ADOPTION.md) section: Mini Games
4410, Cases 4420, Seasonal Party 4430, Bingo 4490), so two previews run side by side and a browser
keeps each game's sign-in apart. The game's public address names the same port. `--port` is required
(since v0.63.2): the preview is a second server, so its port is not the one of the game's
`"seasonalKit"` entry, which is the game server under test (sk-play, sk-compare).

1. Choose a secret for the preview (any 32 letters or more, never the server's) and set it in the
   shell's variable the game reads it from.
2. Start the game in website mode with that secret and the preview's address as its public address
   (each game's variables: [ADOPTION.md](ADOPTION.md), "The local preview").
3. In a second shell with the same variable:

   ```sh
   pnpm exec sk-preview --slug <game> --app http://127.0.0.1:<the game's port> \
     --secret-header <the game's proxy header> --secret-env <that variable> \
     --port <the game's preview port>
   ```

4. It prints the address to open and the members (below). Ctrl+C stops it.

**Several members** (since v0.46.0, K134). A game that needs more than one person (a host and a
player; two players) is looked at as each of them. The preview signs in a list of test members: by
default three (two before v0.50.0), "Preview Host" (may host), "Preview Player" and, since v0.50.0
(K139), "Preview Tester" (a tester for test rounds), or name them, one `--member
"<name>:<role>[:host|tester|host+tester]"` each (roles member, organiser, admin; `host` where the
member may host, `tester` where they are a tester; no e-mail address):

```sh
pnpm exec sk-preview ... --member "Preview Organiser:organiser:host" --member "Preview Player:member"
```

With more than one member the address is `/preview/`: a bar above the game with a link for each
member (reachable by keyboard, 44 px high) and the game below, opened at its website sign-in. A
press on a link makes the game see that member, with no restart. **A browser has one set of
cookies, so it is one member at a time:** a second member at the same time is a second window of
its own, a private window or another browser profile, opened at that member's own address, which
the command also prints (`/login?...&as=<id>`: it signs only that member in, with no bar around
the game). If a game's headers forbid showing it in a frame, use those addresses. One member, or
`--role` and `--can-host` alone (as before v0.46.0), is one plain sign-in without the bar;
`--can-test` makes that one member a tester.

**Test rounds and "Coming soon"** (since v0.50.0, K139). The stand-in sends
`x-acting-user-can-test` with each member's identity (true for a tester and for an admin) and
`x-game-testers-only` with the sign-in's authorize answer, a member's and a guest's, and not on any
other request (since v0.52.0, as the website does; before it, on every request): `false`, or `true`
with `--testers-only` (the game's card is "Coming soon"; from a script,
`startWebsiteStandIn({ testersOnly: [slug] })` and `setTestersOnly(slug, on)` change it while it
runs), and the flag of every game in its season feed's `testersOnly`. A header a browser sends itself is dropped. So a
game tries both: as the tester and as the player, with and without `--testers-only`.

**Switching "Coming soon" while the preview runs** (since v0.53.0). The preview always opens at
`/preview/` (one member too): the bar above the game has a button, "Coming soon: off (turn on)",
that turns the game's card "Coming soon" on and off without a restart; the page then loads again,
the game is signed in anew and hears the new `x-game-testers-only` at its sign-in, and the season
feed says it too. Both K139 states are tried in one session, as the tester and as the player (the
member links in the same bar), with no game-side work and no stand-in of the game's own. It works
from this computer only: a request from another machine, a GET, or a page of another origin is
refused (403). Where the game is meant to be opened without the bar, a member's own address (printed
at the start) signs only them in with no frame.

**What it prints** (since v0.49.1; `startPreview` says it too, to stdout or to the `say` it is
given, so a game's own script shows the same): the address to open, one line per member (name,
role, `may host`, the address that signs only that member in) and the second-window sentence. An
example with the default members (the port is the one given; no secret is ever printed):

```text
Open: http://127.0.0.1:4410/preview/
  Preview Host (member, may host): http://127.0.0.1:4410/login?next=%2Fgames%2Fgame%2Fauth%2Fwebsite&as=1001
  Preview Player (member): http://127.0.0.1:4410/login?next=%2Fgames%2Fgame%2Fauth%2Fwebsite&as=1002
  Preview Tester (member, tester): http://127.0.0.1:4410/login?next=%2Fgames%2Fgame%2Fauth%2Fwebsite&as=1003
A second member needs a second window, a private one or another browser profile.
```

`DEFAULT_MEMBERS` (the three above) is exported from `@seasonal/kit/testing` for a game's own script
that wants to start from them.

**A game that has not started yet.** A page opened before the game answers shows a short page,
"The game is starting", which asks again every 3 seconds and shows the game as soon as it
answers. Anything else the game does not answer (a script's request, a post) still gets 502.

**The website's account feed** (`/api/games/<slug>/account-changes`) answers an empty, valid
`{ "changes": [], "next": "<the cursor asked with>" }` for a game switched on, so a game that
follows it logs no failure, and a real failure stands out. The sync token is not checked: the
preview is on this computer only.

**From a game's own script** (since v0.46.0): `startPreview` is in the testing entry, typed:

```ts
import { startPreview } from '@seasonal/kit/testing';

const preview = await startPreview({
  slug: 'cases',
  app: 'http://127.0.0.1:5486',
  secretHeader: 'X-Sc-Proxy-Secret',
  secret: process.env.SC_PROXY_SECRET ?? '',
  port: 4420,
  members: [
    { name: 'Preview Host', role: 'member', canHost: true },
    { name: 'Preview Player', role: 'member', canHost: false },
    { name: 'Preview Tester', role: 'member', canHost: false, canTest: true },
  ],
  testersOnly: false, // true: the game's card is "Coming soon"
});
console.log(preview.address, preview.memberAddresses);
// ... later: await preview.stop();
```

The preview writes nothing: the game's database changes only as it does for any signed-in member,
so run the game against a database of its own, not the owner's development one (HANDBOOK, K125).
Its call is a stand-in page that says a live call; **the real shared call is seen only on the
website.**
