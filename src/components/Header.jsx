import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import { navItems, profile } from '../data/portfolio.js';
import ThemeSwitch from './ui/ThemeSwitch.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function Header({
  route = 'home',
  activeBoard,
  onGoHome,
  onSelectBoard,
  theme,
  onToggleTheme,
}) {
  const { calm } = useMotionPrefs();
  const navRef = useRef(null);
  const linkRefs = useRef({});
  const activeRef = useRef(activeBoard);
  const hasMeasuredRef = useRef(false);
  activeRef.current = activeBoard;

  const [pill, setPill] = useState({ x: 0, width: 0, ready: false, animate: false });

  const measurePill = useCallback((shouldAnimate) => {
    const link = linkRefs.current[activeRef.current];
    if (!link) return;
    const cs = getComputedStyle(link);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const next = {
      x: link.offsetLeft + padL,
      width: Math.max(0, link.offsetWidth - padL - padR),
    };
    setPill((cur) => {
      if (cur.ready && cur.x === next.x && cur.width === next.width) return cur;
      return { ...next, ready: true, animate: shouldAnimate };
    });
  }, []);

  useLayoutEffect(() => {
    measurePill(hasMeasuredRef.current);
    hasMeasuredRef.current = true;
  }, [activeBoard, route, measurePill]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;

    let mounted = true;
    const resizeObserver =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => measurePill(false))
        : null;
    resizeObserver?.observe(nav);

    document.fonts?.ready.then(() => {
      if (mounted) measurePill(false);
    });

    return () => {
      mounted = false;
      resizeObserver?.disconnect();
    };
  }, [measurePill]);

  const handleBrandClick = (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onGoHome?.();
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="/" onClick={handleBrandClick}>
          {profile.wordmark}
        </a>
        <div className="header-tools">
          <nav className="nav" ref={navRef} aria-label="Sections">
            {route === 'home' && pill.ready && (
              <m.span
                className="nav-pill"
                aria-hidden="true"
                initial={false}
                animate={{ x: pill.x, width: pill.width }}
                transition={
                  calm || !pill.animate
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 32, mass: 0.75 }
                }
              />
            )}
            {navItems.map((item) => {
              const active = route === 'home' && activeBoard === item.id;
              return (
                <a
                  key={item.id}
                  ref={(el) => { linkRefs.current[item.id] = el; }}
                  href={`/#${item.id}`}
                  data-tab={item.id}
                  aria-current={active ? 'true' : undefined}
                  onClick={(event) => {
                    if (
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    ) {
                      return;
                    }
                    event.preventDefault();
                    onSelectBoard(item.id);
                  }}
                >
                  <span className="nav-label">{item.label}</span>
                </a>
              );
            })}
          </nav>
          <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
