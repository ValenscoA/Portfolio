import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, usePresence } from 'motion/react';
import { navItems, profile, projects } from '../data/portfolio.js';
import { ArrowLeftIcon, CloseIcon, SearchIcon } from './Icons.jsx';
import PixelGarden from './PixelGarden.jsx';
import { Kbd, KbdGroup } from './ui/Kbd.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

const shortcutGroups = [
  {
    title: 'Outside case studies',
    rows: [
      ['Toggle command palette', 'Cmd + K', 'Ctrl + K'],
      ['Open palette outside form fields', '/'],
    ],
  },
  {
    title: 'Command palette',
    rows: [
      ['Highlight a result', 'Up', 'Down'],
      ['Run highlighted command from search', 'Enter'],
      ['Move between controls', 'Tab', 'Shift + Tab'],
      ['Close palette', 'Esc'],
    ],
  },
  {
    title: 'Case studies',
    rows: [
      ['Previous or next case outside demos', 'Left', 'Right'],
      ['Close case study', 'Esc'],
    ],
  },
  {
    title: 'GitHub contributions grid',
    rows: [
      ['Move by day or week', 'Arrow keys'],
      ['First or last week', 'Home', 'End'],
      ['First or last day', 'Ctrl + Home', 'Ctrl + End'],
    ],
  },
];

function ShortcutReference() {
  return (
    <section className="cmd-list cmd-shortcuts" tabIndex={0} aria-labelledby="cmd-shortcuts-title">
      {shortcutGroups.map(({ title, rows }) => (
        <div key={title}>
          <h3 className="cmd-group-label">{title}</h3>
          <dl>
            {rows.map(([label, key, alternative]) => (
              <div className="cmd-shortcut-row" key={label}>
                <dt>{label}</dt>
                <dd>
                  <Kbd size="sm">{key}</Kbd>
                  {alternative && <> or <Kbd size="sm">{alternative}</Kbd></>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}

export default function CommandPalette({ open, ...props }) {
  return (
    <AnimatePresence>
      {open && <PaletteDialog key="command-palette" {...props} />}
    </AnimatePresence>
  );
}

function PaletteDialog({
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
  const [view, setView] = useState('search');
  const inputRef = useRef(null);
  const panelRef = useRef(null);
  const optionRefs = useRef(new Map());
  const previousFocusRef = useRef(null);
  const skipRestoreRef = useRef(false);
  const scrimRef = useRef(null);
  const [open, safeToRemove] = usePresence();
  const { calm, tier } = useMotionPrefs();
  const morphRef = useRef(null);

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
      {
        id: 'action-shortcuts',
        group: 'Actions',
        label: 'Keyboard shortcuts',
        meta: 'Help',
        keywords: 'help keys hotkeys keyboard shortcuts ?',
        keepOpen: true,
        run: () => setView('shortcuts'),
      },
    ];

    return [...sections, ...caseItems, ...actions];
  }, [onCopyEmail, onOpenCase, onOpenResume, onSelectBoard, onToggleTheme, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const matches = items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q),
    );
    if (q === 'pixel') {
      matches.unshift({
        id: 'pixel-garden',
        group: 'Secret',
        label: 'Open pixel garden',
        meta: 'Grow',
        keepOpen: true,
        run: () => setView('garden'),
      });
    }
    return matches;
  }, [items, query]);

  const activate = useCallback((item) => {
    if (!item.keepOpen) {
      skipRestoreRef.current = item.restoreFocus === false;
      onClose();
    }
    item.run();
  }, [onClose]);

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

  useLayoutEffect(() => {
    if (!open) {
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      if (!skipRestoreRef.current && target?.isConnected) target.focus({ preventScroll: true });
      return;
    }

    skipRestoreRef.current = false;
    previousFocusRef.current ??= document.activeElement;
    setQuery('');
    setActiveIndex(0);
    setView('search');
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const target = view === 'search'
      ? inputRef.current
      : panelRef.current.querySelector(view === 'garden' ? '.pixel-plot' : '.cmd-shortcuts');
    target.focus({ preventScroll: true });
  }, [view, open]);

  useLayoutEffect(() => {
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

  useLayoutEffect(() => () => {
    morphRef.current?.tracks?.forEach((track) => track.cancel());
    morphRef.current = null;
  }, []);

  useLayoutEffect(() => {
    const running = morphRef.current;
    if (calm) {
      running?.tracks?.forEach((track) => track.cancel());
      morphRef.current = { open };
      if (!open) safeToRemove();
      return;
    }
    if (running?.open === open) return;

    // Escape or a second shortcut press can arrive while the surface is in flight.
    const morph = { open, tracks: running?.tracks };
    if (morph.tracks) {
      morph.tracks.forEach((track) => track.reverse());
    } else {
      // Measure again on exit: filtering and the software keyboard can resize the panel.
      const shell = panelRef.current;
      const dock = document.getElementById('command-dock').getBoundingClientRect();
      const panel = shell.getBoundingClientRect();
      const dx = dock.left - panel.left;
      const dy = dock.top - panel.top;
      const sx = dock.width / panel.width;
      const sy = dock.height / panel.height;
      const timing = {
        duration: tier === 'medium' ? 220 : open ? 390 : 310,
        easing: 'cubic-bezier(.38, 0, .2, 1)',
        direction: open ? 'normal' : 'reverse',
        fill: 'both',
      };
      morph.tracks = [
        shell.animate([
          {
            transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
            borderRadius: `${dock.height / (2 * sx)}px / ${panel.height / 2}px`,
          },
          { transform: 'none', borderRadius: getComputedStyle(shell).borderRadius },
        ], timing),
        shell.firstElementChild.animate([
          { opacity: 0 },
          { opacity: 0, offset: 0.52 },
          { opacity: 1 },
        ], timing),
        scrimRef.current.animate({ opacity: [0, 1] }, timing),
      ];
    }
    morphRef.current = morph;
    morph.tracks[0].onfinish = () => {
      if (!open) {
        safeToRemove();
        return;
      }
      morph.tracks.forEach((track) => track.cancel());
      morph.tracks = null;
    };
  }, [calm, open, safeToRemove, tier]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open || view !== 'search' || !activeItem) return;
    const el = optionRefs.current.get(activeItem.id);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeItem, open, view]);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        const controls = Array.from(panelRef.current.querySelectorAll('input, button:not([tabindex="-1"]), [tabindex="0"]'));
        const index = controls.indexOf(document.activeElement);
        const next = event.shiftKey
          ? (index <= 0 ? controls.length - 1 : index - 1)
          : (index + 1) % controls.length;
        controls[next].focus();
        return;
      }

      if (view !== 'search' || event.isComposing) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((cur) => (filtered.length ? (cur + 1) % filtered.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((cur) => (filtered.length ? (cur - 1 + filtered.length) % filtered.length : 0));
      } else if (event.key === 'Enter' && event.target === inputRef.current && activeItem) {
        event.preventDefault();
        activate(activeItem);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activate, activeItem, filtered.length, onClose, open, view]);

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={view === 'garden' ? 'Pixel garden' : 'Command palette'}
      inert={!open}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={scrimRef} className="cmd-scrim" />
      <div ref={panelRef} className="cmd-panel-shell">
        <div className="cmd-panel">
          <div className="cmd-input-row">
            {view === 'garden' ? (
              <h2 className="pixel-title">Pixel garden</h2>
            ) : view === 'shortcuts' ? (
              <>
                <button
                  type="button"
                  className="cmd-back-btn"
                  aria-label="Back to command search"
                  onClick={() => setView('search')}
                >
                  <ArrowLeftIcon />
                </button>
                <h2 id="cmd-shortcuts-title">Keyboard shortcuts</h2>
              </>
            ) : (
              <>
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
                  type="button"
                  className="cmd-shortcuts-btn"
                  onClick={() => setView('shortcuts')}
                >
                  Shortcuts
                </button>
              </>
            )}
            <button
              type="button"
              className="cmd-esc-btn"
              onClick={onClose}
              aria-label="Close command palette"
            >
              <Kbd size="sm" listenKey="Escape">ESC</Kbd>
              <CloseIcon />
            </button>
          </div>
          {view === 'garden' ? (
            <PixelGarden onBack={() => {
              setQuery('');
              setView('search');
            }} />
          ) : view === 'shortcuts' ? (
            <ShortcutReference />
          ) : (
            <>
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
                              onMouseMove={() => {
                                if (!isActive) setActiveIndex(flatIndex);
                              }}
                              onClick={() => activate(item)}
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
