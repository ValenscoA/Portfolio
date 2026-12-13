# valensco.me

Personal portfolio of Valensco Aurelius, built with React 19 and Vite.
The static site uses public GitHub data and the [Last.fm Last Played](https://github.com/biancarosa/lastfm-last-played)
feed. When no track is public, the contact section links to the Last.fm profile.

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

Deploy `dist` at the site root. Each `/projects/<id>.html` page has its own
title, description and 1200 × 630 share image in `public/social`. The resume
is available at `/resume`. For extensionless links on OCI, configure Caddy
to try `{path}` and `{path}.html` before serving `404.html` with a 404 status.

## Layout

- `src/components/` — page sections and the boot screen
- `src/styles/` — tokens, base, components, responsive and rendering-tier rules
- `src/data/portfolio.js` — all copy and case-study content
- `src/quality.js` — measured frame-time watchdog that lowers effects on weak GPUs
- `tools/` — headless smoke and performance scripts used during development
