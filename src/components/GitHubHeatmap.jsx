import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { profile } from '../data/portfolio.js';

const USERNAME = 'ValenscoA';
const CACHE_KEY = `va-gh-contrib:${USERNAME}`;
const WEEKS = 52;
const DAYS_PER_WEEK = 7;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateLabel(iso) {
  try {
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
  } catch {
    return iso;
  }
}

function buildEmptyDays() {
  const totalDays = WEEKS * DAYS_PER_WEEK;
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const padToSaturday = (6 - end.getUTCDay() + 7) % 7;
  const gridEnd = new Date(end.getTime() + padToSaturday * 864e5);

  const days = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(gridEnd.getTime() - i * 864e5);
    days.push({
      date: d.toISOString().slice(0, 10),
      count: 0,
      level: 0,
    });
  }
  return days;
}

function readCachedContributions() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.contributions) && parsed.contributions.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function groupIntoWeeks(contributions) {
  const slice = contributions.slice(-(WEEKS * DAYS_PER_WEEK));
  const weeks = [];
  for (let i = 0; i < slice.length; i += DAYS_PER_WEEK) {
    weeks.push(slice.slice(i, i + DAYS_PER_WEEK));
  }
  return weeks;
}

export default function GitHubHeatmap() {
  const [payload, setPayload] = useState(() => readCachedContributions());
  const [status, setStatus] = useState(() => (readCachedContributions() ? 'live' : 'loading'));
  const [hovered, setHovered] = useState(null);
  const [activeCell, setActiveCell] = useState({ row: 0, col: 0 });
  const cellRefs = useRef(new Map());

  useEffect(() => {
    if (payload) {
      setStatus('live');
      return undefined;
    }

    const controller = new AbortController();

    fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.contributions) && data.contributions.length > 0) {
          const normalized = {
            total: data.total?.lastYear ?? data.contributions.reduce((acc, d) => acc + (d.count || 0), 0),
            contributions: data.contributions,
            live: true,
          };
          setPayload(normalized);
          setStatus('live');
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(normalized));
          } catch {
            /* storage may be unavailable */
          }
        } else {
          setStatus('unavailable');
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setStatus('unavailable');
        }
      });

    return () => controller.abort();
  }, [payload]);

  const emptyDays = useMemo(() => buildEmptyDays(), []);
  const isLive = status === 'live' && Boolean(payload?.live);
  const days = isLive ? payload.contributions : emptyDays;
  const weeks = useMemo(() => groupIntoWeeks(days), [days]);

  const rows = useMemo(() => {
    const matrix = Array.from({ length: DAYS_PER_WEEK }, () => []);
    weeks.forEach((week, colIndex) => {
      for (let rowIndex = 0; rowIndex < DAYS_PER_WEEK; rowIndex += 1) {
        if (week[rowIndex]) {
          matrix[rowIndex].push({ day: week[rowIndex], col: colIndex, row: rowIndex });
        }
      }
    });
    return matrix;
  }, [weeks]);

  useEffect(() => {
    if (!isLive || weeks.length === 0) return;
    const lastCol = weeks.length - 1;
    const lastRow = Math.max(0, (weeks[lastCol]?.length ?? 1) - 1);
    setActiveCell({ row: lastRow, col: lastCol });
  }, [isLive, weeks]);

  const monthMarkers = useMemo(() => {
    const labels = [];
    let lastMonth = -1;
    weeks.forEach((week, colIndex) => {
      const first = week[0];
      if (!first?.date) return;
      const month = Number(first.date.slice(5, 7)) - 1;
      if (month !== lastMonth) {
        if (colIndex === 0 || colIndex - (labels[labels.length - 1]?.col ?? -4) >= 3) {
          labels.push({ col: colIndex, label: MONTHS[month] ?? '' });
        }
        lastMonth = month;
      }
    });
    return labels;
  }, [weeks]);

  const focusCell = useCallback((nextRow, nextCol) => {
    const targetDay = weeks[nextCol]?.[nextRow];
    if (!targetDay) return;
    setActiveCell({ row: nextRow, col: nextCol });
    setHovered(targetDay);
    const el = cellRefs.current.get(`${nextRow}:${nextCol}`);
    el?.focus();
  }, [weeks]);

  const handleCellKeyDown = useCallback((event, row, col) => {
    if (!isLive) return;
    const maxCol = weeks.length - 1;
    let nextRow = row;
    let nextCol = col;

    switch (event.key) {
      case 'ArrowRight':
        nextCol = Math.min(maxCol, col + 1);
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
        nextCol = maxCol;
        if (event.ctrlKey) nextRow = DAYS_PER_WEEK - 1;
        break;
      default:
        return;
    }

    if (!weeks[nextCol]?.[nextRow]) return;
    event.preventDefault();
    focusCell(nextRow, nextCol);
  }, [focusCell, isLive, weeks]);

  const totalCount = payload?.total ?? 0;
  const summaryText = !isLive
    ? status === 'loading'
      ? 'Loading GitHub activity...'
      : `Live GitHub activity unavailable · @${USERNAME}`
    : hovered
      ? `${hovered.count} contribution${hovered.count === 1 ? '' : 's'} on ${formatDateLabel(hovered.date)}`
      : `${totalCount.toLocaleString()} contributions in the last year`;

  return (
    <div className="rail-band heatmap-band">
      <div className="heatmap-head">
        <h2 className="card-title" id="activity-heading">GitHub contributions</h2>
        <a
          className="link-quiet"
          href={profile.github}
          target="_blank"
          rel="noreferrer noopener"
        >
          @{USERNAME} &#8599;
        </a>
      </div>

      <div className="heatmap-scroll">
        <div className="heatmap-wrap">
          <div className="heatmap-months" aria-hidden="true">
            {monthMarkers.map((marker) => (
              <span
                key={`${marker.label}-${marker.col}`}
                style={{ gridColumnStart: marker.col + 1 }}
              >
                {marker.label}
              </span>
            ))}
          </div>

          {isLive ? (
            <div
              className="heatmap-grid"
              role="grid"
              aria-labelledby="activity-heading"
              onMouseLeave={() => setHovered(null)}
            >
              {rows.map((rowCells, rowIdx) => (
                <div className="heatmap-row" role="row" key={rowIdx}>
                  {rowCells.map(({ day, col, row }) => {
                    const isCurrent = activeCell.row === row && activeCell.col === col;
                    return (
                      <button
                        key={day.date}
                        ref={(node) => {
                          const key = `${row}:${col}`;
                          if (node) cellRefs.current.set(key, node);
                          else cellRefs.current.delete(key);
                        }}
                        type="button"
                        role="gridcell"
                        tabIndex={isCurrent ? 0 : -1}
                        className="heatmap-cell"
                        data-level={day.level ?? 0}
                        aria-label={`${day.count} contribution${day.count === 1 ? '' : 's'} on ${formatDateLabel(day.date)}`}
                        onMouseEnter={() => setHovered(day)}
                        onFocus={() => {
                          setActiveCell({ row, col });
                          setHovered(day);
                        }}
                        onBlur={() => setHovered(null)}
                        onKeyDown={(event) => handleCellKeyDown(event, row, col)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="heatmap-grid heatmap-grid--placeholder" aria-hidden="true">
              {rows.map((rowCells, rowIdx) => (
                <div className="heatmap-row" key={rowIdx}>
                  {rowCells.map(({ day }) => (
                    <span
                      key={day.date}
                      className="heatmap-cell"
                      data-level="0"
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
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
