import { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User,
  School,
  GraduationCap,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './AuthModal.css';

export default function AuthModal({ onClose, defaultTab = 'signin' }) {
  const {
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    switchDemoUser,
    demoUsers,
    isSupabaseConfigured,
    isAuthLoading,
    authMode,
    user,
  } = useApp();

  const [tab, setTab] = useState(defaultTab); // 'signin' | 'signup' | 'demo'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('IIT Delhi');
  const [year, setYear] = useState('2nd Year B.Tech CSE');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const res = await signInWithEmail(email, password);
    if (res?.success) {
      onClose();
    } else if (res?.error) {
      setErrorMessage(res.error);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const res = await signUpWithEmail(email, password, fullName, college, year);
    if (res?.success) {
      onClose();
    } else if (res?.error) {
      setErrorMessage(res.error);
    }
  };

  const handleDemoSelect = (personaId) => {
    switchDemoUser(personaId);
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Authentication modal">
      <div className="modal auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header auth-modal__header">
          <div>
            <h3 className="modal__title">
              {tab === 'signin' && 'Welcome to TimeTrade'}
              {tab === 'signup' && 'Create Your Campus Account'}
              {tab === 'demo' && 'Quick Demo Switcher'}
            </h3>
            <p className="auth-modal__subtitle">
              {tab === 'demo'
                ? 'Switch between mock student & teacher personas for instant testing'
                : 'Exchange skills with fellow college students using Time Credits'}
            </p>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Supabase Connection Status Banner */}
        <div className={`auth-status-bar ${isSupabaseConfigured ? 'auth-status-bar--connected' : 'auth-status-bar--demo'}`}>
          <div className="auth-status-bar__indicator">
            <span className={`status-dot ${isSupabaseConfigured ? 'status-dot--green' : 'status-dot--amber'}`} />
            <span>
              {isSupabaseConfigured
                ? 'Connected to Live Supabase Project'
                : 'Operating in Demo Persona Mode (Configurable via .env)'}
            </span>
          </div>
          <span className="auth-status-bar__badge">
            {authMode === 'supabase' ? 'Supabase Auth' : 'Demo State'}
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${tab === 'signin' ? 'auth-tab--active' : ''}`}
            onClick={() => {
              setTab('signin');
              setErrorMessage('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${tab === 'signup' ? 'auth-tab--active' : ''}`}
            onClick={() => {
              setTab('signup');
              setErrorMessage('');
            }}
          >
            Sign Up (+10 Credits)
          </button>
          <button
            type="button"
            className={`auth-tab ${tab === 'demo' ? 'auth-tab--active' : ''}`}
            onClick={() => {
              setTab('demo');
              setErrorMessage('');
            }}
          >
            Demo Personas
          </button>
        </div>

        <div className="modal__body auth-modal__body">
          {/* TAB 1: SIGN IN */}
          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="signin-email">
                  Campus / Personal Email
                </label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="signin-email"
                    type="email"
                    className="form-input"
                    placeholder="student@college.edu or email@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="signin-password">
                  Password
                </label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="signin-password"
                    type="password"
                    className="form-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              {errorMessage && <p className="auth-error-msg">{errorMessage}</p>}

              <button
                type="submit"
                className="btn btn--primary btn--full auth-btn-submit"
                disabled={isAuthLoading}
              >
                {isAuthLoading ? 'Authenticating...' : 'Sign In with Email'}
              </button>

              <div className="auth-divider">
                <span>OR</span>
              </div>

              {/* Google OAuth Button */}
              <button
                type="button"
                className="btn btn--secondary btn--full auth-google-btn"
                onClick={signInWithGoogle}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Continue with Google OAuth
              </button>

              <div className="auth-footer-prompt">
                <span>Want to test without signing in?</span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setTab('demo')}
                >
                  Use Demo Personas →
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: SIGN UP */}
          {tab === 'signup' && (
            <form onSubmit={handleSignUp} className="auth-form">
              <div className="signup-bonus-banner">
                <Sparkles size={16} className="text-emerald" />
                <span>
                  <strong>+10 Time Credits Bonus</strong> awarded automatically upon registration!
                </span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="signup-name">
                  Full Name
                </label>
                <div className="input-with-icon">
                  <User size={16} className="input-icon" />
                  <input
                    id="signup-name"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Arjun Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="signup-college">
                    College / University
                  </label>
                  <div className="input-with-icon">
                    <School size={16} className="input-icon" />
                    <input
                      id="signup-college"
                      type="text"
                      className="form-input"
                      placeholder="e.g. IIT Bombay"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="signup-year">
                    Degree & Year
                  </label>
                  <div className="input-with-icon">
                    <GraduationCap size={16} className="input-icon" />
                    <input
                      id="signup-year"
                      type="text"
                      className="form-input"
                      placeholder="e.g. 2nd Year CSE"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="signup-email">
                  Email Address
                </label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="signup-email"
                    type="email"
                    className="form-input"
                    placeholder="name@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="signup-password">
                  Password (min 6 characters)
                </label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="signup-password"
                    type="password"
                    className="form-input"
                    placeholder="••••••••"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              {errorMessage && <p className="auth-error-msg">{errorMessage}</p>}

              <button
                type="submit"
                className="btn btn--primary btn--full auth-btn-submit"
                disabled={isAuthLoading}
              >
                {isAuthLoading ? 'Creating Account...' : 'Complete Sign Up'}
              </button>
            </form>
          )}

          {/* TAB 3: DEMO PERSONAS */}
          {tab === 'demo' && (
            <div className="demo-personas-container">
              <p className="demo-intro-text">
                Select a persona to test the platform as either a teacher or a learner. Changes are saved locally and fully functional.
              </p>

              <div className="demo-personas-grid">
                {demoUsers.map((p) => {
                  const isCurrent = user.id === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`demo-persona-card ${isCurrent ? 'demo-persona-card--active' : ''}`}
                      onClick={() => handleDemoSelect(p.id)}
                    >
                      <img src={p.avatar} alt={p.name} className="demo-persona-avatar" />
                      <div className="demo-persona-info">
                        <div className="demo-persona-header">
                          <strong className="demo-persona-name">{p.name}</strong>
                          {isCurrent && <span className="active-persona-badge">Active</span>}
                        </div>
                        <span className="demo-persona-college">{p.college} • {p.year}</span>
                        <div className="demo-persona-stats">
                          <span className="persona-credit-pill">
                            <Sparkles size={12} /> {p.credits} Credits
                          </span>
                          <span className="persona-skills-pill">
                            {p.skillsOffered?.length || 0} Skills Offered
                          </span>
                        </div>
                      </div>
                      <ArrowRight size={16} className="demo-select-arrow" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
