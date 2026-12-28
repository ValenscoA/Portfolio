import { useEffect, useId, useRef, useState } from 'react';
import { useImageLoad } from './useImageLoad.js';
import carbonPanel from '../assets/carbon-panel.webp';
import koveCollapsed from '../assets/kove-collapsed.webp';
import kovePlayback from '../assets/kove-playback.svg';
import koveUsage from '../assets/kove-usage.webp';
import sigilnestInstances from '../assets/sigilnest-instances.webp';
import './ProductPreviews.css';
import { CarbonExplorer, KovePlayer, NoteEditor, RelayComparison, SigilNestDemo } from './CaseDemos.jsx';

// Text changes in discrete steps. Stop the clock completely at the final frame.
function useDemoTime({ playing, tier }, duration) {
  const [elapsed, setElapsed] = useState(0);
  const start = useRef(null);

  useEffect(() => {
    if (!playing) {
      start.current = null;
      setElapsed(0);
      return;
    }

    start.current ??= performance.now();
    const timer = window.setInterval(() => {
      const time = performance.now() - start.current;
      setElapsed(Math.min(duration, time));
      if (time >= duration) window.clearInterval(timer);
    }, tier === 'medium' ? 100 : 50);
    return () => window.clearInterval(timer);
  }, [playing, tier, duration]);

  return playing ? elapsed : duration;
}

// Keep the overlay in the pixel coordinates of dsh-carbon's docs/panel.png crop.
// The moving patch reuses the actual whale, including its glow and surrounding pixels.
function CarbonDemo(props) {
  const gradient = useId();
  const time = useDemoTime(props, 2400);
  if (time === 2400) return null;

  const progress = Math.min(1, time / 1650);
  const estimate = 2.15 - 1.08 * (1 - progress) ** 2;
  return (
    <svg className="carbon-demo" viewBox="0 0 1056 660" aria-hidden="true">
      <linearGradient id={gradient} x2="12%" y2="100%">
        <stop stopColor="#3c2d25" />
        <stop offset="1" stopColor="#2e2726" />
      </linearGradient>
      {progress < 1 && (
        <g>
          <rect x="65" y="209" width="119" height="51" fill={`url(#${gradient})`} />
          <text
            x="69" y="254" fill="#f4f9ff" fontSize="52" fontWeight="500"
            textLength="111" lengthAdjust="spacingAndGlyphs"
          >
            {estimate.toFixed(2)}
          </text>
        </g>
      )}
      <g className="carbon-whale">
        <svg x="478" y="204" width="221" height="105" viewBox="478 204 221 105">
          <image href={carbonPanel} width="1056" height="660" />
        </svg>
      </g>
      <g fill="#1b1e26">
        <rect className="carbon-chart" x="178" y="570" width="820" height="17" />
        <rect className="carbon-chart" x="178" y="598" width="820" height="17" />
      </g>
    </svg>
  );
}

export function CarbonPreview(props) {
  if (props.demo) return <CarbonExplorer panel={carbonPanel} />;
  return <CarbonCard {...props} />;
}

function CarbonCard(props) {
  const panel = useImageLoad();
  if (panel.failed) {
    return <span className="preview-summary">Carbon · 2.15 kg CO₂e<br />Range: 1.07–6.44 kg</span>;
  }
  return (
    <>
      <img
        className="carbon-panel"
        src={carbonPanel}
        width="1056"
        height="660"
        decoding="async"
        {...panel.imageProps}
        alt="Carbon estimates 2.15 kg CO₂e, with a plausible range of 1.07–6.44 kg, and compares token share with emissions."
      />
      {panel.ready && props.playing && <CarbonDemo {...props} />}
    </>
  );
}

// The collapsed and usage frames are from ValenscoA/Kove's docs. Illustrate an
// earlier reading over the sample data, then reveal the actual usage screenshot.
function PreviousReading() {
  return (
    <svg className="kove-reading" viewBox="0 0 840 356" fill="#aaa" fontSize="20" fontWeight="600">
      <path fill="#000" d="M608 58h206v38H608zM24 140h790v108H24zM24 301h787v33H24z" />
      <text x="804" y="84" textAnchor="end">43.65 credits left</text>
      <g fill="white" fontSize="44">
        <text x="36" y="184">20.0%</text>
        <text x="444" y="184">31.6%</text>
      </g>
      <g fill="#666">
        <text x="36" y="214">2.80 / 14 credits</text>
        <text x="444" y="214">11.05 / 35 credits</text>
        <text x="36" y="328">1,248 requests · 98.2% success</text>
        <text x="804" y="328" textAnchor="end">updated 10:15 PM</text>
      </g>
      <g strokeWidth="6" strokeLinecap="round">
        <path stroke="#222" d="M39 237h354M447 237h354" />
        <path stroke="white" d="M39 237h71M447 237h112" />
      </g>
    </svg>
  );
}

function PlaybackProgress(props) {
  const time = useDemoTime(props, 2300);
  const progress = Math.max(0, (time - 550) / 1750);
  const seconds = 64 + progress * 20;
  return (
    <svg className="kove-track" viewBox="0 0 840 356" fill="white">
      <rect x="256" y="210" width={548 * seconds / 184} height="6" rx="3" />
      <text x="256" y="246" fontSize="19" fill="#929292">
        1:{String(Math.round(seconds - 60)).padStart(2, '0')}
      </text>
      <g className="kove-levels">
        <rect x="748" y="147" width="7" height="18" rx="3.5" />
        <rect x="760" y="139" width="7" height="34" rx="3.5" />
        <rect x="772" y="133" width="7" height="46" rx="3.5" />
        <rect x="784" y="141" width="7" height="30" rx="3.5" />
        <rect x="796" y="146" width="7" height="20" rx="3.5" />
      </g>
    </svg>
  );
}

export function KovePreview(props) {
  if (props.demo) return <KovePlayer />;
  return <KoveCard {...props} />;
}

function KoveCard(props) {
  const playback = useImageLoad();
  const collapsed = useImageLoad();
  const usage = useImageLoad();
  if (playback.failed) {
    return <span className="preview-summary">Kove · Music and usage<br />in your Mac’s notch</span>;
  }
  const animate = !props.calm && !collapsed.failed && !usage.failed;
  const ready = animate && playback.ready && collapsed.ready && usage.ready;
  return (
    <div
      className={`kove-desktop${ready ? ' is-ready' : ''}`}
      role="img"
      aria-label="Kove expands from the Mac notch to show music playback controls and updated session and weekly Command Code usage."
    >
      <div className="kove-menu" aria-hidden="true">
        <span>Finder</span>
        <span>10:16</span>
      </div>
      <div className="kove-island" aria-hidden="true">
        {animate && (
          <img
            className="kove-collapsed" src={koveCollapsed} alt="" width="496" height="64"
            loading="lazy" decoding="async" fetchPriority="low" {...collapsed.imageProps}
          />
        )}
        <div className="kove-playback">
          <img
            src={kovePlayback} alt="" width="840" height="356"
            decoding="async" {...playback.imageProps}
          />
          {playback.ready && <PlaybackProgress playing={ready && props.playing} tier={props.tier} />}
        </div>
        {animate && (
          <div className="kove-usage">
            <img
              src={koveUsage} alt="" width="840" height="356"
              loading="lazy" decoding="async" fetchPriority="low" {...usage.imageProps}
            />
            <PreviousReading />
          </div>
        )}
      </div>
    </div>
  );
}

const responses = [
  {
    model: 'gpt-4.1', rate: 48, tokens: 142, latency: 0.62, highlighted: true,
    lines: ['Writers append changes', 'to the WAL. Readers can', 'keep using a consistent', 'snapshot of the data.'],
  },
  {
    model: 'deepseek-r1', rate: 36, tokens: 168, latency: 0.89,
    lines: ['Writes go to a log', 'beside the database.', 'A checkpoint copies them', 'back to the main file.'],
  },
];

function Response({ response, time }) {
  const { model, rate, tokens, latency, lines } = response;
  const count = Math.min(tokens, Math.max(0, Math.floor((time / 1000 - latency) * rate)));
  const progress = count / tokens * lines.length;

  return (
    <div className="mk-relay-col">
      <div className="mk-relay-top">
        <span className="mk-dot mk-dot--pulse" />
        <span>{model}</span>
        <span className={`mk-state${response.highlighted ? ' is-live' : ''}`}>{rate} tok/s</span>
      </div>
      <div className="mk-relay-text">
        {lines.map((line, index) => (
          <span key={line}>
            {line.slice(0, Math.max(0, Math.floor((progress - index) * line.length)))}
            {index === Math.floor(progress) && <span className="mk-caret" />}
          </span>
        ))}
      </div>
      <div className="mk-relay-foot">
        <span>{count} tok</span>
        <span>{latency}s</span>
      </div>
    </div>
  );
}

export function SigilNestPreview(props) {
  if (props.demo) return <SigilNestDemo />;
  return <SigilNestCard {...props} />;
}

function SigilNestCard(props) {
  const panel = useImageLoad();
  const time = useDemoTime(props, 2600);
  if (panel.failed) {
    return <span className="preview-summary">SigilNest · Minecraft launcher<br />Rune + Rust + Slint</span>;
  }
  const verified = Math.min(5474, Math.round(5474 * Math.min(1, time / 1800) ** 2));
  return (
    <>
      <img
        className="sn-panel"
        src={sigilnestInstances}
        width="1280"
        height="800"
        decoding="async"
        {...panel.imageProps}
        alt="SigilNest launcher instance view with Minecraft 1.21.1 instances and the selected Forge instance panel."
      />
      {panel.ready && props.playing && (
        <div className="sn-verify" aria-hidden="true">
          <span className="sn-verify-dot" />
          <span>Verified {verified.toLocaleString('en-US')} / 5,474 files</span>
        </div>
      )}
    </>
  );
}

export function RelayPreview(props) {
  if (props.demo) return <RelayComparison {...props} responses={responses} />;
  return <RelayCard {...props} />;
}

function RelayCard(props) {
  const time = useDemoTime(props, 5600);
  return (
    <div className="preview" aria-hidden="true">
      <div className="mk-head">
        <span>Relay &middot; compare</span>
        <span className="mk-pill">Rust SSE</span>
      </div>
      <div className="mk-prompt">
        <span className="mk-prompt-tag">Prompt</span>
        <span>Explain SQLite WAL mode</span>
      </div>
      <div className="mk-relay">
        {responses.map((response) => <Response key={response.model} response={response} time={time} />)}
      </div>
    </div>
  );
}

const notes = [
  {
    title: 'API Error Spec',
    lines: ['Always return JSON body', 'Validate title & content', 'Keep loading & empty states', 'Confirm delete actions'],
  },
  {
    title: 'SQLite Schema',
    lines: ['Create the notes table', 'Store dates in UTC', 'Index the title column'],
  },
  { title: 'Release Checklist' },
];
const sentence = 'Sort notes by last edit.';

export function NotesPreview(props) {
  if (props.demo) return <NoteEditor notes={notes} />;
  return <NotesCard {...props} />;
}

function NotesCard(props) {
  const time = useDemoTime(props, 3350);
  const editing = props.playing && time >= 550;
  const current = notes[editing ? 1 : 0];
  const typed = Math.max(0, Math.floor((time - 950) / 75));
  const status = !editing || time >= 3350 ? 'saved' : typed < sentence.length ? 'editing' : 'saving';

  return (
    <div className="preview" aria-hidden="true">
      <div className="mk-head">
        <span>Note Manager &middot; workspace</span>
        <span className="mk-pill mk-save" data-status={status}>
          <span className="mk-pill-dot" />
          SQLite &middot; {status}
        </span>
      </div>
      <div className="mk-notes">
        <div className="mk-note-pane">
          <div className="mk-search">
            <span>Search notes...</span>
            <span className="mk-search-key">/</span>
          </div>
          <div className="mk-note-list">
            {notes.map((note) => (
              <div className={`mk-note-row${note === current ? ' is-active' : ''}`} key={note.title}>
                <span className="mk-dot" />
                <span className="mk-note-title">{note.title}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mk-md-pane">
          <div className="mk-md-head"># {current.title}</div>
          {current.lines.map((line) => <div className="mk-md-line" key={line}>- {line}</div>)}
          {editing && (
            <div className="mk-md-line">
              - {sentence.slice(0, typed)}
              {status === 'editing' && <span className="mk-caret" />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
