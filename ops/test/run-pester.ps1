# @file   ops/test/run-pester.ps1
# @module ops/test
# @brief  Runs the kit's Pester (5) tests, as CI job `ops` does: one plain command, no `;`.
#
# Responsibility: loads Pester 5 or later (the owner's PC may have an older one: the import then stops the
#                 script with its own message, exit 1) and runs ops/test/pull-backups.Tests.ps1 in CI mode, so
#                 the exit code is the number of failed tests. A file, not a `-Command` string, so
#                 the command guard (which judges a `pwsh -Command` string as a command line) lets
#                 `pwsh -NoProfile -File ops/test/run-pester.ps1` through.
# Source:         new in the kit (v0.58.0, K166); the two statements are the ones CI ran inline.
$ErrorActionPreference = 'Stop'
Import-Module Pester -MinimumVersion 5.0
Invoke-Pester -Path (Join-Path $PSScriptRoot 'pull-backups.Tests.ps1') -CI
