# Run only on an isolated build runner. This installs and removes its own test copy.
$ErrorActionPreference = 'Stop'
if (-not $env:GITHUB_ACTIONS) { throw 'Installer smoke test is restricted to the isolated GitHub Actions runner.' }
$RepoPath = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Installer = Get-ChildItem -LiteralPath (Join-Path $RepoPath 'target\release\bundle\nsis') -Filter '*-setup.exe' | Select-Object -First 1
if (-not $Installer) { throw 'No Windows installer was built.' }
$Destination = Join-Path $env:RUNNER_TEMP 'TouchyInstallerSmoke'
$RunnerRoot = (Resolve-Path -LiteralPath $env:RUNNER_TEMP).Path.TrimEnd('\') + '\'
if (-not ([IO.Path]::GetFullPath($Destination)).StartsWith($RunnerRoot, [StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid smoke-test destination.' }
if (Test-Path -LiteralPath $Destination) { throw 'Smoke-test directory already exists; refusing to replace it.' }
$Process = Start-Process -FilePath $Installer.FullName -ArgumentList '/S',("/D=" + $Destination) -WindowStyle Hidden -Wait -PassThru
if ($Process.ExitCode -ne 0) { throw "Installer returned $($Process.ExitCode)." }
$Required = @('touchy.exe','python_runtime\Python313\python.exe','python\touchy_chat.py','python\ai_setup.py','common\python\main.py','weights\omniparser\icon_detect\model.onnx')
foreach ($Relative in $Required) { if (!(Test-Path -LiteralPath (Join-Path $Destination $Relative))) { throw "Installed file missing: $Relative" } }
$Python = Join-Path $Destination 'python_runtime\Python313\python.exe'
& $Python -I -c 'import ssl, requests, sounddevice, vosk; print("Bundled Python dependencies loaded")'
if ($LASTEXITCODE -ne 0) { throw 'Bundled Python dependency check failed.' }
$Status = '{"action":"status"}' | & $Python (Join-Path $Destination 'python\touchy_chat.py') | ConvertFrom-Json
if (!$Status.ok -or $Status.provider -ne 'Groq' -or $Status.configured) { throw 'Fresh-install chat configuration is incorrect.' }
# Verify the installed executable can open its native chat window on this runner.
# No API key is supplied, so this does not establish live Groq access.
$env:TOUCHY_WAKE_ENABLED = '0'
$env:BLINKY_BACKGROUND_SERVER = '0'
$NativeProcess = Start-Process -FilePath (Join-Path $Destination 'touchy.exe') -WorkingDirectory $Destination -WindowStyle Hidden -PassThru -RedirectStandardError (Join-Path $env:RUNNER_TEMP 'touchy-native-stderr.txt') -RedirectStandardOutput (Join-Path $env:RUNNER_TEMP 'touchy-native-stdout.txt')
$NativeWindowVerified = $false
try {
  for ($Attempt = 0; $Attempt -lt 20; $Attempt++) {
    Start-Sleep -Seconds 1
    $NativeProcess.Refresh()
    if ($NativeProcess.HasExited) { throw "Installed Touchy exited during startup ($($NativeProcess.ExitCode))." }
    if ($NativeProcess.MainWindowTitle -eq 'Touchy Chat') { $NativeWindowVerified = $true; break }
  }
  if (!$NativeWindowVerified) { throw 'Installed Touchy did not open its native chat window.' }
} finally {
  $NativeProcess.Refresh()
  if (!$NativeProcess.HasExited) { & taskkill.exe /PID $NativeProcess.Id /T /F | Out-Null }
}
$Signature = Get-AuthenticodeSignature -LiteralPath $Installer.FullName
$Report = @{ installer=$Installer.Name; sha256=(Get-FileHash -LiteralPath $Installer.FullName -Algorithm SHA256).Hash; installedFilesVerified=$true; bundledPythonVerified=$true; chatStatusVerified=$true; nativeWindowVerified=$NativeWindowVerified; signature=$Signature.Status.ToString(); liveGroqChatVerified=$false; nativeChatIpcVerified=$false; smartAppControlCompatibleVerified=$false }
$Report | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $Installer.Directory.FullName 'installer-check.json') -Encoding utf8
$Uninstall = Join-Path $Destination 'uninstall.exe'
if (Test-Path -LiteralPath $Uninstall) { Start-Process -FilePath $Uninstall -ArgumentList '/S' -WindowStyle Hidden -Wait | Out-Null }
Write-Host 'Installer extraction, bundled runtime, and unconfigured Groq chat checks passed. Native UI and live Groq access remain separate checks.'
