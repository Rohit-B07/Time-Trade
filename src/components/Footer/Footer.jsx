import { Link } from 'react-router-dom';
import { Clock, Mail, Heart } from 'lucide-react';
import './Footer.css';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {

  const footerLinks = {
    Platform: [
      { label: 'Explore Skills', to: '/explore' },
      { label: 'How It Works', to: '/how-it-works' },
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'My Exchanges', to: '/exchanges' },
    ],
    Resources: [
      { label: 'Community Guidelines', to: '/how-it-works' },
      { label: 'Trust & Safety', to: '/profile' },
      { label: 'Help Center', to: '/how-it-works' },
      { label: 'Report a Problem', to: '/profile' },
    ],
    Project: [
      { label: 'About TimeTrade', to: '/how-it-works' },
      { label: 'Skill Verification', to: '/profile' },
      { label: 'Time Credit Rules', to: '/how-it-works' },
      { label: 'Student Community', to: '/' },
    ],
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          {/* Brand column */}
          <div className="footer__brand">
            <Link to="/" className="footer__logo">
              <div className="footer__logo-icon">
                <Clock size={20} />
              </div>
              <span className="footer__logo-text">TimeTrade</span>
            </Link>
            <p className="footer__tagline">
              Exchange skills with fellow students using time credits.
              No money needed — just your knowledge and curiosity.
            </p>
            <div className="footer__socials">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="footer__social" aria-label="GitHub">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                  <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg>
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="footer__social" aria-label="Twitter">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
                </svg>
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="footer__social" aria-label="LinkedIn">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              <a href="mailto:support@timetrade.edu" className="footer__social" aria-label="Email">
                <Mail size={18} />
              </a>
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title} className="footer__col">
              <h4 className="footer__col-title">{title}</h4>
              <ul className="footer__col-links">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="footer__link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer__bottom">
          <p className="footer__copyright">
            © {CURRENT_YEAR} TimeTrade. A student project built with{' '}
            <Heart size={14} className="footer__heart" /> for learning.
          </p>
          <p className="footer__disclaimer">
            This is a demonstration project. All data shown is illustrative.
          </p>
        </div>
      </div>
    </footer>
  );
}
