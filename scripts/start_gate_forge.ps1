param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot -Parent
$site = 'http://127.0.0.1:5174/'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$vite = Join-Path $project 'node_modules\vite\bin\vite.js'
$website = $null
$lockHeld = $false

Add-Type -AssemblyName System.Net.Http
$handler = [System.Net.Http.HttpClientHandler]::new()
$handler.UseProxy = $false
$handler.AllowAutoRedirect = $false
$http = [System.Net.Http.HttpClient]::new($handler)
$http.Timeout = [TimeSpan]::FromSeconds(2)
$startupLock = [Threading.Mutex]::new($false, 'Local\GateForgeCS.Startup')

function Read-LocalResponse([string]$Url) {
    try {
        return $http.GetAsync($Url).GetAwaiter().GetResult()
    } catch {
        return $null
    }
}

function Test-GateWebsite {
    $response = Read-LocalResponse $site
    if ($null -eq $response) { return $false }
    try {
        return $response.IsSuccessStatusCode -and
            $response.Content.ReadAsStringAsync().GetAwaiter().GetResult().Contains('<title>GATE Forge CS')
    } finally {
        $response.Dispose()
    }
}

function Start-GateModel {
    $configured = $env:FORGE_LOCAL_MODEL_URL
    if ($configured -and $configured.TrimEnd('/') -ne 'http://127.0.0.1:1234/v1') {
        Write-Host 'Using the model server configured in FORGE_LOCAL_MODEL_URL.'
        return
    }
    $response = Read-LocalResponse 'http://127.0.0.1:1234/v1/models'
    if ($response) {
        $response.Dispose()
        Write-Host 'Reusing the local model server on port 1234.'
        return
    }
    try {
        & (Join-Path $PSScriptRoot 'start_local_tutor.ps1')
    } catch {
        Write-Warning "The website can open while the local tutor is unavailable. $($_.Exception.Message)"
    }
}

try {
    try {
        $lockHeld = $startupLock.WaitOne([TimeSpan]::FromSeconds(90))
    } catch [Threading.AbandonedMutexException] {
        $lockHeld = $true
    }
    if (-not $lockHeld) { throw 'GATE Forge is still starting in another window.' }

    if (-not (Test-GateWebsite)) {
        if (-not (Test-Path -LiteralPath $vite -PathType Leaf)) {
            Write-Host 'Installing the website dependencies from package-lock.json...'
            Push-Location -LiteralPath $project
            try {
                & npm.cmd ci
                if ($LASTEXITCODE -ne 0) { throw 'npm ci could not install the website dependencies.' }
            } finally {
                Pop-Location
            }
        }
        $website = Start-Process -FilePath $node -WorkingDirectory $project -ArgumentList @('node_modules/vite/bin/vite.js') -NoNewWindow -PassThru
        $deadline = [DateTime]::UtcNow.AddSeconds(60)
        while (-not (Test-GateWebsite)) {
            if ($website.HasExited) { throw 'GATE Forge could not start. Check the Vite error above.' }
            if ([DateTime]::UtcNow -ge $deadline) { throw 'GATE Forge did not become ready within 60 seconds.' }
            Start-Sleep -Milliseconds 300
        }
    }

    Start-GateModel
    $tutor = Read-LocalResponse ($site + 'api/local-tutor')
    if ($tutor) {
        try {
            if ($tutor.IsSuccessStatusCode) {
                $model = (ConvertFrom-Json -InputObject $tutor.Content.ReadAsStringAsync().GetAwaiter().GetResult()).model
                Write-Host "Local AI tutor ready: $model"
            } else {
                Write-Warning 'The local AI tutor is not ready. Check the model server and try again from the website.'
            }
        } finally {
            $tutor.Dispose()
        }
    }
    Write-Host "GATE Forge: $site"
    if (-not $NoBrowser) { Start-Process $site }
    $startupLock.ReleaseMutex()
    $lockHeld = $false

    if ($website) {
        Write-Host 'Keep this window open while studying. Press Ctrl+C to stop the website.'
        while (-not $website.WaitForExit(500)) {}
        if ($website.ExitCode -ne 0) { exit $website.ExitCode }
    }
} finally {
    if ($lockHeld) { $startupLock.ReleaseMutex() }
    if ($website -and -not $website.HasExited) { Stop-Process -InputObject $website }
    $startupLock.Dispose()
    $http.Dispose()
}
