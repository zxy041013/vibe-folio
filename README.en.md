# VIBE.LAB // UNIT-01

<p align="center">
  <strong>Industrial Hardware Lab · 120FPS Sequence-Driven Interactive Portfolio Starter</strong><br />
  <a href="https://zxy041013.github.io/vibe-folio/">Live Demo</a> · <a href="./README.md">简体中文</a> · <a href="./README.en.md">English</a>
</p>

![VIBE.LAB Hero Preview](./docs/preview-hero.jpg)

> Inspired by Teenage Engineering & Braun industrial design, combining **192-frame single-take 360° optical tracking**, a **zero-rerender 120FPS Direct-DOM cinema engine**, a **modular capability deck with Web Audio synth pads**, and a **`⌘K` command palette** — ready to customize in 5 minutes.

---

## Key Features

- **00 / SIGNAL — Single-Take 192-Frame 360° Optical Tracking**: Smooth desktop cursor & mobile touch drag tracking, autonomous idle patrol after 3.8s inactivity, and coarse-to-fine progressive `ImageBitmap` streaming with versioned `force-cache`.
- **01 / LOG — Spec Sheet & Engineering Changelog**: Zero-rerender 96-frame background motion paired with selectable HTML spec sheet, timeline steps, and an inline `SYNC: AUTO / HOLD` toggle.
- **02 / LAB — Modular Capability Deck**: 3 switchable hardware capability modules, 12-segment LED telemetry meters, a built-in zero-asset **Web Audio 4-key synth pad**, and one-click filtered jump into the Archive.
- **03 / ARCHIVE — Dual View Modes**: Switch seamlessly between scroll-linked **Filmstrip** and Swiss catalog **Index** views, with category filters, technical **Dossier** modals, fullscreen lightbox zoom, and `← / → / ESC` keyboard controls.
- **04 / UPLINK — Communication Terminal**: Live UTC+8 hardware clock, one-click clipboard email copy, and social uplinks.
- **Industrial HUD Controls**:
  - 3 live hardware accent channels (`SIGNAL` Orange / `PHOSPHOR` Teal / `COBALT` Blue)
  - Instant **ZH / EN bilingual toggle** with `localStorage` persistence
  - Optional Web Audio tactile click SFX toggle
  - Global `⌘K` / `Ctrl+K` Command Palette, `1`–`5` numeric act shortcuts, and a dedicated mobile bottom quick-jump dock
- **Progressive Sanity CMS**: Works out of the box with local TypeScript data and automatically hydrates from Sanity CMS when `.env` credentials are supplied.

---

## Quick Start

```bash
npm install
npm run dev      # http://localhost:4173
npm run build    # Type-check + production bundle
```

---

## Customize in 5 Minutes

- `src/config/site.ts` — Brand name, headlines, email, social links, and navigation
- `src/data/resume.ts` — Bio, skills, and career changelog entries
- `src/data/works.ts` — Portfolio projects, categories, covers, and galleries
- `src/lib/i18n.ts` — English copy & Modular Capability Lab specs

---

## Custom AI Video Pipeline (Arc-Length Uniform Resampling)

Raw AI videos often stall at start/end or vary speed mid-clip when scrubbed by scroll. `scripts/prepare-media.mjs` measures per-frame optical pixel deltas, trims static dead zones, and resamples frames at **equal cumulative motion arc-length**.

1. Generate your custom character assets following [prompts/aigc-prompts.md](./prompts/aigc-prompts.md).
2. Drop raw clips into `raw-media/`:
   - `raw-media/hero-oneshot.mp4` — 8s single-take 360° closed-loop head-sweep video
   - `raw-media/bio-scroll.mp4` — Act 01 scroll transition video
   - `raw-media/sofa-scroll.mp4` — Act 02 workstation transition video
   - `raw-media/outro.mp4` — Act 04 zero-gravity outro video
3. Run the bundled FFmpeg pipeline:

```bash
npm run prepare-media
```

---

## Deploy

Ready for one-click deployment on **Netlify** (`netlify.toml` included), **Vercel**, or **Cloudflare Pages**:

- **Build Command**: `npm run build`
- **Publish Directory**: `dist`

## License

[MIT](./LICENSE)
