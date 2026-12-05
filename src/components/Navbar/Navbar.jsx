import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Clock, Sparkles, Video, LogOut, User, LogIn, UserPlus, Terminal } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import AuthModal from '../ui/AuthModal';
import './Navbar.css';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, authMode, signOut, sessions } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Check if there is an active/scheduled session for the current user
  const activeSession = user
    ? sessions.find(
        (s) =>
          (s.teacherId === user.id || s.studentId === user.id) &&
          (s.status === 'scheduled' || s.status === 'active')
      )
    : null;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const handleSignOut = async () => {
    await signOut();
    closeMenu();
    navigate('/login');
  };

  // Nav links: unauthenticated users get public links; authenticated users get all
  const publicNavLinks = [
    { to: '/', label: 'Home' },
    { to: '/explore', label: 'Explore Skills' },
    { to: '/how-it-works', label: 'How It Works' },
  ];

  const authenticatedNavLinks = [
    ...publicNavLinks,
    { to: '/exchanges', label: 'My Exchanges' },
    { to: '/dashboard', label: 'Dashboard' },
  ];

  const navLinks = user ? authenticatedNavLinks : publicNavLinks;

  return (
    <>
      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <nav className="navbar__inner container" aria-label="Main navigation">
          {/* Logo */}
          <Link to="/" className="navbar__logo" aria-label="TimeTrade Home" onClick={closeMenu}>
            <div className="navbar__logo-icon">
              <Clock size={20} />
            </div>
            <span className="navbar__logo-text">TimeTrade</span>
          </Link>

          {/* Desktop Nav */}
          <ul className="navbar__links">
            {navLinks.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    `navbar__link ${isActive ? 'navbar__link--active' : ''}`
                  }
                  end={link.to === '/'}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Right Actions */}
          <div className="navbar__actions">
            {/* When Authenticated */}
            {user ? (
              <>
                {/* Live session indicator */}
                {activeSession && (
                  <Link
                    to={`/session/${activeSession.roomId}`}
                    className="navbar__live-indicator"
                    title="Live Teaching Session in progress"
                  >
                    <span className="live-pulse" />
                    <Video size={14} />
                    <span>Live Call</span>
                  </Link>
                )}

                {/* Time Credits Badge */}
                <Link to="/dashboard" className="navbar__credits" title="Your Time Credits balance">
                  <Sparkles size={16} />
                  <span>{user.credits} Credits</span>
                </Link>

                {/* Profile Pill Button */}
                <Link
                  to="/profile"
                  className="navbar__persona-btn"
                  title="View your student profile"
                >
                  <img
                    src={user.avatar || 'https://picsum.photos/id/1012/200/200'}
                    alt={user.name}
                    className="navbar__avatar"
                    loading="lazy"
                  />
                  <span className="navbar__user-name">{user.name.split(' ')[0]}</span>
                  <span className={`navbar__mode-tag ${authMode === 'supabase' ? 'mode-tag--supabase' : 'mode-tag--demo'}`}>
                    {authMode === 'supabase' ? 'Live' : 'Demo'}
                  </span>
                </Link>

                {/* Sign Out Button */}
                <button
                  type="button"
                  className="btn btn--icon btn--ghost"
                  onClick={handleSignOut}
                  title="Sign Out"
                  aria-label="Sign out of TimeTrade"
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              /* When Unauthenticated: Clean Landing Experience */
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link to="/login" className="btn btn--ghost btn--sm">
                  <LogIn size={14} /> Sign In
                </Link>
                <Link to="/signup" className="btn btn--primary btn--sm">
                  <UserPlus size={14} /> Get Started
                </Link>
                <button
                  type="button"
                  className="btn btn--icon btn--ghost"
                  onClick={() => setShowAuthModal(true)}
                  title="Developer Persona Sandbox"
                  aria-label="Open Developer Demo Switcher"
                >
                  <Terminal size={15} style={{ opacity: 0.7 }} />
                </button>
              </div>
            )}

            {/* Mobile toggle */}
            <button
              className="navbar__toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </nav>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="navbar__mobile" role="dialog" aria-label="Mobile navigation">
            <ul className="navbar__mobile-links">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    className={({ isActive }) =>
                      `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`
                    }
                    end={link.to === '/'}
                    onClick={closeMenu}
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}

              {user ? (
                <>
                  <li>
                    <NavLink
                      to="/profile"
                      className={({ isActive }) =>
                        `navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`
                      }
                      onClick={closeMenu}
                    >
                      Profile ({user.name})
                    </NavLink>
                  </li>
                  {activeSession && (
                    <li>
                      <Link
                        to={`/session/${activeSession.roomId}`}
                        className="navbar__mobile-link text-emerald"
                        onClick={closeMenu}
                      >
                        🎥 Join Active Live Session
                      </Link>
                    </li>
                  )}
                  <li>
                    <button
                      type="button"
                      className="navbar__mobile-link text-danger"
                      style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
                      onClick={handleSignOut}
                    >
                      <LogOut size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                      Sign Out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="navbar__mobile-link" onClick={closeMenu}>
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/signup" className="navbar__mobile-link text-emerald" onClick={closeMenu}>
                      Sign Up (Claim 10 Credits)
                    </Link>
                  </li>
                </>
              )}
            </ul>

            {user && (
              <div className="navbar__mobile-footer">
                <Link to="/dashboard" className="navbar__credits" onClick={closeMenu}>
                  <Sparkles size={16} />
                  <span>{user.credits} Credits</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Dev Demo Persona Modal (Available when explicitly requested) */}
      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}
    </>
  );
}
