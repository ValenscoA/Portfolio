import { navItems, profile } from '../data/portfolio.js';
import { MoonIcon, SunIcon } from './Icons.jsx';

export default function Header({ activeBoard, onSelectBoard, theme, onToggleTheme }) {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="#top">
          <span>{profile.wordmark}</span>
        </a>
        <div className="header-tools">
          <nav className="nav" aria-label="Sections">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-tab={item.id}
                aria-current={activeBoard === item.id ? 'true' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onSelectBoard(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <button
            className="icon-btn"
            id="theme-toggle"
            type="button"
            aria-pressed={theme === 'dark'}
            onClick={onToggleTheme}
          >
            <MoonIcon />
            <SunIcon />
            <span className="sr-only">Dark theme</span>
          </button>
        </div>
      </div>
    </header>
  );
}
