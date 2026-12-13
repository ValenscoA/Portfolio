import { profile, projects } from './portfolio.js';

// OCI's SPA fallback only serves project metadata for explicit file URLs.
export const projectPath = (id) => `/projects/${id}.html`;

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
  { path: '/resume', route: 'resume', title: `Resume — ${profile.name}`, description: `View or download ${profile.name}’s resume.` },
];

export const notFound = {
  route: 'missing',
  title: `Page not found — ${profile.name}`,
  description: 'This page does not exist. Return to the portfolio or browse selected projects.',
};

export function pageFor(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  return pages.find((page) => page.path === path || (page.projectId && page.path === `${path}.html`)) ?? notFound;
}

export function pageTags(page) {
  return {
    description: page.description,
    'og:url': page.path ? profile.site + page.path : '',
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
