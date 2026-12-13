import { profile, projects, writing } from './portfolio.js';

// OCI's SPA fallback only serves project metadata for explicit file URLs.
export const projectPath = (id) => `/projects/${id}.html`;
export const articlePath = (slug) => `/writing/${slug}.html`;

const home = {
  path: '/',
  route: 'home',
  title: `${profile.name} — Community Manager & Developer`,
  description: 'Portfolio of Valensco Aurelius, Community Manager at OpenKodo and a Computer Science student at Sunway University building full-stack applications, AI tooling, and developer infrastructure.',
};

export const pages = [
  home,
  ...projects.map(({ id, title, description }) => ({
    path: projectPath(id),
    route: 'home',
    projectId: id,
    title: `${title} — ${profile.name}`,
    description,
    image: `${profile.site}/social/${id}.png`,
  })),
  ...writing.map((article) => ({
    path: articlePath(article.slug),
    route: 'article',
    article,
    title: `${article.title} — ${profile.name}`,
    description: article.note,
    image: `${profile.site}/social/${article.projectId}.png`,
  })),
  { path: '/resume', route: 'resume', title: `Resume — ${profile.name}`, description: `View or download ${profile.name}’s resume.` },
];

export const notFound = {
  route: 'missing',
  title: `Page not found — ${profile.name}`,
  description: 'This page does not exist. Return to the portfolio or browse selected projects.',
};

export function pageFor(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/index.html') return home;
  return pages.find((page) => page.path === path || page.path === `${path}.html` ||
    (page.route === 'resume' && path === `${page.path}.html`)) ?? notFound;
}

export function structuredData(page) {
  if (page === notFound) return '[]';
  const person = {
    '@type': 'Person',
    '@id': `${profile.site}/#person`,
    name: profile.name,
    url: `${profile.site}/`,
    sameAs: [profile.github, profile.linkedin, profile.x],
  };
  const type = page.article ? 'Article' : page.projectId ? 'CreativeWork' : page === home ? 'ProfilePage' : 'WebPage';
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': type,
    url: profile.site + page.path,
    name: page.title,
    description: page.description,
    image: page.image,
    ...(page.article || page.projectId ? { author: person } : { mainEntity: person }),
    headline: page.article?.title,
    articleBody: page.article?.sections.map(({ text }) => text).join('\n\n'),
  }).replaceAll('<', '\\u003c');
}

export function pageTags(page) {
  return {
    description: page.description,
    'og:url': page.path ? profile.site + page.path : '',
    'og:type': page.article ? 'article' : 'website',
    'og:title': page.title,
    'og:description': page.description,
    'og:image': page.image ?? '',
    'twitter:card': page.image ? 'summary_large_image' : 'summary',
    'twitter:title': page.title,
    'twitter:description': page.description,
    'twitter:image': page.image ?? '',
    robots: page === notFound ? 'noindex' : 'index,follow',
  };
}
