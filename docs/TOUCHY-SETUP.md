# Touchy setup

Touchy is a rebranded source edition of [Blinky](https://github.com/KingSahil/Blinky), with a separate responsive React website in `website/`. The desktop app retains the upstream Tauri/Rust, Python, and Android implementations.

## Website

```sh
cd website
npm install
npm run dev
# Production files:
npm run build
```

The default preview is http://127.0.0.1:4173. The built website is in `website/dist`. Deploy that directory to any static host. `website/vercel.json` includes static SPA routing for a separate Vercel deployment.

The website demos are browser simulations. They do not run desktop actions, access the microphone, or connect to the real application. Setup links describe the source edition. No unbuilt executable is presented as a download.

## Windows desktop

The first-run screen lets each user choose API keys or Ollama. API settings offer Groq, OpenAI, DeepSeek, or a custom OpenAI-compatible provider; enter your own key and test a selected model before saving. The Ollama path opens its official download page and checks installed local models. See [TOUCHY-AI-SETUP.md](TOUCHY-AI-SETUP.md). You can reopen it with **Settings → AI setup**.

Use Windows 10/11 x64, Bun 1.3+, a current stable Rust toolchain, Python 3.11+, Visual Studio C++ Build Tools with the Windows SDK, and WebView2. Run setup from the extracted Touchy root:

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1
# Configure .env with an AI provider and any required keys, then:
bun run dev:no-docker -- --no-mobile
```

The setup script can install dependencies and download optional tools; read its output. Do not enter keys into the website. For a full development session including configured Docker search and mobile services, use `bun run dev`.

Build an installer **on Windows**, after setup:

```powershell
bun run build:windows
```

Tauri uses `common/src-tauri/tauri.windows.conf.json`. The packaged app is named Touchy and its binary is `touchy.exe`. Installer output is under the Cargo target release bundle directory. The legacy Cargo package name remains `blinky` for compatibility with existing scripts and imports.

## Linux desktop

Use a supported desktop environment, Bun 1.3+, Rust, Python 3.11+, and your distribution's Tauri dependencies. On Debian/Ubuntu these normally include WebKitGTK 4.1, libayatana-appindicator3, librsvg, patchelf, compiler tools, and pkg-config. Audio/vision features also require appropriate GStreamer, Tesseract, and input/capture packages. Follow `linux/quick_start.md` for your environment.

```sh
bash setup.sh
# Configure .env, then:
bun run dev:no-docker -- --no-mobile
```

The dev launcher builds the native Linux daemon first. The backend is Hyprland-first; X11 and other Wayland compositors have different capture, accessibility, shortcut, and input requirements. See `docs/LINUX-PORT-ROADMAP.md`. Do not assume parity across all Linux distributions.

Build Linux packages **on Linux**, after setup:

```sh
bun run build:linux
```

This builds the daemon and then the desktop app. `tauri.linux.conf.json` selects Debian/AppImage targets, Linux resources, and the daemon binary. A packaged Linux installation still needs a usable Python runtime and installed Python requirements; the supplied Windows Python runtime is not used on Linux. Source setup is the recommended path until installers have been tested on clean target machines.

## Keep Touchy available

Touchy is a desktop application, not a required browser extension. Closing a window hides it; the process remains available in the tray. Use Ctrl+Shift+Space or Ctrl+Shift+Enter to toggle the command bar, or choose Open from the tray. Use Exit to stop it.

For a development launch that starts with the command window hidden:

```sh
bun run desktop:background
```

This does not configure OS startup. To launch at login, configure startup deliberately on your own machine after a tested install. Global shortcuts may conflict with desktop-environment bindings.

The desktop app starts a UI observer and the local Touchy wake listener. Say **“Touchy”** or **“Hey Touchy”**, pause until voice input starts, then speak your request. The bundled Vosk model replaces the old Hey Blinky wake detector in the default launch path. Set `TOUCHY_WAKE_ENABLED=0` in .env and restart to disable wake listening. Staying in the tray is not the same as capturing only on demand. See `docs/TOUCHY-VOICE.md` for dependencies, microphone selection, checks, and voice-provider setup.

## Branding and compatibility

- New Touchy hand logo, mint/charcoal colors, desktop icons, wordmarks, tray tooltip, display names, and website metadata.
- `app.touchy.desktop` desktop identity and `app.touchy.remote` Android identity distinguish this edition from the upstream app.
- Internal `BLINKY_*` environment names, `blinky://` events, Rust crate names, file paths, and saved-data identifiers remain intact to preserve integration behavior.
- Mobile branding is included, but Android builds require the SDK and a configured build/signing account. Upstream Expo project ownership was removed from `app.json`.
- Original contributor attribution and upstream URLs are retained in the source.

## Verify your machine

```sh
node scripts/touchy-doctor.mjs
```

The doctor checks tool availability. It does not prove that capture, microphone access, networking, AI providers, or native input work on a particular machine. Run a small task in the actual installed app to validate those paths.

## UI component integration

The supplied cinematic footer is in `website/src/components/ui/motion-footer.tsx`, with theme styles in `motion-footer.css` and a standalone example in `demo.tsx`. Its GSAP context and pointer listeners clean up on unmount; reduced-motion and small-screen fallbacks remain readable without animation.

The website supports TypeScript, Tailwind CSS 4, `@/` aliases, `src/lib/utils.ts`, and a shadcn `components.json`. Here `/components/ui` resolves to `website/src/components/ui`. Keeping reusable primitives there makes shadcn imports and generated components resolve consistently. No additional shadcn setup is required; add future primitives with `npx shadcn@latest add <component>` from `website/`.

The existing desktop UI remains in `common/frontend/src` with its own CSS. It shares Touchy branding but does not embed a marketing footer inside the command overlay.
