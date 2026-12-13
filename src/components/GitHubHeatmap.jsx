import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { profile } from '../data/portfolio.js';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';
import './GitHubHeatmap.css';

const USERNAME = 'ValenscoA';
const CACHE_KEY = `va-gh-contrib:${USERNAME}`;
const WEEKS = 52;
const DAYS_PER_WEEK = 7;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateLabel(iso, includeYear = true) {
  const month = MONTHS[Number(iso.slice(5, 7)) - 1];
  return `${month} ${Number(iso.slice(8))}${includeYear ? `, ${iso.slice(0, 4)}` : ''}`;
}

function hasContributions(data) {
  return Array.isArray(data?.contributions) && data.contributions.length > 0
    && data.contributions.every((day) => typeof day?.date === 'string' && Number.isInteger(day.count));
}

function readCachedContributions() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.live && Number.isInteger(parsed.total) && hasContributions(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function groupIntoWeeks(contributions) {
  const weeks = [];
  const start = Math.max(0, contributions.length - WEEKS * DAYS_PER_WEEK);
  for (let i = start; i < contributions.length; i += 1) {
    if ((i - start) % DAYS_PER_WEEK === 0) weeks.push([]);
    const { date, count, level } = contributions[i];
    weeks.at(-1).push({
      date,
      level: level ?? 0,
      label: `${count} contribution${count === 1 ? '' : 's'} on ${formatDateLabel(date)}`,
    });
  }
  return weeks;
}

function useWeekCapacity(container) {
  const [capacity, setCapacity] = useState(13);
  useLayoutEffect(() => {
    const update = (width) => {
      // The full desktop chart needs 620px. Otherwise reserve a 24px tap pitch.
      setCapacity(width >= 620 ? WEEKS : Math.max(1, Math.floor(width / 24)));
    };
    update(container.current.clientWidth);
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [container]);
  return capacity;
}

export default function GitHubHeatmap() {
  const [payload, setPayload] = useState(readCachedContributions);
  const [unavailable, setUnavailable] = useState(false);
  const [detail, setDetail] = useState(null);
  const [cursor, setCursor] = useState(null);
  const container = useRef(null);
  const currentCell = useRef(null);
  const focusPending = useRef(false);
  const capacity = useWeekCapacity(container);

  useEffect(() => {
    if (payload) return undefined;

    const controller = new AbortController();

    fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (hasContributions(data)) {
          const normalized = {
            total: data.total?.lastYear ?? data.contributions.reduce((acc, d) => acc + (d.count || 0), 0),
            contributions: data.contributions,
            live: true,
          };
          setPayload(normalized);
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(normalized));
          } catch {
            /* storage may be unavailable */
          }
        } else {
          setUnavailable(true);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setUnavailable(true);
        }
      });

    return () => controller.abort();
  }, [payload]);

  const weeks = useMemo(() => payload ? groupIntoWeeks(payload.contributions) : null, [payload]);
  const weekCount = weeks?.length ?? WEEKS;
  const lastCol = weekCount - 1;
  const active = cursor ?? { col: lastCol, row: (weeks?.[lastCol].length ?? DAYS_PER_WEEK) - 1 };

  // Balance pages so the oldest one never degenerates into a few oversized days.
  // Anchoring the page to the cursor keeps it visible across resizes and key moves.
  const pageCount = Math.ceil(weekCount / capacity);
  const page = Math.floor(active.col * pageCount / weekCount);
  const start = Math.ceil(page * weekCount / pageCount);
  const end = Math.ceil((page + 1) * weekCount / pageCount);
  const columns = pageCount === 1 ? capacity : end - start;
  const paged = capacity < WEEKS;
  const firstDate = weeks?.[start][0].date;
  const lastDate = weeks?.[end - 1].at(-1).date;

  const monthMarkers = useMemo(() => {
    if (!weeks) return [];
    const markers = [];
    const gap = paged ? 1 : 3;
    let previousMonth;
    for (let col = start; col < end; col += 1) {
      const month = weeks[col][0].date.slice(5, 7);
      if (month === previousMonth) continue;
      previousMonth = month;
      if (markers.length && col - markers.at(-1).col < gap) continue;
      if (!paged && col === end - 1) continue;
      markers.push({ col, label: MONTHS[Number(month) - 1] });
    }
    return markers;
  }, [weeks, start, end, paged]);

  const rows = useMemo(() => Array.from({ length: DAYS_PER_WEEK }, (_, row) => {
    const cells = [];
    for (let col = start; col < end; col += 1) {
      const day = weeks?.[col][row];
      if (day || !weeks) cells.push({ day, col });
    }
    return cells;
  }), [weeks, start, end]);

  function navigateTo(col) {
    if (col < 0 || col >= weekCount) return;
    setDetail(null);
    setCursor({ col, row: Math.min(active.row, weeks[col].length - 1) });
  }

  // A key move can replace the entire page. Focus after the new cells mount.
  useLayoutEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    currentCell.current.focus();
  }, [cursor]);

  function handleCellKeyDown(event, row, col) {
    let nextRow = row;
    let nextCol = col;

    switch (event.key) {
      case 'ArrowRight':
        nextCol = Math.min(lastCol, col + 1);
        break;
      case 'ArrowLeft':
        nextCol = Math.max(0, col - 1);
        break;
      case 'ArrowDown':
        nextRow = Math.min(DAYS_PER_WEEK - 1, row + 1);
        break;
      case 'ArrowUp':
        nextRow = Math.max(0, row - 1);
        break;
      case 'Home':
        nextCol = 0;
        if (event.ctrlKey) nextRow = 0;
        break;
      case 'End':
        nextCol = lastCol;
        if (event.ctrlKey) nextRow = weeks[lastCol].length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    nextRow = Math.min(nextRow, weeks[nextCol].length - 1);
    if (nextRow === row && nextCol === col) return;
    focusPending.current = true;
    setCursor({ row: nextRow, col: nextCol });
  }

  const summaryText = payload
    ? detail?.label ?? `${payload.total.toLocaleString()} contributions in the last year`
    : unavailable ? `Live GitHub activity unavailable · @${USERNAME}` : 'Loading GitHub activity...';

  return (
    <div className="rail-band heatmap-band" data-paged={paged}>
      <div className="heatmap-head">
        <h2 className="card-title" id="activity-heading">GitHub contributions</h2>
        <a
          className="link-quiet"
          href={profile.github}
          target="_blank"
          rel="noreferrer noopener"
        >
          @{USERNAME}
        </a>
      </div>

      <div className="heatmap-wrap" ref={container} style={{ '--weeks': columns }}>
        {paged && weeks && (
          <div className="heatmap-nav" role="group" aria-label="Contribution date range">
            <button
              type="button"
              className="heatmap-page"
              aria-label="Older contributions"
              aria-controls="activity-grid"
              aria-disabled={start === 0}
              onClick={() => navigateTo(start - 1)}
            >
              <ChevronLeftIcon />
              <span>Older</span>
            </button>
            <span className="heatmap-range" aria-live="polite" aria-atomic="true">
              <time dateTime={firstDate}>{formatDateLabel(firstDate, firstDate.slice(0, 4) !== lastDate.slice(0, 4))}</time>
              {' – '}
              <time dateTime={lastDate}>{formatDateLabel(lastDate)}</time>
            </span>
            <button
              type="button"
              className="heatmap-page"
              aria-label="Newer contributions"
              aria-controls="activity-grid"
              aria-disabled={end === weekCount}
              onClick={() => navigateTo(end)}
            >
              <span>Newer</span>
              <ChevronRightIcon />
            </button>
          </div>
        )}

        {weeks && (
          <div className="heatmap-months" aria-hidden="true">
            {monthMarkers.map(({ col, label }) => (
              <span key={col} style={{ gridColumnStart: col - start + 1 }}>{label}</span>
            ))}
          </div>
        )}

        <div
          id="activity-grid"
          className="heatmap-grid"
          role={weeks ? 'grid' : undefined}
          aria-hidden={!weeks}
          aria-labelledby="activity-heading"
          aria-colcount={weekCount}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'mouse') return;
            setDetail(event.currentTarget.contains(document.activeElement) ? weeks[active.col][active.row] : null);
          }}
          onBlur={() => setDetail(null)}
        >
          {rows.map((cells, row) => (
            <div className="heatmap-row" role={weeks ? 'row' : undefined} key={row}>
              {cells.map(({ day, col }) => {
                if (!day) return <span key={col} className="heatmap-cell" />;
                const isCurrent = active.row === row && active.col === col;
                return (
                  <button
                    key={day.date}
                    ref={isCurrent ? currentCell : null}
                    type="button"
                    role="gridcell"
                    aria-colindex={col + 1}
                    tabIndex={isCurrent ? 0 : -1}
                    className="heatmap-cell"
                    data-level={day.level}
                    aria-label={day.label}
                    aria-selected={detail === day}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') setDetail(day);
                    }}
                    onFocus={() => {
                      if (!isCurrent) setCursor({ row, col });
                      setDetail(day);
                    }}
                    onClick={(event) => event.currentTarget.focus()}
                    onKeyDown={(event) => handleCellKeyDown(event, row, col)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="heatmap-foot">
        <span className="heatmap-summary" aria-live="polite">{summaryText}</span>
        <div className="heatmap-legend" aria-hidden="true">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className="heatmap-cell heatmap-cell--legend" data-level={level} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
