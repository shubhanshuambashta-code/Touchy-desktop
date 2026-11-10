!macro NSIS_HOOK_PREINSTALL
  ; Stop any running blinky processes to release file locks on update/overwrite
  DetailPrint "Stopping existing Touchy processes..."
  nsExec::ExecToLog 'powershell -Command "Get-Process -Name touchy -ErrorAction SilentlyContinue | Stop-Process -Force; Get-Process | Where-Object { $_.Path -like ''*AppData\Local\Touchy*'' } | Stop-Process -Force -ErrorAction SilentlyContinue"'

  ; Purge old runtime and module directories to avoid stale/colliding files from previous installations
  DetailPrint "Cleaning previous installation files..."
  RMDir /r "$INSTDIR\python_runtime"
  RMDir /r "$INSTDIR\common"
  RMDir /r "$INSTDIR\python"
  RMDir /r "$INSTDIR\windows"
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; Groq configuration is handled by the app's first-run Chat settings.
  ; No Ollama/add-on installer or LAN firewall rules are run automatically.
!macroend
