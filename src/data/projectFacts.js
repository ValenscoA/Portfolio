// GitHub public repositories and latest non-prerelease tags, checked 2026-12-13.
const snapshot = {
  Kove: { stars: 5, updated: '2026-11-01T15:34:08Z', release: 'v1.0.1' },
  'dsh-carbon': { stars: 3, updated: '2026-11-06T17:12:25Z', release: 'v0.3.1' },
  'relay-ai': { stars: 1, updated: '2026-10-27T13:58:22Z', release: 'Release' },
  notemanager: { stars: 0, updated: '2026-08-09T13:09:14Z', release: null },
  sigilnest: { stars: 0, updated: '2026-12-28T10:31:02Z', release: null },
};

const cacheKey = 'va-gh-projects:ValenscoA';
const hour = 3_600_000;
const api = 'https://api.github.com';

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (Number.isFinite(cached?.expires) && Object.keys(snapshot).every((name) => {
      const entry = cached.facts?.[name];
      return Number.isInteger(entry?.stars) && Number.isFinite(Date.parse(entry.updated))
        && (entry.release === null || typeof entry.release === 'string');
    })) return cached;
  } catch {
    // Storage may be unavailable or corrupt.
  }
  return { facts: snapshot, expires: 0 };
}

let cache = readCache();
let pending;

async function github(path) {
  try {
    const response = await fetch(`${api}/${path}`, { signal: AbortSignal.timeout(6000) });
    if (response.status === 404) return null;
    if (response.ok) return await response.json();
  } catch {
    // Keep the last known values when offline or when GitHub is unavailable.
  }
}

async function latestRelease(name, previous) {
  const path = `repos/ValenscoA/${name}/releases`;
  if (!previous) {
    // Discover first releases without a routine 404 on unpublished projects.
    const releases = await github(`${path}?per_page=1`);
    if (!releases?.length) return null;
  }
  const latest = await github(`${path}/latest`);
  return latest === null ? null : latest?.tag_name ?? previous;
}

async function refresh() {
  const repos = await github('users/ValenscoA/repos?sort=pushed&per_page=100');
  const facts = { ...cache.facts };
  if (Array.isArray(repos)) {
    await Promise.all(Object.keys(snapshot).map(async (name) => {
      const repo = repos.find((item) => item.name === name);
      if (!Number.isInteger(repo?.stargazers_count) || !Number.isFinite(Date.parse(repo.updated_at))) return;
      facts[name] = {
        stars: repo.stargazers_count,
        updated: repo.updated_at,
        release: await latestRelease(name, facts[name].release),
      };
    }));
  }

  // Back off on rate limits even across reloads, without discarding stale data.
  cache = { facts, expires: Date.now() + (Array.isArray(repos) ? 24 : 1) * hour };
  try {
    localStorage.setItem(cacheKey, JSON.stringify(cache));
  } catch {
    // The in-memory cache still serves cards and case studies.
  }
  return facts;
}

export function getProjectFacts() {
  return cache.facts;
}

export function refreshProjectFacts() {
  if (Date.now() < cache.expires) return;
  pending ??= refresh().finally(() => { pending = undefined; });
  return pending;
}
