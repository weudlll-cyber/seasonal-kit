# @file   ops/test/pull-backups.Tests.ps1
# @module ops/test
# @brief  Pester (5) tests of ops/pull-backups.ps1 against a fake server: no network, no SSH.
#
# Responsibility: the script's rules (DECISIONS K133) on a fake `ssh` and `scp` (small scripts the
#                 script is told to run instead): every file fetched is exit 0; one failed is exit 1
#                 with no partial file left and the others kept; a copy of the wrong size counts
#                 as failed; the newest 30 stay, older ones go on the PC only, and none after a
#                 failed run; a leftover .part of an earlier run is swept; the key is passed on and
#                 never reaches the log; an unreachable server is exit 1 and touches nothing here.
# Source:         new in the kit (v0.45.0). Run by CI job `ops`: pwsh -NoProfile -File
#                 ops/test/run-pester.ps1
BeforeAll {
    $script:Pull = Join-Path $PSScriptRoot '..' 'pull-backups.ps1'
    $script:Tools = Join-Path ([IO.Path]::GetTempPath()) "sk-pull-tools-$([guid]::NewGuid().ToString('N'))"
    New-Item -ItemType Directory -Path $script:Tools | Out-Null
    # The fake server: `ssh` lists the files of $env:SK_FAKE_REMOTE with their sizes, `scp` copies
    # one of them. Both note their arguments in $env:SK_FAKE_CALLS.
    Set-Content -Path (Join-Path $script:Tools 'ssh.ps1') -Value @'
if ($env:SK_FAKE_DOWN -eq '1') { exit 255 }
Add-Content -Path $env:SK_FAKE_CALLS -Value ('ssh ' + ($args -join ' '))
Get-ChildItem -Path $env:SK_FAKE_REMOTE -File | ForEach-Object { '{0} {1}' -f $_.Name, $_.Length }
exit 0
'@
    Set-Content -Path (Join-Path $script:Tools 'scp.ps1') -Value @'
Add-Content -Path $env:SK_FAKE_CALLS -Value ('scp ' + ($args -join ' '))
$name = ($args[-2] -split '/')[-1]
if ($env:SK_FAKE_FAIL -eq $name) { Set-Content -Path $args[-1] -Value 'half'; exit 1 }
if ($env:SK_FAKE_SHORT -eq $name) { Set-Content -Path $args[-1] -Value 'x'; exit 0 }
Copy-Item -Path (Join-Path $env:SK_FAKE_REMOTE $name) -Destination $args[-1]
exit 0
'@

    # Backup number $n (1 is the oldest), named by its UTC time as the kit's backup names it.
    function Backup-Name([int]$n) {
        return 'sbr-prod-{0}T030000Z.tar.age' -f (Get-Date '2026-10-01').AddDays($n).ToString('yyyyMMdd')
    }
    function Add-Backups([string]$Dir, [int[]]$Numbers) {
        New-Item -ItemType Directory -Force -Path $Dir | Out-Null
        foreach ($n in $Numbers) { Set-Content -Path (Join-Path $Dir (Backup-Name $n)) -Value ("backup $n" * 5) }
    }
    # Runs the script on the fake server; returns its exit code.
    function Invoke-Pull([hashtable]$Extra = @{}) {
        $null = & $script:Pull -Server 'backup-pull@example.org' -RemoteDir '/var/backups/sbr/prod' -Prefix 'sbr' `
            -LocalDir $script:Local -SshCommand (Join-Path $script:Tools 'ssh.ps1') `
            -ScpCommand (Join-Path $script:Tools 'scp.ps1') @Extra
        return $LASTEXITCODE
    }
}

AfterAll {
    Remove-Item -Recurse -Force $script:Tools
}

Describe 'pull-backups.ps1' {
    BeforeEach {
        $script:Work = Join-Path ([IO.Path]::GetTempPath()) "sk-pull-work-$([guid]::NewGuid().ToString('N'))"
        $script:Remote = Join-Path $script:Work 'server'
        $script:Local = Join-Path $script:Work 'pc' 'bingo'
        New-Item -ItemType Directory -Path $script:Remote | Out-Null
        $env:SK_FAKE_REMOTE = $script:Remote
        $env:SK_FAKE_CALLS = Join-Path $script:Work 'calls.txt'
        $env:SK_FAKE_DOWN = ''
        $env:SK_FAKE_FAIL = ''
        $env:SK_FAKE_SHORT = ''
    }

    AfterEach {
        Remove-Item -Recurse -Force $script:Work
    }

    It 'fetches every file and exits 0, with its own log' {
        Add-Backups $script:Remote 1, 2, 3
        Invoke-Pull | Should -Be 0
        (Get-ChildItem $script:Local -Filter '*.tar.age').Count | Should -Be 3
        Get-ChildItem $script:Local -Filter '*.part' | Should -BeNullOrEmpty
        (Get-Content (Join-Path $script:Local 'download.log') -Raw) | Should -Match 'Fetching sbr-prod-'
        # The server is read, never changed.
        (Get-ChildItem $script:Remote).Count | Should -Be 3
    }

    It 'exits 1 when one file fails, keeps the others and leaves no partial file' {
        Add-Backups $script:Remote 1, 2, 3
        $env:SK_FAKE_FAIL = Backup-Name 2
        Invoke-Pull | Should -Be 1
        Test-Path (Join-Path $script:Local (Backup-Name 1)) | Should -BeTrue
        Test-Path (Join-Path $script:Local (Backup-Name 3)) | Should -BeTrue
        Test-Path (Join-Path $script:Local (Backup-Name 2)) | Should -BeFalse
        Get-ChildItem $script:Local -Filter '*.part' | Should -BeNullOrEmpty
        (Get-Content (Join-Path $script:Local 'download.log') -Raw) | Should -Match 'FAILED: sbr-prod-'
    }

    It 'counts a copy of the wrong size as failed' {
        Add-Backups $script:Remote 1, 2
        $env:SK_FAKE_SHORT = Backup-Name 1
        Invoke-Pull | Should -Be 1
        Test-Path (Join-Path $script:Local (Backup-Name 1)) | Should -BeFalse
        Get-ChildItem $script:Local -Filter '*.part' | Should -BeNullOrEmpty
    }

    It 'fetches only the newest 30 of 35 on the server' {
        Add-Backups $script:Remote (1..35)
        Invoke-Pull | Should -Be 0
        (Get-ChildItem $script:Local -Filter '*.tar.age').Count | Should -Be 30
        Test-Path (Join-Path $script:Local (Backup-Name 35)) | Should -BeTrue
        Test-Path (Join-Path $script:Local (Backup-Name 5)) | Should -BeFalse
        Test-Path (Join-Path $script:Local (Backup-Name 6)) | Should -BeTrue
    }

    It 'deletes the older ones on the PC only, keeping 30 of 35' {
        Add-Backups $script:Remote (1..35)
        Add-Backups $script:Local (1..35)
        Invoke-Pull | Should -Be 0
        (Get-ChildItem $script:Local -Filter '*.tar.age').Count | Should -Be 30
        Test-Path (Join-Path $script:Local (Backup-Name 5)) | Should -BeFalse
        Test-Path (Join-Path $script:Local (Backup-Name 6)) | Should -BeTrue
        (Get-ChildItem $script:Remote).Count | Should -Be 35
        # Only the listing and copies went to the server, nothing that removes.
        (Get-Content $env:SK_FAKE_CALLS -Raw) | Should -Not -Match '\brm\b|\bdelete\b'
    }

    It 'honours -Keep' {
        Add-Backups $script:Remote (1..5)
        Invoke-Pull @{ Keep = 2 } | Should -Be 0
        (Get-ChildItem $script:Local -Filter '*.tar.age').Count | Should -Be 2
        Test-Path (Join-Path $script:Local (Backup-Name 5)) | Should -BeTrue
    }

    It 'deletes nothing after a run that failed a file' {
        Add-Backups $script:Local (2..32)
        Add-Backups $script:Remote 33
        $env:SK_FAKE_FAIL = Backup-Name 33
        Invoke-Pull | Should -Be 1
        (Get-ChildItem $script:Local -Filter '*.tar.age').Count | Should -Be 31
    }

    It 'sweeps a leftover of an earlier run and leaves other files alone' {
        Add-Backups $script:Remote 1
        New-Item -ItemType Directory -Force -Path $script:Local | Out-Null
        Set-Content (Join-Path $script:Local 'sbr-prod-20260101T030000Z.tar.age.part') 'half'
        Set-Content (Join-Path $script:Local 'notes.txt') 'mine'
        Invoke-Pull | Should -Be 0
        Get-ChildItem $script:Local -Filter '*.part' | Should -BeNullOrEmpty
        Test-Path (Join-Path $script:Local 'notes.txt') | Should -BeTrue
        (Get-Content (Join-Path $script:Local 'download.log') -Raw) | Should -Match 'Swept the leftover'
    }

    It 'passes the key on and never writes it or its path to the log' {
        Add-Backups $script:Remote 1
        $key = Join-Path $script:Work 'id_example'
        Set-Content $key 'KEY-MATERIAL-FOR-THE-TEST'
        $log = Join-Path $script:Work 'logs' 'pull.log'
        Invoke-Pull @{ KeyFile = $key; LogFile = $log } | Should -Be 0
        (Get-Content $env:SK_FAKE_CALLS -Raw) | Should -Match ([regex]::Escape("-i $key"))
        $text = Get-Content $log -Raw
        $text | Should -Not -Match 'KEY-MATERIAL'
        $text | Should -Not -Match ([regex]::Escape($key))
    }

    It 'exits 1 and touches nothing when the server cannot be reached' {
        Add-Backups $script:Local 1
        $env:SK_FAKE_DOWN = '1'
        Invoke-Pull | Should -Be 1
        Test-Path (Join-Path $script:Local (Backup-Name 1)) | Should -BeTrue
        (Get-Content (Join-Path $script:Local 'download.log') -Raw) | Should -Match 'FAILED: Could not reach'
    }

    It 'says so and exits 0 when the server holds no backup yet' {
        Invoke-Pull | Should -Be 0
        (Get-Content (Join-Path $script:Local 'download.log') -Raw) | Should -Match 'No backups on the server'
    }

    It 'still takes the old -Target name for -LocalDir' {
        Add-Backups $script:Remote 1
        $other = Join-Path $script:Work 'old'
        $null = & $script:Pull -Server 'backup-pull@example.org' -RemoteDir '/var/backups/sbr/prod' -Prefix 'sbr' `
            -Target $other -SshCommand (Join-Path $script:Tools 'ssh.ps1') -ScpCommand (Join-Path $script:Tools 'scp.ps1')
        $LASTEXITCODE | Should -Be 0
        Test-Path (Join-Path $other (Backup-Name 1)) | Should -BeTrue
    }

    It 'refuses a prefix or a remote folder that is not plain, before any server call' {
        # With the fake server told to run, as the other tests do: were a check deleted, the script
        # would go on and call it, and fail with another message (or none), not these words.
        $plain = @{ Server = 'backup-pull@example.org'; LocalDir = $script:Local
            SshCommand = (Join-Path $script:Tools 'ssh.ps1'); ScpCommand = (Join-Path $script:Tools 'scp.ps1') }
        { & $script:Pull @plain -RemoteDir '/var/x' -Prefix 'a b' } | Should -Throw -ExpectedMessage '*prefix is letters, digits*'
        { & $script:Pull @plain -RemoteDir '/var/x;rm' -Prefix 'sbr' } | Should -Throw -ExpectedMessage '*absolute path of plain characters*'
        # Neither reached the server: the fake notes every call it gets.
        Test-Path $env:SK_FAKE_CALLS | Should -BeFalse
    }
}
