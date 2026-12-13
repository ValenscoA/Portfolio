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

Deploy `dist` at the site root. Project and writing links include `.html`
so their social previews work even on hosts with a single-page fallback.
The build also publishes `sitemap.xml`, `robots.txt` and page-specific JSON-LD.

On OCI, keep the existing Caddy site address, `root` and deployment webhook
`handle`. Replace the static fallback and site access log with an `import`
of this repository’s `Caddyfile` at site scope, outside the webhook handle.
Validate the full server configuration before reloading. The import serves
extensionless links, returns `404.html` with status 404, and logs document
requests without client IPs, headers, or query strings. Set `PORTFOLIO_LOG`
to change the log path. Count direct page requests (not visitors or in-app
transitions) with:

```sh
jq -r 'select(.status == 200 and .document) | .document' /var/log/caddy/portfolio.json | sort | uniq -c | sort -rn
```

## Layout

- `src/components/` — page sections and the boot screen
- `src/styles/` — tokens, base, components, responsive and rendering-tier rules
- `src/data/portfolio.js` — all copy and case-study content
- `src/quality.js` — measured frame-time watchdog that lowers effects on weak GPUs
- `tools/` — headless smoke and performance scripts used during development
