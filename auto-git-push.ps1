param(
    [switch]$RunOnce
)

$ErrorActionPreference = "Stop"
$RepositoryPath = "C:\Users\31282\Desktop\JS"
$Branch = "main"
$Remote = "origin"
$IntervalSeconds = 3600
$LogDirectory = Join-Path $RepositoryPath "logs"
$LogFile = Join-Path $LogDirectory "git-auto-push.log"

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")

    if (-not (Test-Path -LiteralPath $LogDirectory)) {
        New-Item -ItemType Directory -Path $LogDirectory -Force | Out-Null
    }

    $line = "[{0:yyyy-MM-dd HH:mm:ss}] [{1}] {2}" -f (Get-Date), $Level, $Message
    $line | Tee-Object -FilePath $LogFile -Append
}

function Invoke-GitAutoPush {
    try {
        Set-Location -LiteralPath $RepositoryPath

        if (-not (Test-Path -LiteralPath (Join-Path $RepositoryPath ".git"))) {
            throw "No .git directory found; skipped this run."
        }

        $changes = @(git status --porcelain)
        if ($LASTEXITCODE -ne 0) {
            throw "Unable to read Git working-tree status."
        }
        if ($changes.Count -eq 0) {
            Write-Log "No file changes; skipped commit and push."
            return
        }

        Write-Log "Detected $($changes.Count) change(s); staging files."
        git add .
        if ($LASTEXITCODE -ne 0) {
            throw "git add failed."
        }

        git diff --cached --quiet
        if ($LASTEXITCODE -eq 0) {
            Write-Log "No staged changes; skipped commit and push."
            return
        }
        if ($LASTEXITCODE -ne 1) {
            throw "Unable to inspect staged changes."
        }

        $message = "Auto push at {0:yyyy-MM-dd HH:mm:ss}" -f (Get-Date)
        git commit -m $message
        if ($LASTEXITCODE -ne 0) {
            throw "git commit failed."
        }
        Write-Log "Commit created: $message"

        git push $Remote $Branch
        if ($LASTEXITCODE -ne 0) {
            throw "git push $Remote $Branch failed; local commit was retained and the next run will retry."
        }
        Write-Log "Successfully pushed to $Remote/$Branch."
    }
    catch {
        Write-Log $_.Exception.Message "ERROR"
    }
}

do {
    Invoke-GitAutoPush
    if (-not $RunOnce) {
        Write-Log "The next check will run in one hour."
        Start-Sleep -Seconds $IntervalSeconds
    }
} while (-not $RunOnce)
