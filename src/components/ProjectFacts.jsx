import { useEffect, useState } from 'react';
import { getProjectFacts, refreshProjectFacts } from '../data/projectFacts.js';
import './ProjectFacts.css';

const dateLabel = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export default function ProjectFacts({ project }) {
  const [repositories, setRepositories] = useState(getProjectFacts);
  useEffect(() => {
    refreshProjectFacts()?.then(setRepositories);
  }, []);

  const url = project?.links.find(({ label }) => label === 'GitHub')?.href;
  const facts = url && repositories[url.split('/').pop()];
  if (!facts) return null;
  const { stars, updated, release } = facts;

  return (
    <div className="project-facts">
      <a
        href={`${url}/stargazers`}
        target="_blank"
        rel="noreferrer noopener"
        aria-label={`${project.title}: ${stars} GitHub ${stars === 1 ? 'star' : 'stars'} (opens in new tab)`}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m8 1 2.1 4.4 4.9.7-3.5 3.4.8 4.9L8 12.1l-4.3 2.3.8-4.9L1 6.1l4.9-.7Z" />
        </svg>
        {stars}
      </a>
      {release && (
        <a
          href={`${url}/releases/tag/${encodeURIComponent(release)}`}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={`${project.title} latest release: ${release} (opens in new tab)`}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M1.5 1.5h6l7 7-6 6-7-7Z" />
            <circle cx="5" cy="5" r="1" />
          </svg>
          {release}
        </a>
      )}
      <span>Updated <time dateTime={updated}>{dateLabel.format(Date.parse(updated))}</time></span>
    </div>
  );
}
