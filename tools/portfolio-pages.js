import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { notFound, pageFor, pages, pageTags, structuredData } from '../src/data/pages.js';
import { profile } from '../src/data/portfolio.js';

function pageFile(page) {
  if (page === notFound) return '404.html';
  if (page.path === '/') return 'index.html';
  const path = page.path.slice(1);
  return path.endsWith('.html') ? path : `${path}.html`;
}

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function render(html, page) {
  const tags = pageTags(page);
  const metadata = Object.entries(tags).map(([name, value]) =>
    `<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${escape(value)}">`,
  );
  return html.replace('<!-- page-metadata -->', [
    `<title>${escape(page.title)}</title>`,
    page.path ? `<link rel="canonical" href="${tags['og:url']}">` : '<link rel="canonical">',
    ...metadata,
    `<script id="page-schema" type="application/ld+json">${structuredData(page)}</script>`,
  ].join('\n'));
}

export function portfolioPages() {
  return {
    name: 'portfolio-pages',
    enforce: 'post',
    transformIndexHtml(html, context) {
      if (context.server) return render(html, pageFor(context.originalUrl?.split('?')[0] ?? '/'));
      return html;
    },
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      const html = index.source;
      for (const page of [...pages, notFound]) {
        const source = render(html, page);
        if (page.path === '/') index.source = source;
        else {
          this.emitFile({ type: 'asset', fileName: pageFile(page), source });
        }
      }
      const urls = pages.map(({ path }) => `  <url><loc>${escape(profile.site + path)}</loc></url>`);
      this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>'].join('\n'),
      });
      this.emitFile({
        type: 'asset', fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nSitemap: ${profile.site}/sitemap.xml\n`,
      });
    },
    // Keep previously shared extensionless links working in preview.
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        if (path === '/' || /\.[^/]+$/.test(path)) return next();
        const page = pageFor(path);
        if (page !== notFound) {
          req.url = `/${pageFile(page)}`;
          return next();
        }
        try {
          const html = await readFile(resolve(server.config.root, server.config.build.outDir, '404.html'));
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(html);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
