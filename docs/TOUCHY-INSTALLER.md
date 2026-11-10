# Installing the Touchy Windows test build

The private Windows build runs at [Touchy-desktop Actions](https://github.com/shubhanshuambashta-code/Touchy-desktop/actions). An installer is available only after the build and installation checks succeed. The artifact is labelled `Touchy-Windows-x64-unsigned-test-installer`.

1. Sign in to the GitHub account that owns the private repository and download the successful run's artifact.
2. Extract the artifact ZIP and open the `Touchy_…_x64-setup.exe` file. This ZIP contains the installer; it is separate from the website's older source ZIP.
3. Complete installation and open Touchy. Microsoft WebView2 is required; the installer can bootstrap it if it is missing, which requires internet access.
4. In **Chat settings**, enter your Groq key and select **Test connection & save**. The app does not include a shared key or a free provider subscription.

The chat worker's Python runtime is bundled. You do not need to build the source or install Ollama to use Groq text chat. Optional integrations in Desktop tools can have additional requirements; their presence in the app does not establish that those integrations have been configured or verified.

Closing the chat window hides it while Touchy stays in the tray. Select **Open chat** in the tray to reopen it, or **Exit** to stop Touchy. Voice-command transcription requires separate speech-provider configuration. Native microphone operation and automatic startup have not been verified by these installer checks.

## Signing status

This build is an unsigned test build. It has not been verified as compatible with Smart App Control on the current laptop, where Windows Application Control blocks local Rust build executables. No Windows security setting was changed. Do not treat a successful build on the isolated runner as a trusted-signing certificate or a guarantee that Windows will permit the download to run.

## Key and history storage

Chat history is stored locally in the app's WebView storage; Clear chat history removes it from that interface. Prompts and recent context are sent to Groq for replies. The API key is saved separately in the installation's local `.env` file as plain text. It is excluded from source exports and browser chat history. Avoid sharing that file.
