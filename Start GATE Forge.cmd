@echo off
pushd "%~dp0" || exit /b 1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start_gate_forge.ps1" %*
set "GATE_LAUNCH_EXIT=%ERRORLEVEL%"
popd
if not "%GATE_LAUNCH_EXIT%"=="0" pause
exit /b %GATE_LAUNCH_EXIT%
