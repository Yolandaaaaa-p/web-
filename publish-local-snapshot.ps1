$ErrorActionPreference = "Stop"

$RepositoryPath = "C:\Users\31282\Desktop\JS"
$ExpectedRemoteMain = "f5cb67489e418f8f8d4c5ce9b5203b8d80c7ed34"

Set-Location -LiteralPath $RepositoryPath

if (-not (Test-Path -LiteralPath (Join-Path $RepositoryPath ".git"))) {
    throw "No .git directory found."
}

# This is intentionally a one-time, guarded overwrite. It refuses to run if
# GitHub main has changed since it was last inspected.
git push "--force-with-lease=refs/heads/main:$ExpectedRemoteMain" origin HEAD:main
if ($LASTEXITCODE -ne 0) {
    throw "Publish stopped. The remote may have changed, or GitHub is unreachable; no unguarded force push was attempted."
}

Write-Output "Local main now replaces GitHub main. Start auto-git-push.ps1 for hourly normal pushes."
