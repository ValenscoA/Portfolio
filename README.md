# valensco.me

Personal portfolio of Valensco Aurelius. Single-page site built with React 19
and Vite; no backend, no runtime dependencies beyond the bundle.

## Development

```bash
npm install
npm run dev
```

Vite serves on `http://localhost:5199/` (fixed port, see `vite.config.js`).

## Build

```bash
npm run build
npm run preview
```

`npm run build` writes a static site to `dist/`.

## Deployment

The build is static and `vercel.json` pins the framework and output directory,
so the repository can deploy as-is. `base` is relative, which also lets the
bundle run from a subpath on any static host.

## Layout

- `src/components/` — page sections and the boot screen
- `src/styles/` — tokens, base, components, responsive and rendering-tier rules
- `src/data/portfolio.js` — all copy and case-study content
- `src/quality.js` — measured frame-time watchdog that lowers effects on weak GPUs
- `tools/` — headless smoke and performance scripts used during development
