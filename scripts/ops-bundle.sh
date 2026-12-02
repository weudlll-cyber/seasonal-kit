#!/usr/bin/env bash
# @file   scripts/ops-bundle.sh
# @brief  Builds the ops bundle that is attached to each kit release: what an installer needs on a
#         server that builds nothing, as one archive with its SHA-256 (v0.48.0, BACKLOG 131).
#
# Responsibility: `bash scripts/ops-bundle.sh vX.Y.Z [outdir]` writes
#                 seasonal-kit-ops-vX.Y.Z.tar.gz and seasonal-kit-ops-vX.Y.Z.tar.gz.sha256 into
#                 outdir (default: the current folder). The archive holds ops/lib/image.sh
#                 (`sk_cosign_install`, `sk_image_verify`) under the same relative path it has in
#                 the package, and every file image.sh sources (none today; ops/test/ops-bundle.
#                 test.sh fails if it starts to source a file that is not listed here). It is
#                 reproducible: sorted names, fixed times, owner and modes, no name or time in the
#                 gzip header, so the same files give the same checksum on any machine, and the
#                 checksum does not change between two tags whose image.sh is the same. The tag only
#                 names the files. It signs nothing: the installer pins the checksum (keyless; no
#                 key exists, K109), docs/OPERATIONS.md "The ops bundle".
# Depends on:     bash, GNU tar, gzip, sha256sum
# Source:         new in the kit.
set -euo pipefail

# The bundle's files, relative to the repository's root. One place; the test reads this line.
BUNDLE_FILES=(ops/lib/image.sh)

die() {
  printf 'ops-bundle: %s\n' "$*" >&2
  exit 1
}

tag=${1:-}
out=${2:-.}
[[ $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die 'pass the kit tag, like v0.48.0.'
[[ -d $out ]] || die "$out is not a folder."
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
name=seasonal-kit-ops-$tag.tar.gz
out=$(cd "$out" && pwd)

for file in "${BUNDLE_FILES[@]}"; do
  [[ -f $root/$file ]] || die "$file is missing."
done

tar --sort=name --mtime='2000-01-01 00:00:00 UTC' --owner=0 --group=0 --numeric-owner \
  --mode='u=rwX,go=rX' -C "$root" -cf - "${BUNDLE_FILES[@]}" | gzip -n -9 >"$out/$name"
# The checksum file is in `sha256sum -c` form, next to the archive it names.
(cd "$out" && sha256sum "$name" >"$name.sha256")
