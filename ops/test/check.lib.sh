# shellcheck shell=bash
# shellcheck disable=SC2154  # `work` and `LOG` belong to the test that sources this file
# @file   ops/test/check.lib.sh
# @brief  The check helpers every ops test shares (one copy, audit 2026-12-26, 04-2).
#
# Responsibility: sourced by the ops tests, never run alone: the failure count, `ok`, `bad`, `equals`, `said`
#                 (the last call's output, $work/out, holds a text), `called` and `uncalled` (the calls recorded in
#                 $LOG), `there` and `gone` (a path), `stub` (a stand-in tool in $work/bin) and `finish` (the summary
#                 and the exit status, last in a test). The test sets `work` and `LOG` before it uses a helper that
#                 reads them.
# Source:         the helpers ops/test/admin.lib.sh, host-baseline.test.sh, backup-url.test.sh and the others each
#                 had a copy of.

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

# stub <tool>: the script on stdin becomes the tool in $work/bin (the test puts that folder first on PATH).
stub() {
  {
    printf '#!/usr/bin/env bash\n'
    cat
  } >"$work/bin/$1"
  chmod 0755 "$work/bin/$1"
}

# finish: the last line of a test.
finish() {
  [[ $failures -eq 0 ]] || { echo "$failures checks failed"; exit 1; }
  echo 'all checks passed'
}
