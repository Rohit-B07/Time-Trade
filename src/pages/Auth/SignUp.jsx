import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Mail,
  Lock,
  User,
  School,
  GraduationCap,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './Login.css';

export default function SignUp() {
  const navigate = useNavigate();
  const { user, signUpWithEmail, signInWithGoogle, isAuthLoading } = useApp();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    college: 'IIT Delhi',
    course: 'B.Tech CSE',
    year: '2nd Year',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If already authenticated and completed onboarding, redirect to dashboard
  useEffect(() => {
    if (user && user.onboardingCompleted) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const { fullName, email, password, confirmPassword, college, course, year } = formData;

    if (!fullName.trim()) {
      setError('Please provide your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@') || !email.includes('.')) {
      setError('Please enter a valid student email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }
    if (!college.trim()) {
      setError('Please specify your college or university.');
      return;
    }

    setSubmitting(true);
    const combinedYear = `${year} ${course}`;
    const result = await signUpWithEmail(
      email.trim(),
      password,
      fullName.trim(),
      college.trim(),
      course.trim(),
      combinedYear
    );
    setSubmitting(false);

    if (result.success) {
      if (result.requiresConfirmation) {
        // Confirmation required message
        setError('');
      } else {
        // Direct to profile setup / guided onboarding as required
        navigate('/onboarding', { replace: true });
      }
    } else {
      setError(result.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: '520px' }}>
        {/* Header */}
        <div className="auth-header">
          <div className="auth-logo-badge">
            <Clock size={24} />
          </div>
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">
            Join TimeTrade and receive <strong>10 Welcome Time Credits</strong>
          </p>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Signup Form */}
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {/* Full Name */}
          <div className="auth-field">
            <label className="auth-label" htmlFor="signup-name">
              Full Name
            </label>
            <div className="auth-input-wrap">
              <User size={18} className="auth-input-icon" />
              <input
                id="signup-name"
                name="fullName"
                type="text"
                className="auth-input"
                placeholder="e.g. Arjun Mehta"
                value={formData.fullName}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="auth-field">
            <label className="auth-label" htmlFor="signup-email">
              College Email
            </label>
            <div className="auth-input-wrap">
              <Mail size={18} className="auth-input-icon" />
              <input
                id="signup-email"
                name="email"
                type="email"
                className="auth-input"
                placeholder="student@campus.edu"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* College and Course */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="auth-field">
              <label className="auth-label" htmlFor="signup-college">
                College / University
              </label>
              <div className="auth-input-wrap">
                <School size={18} className="auth-input-icon" />
                <input
                  id="signup-college"
                  name="college"
                  type="text"
                  className="auth-input"
                  placeholder="e.g. IIT Delhi"
                  value={formData.college}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label" htmlFor="signup-course">
                Course / Major
              </label>
              <div className="auth-input-wrap">
                <GraduationCap size={18} className="auth-input-icon" />
                <input
                  id="signup-course"
                  name="course"
                  type="text"
                  className="auth-input"
                  placeholder="e.g. B.Tech CSE"
                  value={formData.course}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Passwords */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="auth-field">
              <label className="auth-label" htmlFor="signup-password">
                Password
              </label>
              <div className="auth-input-wrap">
                <Lock size={18} className="auth-input-icon" />
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="auth-input"
                  placeholder="Min 6 chars"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-label">
                <label htmlFor="signup-confirm-password">Confirm</label>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem' }}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="auth-input-wrap">
                <Lock size={18} className="auth-input-icon" />
                <input
                  id="signup-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="auth-input"
                  placeholder="Repeat pwd"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn--primary auth-submit-btn"
            disabled={submitting || isAuthLoading}
          >
            {submitting ? 'Creating Profile...' : 'Sign Up & Continue'}
          </button>
        </form>

        {/* Google OAuth Option */}
        <div className="auth-divider">
          <span>Or</span>
        </div>

        <button
          type="button"
          className="auth-google-btn"
          onClick={signInWithGoogle}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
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
          Sign up with Google
        </button>

        {/* Switch Link */}
        <div className="auth-switch-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
