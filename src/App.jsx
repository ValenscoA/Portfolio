import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import Header from './components/Header.jsx';
import HeroCard from './components/HeroCard.jsx';
import IdentityCard from './components/IdentityCard.jsx';
import NowCard from './components/NowCard.jsx';
import SkillsCard from './components/SkillsCard.jsx';
import WorkSection from './components/WorkSection.jsx';
import ExperienceCard from './components/ExperienceCard.jsx';
import WritingCard from './components/WritingCard.jsx';
import ContactCard from './components/ContactCard.jsx';
import Footer from './components/Footer.jsx';
import CaseDialog from './components/CaseDialog.jsx';
import Toast from './components/Toast.jsx';
import Particles from './components/Particles.jsx';
import Loader from './components/Loader.jsx';
import { SwitchShowcase } from './components/ui/ThemeSwitch.jsx';
import { useMotionPrefs } from './components/ui/motion-prefs.js';
import { boardOrder, cases, profile } from './data/portfolio.js';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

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
  const [order, setOrder] = useState(boardOrder);
  const [theme, setTheme] = useState(initialTheme);
  const [openCaseId, setOpenCaseId] = useState(null);
  const [toast, setToast] = useState({ message: '', visible: false });
  const [revealed, setRevealed] = useState(false);
  const { calm } = useMotionPrefs();

  const mainRef = useRef(null);
  const blockEls = useRef({});
  const boardAnimations = useRef({});
  const previousRects = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('va-theme', next);
      } catch {
        /* storage may be unavailable */
      }
      return next;
    });
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const selectBoard = useCallback((id) => {
    if (!boardOrder.includes(id)) return;

    Object.values(boardAnimations.current).forEach((animation) => {
      if (animation) animation.cancel();
    });
    boardAnimations.current = {};

    const rects = {};
    boardOrder.forEach((boardId) => {
      const element = blockEls.current[boardId];
      if (element) rects[boardId] = element.getBoundingClientRect();
    });
    previousRects.current = rects;

    setOrder((current) => {
      if (current[0] === id) return current;
      return [id, ...current.filter((boardId) => boardId !== id)];
    });
  }, []);

  useLayoutEffect(() => {
    const previous = previousRects.current;
    previousRects.current = null;

    const calm = reduceMotion();
    const maxTravel = Math.min(window.innerHeight * 0.5, 520);

    // The scroll happens BEFORE the "after" measurements, and it happens
    // instantly. Both details matter:
    //
    // - Measuring after the scroll means the FLIP deltas already include the
    //   scroll's displacement, so the transform below carries each block from
    //   where it was on screen to where it now is. One motion, not two.
    // - Smooth-scrolling here is what produced the visible wobble: a smooth
    //   scroll moves content DOWN the screen as the page scrolls up, while the
    //   FLIP was independently moving the target board UP. Superimposed, the
    //   board dipped ~20px before rising. The FLIP is the motion; the scroll is
    //   just where the page already is by the time it starts.
    //
    // `scroll-behavior: smooth` is set on <html>, and it applies to scrollTo(),
    // so it is switched off for this one call and put straight back. Passing
    // behavior: 'instant' would do the same, but this works everywhere.
    const main = mainRef.current;
    if (main) {
      const top = main.getBoundingClientRect().top + window.scrollY - 84;
      if (window.scrollY > top + 1) {
        const root = document.documentElement;
        const previousBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, top);
        root.style.scrollBehavior = previousBehavior;
      }
    }

    if (!previous || calm) return;

    order.forEach((id) => {
      const element = blockEls.current[id];
      const before = previous[id];
      if (!element || !before) return;

      const after = element.getBoundingClientRect();
      const dx = clamp(before.left - after.left, maxTravel);
      const dy = clamp(before.top - after.top, maxTravel);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

      const animation = element.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.22, .61, .36, 1)' }
      );

      boardAnimations.current[id] = animation;
      animation.onfinish = () => {
        if (boardAnimations.current[id] === animation) {
          delete boardAnimations.current[id];
        }
      };
    });
  }, [order]);

  const showToast = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast({ message, visible: true });
    toastTimer.current = setTimeout(() => {
      setToast((current) => ({ ...current, visible: false }));
    }, 2400);
  }, []);

  const handleCopyEmail = useCallback(async () => {
    const copied = await copyText(profile.email);
    // The address is visible in the button, so the manual fallback is to select
    // it there now that there is no separate mailto link to point at.
    showToast(copied ? `Copied ${profile.email}` : 'Copy failed. Select the address and copy it manually.');
  }, [showToast]);

  const closeCase = useCallback(() => setOpenCaseId(null), []);
  const handleReveal = useCallback(() => setRevealed(true), []);

  const caseStudy = openCaseId ? cases[openCaseId] ?? null : null;
  const showSwitchShowcase =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('switch-showcase') === '1';

  const blocks = {
    about: (
      <section className="board" id="about" data-od-id="section-about" key="about" ref={(element) => { blockEls.current.about = element; }}>
        <div className="bento">
          <HeroCard onShowBoard={selectBoard} revealed={revealed} />
          <IdentityCard theme={theme} revealed={revealed} />
          <NowCard />
          <SkillsCard />
        </div>
      </section>
    ),
    work: (
      <section className="board" id="work" data-od-id="section-work" key="work" ref={(element) => { blockEls.current.work = element; }}>
        <WorkSection onOpenCase={setOpenCaseId} />
      </section>
    ),
    writing: (
      <section className="board" id="writing" data-od-id="section-writing" key="writing" ref={(element) => { blockEls.current.writing = element; }}>
        <div className="bento">
          <ExperienceCard />
          <WritingCard />
        </div>
      </section>
    ),
    contact: (
      <section className="board" id="contact" data-od-id="section-contact" key="contact" ref={(element) => { blockEls.current.contact = element; }}>
        <div className="bento">
          <ContactCard onCopy={handleCopyEmail} />
        </div>
      </section>
    ),
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
        <Loader onReveal={handleReveal} />
        <Particles />
        <a className="skip" href="#main">Skip to content</a>
        <Header
          activeBoard={order[0]}
          onSelectBoard={selectBoard}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <main className="wrap" id="main" ref={mainRef}>
          {order.map((id) => blocks[id])}
        </main>
        <Footer />
        <CaseDialog caseStudy={caseStudy} onClose={closeCase} />
        <Toast message={toast.message} visible={toast.visible} />
        {showSwitchShowcase && <SwitchShowcase />}
      </MotionConfig>
    </LazyMotion>
  );
}
