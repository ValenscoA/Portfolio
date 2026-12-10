import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import Header from './components/Header.jsx';
import HeroProfile from './components/HeroProfile.jsx';
import GitHubHeatmap from './components/GitHubHeatmap.jsx';
import SectionDivider from './components/SectionDivider.jsx';
import WorkSection from './components/WorkSection.jsx';
import ExperienceCard from './components/ExperienceCard.jsx';
import SkillsCard from './components/SkillsCard.jsx';
import WritingCard from './components/WritingCard.jsx';
import ContactCard from './components/ContactCard.jsx';
import Footer, { FloatingDock } from './components/Footer.jsx';
import CaseDialog from './components/CaseDialog.jsx';
import Toast from './components/Toast.jsx';
import { useMotionPrefs } from './components/ui/motion-prefs.js';
import { cases, navItems, profile, projects } from './data/portfolio.js';
import { runPixelRipTransition } from './pixel-rip.js';
import { currentTier } from './quality.js';

const CommandPalette = lazy(() => import('./components/CommandPalette.jsx'));
const loadResumePage = () => import('./components/ResumePage.jsx');
const ResumePage = lazy(loadResumePage);

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isResumePath = (pathname) => pathname.replace(/\/+$/, '') === '/resume';
const caseOrder = projects.map((project) => project.id);
const navIds = navItems.map((item) => item.id);

const initialTheme = () => {
  const current = document.documentElement.dataset.theme;
  if (current === 'dark' || current === 'light') return current;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.top = '-1000px';
  document.body.appendChild(field);
  field.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  field.remove();
  return copied;
}

export default function App() {
  const [route, setRoute] = useState(() =>
    typeof window !== 'undefined' && isResumePath(window.location.pathname) ? 'resume' : 'home',
  );
  const [activeNav, setActiveNav] = useState(navIds[0]);
  const [theme, setTheme] = useState(initialTheme);
  const [openCaseId, setOpenCaseId] = useState(null);
  const [cmdMounted, setCmdMounted] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const openCommandPalette = useCallback(() => {
    setCmdMounted(true);
    setCmdOpen(true);
  }, []);
  const [toast, setToast] = useState({ message: '', visible: false });
  const { calm } = useMotionPrefs();

  const sectionEls = useRef({});
  const toastTimer = useRef(null);
  const scrollSpyLockUntil = useRef(0);
  const pendingScrollId = useRef(null);
  const hasRouteMounted = useRef(false);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback((event) => {
    const next = themeRef.current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('va-theme', next);
    } catch {
      /* storage may be unavailable */
    }

    const root = document.documentElement;
    if (
      reduceMotion() ||
      currentTier() === 'low' ||
      typeof document.startViewTransition !== 'function'
    ) {
      root.dataset.theme = next;
      setTheme(next);
      return;
    }

    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const rootRect = root.getBoundingClientRect();
    const rectScale = rootRect.width > 0 ? vw / rootRect.width : 1;

    const trigger =
      event?.currentTarget instanceof HTMLElement
        ? event.currentTarget
        : document.getElementById('theme-toggle');
    const rect = trigger?.getBoundingClientRect();

    let x = rect ? (rect.left + rect.width / 2) * rectScale : vw / 2;
    let y = rect ? (rect.top + rect.height / 2) * rectScale : vh / 2;

    if (
      event &&
      typeof event.clientX === 'number' &&
      typeof event.clientY === 'number' &&
      (event.clientX !== 0 || event.clientY !== 0)
    ) {
      const tolerance = Math.max((rect?.width ?? 64) * rectScale, 48);
      if (Math.hypot(x - event.clientX, y - event.clientY) > tolerance) {
        x = event.clientX;
        y = event.clientY;
      }
    }

    const originX = Math.max(0, Math.min(100, (x / vw) * 100));
    const originY = Math.max(0, Math.min(100, (y / vh) * 100));
    const endRadius =
      Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) * 1.15;

    root.classList.add('is-theme-switching');

    let transition;
    try {
      transition = document.startViewTransition(() => {
        root.dataset.theme = next;
        flushSync(() => setTheme(next));
      });
    } catch {
      root.classList.remove('is-theme-switching');
      root.dataset.theme = next;
      setTheme(next);
      return;
    }

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${originX.toFixed(2)}% ${originY.toFixed(2)}%)`,
              `circle(${endRadius.toFixed(1)}px at ${originX.toFixed(2)}% ${originY.toFixed(2)}%)`,
            ],
          },
          {
            duration: 580,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        /* transition was skipped */
      });

    transition.finished.finally(() => {
      root.classList.remove('is-theme-switching');
    });
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const scrollToSection = useCallback((id) => {
    const target = sectionEls.current[id] ?? document.getElementById(id);
    if (!target) return;

    scrollSpyLockUntil.current = performance.now() + 650;
    setActiveNav(id);

    target.scrollIntoView({
      behavior: reduceMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setOpenCaseId(null);
      setRoute(isResumePath(window.location.pathname) ? 'resume' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title =
      route === 'resume'
        ? `Resume — ${profile.name}`
        : `${profile.name} — Community Manager & Developer`;

    if (hasRouteMounted.current) {
      if (route === 'home' && pendingScrollId.current) {
        const targetId = pendingScrollId.current;
        pendingScrollId.current = null;
        requestAnimationFrame(() => scrollToSection(targetId));
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    } else {
      hasRouteMounted.current = true;
    }

    const frame = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => cancelAnimationFrame(frame);
  }, [route, scrollToSection]);

  const openResume = useCallback(() => {
    if (route === 'resume') return;
    runPixelRipTransition({
      preload: () => loadResumePage().then((mod) => mod.preloadResumeImage?.()),
      onSwap: () => {
        setOpenCaseId(null);
        window.history.pushState(null, '', '/resume');
        flushSync(() => setRoute('resume'));
        window.scrollTo({ top: 0, behavior: 'auto' });
      },
    });
  }, [route]);

  const openHome = useCallback(
    (sectionId = null) => {
      if (sectionId) pendingScrollId.current = sectionId;
      if (route === 'home') {
        if (sectionId) {
          pendingScrollId.current = null;
          scrollToSection(sectionId);
        } else {
          window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
        }
        return;
      }
      window.history.pushState(null, '', '/');
      setRoute('home');
    },
    [route, scrollToSection],
  );

  const selectSection = useCallback(
    (id) => {
      if (route !== 'home') openHome(id);
      else scrollToSection(id);
    },
    [openHome, route, scrollToSection],
  );

  const openCase = useCallback(
    (id) => {
      if (route !== 'home') openHome();
      setOpenCaseId(id);
    },
    [openHome, route],
  );

  useEffect(() => {
    if (route !== 'home') return undefined;
    let raf = 0;

    const updateActive = () => {
      raf = 0;
      if (performance.now() < scrollSpyLockUntil.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (atBottom) {
        setActiveNav(navIds[navIds.length - 1]);
        return;
      }

      let current = navIds[0];
      for (const id of navIds) {
        const element = sectionEls.current[id];
        if (!element) continue;
        if (element.getBoundingClientRect().top <= 160) {
          current = id;
        }
      }
      setActiveNav(current);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(updateActive);
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [route]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (openCaseId) return;
        event.preventDefault();
        setCmdMounted(true);
        setCmdOpen((current) => !current);
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !openCaseId &&
        !cmdOpen
      ) {
        const target = event.target;
        const isTyping =
          target instanceof HTMLElement &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (isTyping) return;
        event.preventDefault();
        openCommandPalette();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cmdOpen, openCaseId, openCommandPalette]);

  const showToast = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast({ message, visible: true });
    toastTimer.current = setTimeout(() => {
      setToast((current) => ({ ...current, visible: false }));
    }, 2400);
  }, []);

  const handleCopyEmail = useCallback(async () => {
    const copied = await copyText(profile.email);
    showToast(copied ? `Copied ${profile.email}` : 'Copy failed. Select the address and copy it manually.');
  }, [showToast]);

  const closeCase = useCallback(() => setOpenCaseId(null), []);

  const openCaseIndex = openCaseId ? caseOrder.indexOf(openCaseId) : -1;
  const caseStudy = openCaseId ? cases[openCaseId] ?? null : null;
  const openProject = openCaseIndex >= 0 ? projects[openCaseIndex] : null;

  const handlePrevCase = useCallback(() => {
    if (openCaseIndex < 0) return;
    const prevIndex = (openCaseIndex - 1 + caseOrder.length) % caseOrder.length;
    setOpenCaseId(caseOrder[prevIndex]);
  }, [openCaseIndex]);

  const handleNextCase = useCallback(() => {
    if (openCaseIndex < 0) return;
    const nextIndex = (openCaseIndex + 1) % caseOrder.length;
    setOpenCaseId(caseOrder[nextIndex]);
  }, [openCaseIndex]);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
        <a className="skip" href="#main">Skip to content</a>
        <Header
          route={route}
          activeBoard={activeNav}
          onGoHome={() => openHome()}
          onSelectBoard={selectSection}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <main className="rail" id="main" tabIndex={-1}>
          {route === 'resume' ? (
            <Suspense fallback={null}>
              <ResumePage onBack={() => openHome()} />
            </Suspense>
          ) : (
            <>
              <section
                className="rail-section"
                id="about"
                aria-labelledby="hero-title"
                ref={(el) => { sectionEls.current.about = el; }}
              >
                <HeroProfile
                  theme={theme}
                  onCopyEmail={handleCopyEmail}
                  onJumpSection={selectSection}
                  onOpenResume={openResume}
                />
              </section>

              <SectionDivider />

              <section className="rail-section" id="activity" aria-labelledby="activity-heading">
                <GitHubHeatmap />
              </section>

              <SectionDivider />

              <section
                className="rail-section"
                id="work"
                aria-labelledby="work-heading"
                ref={(el) => { sectionEls.current.work = el; }}
              >
                <WorkSection onOpenCase={setOpenCaseId} />
              </section>

              <SectionDivider />

              <section className="rail-section" id="experience" aria-labelledby="experience-heading">
                <ExperienceCard />
              </section>

              <SectionDivider />

              <section className="rail-section" id="skills" aria-labelledby="skills-heading">
                <SkillsCard />
              </section>

              <SectionDivider />

              <section
                className="rail-section"
                id="writing"
                aria-labelledby="writing-heading"
                ref={(el) => { sectionEls.current.writing = el; }}
              >
                <WritingCard />
              </section>

              <SectionDivider />

              <section
                className="rail-section"
                id="contact"
                aria-labelledby="contact-heading"
                ref={(el) => { sectionEls.current.contact = el; }}
              >
                <ContactCard onCopy={handleCopyEmail} />
              </section>

              <SectionDivider />
            </>
          )}
        </main>
        <Footer
          theme={theme}
          onOpenCommandPalette={openCommandPalette}
          onSelectBoard={selectSection}
          onOpenResume={openResume}
        />
        <FloatingDock
          onOpenCommandPalette={openCommandPalette}
          onCopyEmail={handleCopyEmail}
          hidden={cmdOpen || Boolean(openCaseId)}
        />
        <CaseDialog
          project={openProject}
          caseStudy={caseStudy}
          caseIndex={openCaseIndex}
          caseCount={caseOrder.length}
          onPrev={handlePrevCase}
          onNext={handleNextCase}
          onClose={closeCase}
        />
        <Suspense fallback={null}>
          {cmdMounted && (
            <CommandPalette
              open={cmdOpen}
              onClose={() => setCmdOpen(false)}
              theme={theme}
              onToggleTheme={toggleTheme}
              onSelectBoard={selectSection}
              onOpenCase={openCase}
              onOpenResume={openResume}
              onCopyEmail={handleCopyEmail}
            />
          )}
        </Suspense>
        <Toast message={toast.message} visible={toast.visible} />
      </MotionConfig>
    </LazyMotion>
  );
}
