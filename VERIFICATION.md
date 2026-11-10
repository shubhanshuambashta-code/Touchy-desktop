# Touchy verification — November 6, 2026

## Passed

- Website dependency installation, strict TypeScript check, and production Vite build.
- Desktop frontend dependency installation, TypeScript check, and production Vite build.
- Browser interaction checks: command execution simulation; Windows/Linux switching; file search, empty state, and selection; vision-scanner toggle; quick-action categories, selection, and preview; Android companion switching; FAQ expansion; documentation dialog and Escape dismissal; footer privacy link.
- Responsive checks at 320, 375, 768, 1024, and 1440 pixels: no horizontal overflow; mobile navigation works.
- Animated cinematic footer renders; reduced-motion layout remains visible.
- No browser JavaScript page errors during those checks.
- Three Python regression tests: Touchy's executable is excluded as an automation target; the upstream executable stays excluded; ordinary editor windows remain valid targets.
- Modified Python automation modules parse successfully.

## Platform changes

- Linux-only JavaScript tooling is optional, allowing desktop dependencies to install on Windows.
- Removed the unused, unconditional Linux daemon dependency from the Windows Tauri application.
- Split Windows NSIS and Linux Debian/AppImage configurations.
- Linux development/release launchers build the daemon and the app can locate the bundled daemon.
- New Touchy app identity, packaged binary name, display names, tray tooltip, logos, and colors.
- Automation window filters recognize the renamed Touchy app.

## Not verified here

This Windows environment has Node.js and Python but lacks Bun, Cargo, and rustc. The native Tauri application and Windows installer were not built or launched. No Linux runtime was available. Linux packages, clean-machine installation, real screen capture, keyboard/mouse control, voice, configured AI providers, Android pairing, and optional integrations therefore remain unverified.

The source includes setup scripts for Windows and Linux. These checks establish frontend and selected code behavior; they do not establish native feature parity across operating systems. Use `docs/TOUCHY-SETUP.md` and `node scripts/touchy-doctor.mjs` on the target machine.

## Known inherited behavior

- Superseded by the November 7 voice update: the default listener now recognizes Touchy / Hey Touchy. The old Hey Blinky ONNX file remains as a legacy source asset.
- The desktop runtime starts its inherited observer/voice services; background tray availability does not imply capture only on request.
- Some packages print upstream deprecation/bundle-size notices during installation or build. Those are separate from the passing TypeScript and build checks.
- The supplied GitHub repository did not include the deployed Next.js landing-page source. The Touchy website is a new React recreation of its sections and interactions.

## Literal footer update

The supplied footer layout was restored with Touchy-specific content. Browser checks confirmed a 1000px footer in a 1000px viewport, 96px/900 desktop heading typography, 40px horizontal and 20px vertical primary-pill padding, the heartbeat animation, all five links, and the credit bar. Privacy/terms/support dialogs, platform setup links, and back-to-top work. Responsive checks passed at 320, 375, 768, 1024, and 1440px, including reduced motion. The standalone `/footer-demo` reproduces the supplied scroll-reveal example. No browser page errors or failed HTTP responses were observed in these checks.

## Monochrome and typography update

Checked that “Ready to begin?” is visible at scroll position zero, with the site navigation below the first 1000px desktop screen. There is one introduction and no duplicate footer. IBM Plex Sans loaded successfully; the opening heading uses weight 600. White, grey, and black styling covers the page and website logo. Linux setup, Explore navigation, the command preview, privacy dialog, and the standalone preview work. Checks at 320, 375, 768, 1024, and 1440px found no horizontal overflow. The browser reported no JavaScript page errors or failed HTTP responses.

## Neutral icon update

Removed Windows/GitHub glyphs, decorative stars, and music-note glyphs from the website. The production build passed. Browser checks confirmed the glyphs are absent, Windows selection works without a brand emblem, the upstream attribution link is retained, and the mobile page has no horizontal overflow or JavaScript page errors.

## Interactive preview update — November 7, 2026

Production TypeScript/Vite builds and browser flow checks passed. Verified command-palette opening from buttons and the keyboard shortcut, input focus, successful sample task completion, unsupported-query messaging, Escape dismissal and focus restoration. Verified the clickable keyboard, action progress freezing during pause, resume, replay, cancellation/reset, distinct file/media/lighting/export results, and category filtering. Companion controls update simulated desktop playback, volume, URL delivery, and lighting; unsupported URL protocols are rejected without navigation. Responsive checks passed at 320, 375, 768, 1024, and 1440px, including reduced motion. No browser page errors or failed HTTP responses occurred. Existing brand-logo removals remain intact.

## Touchy voice activation — November 7, 2026

The default native wake process now launches `python/touchy_wake.py`, using the bundled Vosk English model and exact Touchy / Hey Touchy phrase matching. The existing command-bar voice event and pause/resume protocol are retained. The listener has confidence gating, cooldown, stale-audio rejection, an off switch, and parent-pipe shutdown. The legacy Hey Blinky asset is retained but is not the default listener.

Twenty Python policy/control/setup tests passed, including disabled listening without microphone access. The actual model loaded successfully on Windows with Python 3.14. Eleven synthetic WAV integration checks passed: four positive samples (Touchy, Hey Touchy, slow Touchy, fast Touchy) emitted wake events; seven negative samples (Hey Blinky, touch, touching, coffee, open my notes, do not touch it, a touchy subject) did not. Full-vocabulary decoding replaced an initial restricted grammar after that grammar falsely accepted “touch”. The desktop frontend TypeScript/Vite build passed.

No microphone was opened for verification. Native Rust/Tauri compilation and live microphone behavior on Windows and Linux remain unverified because the native toolchain is absent. Synthetic speech does not establish accuracy across voices, accents, or noisy rooms. Voice-provider credentials are still needed for command transcription after waking. Setup and configuration are documented in `docs/TOUCHY-VOICE.md`.

## First-run AI setup — November 7, 2026

Added a first-run gate before the desktop command bar for unconfigured installations, plus Settings → AI setup to reopen it. API mode is recommended for convenience and typical speed, with hardware/network/model qualifications. Consumers choose Groq, OpenAI, DeepSeek, or a custom OpenAI-compatible endpoint and enter their own keys. No consumer-facing OmniRoute default is imposed. The owner’s incomplete OmniRoute address preset is stored only in the private `.env`, which is excluded from shared archives.

The API and local-model paths discover models through the selected endpoint, require a successful text reply before saving, preserve unrelated speech credentials, and support back/skip/error recovery. Changing providers clears the old key. Ollama’s download button opens the official installer page; downloaded local models are selected through its OpenAI-compatible endpoint. Models ending in `:cloud` are excluded from local selection. The desktop custom-provider final-synthesis path now preserves the selected endpoint and model rather than falling through to a hardcoded Ollama configuration.

All 33 Python tests passed: 13 AI setup HTTP/client tests plus the 20 existing voice policy tests. AI tests used an actual temporary local HTTP server and test-only credentials to verify authorization, model discovery, exact model selection, unknown-model/rate-limit/invalid-key errors, redirect handling, response validation, and the actual custom AI client. Desktop and website TypeScript/production builds passed. Python syntax checks passed for the changed modules.

Browser checks passed for provider choice and clearing old keys, masked inputs, invalid-key recovery without saving, model discovery, successful test/save, retaining existing speech credentials, reopening setup, the private owner preset, back/skip without saving, and the Ollama download handoff. Desktop setup layouts were checked at 375, 560, and 760px; website layouts at 320, 375, 768, 1024, and 1440px. Website API/local toggles and official links work, collect no credentials, and produced no page errors. The removed Blinky relationship FAQ remains absent. Screenshot review caught and corrected inherited heading colors on the new light panels.

Desktop UI browser checks stubbed the Tauri bridge and mounted the actual setup component; they do not establish a native Rust build or native IPC success. No real cloud key was available, and Ollama/native runtime installation, real provider access, speech-provider integration, microphone-command execution, and OS startup activation remain unverified or pending. The delivered artifact remains source plus frontend builds, not a verified native installer. See `docs/TOUCHY-AI-SETUP.md`.

## Website Windows setup recovery — November 10, 2026

The download section and Docs share explicit Windows folder, setup, and launch instructions; Support also explains the reported errors. Users are told to extract the source, open PowerShell from the folder containing setup.ps1/run.ps1/package.json, complete setup with `-SkipMobile`, then use run.ps1 with `-NoDocker -NoMobile`. The guide explains System32/wrong-directory errors, missing Bun or stale PATH, and native C++ build prerequisites. An optional browser-only folder field generates a safely quoted Set-Location command; invalid paths and the Windows System32 directory cannot produce copyable commands.

Production TypeScript/Vite build passed. Browser checks passed for both copy buttons, spaces/apostrophes/dollar expressions in folder paths, invalid-folder handling, troubleshooting disclosure, Docs, preserved Linux instructions, and widths 320/375/768/1024/1440px. No page errors occurred. The website now uses Rollup’s documented WebAssembly replacement because Windows Application Control blocked the native Rollup module; no OS security policy was changed. These checks did not install or execute the native desktop runtime.

## Website source ZIP download — November 10, 2026

Added an actual source download in the download section, with size, progress, cancellation, failure recovery, and source-edition labeling. The complete release is 174807964 bytes, SHA-256 b8b7fc0faf9b981e58cc57b0065d702be489606ed2523ad6cfd0299a3ddd03a4. It includes source and bundled model assets, excluding private .env, Git metadata, local Python runtimes, Rust build output, dependencies, generated download assets, and root user data. Static hosting serves 21 verified parts assembled by the browser into Touchy-source.zip.

The real complete ZIP downloaded in headless Edge and matched the release checksum. A forced failed request recovered on retry. Layouts passed at 320/375/768/1440px with no page errors. Production TypeScript/Vite build passed. The source release is not a native installer and still requires platform prerequisites and AI configuration.
