import { profile } from '../data/portfolio.js';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p>&copy; 2026 {profile.name}</p>
      </div>
    </footer>
  );
}
