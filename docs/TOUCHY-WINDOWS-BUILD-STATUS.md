# Windows build status — November 10, 2026

- Microsoft Visual Studio Build Tools 2022 with the C++ workload and Windows SDK was installed successfully. The installer reports complete, launchable, and no reboot required.
- MSVC link.exe is present. A small Rust program compiled and linked successfully, resolving the original missing-linker error.
- Running that compiled program was blocked by Windows Application Control.
- The actual desktop check (`cargo check --manifest-path common/src-tauri/Cargo.toml --locked`) now reaches quote v1.0.47 and is blocked from executing its build script with OS error 4551: “An Application Control policy has blocked this file.”
- Smart App Control is enabled on this computer. No Windows security policy was changed. A permitted development/build environment and an appropriate trusted-signing/distribution approach are needed before native execution can be verified here.
- The private AI provider configuration is set to Groq. Its API key still needs to be entered privately in desktop settings or the local .env. Existing credentials were preserved.
- No Ollama installation was performed. Ollama was not found in PATH, the checked standard executable locations, or registered installed-app entries.

This does not establish native launch, voice-chat, microphone-command execution, or automatic startup success. The website remains usable independently.

Microsoft documents unsigned-app handling and the lack of individual-app bypasses in its [Smart App Control FAQ](https://support.microsoft.com/en-us/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions).
