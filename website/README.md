# Touchy website

Responsive React + TypeScript + Vite, Tailwind CSS 4, GSAP, and Lucide icons. The shadcn-compatible project uses `@/components/ui` and `@/lib/utils`.

```sh
npm install
npm run dev
npm run build
```

`dist/` is the static production output. No API keys or backend services are required. Preview actions use local example data and never control the real desktop.

The original Blinky repository did not contain the deployed landing-page source. This website recreates the provided live site's product sections and interactive concepts with Touchy branding. It is a new React implementation, not a claim to possess the original Next.js source.

The supplied footer lives in `src/components/ui/motion-footer.tsx`; its original theme-adaptive effects are retained in `motion-footer.css`. The copy and links are adapted for Touchy and Windows/Linux. Reduced-motion, keyboard, and small-screen behavior have explicit fallbacks.

Website UI: `src/App.tsx`. Styles and Tailwind theme: `src/styles.css`. Logo: `public/touchy-mark.svg`. Full app setup: `../docs/TOUCHY-SETUP.md`.

For Vercel, select `website` as the project root, `npm run build` as the build command, and `dist` as the output. The Sites manifest is for this edition's private preview and is not needed by Vercel.

## Supplied design, restored literally

The footer now uses the supplied JSX structure, spacing classes, magnetic-motion constants, scroll trigger timings, diagonal marquee, giant background wordmark, heartbeat badge, and three-part credit bar. Text, platform icons, and destinations are Touchy-specific. The standalone original demonstration is available at `/footer-demo`; the same footer appears on the complete homepage. Privacy, terms, support, and Windows/Linux setup links have working destinations. Reduced-motion and compact-screen safeguards preserve access to the controls.

## Monochrome opening screen

The homepage now begins directly with “Ready to begin?” on a white canvas with black text and grey glass effects. The rest of the site and logo use monochrome colors. IBM Plex Sans replaces the previous display/body fonts, with IBM Plex Mono for code. Decorative italic typography has been removed. Product information and interactive previews continue below the opening screen. The standalone preview also opens directly on this screen.

## Neutral icons

Windows emblems and GitHub logo glyphs have been removed from the website. Platform and upstream labels remain as text. Logo-like star decorations were removed, and media previews use a neutral audio waveform rather than a branded-looking music note. Touchy’s own hand mark and ordinary interface controls remain.

## Interactive product previews — November 7, 2026

The live site now includes Blinky-inspired hands-on interactions implemented for Touchy:

- A command palette opened from the initial screen, the product CTA, the clickable keyboard, or Ctrl + Shift + Space. It supports keyboard browsing, supported task matching, an execution ledger, pause/continue/stop, and result previews.
- A clickable keyboard that also highlights physical key presses. Selecting Ctrl, Shift, then Space summons the palette.
- Quick-action routines with an animated observe/plan/act ledger, real pause/resume/cancel state, replay/reset, category filters, and distinct result previews.
- A linked companion simulation: playback, volume, URL delivery, and brightness controls on the phone update the example desktop immediately. Entered URLs are validated but never visited by the preview.

All actions remain local browser simulations. No credentials, microphone access, real desktop control, or additional backend services are required. Touchy's monochrome palette, IBM Plex typography, initial Ready to begin composition, and removal of third-party logo glyphs remain in place.
