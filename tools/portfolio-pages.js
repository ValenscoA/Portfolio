import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { notFound, pageFor, pages, pageTags } from '../src/data/pages.js';

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function render(html, page) {
  const tags = pageTags(page);
  const metadata = Object.entries(tags).map(([name, value]) =>
    `<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${escape(value)}">`,
  );
  return html.replace('<!-- page-metadata -->', [
    `<title>${escape(page.title)}</title>`,
    `<link rel="canonical" href="${tags['og:url']}">`,
    ...metadata,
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
          const fileName = page === notFound ? '404.html' : page.projectId ? page.path.slice(1) : 'resume.html';
          this.emitFile({ type: 'asset', fileName, source });
        }
      }
    },
    // Keep previously shared extensionless links working in preview.
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        if (path === '/' || /\.[^/]+$/.test(path)) return next();
        const page = pageFor(path);
        if (page !== notFound) {
          req.url = page.projectId ? page.path : page.path === '/' ? '/index.html' : '/resume.html';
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
