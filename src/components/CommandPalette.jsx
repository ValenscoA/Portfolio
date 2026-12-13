import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { navItems, profile, projects } from '../data/portfolio.js';
import { CloseIcon, SearchIcon } from './Icons.jsx';
import { Kbd, KbdGroup } from './ui/Kbd.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function CommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
  onSelectBoard,
  onOpenCase,
  onOpenResume,
  onCopyEmail,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const escBtnRef = useRef(null);
  const panelRef = useRef(null);
  const optionRefs = useRef(new Map());
  const previousFocusRef = useRef(null);
  const skipRestoreRef = useRef(false);
  const wasOpenRef = useRef(false);
  const { calm } = useMotionPrefs();

  const items = useMemo(() => {
    const sections = navItems.map((item) => ({
      id: `section-${item.id}`,
      group: 'Sections',
      label: item.label,
      meta: 'Jump',
      keywords: `section board ${item.label}`,
      restoreFocus: false,
      run: () => onSelectBoard(item.id),
    }));

    const caseItems = projects.map((project) => ({
      id: `case-${project.id}`,
      group: 'Case studies',
      label: project.title,
      meta: project.badge ?? project.year,
      keywords: `${project.title} ${project.stack.join(' ')} ${project.description}`,
      restoreFocus: false,
      run: () => onOpenCase(project.id),
    }));

    const actions = [
      {
        id: 'action-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        meta: theme === 'dark' ? 'Light' : 'Dark',
        keywords: 'theme mode dark light toggle appearance',
        restoreFocus: true,
        run: onToggleTheme,
      },
      {
        id: 'action-email',
        group: 'Actions',
        label: `Copy email (${profile.email})`,
        meta: 'Copy',
        keywords: `email mail contact copy ${profile.email}`,
        restoreFocus: true,
        run: onCopyEmail,
      },
      {
        id: 'action-github',
        group: 'Actions',
        label: 'Open GitHub (@ValenscoA)',
        meta: 'External ↗',
        keywords: 'github profile code repositories',
        restoreFocus: true,
        run: () => window.open(profile.github, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'action-linkedin',
        group: 'Actions',
        label: 'Open LinkedIn',
        meta: 'External ↗',
        keywords: 'linkedin social profile',
        restoreFocus: true,
        run: () => window.open(profile.linkedin, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'action-x',
        group: 'Actions',
        label: 'Open X (@valvalrel)',
        meta: 'External ↗',
        keywords: 'x twitter social profile',
        restoreFocus: true,
        run: () => window.open(profile.x, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'action-resume',
        group: 'Actions',
        label: 'View Resume',
        meta: 'Page',
        keywords: 'resume cv page',
        restoreFocus: false,
        run: onOpenResume,
      },
      {
        id: 'action-resume-pdf',
        group: 'Actions',
        label: 'Download Resume (PDF)',
        meta: 'PDF',
        keywords: 'resume cv pdf download',
        restoreFocus: true,
        run: () => window.open(profile.resumePdf, '_blank', 'noopener,noreferrer'),
      },
    ];

    return [...sections, ...caseItems, ...actions];
  }, [onCopyEmail, onOpenCase, onOpenResume, onSelectBoard, onToggleTheme, theme]);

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

  const clampedActiveIndex =
    filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : -1;
  const activeItem = clampedActiveIndex >= 0 ? filtered[clampedActiveIndex] : null;

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      skipRestoreRef.current = false;
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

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
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const shouldRestore = !skipRestoreRef.current;
      skipRestoreRef.current = false;
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      if (shouldRestore && target && target.isConnected) {
        requestAnimationFrame(() => {
          target.focus({ preventScroll: true });
        });
      }
    }

    return undefined;
  }, [open]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return undefined;

    // Mobile keyboards shrink the visual viewport, not the CSS layout viewport.
    const fitKeyboard = () => {
      panelRef.current?.style.setProperty('--cmd-viewport-height', `${viewport.height}px`);
    };
    fitKeyboard();
    viewport.addEventListener('resize', fitKeyboard);
    return () => viewport.removeEventListener('resize', fitKeyboard);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open || !activeItem) return;
    const el = optionRefs.current.get(activeItem.id);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeItem, open]);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const focusables = [inputRef.current, escBtnRef.current].filter(Boolean);
        if (focusables.length === 0) return;
        event.preventDefault();
        const currentIdx = focusables.indexOf(document.activeElement);
        if (event.shiftKey) {
          const prev = currentIdx <= 0 ? focusables[focusables.length - 1] : focusables[currentIdx - 1];
          prev.focus();
        } else {
          const next = currentIdx === -1 || currentIdx >= focusables.length - 1 ? focusables[0] : focusables[currentIdx + 1];
          next.focus();
        }
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((cur) => (filtered.length ? (cur + 1) % filtered.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((cur) => (filtered.length ? (cur - 1 + filtered.length) % filtered.length : 0));
      } else if (event.key === 'Enter' && activeItem) {
        event.preventDefault();
        skipRestoreRef.current = activeItem.restoreFocus === false;
        onClose();
        activeItem.run();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem, filtered.length, onClose, open]);

  return (
    <AnimatePresence>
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
            ref={panelRef}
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
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded="true"
                  aria-controls="cmd-listbox"
                  aria-activedescendant={activeItem ? `cmd-opt-${activeItem.id}` : undefined}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search or jump to…"
                  aria-label="Search commands"
                />
                <button
                  ref={escBtnRef}
                  type="button"
                  className="cmd-esc-btn"
                  onClick={onClose}
                  aria-label="Close command palette"
                >
                  <Kbd size="sm" listenKey="Escape">ESC</Kbd>
                  <CloseIcon />
                </button>
              </div>
              <div id="cmd-listbox" className="cmd-list" role="listbox" aria-label="Commands">
                {grouped.length === 0 ? (
                  <p className="cmd-empty">No matching commands.</p>
                ) : (
                  grouped.map((group) => {
                    const groupId = `cmd-group-${group.name.toLowerCase().replace(/\s+/g, '-')}`;
                    return (
                      <div key={group.name} role="group" aria-labelledby={groupId}>
                        <div id={groupId} className="cmd-group-label">{group.name}</div>
                        {group.entries.map(({ item, flatIndex }) => {
                          const isActive = flatIndex === clampedActiveIndex;
                          return (
                            <button
                              key={item.id}
                              id={`cmd-opt-${item.id}`}
                              ref={(node) => {
                                if (node) optionRefs.current.set(item.id, node);
                                else optionRefs.current.delete(item.id);
                              }}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              tabIndex={-1}
                              className={`cmd-item${isActive ? ' is-active' : ''}`}
                              onMouseEnter={() => setActiveIndex(flatIndex)}
                              onClick={() => {
                                skipRestoreRef.current = item.restoreFocus === false;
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
                    );
                  })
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
