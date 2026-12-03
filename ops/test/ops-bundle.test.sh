#!/usr/bin/env bash
# @file   ops/test/ops-bundle.test.sh
# @brief  The ops bundle of a kit release is reproducible and complete, and the installer lines in
#         docs/OPERATIONS.md fetch it by tag and refuse anything but the pinned checksum (v0.48.0).
#
# Responsibility: builds the bundle twice with scripts/ops-bundle.sh and compares the bytes; checks
#                 it holds ops/lib/image.sh and that image.sh sources nothing the bundle lacks;
#                 starts a file server on 127.0.0.1 (node, stopped at the end) and runs the lines
#                 between the sk-fetch-ops markers of docs/OPERATIONS.md, exactly as written, with:
#                 the right checksum (the bundle is unpacked and image.sh sourced), a wrong
#                 checksum, an archive that changed after the pin, a tag the server does not have,
#                 and a plain-http address that is not this machine (refused before any
#                 connection). A refusal says one sentence, unpacks nothing, sources nothing and
#                 leaves no temporary file. Run: bash ops/test/ops-bundle.test.sh (CI job `ops`).
#                 Everything it makes, the server included, is removed.
# Depends on:     bash, GNU tar, gzip, curl, sha256sum, node
set -euo pipefail

kit=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d)
server=''
trap '[[ -z $server ]] || kill "$server" 2>/dev/null || true; rm -rf "$work"' EXIT

failures=0
ok() { printf '  ok   %s\n' "$1"; }
bad() { printf '  FAIL %s\n' "$1"; failures=$((failures + 1)); }
equals() { if [[ $2 == "$3" ]]; then ok "$1"; else bad "$1: got [$2]"; fi; }

tag=v9.9.9
mkdir "$work/serve" "$work/again" "$work/tmp"

# --- the bundle -------------------------------------------------------------------------------
bash "$kit/scripts/ops-bundle.sh" "$tag" "$work/serve"
bash "$kit/scripts/ops-bundle.sh" "$tag" "$work/again"
archive=$work/serve/seasonal-kit-ops-$tag.tar.gz
sum=$(cut -d' ' -f1 "$archive.sha256")
equals 'the checksum file names the archive, as sha256sum -c reads it' \
  "$(cd "$work/serve" && sha256sum -c --status "seasonal-kit-ops-$tag.tar.gz.sha256" && echo yes)" yes
equals 'built twice: the same bytes' "$(sha256sum <"$work/again/seasonal-kit-ops-$tag.tar.gz")" \
  "$(sha256sum <"$archive")"
# Two checkouts of the same content with other file modes (git holds 644; Linux may show 755; a
# Windows checkout has none): one checksum, and the scripts' modes in the archive are fixed.
for mode in 644 755; do
  mkdir -p "$work/co$mode/scripts" "$work/co$mode/ops/lib" "$work/out$mode"
  cp "$kit/scripts/ops-bundle.sh" "$work/co$mode/scripts/ops-bundle.sh"
  cp "$kit/ops/lib/image.sh" "$work/co$mode/ops/lib/image.sh"
  chmod "$mode" "$work/co$mode/ops/lib/image.sh"
  bash "$work/co$mode/scripts/ops-bundle.sh" "$tag" "$work/out$mode"
done
equals 'checkouts with other file modes: the same bytes' \
  "$(sha256sum <"$work/out644/seasonal-kit-ops-$tag.tar.gz")" \
  "$(sha256sum <"$work/out755/seasonal-kit-ops-$tag.tar.gz")"
equals 'and the same as the kit checkout: the modes are the bundle'"'"'s own' \
  "$(sha256sum <"$work/out755/seasonal-kit-ops-$tag.tar.gz")" "$(sha256sum <"$archive")"
equals 'a script is rwxr-xr-x, owner 0' \
  "$(tar -tvzf "$archive" --numeric-owner | cut -d' ' -f1,2)" '-rwxr-xr-x 0/0'
equals 'it holds image.sh under its package path, and nothing else' \
  "$(tar -tzf "$archive")" 'ops/lib/image.sh'
# What image.sh sources must be in the bundle: today it sources nothing.
sourced=$(grep -nE '^[[:space:]]*(source|\.)[[:space:]]' "$kit/ops/lib/image.sh" || true)
equals 'image.sh sources nothing the bundle lacks (add it to BUNDLE_FILES if it starts to)' "$sourced" ''
if bash "$kit/scripts/ops-bundle.sh" 1.2.3 "$work/serve" 2>/dev/null; then
  bad 'a tag without its v is refused'
else ok 'a tag without its v is refused'; fi

# --- the installer's lines, as the docs have them ---------------------------------------------
sed -n '/sk-fetch-ops:start/,/sk-fetch-ops:end/p' "$kit/docs/OPERATIONS.md" |
  sed -e '/^```/d' -e '/^<!--/d' >"$work/lines.sh"
equals 'the docs hold the lines' "$(grep -c 'sha256sum -c' "$work/lines.sh")" 1

node -e '
const http = require("http"), fs = require("fs"), path = require("path");
http.createServer((q, r) => {
  fs.readFile(path.join(process.argv[1], path.basename(q.url.split("?")[0])), (e, d) => {
    if (e) { r.statusCode = 404; r.end(); } else r.end(d);
  });
}).listen(0, "127.0.0.1", function () { fs.writeFileSync(process.argv[2], String(this.address().port)); });
' "$work/serve" "$work/port" &
server=$!
# Up to a minute (node on a loaded runner took over ten seconds once, master CI 47210229477), and
# no wait at all for a server that has already died.
for _ in $(seq 1 600); do
  [[ -s $work/port ]] && break
  kill -0 "$server" 2>/dev/null || break
  sleep 0.1
done
[[ -s $work/port ]] || { echo 'the file server did not start'; exit 1; }
local_base=http://127.0.0.1:$(<"$work/port")

# install <tag> <sha256> <base>: the lines run in their own shell; status, words and what they left.
install() {
  rm -rf "$work/tmp" && mkdir "$work/tmp"
  status=0
  out=$(TMPDIR=$work/tmp SK_OPS_TAG=$1 SK_OPS_SHA256=$2 SK_OPS_BASE=$3 bash -c \
    'set -euo pipefail; source "$1"; declare -F sk_image_verify >/dev/null && echo SOURCED' _ \
    "$work/lines.sh" 2>"$work/err") || status=$?
  said=$(<"$work/err")
  left=$(find "$work/tmp" -mindepth 1 -maxdepth 1 | wc -l | tr -d ' ')
}
# refused <what> <sentence>: the last install stopped with exactly that and left nothing behind.
refused() {
  equals "$1: stops" "$status" 1
  equals "$1: one sentence" "$said" "$2"
  equals "$1: nothing sourced" "$out" ''
  equals "$1: nothing left behind" "$left" 0
}

install "$tag" "$sum" "$local_base"
equals 'the pinned checksum: installed and sourced' "$out" SOURCED
equals 'the pinned checksum: nothing said' "$said" ''
equals 'the pinned checksum: only the unpacked kit is left' "$left" 1

install "$tag" "$(printf '0%.0s' {1..64})" "$local_base"
refused 'a wrong checksum' 'ops bundle: its checksum is not the pinned one, so it is not used.'

# A bundle that changed after the pin: another archive under the tag the installer asks for.
printf 'echo not the kit\n' >"$work/other.sh"
tar -czf "$work/serve/seasonal-kit-ops-v9.9.8.tar.gz" -C "$work" other.sh
install v9.9.8 "$sum" "$local_base"
refused 'an archive that changed after the pin' \
  'ops bundle: its checksum is not the pinned one, so it is not used.'

install v9.9.7 "$sum" "$local_base"
refused 'a tag the server does not have' 'ops bundle: it could not be downloaded.'

install "$tag" "$sum" http://example.org
refused 'plain http beyond this machine' 'ops bundle: it could not be downloaded.'

# A host smuggled behind the loopback's look is not the loopback.
install "$tag" "$sum" http://127.0.0.1:1@example.org
refused 'a loopback look-alike address' 'ops bundle: it could not be downloaded.'

# A pin that sha256sum would half skip (a second line of its own) is no pin.
empty=$(sha256sum </dev/null | cut -d' ' -f1)
install "$tag" "$(printf '%s  /dev/null\nx' "$empty")" "$local_base"
refused 'a pin that is not one checksum' 'ops bundle: the pinned checksum is not 64 hex digits.'

if ((failures > 0)); then
  printf '\n%d check(s) failed\n' "$failures"
  exit 1
fi
printf '\nall checks passed\n'
