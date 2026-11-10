# Touchy Chat — Groq

Touchy opens a dedicated chat window with a monochrome interface, conversation history stored on this device, Markdown replies, a multiline composer, and a Stop reply control. The tray menu offers Open chat and Desktop tools separately.

Open **Chat settings**, enter your own Groq API key, choose a chat model, and select **Test connection & save**. The default is `llama-3.1-8b-instant`; Load available models retrieves the current list from Groq. The connection test sends a short completion request and can use credits. The key is saved in the desktop installation's local `.env` configuration, which is plain text; it is excluded from source exports and chat history. Chat prompts and recent conversation context are sent to Groq. No OpenAI key or Ollama installation is required.

This is Touchy's Groq-powered chat interface, not the official ChatGPT application. Text chat has no desktop-control tools. Select **Desktop tools** for the existing screen and app actions. Voice, automatic startup, and desktop automation need native runtime verification separately.

## Windows installer build

`.github/workflows/touchy-windows.yml` prepares dependencies, builds the NSIS installer on an isolated Windows runner, installs its own test copy, and checks bundled files, Python dependencies, and unconfigured chat status. The artifact is explicitly labelled an **unsigned test installer**. The workflow has not yet been run, and no verified installer is available from this change yet.

Windows Application Control blocks execution of local Rust build scripts on the current laptop. Windows security settings have not been changed. Building elsewhere does not establish that an unsigned installer will run on a computer protected by Smart App Control. A trusted signing/distribution process remains required for that claim.

The installer no longer runs the add-on setup wizard or opens LAN firewall rules automatically. The legacy optional setup helper defaults Ollama to unchecked.

## Verification

- Frontend TypeScript and production build: passed.
- Python chat, provider setup, and wake-policy tests: 43 passed, using local HTTP fixtures and fake test credentials.
- Browser chat flow through the actual Python worker and a local fixture provider: passed (11 checks). The native bridge was stubbed for these checks.
- Live Groq access: not tested; no consumer API key supplied.
- Native compilation, installed UI, microphone commands, and signed distribution: not verified.
