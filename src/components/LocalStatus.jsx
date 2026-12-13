import { useEffect, useRef, useState } from 'react';
import { profile } from '../data/portfolio.js';

const user = 'Valvalrel';
const lastFM = `https://www.last.fm/user/${user}`;
const musicFeed = `https://lastfm-last-played.biancarosa.com.br/${user}/latest-song`;
const malaysia = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit',
});

export default function LocalStatus() {
  const [time, setTime] = useState(() => malaysia.format());
  const [song, setSong] = useState(null);
  const link = useRef(null);

  useEffect(() => {
    let timer;
    let lastRequest = 0;
    let visible = false;
    let request;
    const tick = () => {
      clearTimeout(timer);
      if (document.hidden || !visible) return;
      const now = Date.now();
      setTime(malaysia.format(now));
      timer = setTimeout(tick, 60000 - now % 60000);
      if (now - lastRequest < 30000) return;
      lastRequest = now;
      request?.abort();
      request = new AbortController();
      fetch(musicFeed, { signal: request.signal, referrerPolicy: 'no-referrer' })
        .then((response) => response.ok ? response.json() : null)
        .then((data) => setSong(data?.track ?? null))
        .catch((error) => {
          if (error.name !== 'AbortError') setSong(null);
        });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      tick();
    }, { rootMargin: '300px' });
    observer.observe(link.current);
    document.addEventListener('visibilitychange', tick);
    return () => {
      observer.disconnect();
      request?.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const playing = song?.['@attr']?.nowplaying === 'true';
  return (
    <>
      <p className="contact-loc">
        <span className="dot dot-pulse" aria-hidden="true" />
        {profile.location} · <time>{time}</time>
      </p>
      <a ref={link} className="lastfm" href={lastFM} target="_blank" rel="noreferrer noopener">
        {song ? (
          <>
            <span>{playing ? 'Now playing' : 'Last played'} · Last.fm ↗</span>
            {song.name} — {song.artist['#text']}
          </>
        ) : `Last.fm · ${user} ↗`}
      </a>
    </>
  );
}
