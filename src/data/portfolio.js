// Each screenshot ships twice: WebP first, the original format as a fallback
// for the shrinking set of browsers without it. Both are capped at the size the
// preview actually draws, because a 1800px banner in a 560px slot cost 462KB of
// someone's connection to look identical.
import carbonShot from '../assets/dsh-carbon.png';
import carbonShotWebp from '../assets/dsh-carbon.webp';
import koveShot from '../assets/kove.png';
import koveShotWebp from '../assets/kove.webp';

export const profile = {
  name: 'Valensco Aurelius',
  wordmark: 'valensco.me',
  initials: 'VA',
  eyebrow: 'Portfolio · Malaysia',
  availability: 'Open to internships',
  lead: '3rd year Computer Science student at Sunway University. I build full-stack applications and AI tooling.',
  heroRoles: [
    'Full-stack applications',
    'Local-first AI tooling',
    'macOS & desktop systems',
    'Developer infrastructure',
  ],
  email: 'hello@valensco.me',
  github: 'https://github.com/ValenscoA',
  linkedin: 'https://www.linkedin.com/in/valenscoa/',
  x: 'https://x.com/valvalrel',
  resume: 'https://valensco.me/resume',
  site: 'https://valensco.me',
  locationShort: 'MY · UTC+8',
  location: 'Malaysia · UTC+8',
  idEyebrow: 'At a glance',
  idTitle: 'Computer Science student at Sunway University',
  idMeta: [
    { label: 'University', value: 'Sunway University' },
    { label: 'Studying', value: 'Computer Science' },
    { label: 'GitHub', value: '@ValenscoA' },
    { label: 'Focus', value: 'Full-stack & AI' },
  ],
  contactTitle: "Let's build something together.",
  contactNote:
    "I'm open to internship opportunities, collaboration and projects.",
};

export const navItems = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'writing', label: 'Writing' },
  { id: 'contact', label: 'Contact' },
];

export const boardOrder = ['about', 'work', 'writing', 'contact'];

export const nowItems = [
  {
    label: 'Building',
    title: 'Kove',
    tag: 'Swift · AppKit',
    note: 'A notch-native macOS panel that ships in public.',
  },
  {
    label: 'Learning',
    title: 'Rust and systems',
    tag: 'Rust · SQLite',
    note: 'Moving past the renderer: SSE from a Rust backend, SQLite history, keys in the OS vault.',
  },
  {
    label: 'Status',
    title: 'Open to internship opportunities',
    tag: '2026 Cohort',
    note: 'Full-stack or AI tooling.',
  },
];

export const skillGroups = [
  {
    label: 'Primary',
    items: ['TypeScript', 'JavaScript', 'React', 'Node.js'],
  },
  {
    label: 'Backend & data',
    items: ['Python', 'Java', 'SQL', 'SQLite', 'Express'],
  },
  {
    label: 'Desktop',
    items: ['Swift', 'SwiftUI', 'Rust', 'Tauri', 'Vue 3'],
  },
  {
    label: 'Tools & hardware',
    items: ['Docker', 'Git', 'Linux', 'Arduino', 'Raspberry Pi'],
  },
];

export const SKILL_ALIASES = {
  React: ['React', 'React 19'],
  'Vue 3': ['Vue 3'],
  'Node.js': ['Node.js'],
  JavaScript: ['JavaScript'],
  Swift: ['Swift'],
  SwiftUI: ['SwiftUI'],
  Rust: ['Rust'],
  Tauri: ['Tauri 2'],
  SQLite: ['SQLite'],
  Express: ['Express 5'],
  Docker: ['Docker'],
};

export function matchesProjectSkill(project, skill) {
  if (!skill) return true;
  const names = SKILL_ALIASES[skill] ?? [skill];
  return project.stack.some((tech) => names.includes(tech));
}

export const projectCategories = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI & CLI' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'web', label: 'Full-Stack' },
];

export const projects = [
  {
    id: 'dsh-carbon',
    title: 'dsh-carbon',
    year: '2026',
    repo: 'ValenscoA/dsh-carbon',
    stars: 3,
    category: 'ai',
    badge: 'npm · 65 tests',
    preview: 'carbon',
    image: carbonShot,
    imageWebp: carbonShotWebp,
    imageWidth: 900,
    imageHeight: 900,
    imageAlt: 'dsh-carbon banner: a pixel-art whale above the dsh-carbon wordmark',
    imageFit: 'contain',
    description:
      'A DeepSeek Harness plugin that estimates the carbon footprint of your sessions from token counts, with sourced factors and an honest confidence range instead of one confident number.',
    stack: ['JavaScript', 'Node.js', 'npm', 'CLI'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/dsh-carbon' },
      { label: 'npm', href: 'https://www.npmjs.com/package/dsh-carbon' },
    ],
  },
  {
    id: 'kove',
    title: 'Kove',
    year: '2026',
    repo: 'ValenscoA/Kove',
    stars: 5,
    category: 'desktop',
    badge: 'macOS · Universal DMG',
    preview: 'kove',
    image: koveShot,
    imageWebp: koveShotWebp,
    imageWidth: 1400,
    imageHeight: 490,
    imageAlt: 'Kove banner: the app icon beside the Kove wordmark and a Dynamic Island for macOS tagline',
    imagePosition: '14% center',
    description:
      'A Dynamic Island for macOS: a black pill fused to the notch that expands into Apple Music playback or Command Code usage, and never takes focus.',
    stack: ['Swift', 'SwiftUI', 'AppKit', 'macOS'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/Kove' },
      { label: 'Download', href: 'https://github.com/ValenscoA/Kove/releases' },
    ],
  },
  {
    id: 'relay-ai',
    title: 'Relay',
    year: '2026',
    repo: 'ValenscoA/relay-ai',
    stars: 1,
    category: 'ai',
    badge: 'Tauri 2 · Rust SSE',
    preview: 'relay',
    description:
      'A local-first desktop workspace for chatting with and comparing OpenAI-compatible models: React inside Tauri, streaming from Rust, SQLite history, keys in the OS vault.',
    stack: ['Tauri 2', 'Rust', 'React 19', 'SQLite'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/relay-ai' },
    ],
  },
  {
    id: 'notemanager',
    title: 'Note Manager',
    year: '2026',
    repo: 'ValenscoA/notemanager',
    stars: 0,
    category: 'web',
    badge: 'Vue 3 · Express 5',
    preview: 'notes',
    description:
      'A notes workspace built as an internship pre-task: a Vue frontend over an Express API, SQLite persistence, search, themes, and honest loading and error states.',
    stack: ['Vue 3', 'Express 5', 'SQLite', 'Docker'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/notemanager' },
      { label: 'Live demo', href: 'https://notemanager-snowy.vercel.app' },
    ],
  },
];

export const cases = {
  'dsh-carbon': {
    kicker: 'Case study · 2026',
    title: 'dsh-carbon',
    summary:
      'A DeepSeek Harness plugin that estimates the carbon footprint of a session from token counts, built around a sourced methodology and a confidence range rather than one confident number.',
    points: [
      'Grounded the estimate in published DeepSeek factors, and showed the low/high band plus how many sessions had no published energy measurement at all.',
      'Shipped two surfaces from one model: a terminal report and a web panel with per-session stripes, token-versus-emissions bars, equivalents, and a fleet/Azure switch.',
      'Published on npm with 65 tests; a single character map in lib/core/whale.mjs draws both the panel and the exported card.',
    ],
    stack: ['JavaScript', 'Node.js', 'npm', 'CLI'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/dsh-carbon' },
      { label: 'npm package', href: 'https://www.npmjs.com/package/dsh-carbon' },
    ],
  },
  kove: {
    kicker: 'Case study · 2026',
    title: 'Kove',
    summary:
      'A Dynamic Island for macOS. A borderless panel sits on the notch, showing what is playing or how much Command Code usage is left, without ever taking focus.',
    points: [
      'Pinned a click-through NSPanel above the menu bar: clicks land only on the pill, it joins every space, and a 4 Hz watchdog yields to full-screen apps.',
      'Abstracted players behind a MediaPlayer protocol, so Apple Music and Spotify are single-file adapters driven by their own change notifications.',
      'Generated the app icon, menu-bar glyph, and README banner from Swift scripts instead of hand-exported assets; shipped a universal signed DMG.',
    ],
    stack: ['Swift', 'SwiftUI', 'AppKit', 'macOS'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/Kove' },
      { label: 'Releases', href: 'https://github.com/ValenscoA/Kove/releases' },
    ],
  },
  'relay-ai': {
    kicker: 'Case study · 2026',
    title: 'Relay',
    summary:
      'A local-first desktop workspace for chatting with and comparing OpenAI-compatible models, with the network traffic kept out of the WebView.',
    points: [
      'Streamed SSE from the Rust backend into a React renderer, with stop-generation and isolated failures when comparing models side by side.',
      'Kept conversations, attempts, and usage metrics in SQLite while storing only a masked key marker; credentials stay in the OS vault.',
      'Hardened provider traffic: HTTPS only, redirects denied, hostnames resolved with private and loopback ranges blocked, Markdown sanitized.',
    ],
    stack: ['Tauri 2', 'Rust', 'React 19', 'SQLite'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/relay-ai' },
    ],
  },
  notemanager: {
    kicker: 'Case study · 2026',
    title: 'Note Manager',
    summary:
      'A full-stack notes workspace built for an internship pre-task: Vue and Vue Router on the client, Express and SQLite on the server.',
    points: [
      'Built a responsive two-pane editor with create, read, update, delete, search, and confirmation before destructive actions.',
      'Validated titles and content on both sides, with centralized JSON error handling and consistent API responses.',
      'Deployed the frontend on Vercel and the Dockerized Express server on Railway, including loading, empty, and error states.',
    ],
    stack: ['Vue 3', 'Express 5', 'SQLite', 'Docker'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/notemanager' },
      { label: 'Live demo', href: 'https://notemanager-snowy.vercel.app' },
    ],
  },
};

export const experience = [
  {
    year: 'Now',
    role: 'Computer Science · Sunway University',
    note: 'Coursework across systems, data structures, and full-stack engineering, alongside projects shipped in public.',
  },
  {
    year: '2026',
    role: 'Kove · Relay · dsh-carbon',
    note: 'A macOS notch panel, a local-first AI workspace, and a carbon estimator for DeepSeek Harness.',
  },
  {
    year: 'Ongoing',
    role: 'Open source · @ValenscoA',
    note: 'Maintaining projects in public: issues, releases, and READMEs that explain the trade-offs.',
  },
];

export const writing = [
  {
    date: '2026',
    readTime: '3 min',
    title: 'dsh-carbon: a range, not a number',
    note: 'How the emissions estimate is sourced, and where it deliberately stops.',
    details: [
      'Separates published inference factors from unmeasured sessions instead of filling gaps with guessed averages.',
      'Renders both a terminal table and a static web panel from one shared data model and pixel-art map.',
    ],
  },
  {
    date: '2026',
    readTime: '4 min',
    title: 'Keeping provider traffic out of the WebView',
    note: "Relay's threat model: HTTPS only, redirects denied, private ranges blocked.",
    details: [
      'Terminates all OpenAI-compatible SSE streams in Rust so API keys never enter browser-accessible JS memory.',
      'Validates resolved host IPs before dialing to block loopback and private-network SSRF vectors.',
    ],
  },
  {
    date: '2026',
    readTime: '2 min',
    title: 'Loading, empty, and error states',
    note: 'Treating the three states everyone skips as part of the feature.',
    details: [
      'Keeps layout geometry stable across async transitions so skeletons and empty prompts never cause CLS.',
      'Surfaces actionable recovery actions alongside normalized JSON API errors.',
    ],
  },
];
