import { m } from 'motion/react';
import { navItems, profile } from '../data/portfolio.js';
import DecryptedText from './ui/DecryptedText.jsx';
import ScrollProgress from './ui/ScrollProgress.jsx';
import ThemeSwitch from './ui/ThemeSwitch.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function Header({ activeBoard, onSelectBoard, theme, onToggleTheme }) {
  const { calm } = useMotionPrefs();

  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="#top">
          <DecryptedText text={profile.wordmark} />
        </a>
        <div className="header-tools">
          <nav className="nav" aria-label="Sections">
            {navItems.map((item) => {
              const active = activeBoard === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  data-tab={item.id}
                  aria-current={active ? 'true' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    onSelectBoard(item.id);
                  }}
                >
                  {active && (
                    <m.span
                      className="nav-pill"
                      layoutId="nav-active-pill"
                      transition={
                        calm
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }
                      }
                      aria-hidden="true"
                    />
                  )}
                  <span className="nav-label">{item.label}</span>
                </a>
              );
            })}
          </nav>
          <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
      <ScrollProgress />
    </header>
  );
}
