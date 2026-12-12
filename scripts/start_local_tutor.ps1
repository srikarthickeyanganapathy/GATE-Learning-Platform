param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 1234
)

$ErrorActionPreference = 'Stop'
$modelApi = "http://127.0.0.1:$Port/v1/models"
try {
    $existing = Invoke-RestMethod -Uri $modelApi -TimeoutSec 2
    if ($null -ne $existing.data) {
        Write-Output "A local model server is already running on port $Port."
        return
    }
} catch {
    # The local server has not started yet.
}

$lmStudio = Join-Path $env:USERPROFILE '.lmstudio'
$model = Get-ChildItem (Join-Path $lmStudio 'models') -Recurse -File -Filter 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf' |
    Select-Object -First 1
if (!$model) {
    throw 'Could not find the downloaded Qwen3-4B-Instruct-2507 model.'
}

$backends = Join-Path $lmStudio 'extensions/backends'
$runner = Get-ChildItem $backends -Directory -Filter 'llama.cpp-win-x86_64-vulkan-avx2-*' |
    Sort-Object Name -Descending |
    ForEach-Object { Join-Path $_.FullName 'llama-server.exe' } |
    Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
    Select-Object -First 1
if (!$runner) {
    throw 'Could not find the LM Studio Vulkan backend. Start the local server in LM Studio instead.'
}

$logs = Join-Path (Split-Path $PSScriptRoot -Parent) '.workspace-index'
[void](New-Item -Path $logs -ItemType Directory -Force)
$logFile = Join-Path $logs 'local-tutor.stderr.log'
$arguments = @('--host', '127.0.0.1', '--port', $Port, '--model', ('"' + $model.FullName + '"'),
    '--alias', 'Qwen3-4B-Instruct-2507', '--ctx-size', '8192', '--n-gpu-layers', '99', '--parallel', '1')
$process = Start-Process -FilePath $runner -WorkingDirectory (Split-Path $runner) -ArgumentList $arguments `
    -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logs 'local-tutor.stdout.log') -RedirectStandardError $logFile

for ($attempt = 0; $attempt -lt 12; $attempt++) {
    if ($process.HasExited) { throw "The local model process exited. See $logFile." }
    try {
        $loaded = Invoke-RestMethod -Uri $modelApi -TimeoutSec 2
        if ($loaded.data.id -contains 'Qwen3-4B-Instruct-2507') {
            Write-Output "Qwen3-4B-Instruct-2507 is ready on http://127.0.0.1:$Port."
            return
        }
    } catch {
        Start-Sleep -Milliseconds 500
    }
}
throw "The model server is still starting. Check $logFile and try again."
