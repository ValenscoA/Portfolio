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
import NotFound from './components/NotFound.jsx';
import ArticlePage from './components/ArticlePage.jsx';
import { pageFor, pageTags, projectPath, structuredData } from './data/pages.js';
import Toast from './components/Toast.jsx';
import { useMotionPrefs } from './components/ui/motion-prefs.js';
import { transitionCase } from './components/ui/case-transition.js';
import { useSectionReveals } from './components/ui/use-section-reveals.js';
import { cases, navItems, profile, projects } from './data/portfolio.js';
import { runPixelRipTransition } from './pixel-rip.js';
import { currentTier } from './quality.js';

const CommandPalette = lazy(() => import('./components/CommandPalette.jsx'));
const loadResumePage = () => import('./components/ResumePage.jsx');
const ResumePage = lazy(loadResumePage);

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const caseOrder = projects.map((project) => project.id);
const navIds = navItems.map((item) => item.id);

const initialTheme = () => {
  const current = document.documentElement.dataset.theme;
  if (current === 'dark' || current === 'light') return current;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

async function copyText(text, container = document.body) {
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
  container.appendChild(field);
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
  const [page, setPage] = useState(() => pageFor(window.location.pathname));
  const { route, projectId: openCaseId } = page;
  const [activeNav, setActiveNav] = useState(navIds[0]);
  const [theme, setTheme] = useState(initialTheme);
  const [cmdMounted, setCmdMounted] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const openCommandPalette = useCallback(() => {
    setCmdMounted(true);
    setCmdOpen(true);
  }, []);
  const [toast, setToast] = useState({ message: '', visible: false });
  const { calm } = useMotionPrefs();
  useSectionReveals(route === 'home', calm);
  const emailCopied = toast.visible && toast.copied;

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

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    if (root.classList.contains('is-theme-switching')) return;
    const next = themeRef.current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('va-theme', next);
    } catch {
      /* storage may be unavailable */
    }

    if (
      reduceMotion() ||
      currentTier() === 'low' ||
      typeof document.startViewTransition !== 'function'
    ) {
      root.dataset.theme = next;
      setTheme(next);
      return;
    }

    const rect = document.getElementById('theme-toggle').getBoundingClientRect();
    const x = Math.max(0, Math.min(window.innerWidth, rect.left + rect.width / 2));
    const y = Math.max(0, Math.min(window.innerHeight, rect.top + rect.height / 2));
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty('--theme-origin', `${x}px ${y}px`);
    root.style.setProperty('--theme-radius', `${Math.ceil(radius)}px`);
    root.classList.add('is-theme-switching');

    const cleanup = () => {
      root.classList.remove('is-theme-switching');
      root.style.removeProperty('--theme-origin');
      root.style.removeProperty('--theme-radius');
    };
    try {
      const transition = document.startViewTransition(() => {
        root.dataset.theme = next;
        flushSync(() => setTheme(next));
      });
      transition.finished.finally(cleanup);
    } catch {
      cleanup();
      root.dataset.theme = next;
      setTheme(next);
    }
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
      const next = pageFor(window.location.pathname);
      setCmdOpen(false);
      if (route === 'home' && next.route === 'home' && (openCaseId || next.projectId)) {
        transitionCase(openCaseId || next.projectId, Boolean(next.projectId), () => setPage(next));
      } else {
        setPage(next);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [route, openCaseId]);

  useEffect(() => {
    document.title = page.title;
    const schema = document.getElementById('page-schema');
    const data = structuredData(page);
    if (schema.textContent !== data) schema.textContent = data;
    const tags = pageTags(page);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (page.path) canonical.href = tags['og:url'];
    else canonical.removeAttribute('href');
    for (const [name, content] of Object.entries(tags)) {
      document.querySelector(`meta[name="${name}"],meta[property="${name}"]`).content = content;
    }
  }, [page]);

  useEffect(() => {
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
        window.history.pushState(null, '', '/resume');
        flushSync(() => setPage(pageFor('/resume')));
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
      setPage(pageFor('/'));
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

  const openCase = useCallback((id) => {
    const path = projectPath(id);
    window.history.pushState({ fromPortfolio: true }, '', path);
    setPage(pageFor(path));
  }, []);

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

  const handleCopyEmail = useCallback(async () => {
    const copied = await copyText(profile.email);
    const message = copied ? `Copied ${profile.email}` : 'Copy failed. Select the address and copy it manually.';
    clearTimeout(toastTimer.current);
    setToast({ message, copied, visible: true });
    toastTimer.current = setTimeout(() => {
      setToast((current) => ({ ...current, visible: false }));
    }, 2400);
  }, []);

  const openCard = useCallback((id) => {
    transitionCase(id, true, () => openCase(id));
  }, [openCase]);

  const closeCase = useCallback(() => {
    if (window.history.state?.fromPortfolio) {
      window.history.back();
      return;
    }
    // A shared URL may be the first entry in this tab. Keep the visitor on-site.
    transitionCase(openCaseId, false, () => {
      window.history.replaceState(null, '', '/');
      setPage(pageFor('/'));
      scrollToSection('work');
    });
  }, [openCaseId, scrollToSection]);

  const copyProjectLink = useCallback((dialog) =>
    copyText(new URL(projectPath(openCaseId), window.location.origin).href, dialog), [openCaseId]);

  const openCaseIndex = openCaseId ? caseOrder.indexOf(openCaseId) : -1;
  const caseStudy = openCaseId ? cases[openCaseId] ?? null : null;
  const openProject = openCaseIndex >= 0 ? projects[openCaseIndex] : null;

  const moveCase = useCallback((step) => {
    const index = (openCaseIndex + step + caseOrder.length) % caseOrder.length;
    const path = projectPath(caseOrder[index]);
    window.history.replaceState(window.history.state, '', path);
    setPage(pageFor(path));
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
          {route === 'missing' ? (
            <NotFound />
          ) : route === 'article' ? (
            <ArticlePage article={page.article} onBack={() => openHome('writing')} onCopy={() => copyText(new URL(page.path, location.origin).href)} />
          ) : route === 'resume' ? (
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
                  copied={emailCopied}
                  onCopyEmail={handleCopyEmail}
                  onJumpSection={selectSection}
                  onOpenResume={openResume}
                />
              </section>

              <SectionDivider />

              <section
                className="rail-section"
                id="work"
                aria-labelledby="work-heading"
                ref={(el) => { sectionEls.current.work = el; }}
              >
                <WorkSection onOpenCase={openCard} />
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

              <section className="rail-section" id="activity" aria-labelledby="activity-heading">
                <GitHubHeatmap />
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
                <ContactCard onCopy={handleCopyEmail} copied={emailCopied} />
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
          copied={emailCopied}
          onOpenCommandPalette={openCommandPalette}
          onCopyEmail={handleCopyEmail}
          hidden={cmdOpen || Boolean(openCaseId)}
        />
        <CaseDialog
          project={openProject}
          caseStudy={caseStudy}
          caseIndex={openCaseIndex}
          caseCount={caseOrder.length}
          onMove={moveCase}
          onCopyLink={copyProjectLink}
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
