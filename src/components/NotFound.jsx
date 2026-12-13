export default function NotFound() {
  return (
    <section className="rail-section rail-band missing-page">
      <svg viewBox="0 0 21 9" shapeRendering="crispEdges" fill="var(--cobalt)" role="img" aria-label="404">
        <defs>
          <path id="four" d="M0 0h1v3h2V0h1v3h1v1H4v3H3V4H0z" />
        </defs>
        <use href="#four" x="2" />
        <path fillRule="evenodd" d="M9 0h3v1h1v5h-1v1H9V6H8V1h1zM9 1v5h3V1z" />
        <use href="#four" x="14" />
        <path opacity=".45" d="M1 6h1v1H1zM6 8h1v1H6zM14 7h1v1h-1zM20 3h1v1h-1z" />
      </svg>
      <h1>Page not found</h1>
      <p>This link may be out of date.</p>
      <a className="btn" href="/">Back to portfolio</a>
    </section>
  );
}
