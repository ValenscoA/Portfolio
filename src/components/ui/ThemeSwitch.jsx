const VALID_VARIANTS = ['glass', 'scenery', 'segmented', 'hardware'];

function getInitialVariant(propVariant) {
  if (propVariant && VALID_VARIANTS.includes(propVariant)) return propVariant;
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('switch');
    if (param && VALID_VARIANTS.includes(param)) return param;
  }
  return 'hardware';
}

function SunGlyph({ size = 14, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonGlyph({ size = 14, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

export default function ThemeSwitch({
  theme,
  onToggle,
  variant,
  id = 'theme-toggle',
  className = '',
}) {
  const isDark = theme === 'dark';
  const activeVariant = getInitialVariant(variant);

  if (activeVariant === 'scenery') {
    return (
      <button
        id={id || undefined}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-pressed={isDark}
        aria-label="Toggle dark theme"
        className={`theme-switch theme-switch--scenery ${isDark ? 'is-dark' : 'is-light'} ${className}`.trim()}
        onClick={onToggle}
      >
        <span className="theme-switch-sky" aria-hidden="true">
          {/* Daytime clouds */}
          <svg className="theme-switch-clouds" viewBox="0 0 66 34" fill="currentColor">
            <circle cx="46" cy="24" r="7" opacity="0.9" />
            <circle cx="55" cy="22" r="5.5" opacity="0.85" />
            <circle cx="38" cy="26" r="5" opacity="0.8" />
            <circle cx="51" cy="28" r="6" opacity="0.95" />
          </svg>
          {/* Nighttime stars */}
          <svg className="theme-switch-stars" viewBox="0 0 66 34" fill="currentColor">
            <path d="M14 7l.9 2.1L17 10l-2.1.9L14 13l-.9-2.1L11 10l2.1-.9Z" />
            <circle cx="24" cy="19" r="1.2" opacity="0.9" />
            <circle cx="10" cy="23" r="1" opacity="0.7" />
            <path d="M27 8l.6 1.4 1.4.6-1.4.6L27 12l-.6-1.4L25 10l1.4-.6Z" opacity="0.85" />
            <circle cx="19" cy="12" r="0.9" opacity="0.75" />
          </svg>
        </span>
        <span className="theme-switch-celestial" aria-hidden="true">
          <span className="theme-switch-crater theme-switch-crater--1" />
          <span className="theme-switch-crater theme-switch-crater--2" />
          <span className="theme-switch-crater theme-switch-crater--3" />
        </span>
        <span className="sr-only">Dark theme</span>
      </button>
    );
  }

  if (activeVariant === 'segmented') {
    return (
      <button
        id={id || undefined}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-pressed={isDark}
        aria-label="Toggle dark theme"
        className={`theme-switch theme-switch--segmented ${isDark ? 'is-dark' : 'is-light'} ${className}`.trim()}
        onClick={onToggle}
      >
        <span className="theme-switch-seg-pill" aria-hidden="true" />
        <span className="theme-switch-seg-item theme-switch-seg-item--light" aria-hidden="true">
          <SunGlyph size={13} />
          <span>Light</span>
        </span>
        <span className="theme-switch-seg-item theme-switch-seg-item--dark" aria-hidden="true">
          <MoonGlyph size={13} />
          <span>Dark</span>
        </span>
        <span className="sr-only">Dark theme</span>
      </button>
    );
  }

  if (activeVariant === 'hardware') {
    return (
      <button
        id={id || undefined}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-pressed={isDark}
        aria-label="Toggle dark theme"
        className={`theme-switch theme-switch--hardware ${isDark ? 'is-dark' : 'is-light'} ${className}`.trim()}
        onClick={onToggle}
      >
        <span className="theme-switch-hw-labels" aria-hidden="true">
          <span>I</span>
          <span>O</span>
        </span>
        <span className="theme-switch-hw-thumb" aria-hidden="true">
          <span className="theme-switch-hw-grips" />
          <span className="theme-switch-hw-led" />
        </span>
        <span className="sr-only">Dark theme</span>
      </button>
    );
  }

  return (
    <button
      id={id || undefined}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-pressed={isDark}
      aria-label="Toggle dark theme"
      className={`theme-switch theme-switch--glass ${isDark ? 'is-dark' : 'is-light'} ${className}`.trim()}
      onClick={onToggle}
    >
      <span className="theme-switch-track-icons" aria-hidden="true">
        <span className="theme-switch-slot theme-switch-slot--sun">
          <SunGlyph size={13} />
        </span>
        <span className="theme-switch-slot theme-switch-slot--moon">
          <MoonGlyph size={13} />
        </span>
      </span>
      <span className="theme-switch-thumb" aria-hidden="true">
        <span className="theme-switch-thumb-icon theme-switch-thumb-icon--sun">
          <SunGlyph size={14} />
        </span>
        <span className="theme-switch-thumb-icon theme-switch-thumb-icon--moon">
          <MoonGlyph size={14} />
        </span>
      </span>
      <span className="sr-only">Dark theme</span>
    </button>
  );
}

const SHOWCASE_ITEMS = [
  {
    variant: 'glass',
    title: 'Style 1 · Monochrome Frosted-Glass Track',
    source: 'Linear / Raycast / shadcn-inspired',
    note: 'Matches your monochrome frosted-glass header with fixed track slots and a sliding icon thumb.',
  },
  {
    variant: 'scenery',
    title: 'Style 2 · Day / Night Sky Scenery Switch',
    source: 'toggles.dev / Uiverse classic',
    note: 'Animated sky track with clouds in light mode and stars + cratered moon in dark mode.',
  },
  {
    variant: 'segmented',
    title: 'Style 3 · Dual-Segment Pill Switch',
    source: 'Vercel / Geist UI style',
    note: 'Explicit Light / Dark labels with a sliding pill indicator inside a pill track.',
  },
  {
    variant: 'hardware',
    title: 'Style 4 · Tactile Hardware Rocker Switch (Live)',
    source: 'Braun / Teenage Engineering style',
    note: 'Recessed track with beveled rocker thumb, micro-grips, and illuminated status LED.',
  },
];

export function SwitchShowcase() {
  return (
    <div className="switch-showcase-backdrop" id="switch-showcase">
      <div className="switch-showcase-panel">
        <div className="switch-showcase-head">
          <div>
            <p className="switch-showcase-kicker">THEME SWITCHER · UI EXAMPLES</p>
            <h2 className="switch-showcase-title">Light / Dark Mode Switch UI Gallery</h2>
          </div>
          <span className="switch-showcase-meta">Light State (OFF) vs Dark State (ON)</span>
        </div>

        <div className="switch-showcase-grid">
          {SHOWCASE_ITEMS.map((item) => (
            <div className="switch-showcase-row" key={item.variant}>
              <div className="switch-showcase-info">
                <div className="switch-showcase-name">{item.title}</div>
                <div className="switch-showcase-source">{item.source}</div>
                <p className="switch-showcase-note">{item.note}</p>
              </div>
              <div className="switch-showcase-states">
                <div className="switch-showcase-state switch-showcase-state--light">
                  <span className="switch-showcase-badge">LIGHT</span>
                  <ThemeSwitch
                    id=""
                    theme="light"
                    variant={item.variant}
                    onToggle={() => {}}
                  />
                </div>
                <div className="switch-showcase-state switch-showcase-state--dark">
                  <span className="switch-showcase-badge">DARK</span>
                  <ThemeSwitch
                    id=""
                    theme="dark"
                    variant={item.variant}
                    onToggle={() => {}}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
