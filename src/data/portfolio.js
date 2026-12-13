const openKodoLogo = new URL('../assets/openkodo.svg', import.meta.url).href;

export const profile = {
  name: 'Valensco Aurelius',
  wordmark: 'valensco.me',
  initials: 'VA',
  lead: 'I build desktop apps, developer tools, and local-first AI software. Right now I’m exploring Rust and native macOS development.',
  email: 'hello@valensco.me',
  github: 'https://github.com/ValenscoA',
  linkedin: 'https://www.linkedin.com/in/valenscoa/',
  x: 'https://x.com/valvalrel',
  resume: '/resume',
  resumePdf: '/resume.pdf',
  site: 'https://valensco.me',
  location: 'Malaysia · UTC+8',
  contactTitle: "Let's build something together.",
  contactNote:
    'Reach out about the OpenKodo community, collaboration, or interesting projects.',
};

export const navItems = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'writing', label: 'Writing' },
  { id: 'contact', label: 'Contact' },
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

export const projectCategories = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI & CLI' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'web', label: 'Full-Stack' },
];

export const projects = [
  {
    id: 'kove',
    title: 'Kove',
    year: '2026',
    category: 'desktop',
    badge: 'macOS · Universal DMG',
    preview: 'kove',
    description: 'Control music and check Command Code usage from your Mac’s notch without switching apps.',
    stack: ['Swift', 'SwiftUI', 'AppKit', 'macOS'],
    links: [
      { label: 'Download', href: 'https://github.com/ValenscoA/Kove/releases' },
      { label: 'GitHub', href: 'https://github.com/ValenscoA/Kove' },
    ],
  },
  {
    id: 'dsh-carbon',
    title: 'dsh-carbon',
    year: '2026',
    category: 'ai',
    badge: 'npm · 65 tests',
    preview: 'carbon',
    description: 'Estimate emissions from DeepSeek sessions and see the range behind each estimate.',
    stack: ['JavaScript', 'Node.js', 'npm', 'CLI'],
    links: [
      { label: 'npm', href: 'https://www.npmjs.com/package/dsh-carbon' },
      { label: 'GitHub', href: 'https://github.com/ValenscoA/dsh-carbon' },
    ],
  },
  {
    id: 'relay-ai',
    title: 'Relay',
    year: '2026',
    category: 'ai',
    badge: 'Tauri 2 · Rust SSE',
    preview: 'relay',
    description: 'Compare AI responses side by side in a desktop app that keeps conversations on your device.',
    stack: ['Tauri 2', 'Rust', 'React 19', 'SQLite'],
    links: [
      { label: 'GitHub', href: 'https://github.com/ValenscoA/relay-ai' },
    ],
  },
  {
    id: 'notemanager',
    title: 'Note Manager',
    year: '2026',
    category: 'web',
    badge: 'Vue 3 · Express 5',
    preview: 'notes',
    description: 'Search and edit notes in a two-pane workspace that shows when a save fails.',
    stack: ['Vue 3', 'Express 5', 'SQLite', 'Docker'],
    links: [
      { label: 'Live demo', href: 'https://notemanager-snowy.vercel.app' },
      { label: 'GitHub', href: 'https://github.com/ValenscoA/notemanager' },
    ],
  },
];

export const cases = {
  'dsh-carbon': {
    kicker: 'Case study · 2026',
    title: 'dsh-carbon',
    problem: 'Token counts alone can’t tell you exactly how much energy a session used.',
    solution: 'I built a DeepSeek Harness plugin that reports an emissions range and flags sessions without published energy measurements.',
    result: 'npm recorded 535 downloads in the plugin’s first four days (Oct 28–31, 2026). The terminal and web reports share one calculation, backed by 65 tests.',
    points: [
      'Grounded the estimate in published DeepSeek factors, and showed the low/high band plus how many sessions had no published energy measurement at all.',
      'Shipped two surfaces from one model: a terminal report and a web panel with per-session stripes, token-versus-emissions bars, equivalents, and a fleet/Azure switch.',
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
    problem: 'Checking a usage limit or changing tracks can pull focus away from the editor.',
    solution: 'I built a panel that expands from the MacBook notch to show playback controls or Command Code usage.',
    result: 'I shipped Kove v1.0.1 as a single 1.73 MB download for Intel and Apple silicon. You can control Apple Music and Spotify without taking focus away from your editor.',
    points: [
      'Pinned a click-through NSPanel above the menu bar: clicks land only on the pill, it joins every space, and a 4 Hz watchdog yields to full-screen apps.',
      'Abstracted players behind a MediaPlayer protocol, so Apple Music and Spotify are single-file adapters driven by their own change notifications.',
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
    problem: 'Comparing models across separate chats makes it hard to keep prompts and responses together.',
    solution: 'I built a desktop workspace that sends one prompt to multiple models and streams their answers side by side.',
    result: 'I shipped Relay 1.0 as a 3.85 MB Windows installer. One prompt can compare two or more models, and if one request fails, the other answers keep streaming.',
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
    problem: 'An empty notes list can mean there are no notes, the request is still loading, or the server failed.',
    solution: 'For an internship task, I built a searchable two-pane editor with separate loading, empty, and error states.',
    result: 'The deployed editor loads the notes list in one request. Searching titles and note contents makes no further API calls as you type, and saved notes survive server restarts.',
    points: [
      'Built a responsive two-pane editor with create, read, update, delete, search, and confirmation before destructive actions.',
      'Validated titles and content on both sides, with centralized JSON error handling and consistent API responses.',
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
    role: 'Community Manager · OpenKodo',
    logo: openKodoLogo,
    note: "Working with the developers and teams building on OpenKodo's multi-model API: community, docs, and feedback into the product.",
  },
  {
    year: 'Ongoing',
    role: 'Computer Science · Sunway University',
    note: 'Third-year student studying systems, data structures, and full-stack engineering.',
  },
  {
    year: 'Building',
    role: 'Kove & Relay',
    note: 'I’m building a macOS notch panel in Swift and learning how to stream model responses from Rust into a desktop app.',
  },
];

export const writing = [
  {
    date: '2026',
    title: 'dsh-carbon: a range, not a number',
    note: 'How the emissions estimate is sourced, and where it deliberately stops.',
    details: [
      'Separates published inference factors from unmeasured sessions instead of filling gaps with guessed averages.',
      'Renders both a terminal table and a static web panel from one shared data model and pixel-art map.',
    ],
  },
  {
    date: '2026',
    title: 'Keeping provider traffic out of the WebView',
    note: "Relay's threat model: HTTPS only, redirects denied, private ranges blocked.",
    details: [
      'Terminates all OpenAI-compatible SSE streams in Rust so API keys never enter browser-accessible JS memory.',
      'Validates resolved host IPs before dialing to block loopback and private-network SSRF vectors.',
    ],
  },
  {
    date: '2026',
    title: 'Loading, empty, and error states',
    note: 'Treating the three states everyone skips as part of the feature.',
    details: [
      'Keeps layout geometry stable across async transitions so skeletons and empty prompts never cause CLS.',
      'Surfaces actionable recovery actions alongside normalized JSON API errors.',
    ],
  },
];
