import { useEffect, useMemo, useState } from 'react';
import artwork from '../assets/the-art-of-loving.jpg';
import sigilnestInstances from '../assets/sigilnest-instances.webp';
import sigilnestLoaders from '../assets/sigilnest-loaders.webp';
import sigilnestSettings from '../assets/sigilnest-settings.webp';
import { useImageLoad } from './useImageLoad.js';
import './CaseDemos.css';

function Choices({ label, options, value, onChange }) {
  return (
    <div className="demo-choices" role="group" aria-label={label}>
      {options.map((option, index) => (
        <button type="button" key={option} aria-pressed={value === index} onClick={() => onChange(index)}>
          {option}
        </button>
      ))}
    </div>
  );
}

const trackLength = 184;

function timestamp(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// The transport controls a silent timeline. No music or account access is needed.
function MusicControls() {
  const cover = useImageLoad();
  const [seconds, setSeconds] = useState(84);
  const [playing, setPlaying] = useState(false);

  function seek(position) {
    if (position === trackLength) setPlaying(false);
    setSeconds(position);
  }

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => seek(seconds + 1), 1000);
    return () => window.clearTimeout(timer);
  }, [playing, seconds]);

  return (
    <>
      <div className="music-track">
        {!cover.failed && <img src={artwork} alt="" decoding="async" {...cover.imageProps} />}
        <div>
          <strong>Man I Need</strong>
          <span>Olivia Dean</span>
          <small>The Art of Loving</small>
        </div>
      </div>
      <div className="music-scrubber">
        <span>{timestamp(seconds)}</span>
        <input
          type="range" min="0" max={trackLength} value={seconds}
          aria-label="Playback position" aria-valuetext={timestamp(seconds)}
          onChange={(event) => seek(event.target.valueAsNumber)}
        />
        <span>{timestamp(trackLength)}</span>
      </div>
      <div className="music-buttons">
        <button type="button" aria-label="Back 10 seconds" onClick={() => seek(Math.max(0, seconds - 10))}>−10 s</button>
        <button type="button" className="music-toggle" onClick={() => {
          if (seconds === trackLength) seek(0);
          setPlaying(!playing);
        }}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={playing ? 'M5 3h4v14H5zM12 3h4v14h-4z' : 'M5 2l13 8-13 8z'} />
          </svg>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" aria-label="Forward 10 seconds" onClick={() => seek(Math.min(trackLength, seconds + 10))}>+10 s</button>
      </div>
    </>
  );
}

// Snapshot from the same Command Code account pictured in kove-usage.webp.
const limits = [
  { label: 'Session', used: '4.35', total: 14, reset: '3h 29m' },
  { label: 'Week', used: '12.60', total: 35, reset: '3d 23h' },
];

const sigilnestViews = [
  {
    label: 'Instances',
    caption: 'Real Linux build (M4.2.1) · instance manager with five Release instances',
    src: sigilnestInstances,
    alt: 'SigilNest instance manager showing legacy and live Fabric, Forge, and NeoForge Minecraft 1.21.1 instances.',
  },
  {
    label: 'Mod loaders',
    caption: 'Fabric, Quilt, Forge, and NeoForge loaders with legacy Forge support',
    src: sigilnestLoaders,
    alt: 'SigilNest instance editor open on the mod loader selection view.',
  },
  {
    label: 'Appearance',
    caption: 'Dark, light, and system themes, accent presets, and managed Java settings',
    src: sigilnestSettings,
    alt: 'SigilNest global settings window with appearance options.',
  },
];

export function SigilNestDemo() {
  const [tab, setTab] = useState(0);
  const view = sigilnestViews[tab];
  return (
    <div className="sn-demo">
      <div className="demo-row sn-demo-bar">
        <span className="demo-label">{view.caption}</span>
        <Choices label="SigilNest screenshot view" options={sigilnestViews.map((v) => v.label)} value={tab} onChange={setTab} />
      </div>
      <img className="sn-demo-shot" src={view.src} width="1280" height="800" decoding="async" alt={view.alt} />
    </div>
  );
}

export function KovePlayer() {
  const [tab, setTab] = useState(0);
  return (
    <div className="kove-desktop kove-player">
      <div className="kove-menu" aria-hidden="true"><span>Finder</span><span>10:16</span></div>
      <div className="kove-panel">
        <div className="demo-row">
          <span className="demo-label">{tab ? 'Command Code' : 'Silent preview'}</span>
          <Choices label="Kove panel" options={['Music', 'Usage']} value={tab} onChange={setTab} />
        </div>
        <div className="kove-views">
          <div aria-hidden={tab !== 0}><MusicControls /></div>
          <div className="kove-balance" aria-hidden={tab !== 1}>
            <div className="demo-row"><strong>Pro</strong><span>42.10 credits left</span></div>
            <div className="kove-limits">
              {limits.map(({ label, used, total, reset }) => (
                <div key={label}>
                  <span className="demo-label">{label}</span>
                  <strong>{(used / total * 100).toFixed(1)}%</strong>
                  <span>{used} / {total} credits</span>
                  <progress aria-label={`${label} credits used`} value={used} max={total} />
                  <span>Resets in {reset}</span>
                </div>
              ))}
            </div>
            <span>1,284 requests · 98.2% success</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// dsh-carbon's 30-day panel gives the full range and equivalents at the central
// estimate. Scale those rounded equivalents, not the observed session totals.
const kg = [1.07, 2.15, 6.44];
const equivalents = [
  ['km by car', 12.6, 1], ['kettle boils', 89.5, 1], ['phone charges', 10734, 0],
];

export function CarbonExplorer({ panel }) {
  const [level, setLevel] = useState(1);
  const value = kg[level];
  return (
    <div className="carbon-explorer">
      <div className="demo-row">
        <strong>Carbon</strong>
        <span>DeepSeek fleet · 30 days</span>
      </div>
      <div className="carbon-range">
        <div>
          <span className="demo-label">Emissions · CO₂e</span>
          <div className="carbon-value" aria-live="polite"><strong>{value.toFixed(2)}</strong> kg</div>
          <div className="carbon-scale" aria-hidden="true">
            <span style={{ left: `${(value - kg[0]) / (kg[2] - kg[0]) * 100}%` }} />
          </div>
          <span>Range: 1.07–6.44 kg</span>
        </div>
        <svg viewBox="478 204 221 105" aria-hidden="true">
          <image href={panel} width="1056" height="660" />
        </svg>
        <Choices label="Explore the emissions range" options={['Low', 'Estimate', 'High']} value={level} onChange={setLevel} />
      </div>
      <span className="demo-label">Approximate equivalents</span>
      <div className="carbon-equivalents" aria-live="polite">
        {equivalents.map(([unit, amount, digits]) => (
          <div key={unit}>
            <strong>{Number((amount * value / kg[1]).toFixed(digits)).toLocaleString('en-US')}</strong>
            {unit}
          </div>
        ))}
      </div>
      <div className="demo-row carbon-totals"><span>223.5M tokens</span><span>1,085 calls</span><span>8 sessions</span></div>
    </div>
  );
}

// These are illustrative answers, not live requests or performance measurements.
const sseAnswers = [
  'Server-sent events let a server push updates over a single HTTP response. The browser listens with EventSource.',
  'Open a text/event-stream response. Send each update as a data: line followed by a blank line. The client can reconnect automatically.',
];

export function RelayComparison({ responses, playing, tier, calm }) {
  const [sample, setSample] = useState(0);
  const [step, setStep] = useState(null);
  const words = useMemo(() => responses.map(({ lines }, index) => (
    sample ? sseAnswers[index] : lines.join(' ')
  ).split(' ')), [sample, responses]);
  const end = Math.max(...words.map((answer) => answer.length));
  // The initial stream waits for the shared entrance. A manual choice takes
  // precedence, even if made before that transition finishes.
  const position = step ?? (playing ? 0 : end);
  const streaming = position < end;
  useEffect(() => {
    if (calm || !streaming) return;
    const timer = window.setTimeout(() => setStep(position + 1), tier === 'medium' ? 180 : 145);
    return () => window.clearTimeout(timer);
  }, [calm, streaming, position, tier]);

  return (
    <div className="relay-comparison">
      <div className="demo-row">
        <span className="demo-label">Relay · Sample answers</span>
        <button className="demo-action" type="button" onClick={() => {
          if (calm) setStep(streaming ? position + 5 : 5);
          else setStep(streaming ? end : 0);
        }}>
          {!streaming ? 'Replay' : calm ? 'Next words' : 'Show all'}
        </button>
      </div>
      <Choices label="Sample prompt" options={['SQLite WAL', 'Server-sent events']} value={sample} onChange={(index) => {
        setSample(index);
        setStep(calm ? null : 0);
      }} />
      <strong>{sample ? 'How do server-sent events work?' : 'Explain SQLite WAL mode'}</strong>
      <div className="relay-answers" aria-live="polite" aria-busy={streaming && !calm}>
        {responses.map(({ model }, index) => {
          const answer = words[index];
          const count = Math.min(position, answer.length);
          return (
            <div key={model}>
              <span className="relay-model"><span className="mk-dot" />{sample ? `Answer ${index + 1}` : model}</span>
              <p>
                {answer.slice(0, count).join(' ')}
                {count < answer.length && (
                  <>
                    <span className="mk-caret" />
                    <span aria-hidden="true" className="relay-pending"> {answer.slice(count).join(' ')}</span>
                  </>
                )}
              </p>
              <small>{count} {count === 1 ? 'word' : 'words'}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function loadNote({ title, lines = [] }) {
  const key = `portfolio:note:${title}`;
  const sample = { key, title, body: lines.map((line) => `- ${line}`).join('\n') };
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return { ...sample, status: 'Sample note' };
    const note = JSON.parse(stored);
    if (typeof note?.title === 'string' && typeof note.body === 'string') {
      return { key, title: note.title, body: note.body, status: 'Saved locally' };
    }
  } catch {
    // A blocked store or unreadable note must not disable editing.
  }
  return { ...sample, status: 'Could not load local note' };
}

export function NoteEditor({ notes }) {
  const [drafts, setDrafts] = useState(() => notes.map(loadNote));
  const [selected, setSelected] = useState(0);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const current = drafts[selected];
  const { key, title, body, status } = current;
  const matches = drafts.filter((note) => `${note.title}\n${note.body}`.toLowerCase().includes(query));

  function update(changes) {
    setDrafts(drafts.map((note) => note === current ? { ...note, status: 'Unsaved', ...changes } : note));
  }

  function save(event) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) {
      update({ status: 'Add a title and text' });
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify({ title, body }));
      update({ status: 'Saved locally' });
    } catch {
      update({ status: 'Could not save locally' });
    }
  }

  return (
    <div className="note-editor">
      <div className="demo-row"><span className="demo-label">Note Manager</span><span>Local demo</span></div>
      <div className="note-workspace">
        <div className="note-picker">
          <input type="search" aria-label="Search notes" placeholder="Search notes" value={search} onChange={(event) => setSearch(event.target.value)} />
          {matches.map((note) => (
            <button type="button" key={note.key} aria-pressed={note === current} onClick={() => setSelected(drafts.indexOf(note))}>
              {note.title.trim() || 'Untitled'}
            </button>
          ))}
          {!matches.length && <span role="status">No matching notes</span>}
        </div>
        <form onSubmit={save} onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') save(event);
        }}>
          <input aria-label="Note title" placeholder="Title" value={title} onChange={(event) => update({ title: event.target.value })} />
          <textarea aria-label="Note text" placeholder="Write a note…" value={body} onChange={(event) => update({ body: event.target.value })} />
          <div className="demo-row">
            <span role="status">{status}</span>
            <button className="demo-action" type="submit">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
