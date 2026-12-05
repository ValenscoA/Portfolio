import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { navItems, profile, projects } from '../data/portfolio.js';
import { SearchIcon } from './Icons.jsx';
import { Kbd, KbdGroup } from './ui/Kbd.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function CommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
  onSelectBoard,
  onOpenCase,
  onCopyEmail,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const { calm } = useMotionPrefs();

  const items = useMemo(() => {
    const sections = navItems.map((item) => ({
      id: `section-${item.id}`,
      group: 'Sections',
      label: item.label,
      meta: 'Jump',
      keywords: `section board ${item.label}`,
      run: () => onSelectBoard(item.id),
    }));

    const caseItems = projects.map((project) => ({
      id: `case-${project.id}`,
      group: 'Case studies',
      label: project.title,
      meta: project.badge ?? project.year,
      keywords: `${project.title} ${project.stack.join(' ')} ${project.description}`,
      run: () => onOpenCase(project.id),
    }));

    const actions = [
      {
        id: 'action-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        meta: theme === 'dark' ? 'Light' : 'Dark',
        keywords: 'theme mode dark light toggle appearance',
        run: onToggleTheme,
      },
      {
        id: 'action-email',
        group: 'Actions',
        label: `Copy email (${profile.email})`,
        meta: 'Copy',
        keywords: `email mail contact copy ${profile.email}`,
        run: onCopyEmail,
      },
      {
        id: 'action-github',
        group: 'Actions',
        label: 'Open GitHub (@ValenscoA)',
        meta: 'External ↗',
        keywords: 'github profile code repositories',
        run: () => window.open(profile.github, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'action-linkedin',
        group: 'Actions',
        label: 'Open LinkedIn',
        meta: 'External ↗',
        keywords: 'linkedin social profile',
        run: () => window.open(profile.linkedin, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'action-x',
        group: 'Actions',
        label: 'Open X (@valvalrel)',
        meta: 'External ↗',
        keywords: 'x twitter social profile',
        run: () => window.open(profile.x, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'action-resume',
        group: 'Actions',
        label: 'Open Resume',
        meta: 'External ↗',
        keywords: 'resume cv pdf',
        run: () => window.open(profile.resume, '_blank', 'noopener,noreferrer'),
      },
    ];

    return [...sections, ...caseItems, ...actions];
  }, [onCopyEmail, onOpenCase, onSelectBoard, onToggleTheme, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q),
    );
  }, [items, query]);

  const grouped = useMemo(() => {
    const groups = [];
    const seen = new Map();
    filtered.forEach((item, flatIndex) => {
      let bucket = seen.get(item.group);
      if (!bucket) {
        bucket = { name: item.group, entries: [] };
        seen.set(item.group, bucket);
        groups.push(bucket);
      }
      bucket.entries.push({ item, flatIndex });
    });
    return groups;
  }, [filtered]);

  useEffect(() => {
    if (!open) return undefined;
    setQuery('');
    setActiveIndex(0);

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    return () => {
      clearTimeout(focusTimer);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((cur) => (filtered.length ? (cur + 1) % filtered.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((cur) => (filtered.length ? (cur - 1 + filtered.length) % filtered.length : 0));
      } else if (event.key === 'Enter' && filtered[activeIndex]) {
        event.preventDefault();
        const chosen = filtered[activeIndex];
        onClose();
        chosen.run();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, filtered, onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          key="cmd-siri-edge"
          className="cmd-siri-edge"
          aria-hidden="true"
          initial={{ opacity: 0, scale: calm ? 1 : 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: calm ? 1 : 1.02 }}
          transition={{ duration: calm ? 0.08 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="cmd-siri-edge-ring" />
          <div className="cmd-siri-edge-bloom" />
        </m.div>
      )}
      {open && (
        <m.div
          key="cmd-backdrop"
          className="cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: calm ? 0.06 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <m.div
            className="cmd-panel-shell"
            initial={calm ? { opacity: 0 } : { opacity: 0, y: 44, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={calm ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.95 }}
            transition={
              calm
                ? { duration: 0.08 }
                : { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }
            }
          >
            <div className="cmd-panel">
              <div className="cmd-input-row">
                <SearchIcon />
                <input
                  ref={inputRef}
                  className="cmd-input"
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Jump to section, case study, or action..."
                  aria-label="Search commands"
                />
                <button
                  type="button"
                  className="cmd-esc-btn"
                  onClick={onClose}
                  aria-label="Close command palette"
                >
                  <Kbd size="sm" listenKey="Escape">ESC</Kbd>
                </button>
              </div>
              <div className="cmd-list" role="listbox" aria-label="Commands">
                {grouped.length === 0 ? (
                  <p className="cmd-empty">No matching commands.</p>
                ) : (
                  grouped.map((group) => (
                    <div key={group.name}>
                      <div className="cmd-group-label">{group.name}</div>
                      {group.entries.map(({ item, flatIndex }) => {
                        const isActive = flatIndex === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            className={`cmd-item${isActive ? ' is-active' : ''}`}
                            onMouseEnter={() => setActiveIndex(flatIndex)}
                            onClick={() => {
                              onClose();
                              item.run();
                            }}
                          >
                            <span>{item.label}</span>
                            <span className="cmd-item-meta">{item.meta}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
              <div className="cmd-footer">
                <span className="cmd-hints">
                  <KbdGroup>
                    <Kbd size="sm" listenKey="ArrowUp" aria-label="Up arrow">&uarr;</Kbd>
                    <Kbd size="sm" listenKey="ArrowDown" aria-label="Down arrow">&darr;</Kbd>
                  </KbdGroup>
                  <span>navigate</span>
                  <span className="cmd-hint-dot" aria-hidden="true">&middot;</span>
                  <Kbd size="sm" listenKey="Enter" aria-label="Enter">&crarr;</Kbd>
                  <span>select</span>
                </span>
                <KbdGroup>
                  <Kbd size="sm" listenKey={['Meta', 'Control']} aria-label="Command">&#8984;</Kbd>
                  <Kbd size="sm" listenKey="k">K</Kbd>
                </KbdGroup>
              </div>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
