import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Clock,
  ArrowRight,
  Plus,
  BookOpen,
  Inbox,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Video,
  History,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatusBadge from '../../components/ui/StatusBadge';
import OfferSkillModal from '../../components/ui/OfferSkillModal';
import SkillVerificationBadge from '../../components/ui/SkillVerificationBadge';
import './Dashboard.css';

export default function Dashboard() {
  const {
    user,
    exchanges,
    skills,
    getStudent,
    acceptExchange,
    rejectExchange,
    completeExchange,
    transactions,
  } = useApp();

  const [showOfferModal, setShowOfferModal] = useState(false);

  // Incoming pending requests requiring user action (where user is provider)
  const pendingIncoming = exchanges.filter(
    (e) => e.providerId === user.id && e.status === 'pending'
  );

  // Active / in-progress sessions (accepted)
  const activeSessions = exchanges.filter(
    (e) => (e.providerId === user.id || e.requesterId === user.id) && e.status === 'accepted'
  );

  // User's recent exchanges (strictly isolated to current user)
  const userExchanges = exchanges.filter(
    (e) => e.providerId === user.id || e.requesterId === user.id
  );
  const recentExchanges = userExchanges.slice(0, 4);

  // User's offered skills
  const mySkills = skills.filter((s) => s.providerId === user.id);

  const getSkill = (skillId) => skills.find((s) => s.id === skillId);

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* Welcome Section */}
        <div className="dashboard-welcome">
          <div className="welcome-text">
            <h1 className="welcome-title">
              Welcome back, {user.name.split(' ')[0]} 👋
            </h1>
            <p className="welcome-sub">
              Here is what is happening with your skills and time credits on campus today.
            </p>
          </div>

          <div className="welcome-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setShowOfferModal(true)}
            >
              <Plus size={16} /> Offer a Skill
            </button>
            <Link to="/explore" className="btn btn--primary">
              Explore Skills <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="dashboard-metrics-grid">
          {/* Card 1: Time Credits Balance */}
          <div className="metric-card metric-card--highlight card">
            <div className="metric-card__header">
              <span className="metric-card__label">Time Credits Balance</span>
              <div className="metric-card__icon-box">
                <Sparkles size={20} />
              </div>
            </div>
            <div className="metric-card__value-wrap">
              <span className="metric-card__big-value">{user.credits}</span>
              <span className="metric-card__unit">Credits</span>
            </div>
            <p className="metric-card__footer">
              1 credit = 1 hour of learning • Earn more by helping peers!
            </p>
          </div>

          {/* Card 2: Hours Mentored */}
          <div className="metric-card card">
            <div className="metric-card__header">
              <span className="metric-card__label">Hours Mentored</span>
              <div className="metric-card__icon-box">
                <Clock size={20} />
              </div>
            </div>
            <div className="metric-card__value-wrap">
              <span className="metric-card__big-value">{user.hoursHelped ?? 0}h</span>
              <span className="metric-card__unit">Taught</span>
            </div>
            <p className="metric-card__footer text-emerald">
              Earned {user.hoursHelped ?? 0} credits historically
            </p>
          </div>

          {/* Card 3: Hours Learned */}
          <div className="metric-card card">
            <div className="metric-card__header">
              <span className="metric-card__label">Hours Learned</span>
              <div className="metric-card__icon-box">
                <BookOpen size={20} />
              </div>
            </div>
            <div className="metric-card__value-wrap">
              <span className="metric-card__big-value">{user.hoursLearned ?? 0}h</span>
              <span className="metric-card__unit">Received</span>
            </div>
            <p className="metric-card__footer">
              Across {user.skillsWanted?.length || 0} subjects
            </p>
          </div>

          {/* Card 4: Actionable Requests */}
          <div className="metric-card card">
            <div className="metric-card__header">
              <span className="metric-card__label">Pending Requests</span>
              <div className="metric-card__icon-box">
                <Inbox size={20} />
              </div>
            </div>
            <div className="metric-card__value-wrap">
              <span className="metric-card__big-value">{pendingIncoming.length}</span>
              <span className="metric-card__unit">Waiting</span>
            </div>
            <p className="metric-card__footer">
              {pendingIncoming.length > 0 ? 'Requires your approval' : 'All caught up!'}
            </p>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="dashboard-layout">
          {/* Left Column: Actions, Active Sessions, and Recent Activity */}
          <div className="dashboard-main-col">
            {/* Attention Banner if there are pending requests */}
            {pendingIncoming.length > 0 && (
              <div className="action-required-card card">
                <div className="action-required-header">
                  <div className="action-required-title">
                    <AlertTriangle size={18} className="text-warning" />
                    <h3>Incoming Peer Requests Waiting for You</h3>
                  </div>
                  <span className="badge badge--warning">{pendingIncoming.length} new</span>
                </div>

                <div className="pending-incoming-list">
                  {pendingIncoming.map((req) => {
                    const skill = getSkill(req.skillId);
                    const student = getStudent(req.requesterId);
                    return (
                      <div key={req.id} className="pending-incoming-item">
                        <img
                          src={student?.avatar}
                          alt={student?.name}
                          className="pending-avatar"
                        />
                        <div className="pending-info" style={{ flex: 1 }}>
                          <strong>{student?.name}</strong> wants to learn{' '}
                          <span className="text-primary">{skill?.title}</span>
                          <p className="pending-msg">"{req.message || 'Requested a session'}"</p>
                          <span className="pending-sub">
                            Duration: {req.duration} hour ({req.duration} credit earned on completion)
                          </span>

                          {/* Proposed time slots for teacher confirmation */}
                          {req.preferredSlots && req.preferredSlots.length > 0 && (
                            <div style={{ marginTop: '8px' }}>
                              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                                Click a slot to confirm session:
                              </span>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                                {req.preferredSlots.map((slot) => (
                                  <button
                                    type="button"
                                    key={slot.id}
                                    className="btn btn--secondary btn--sm"
                                    style={{ fontSize: '11px', padding: '3px 8px' }}
                                    onClick={() => acceptExchange(req.id, slot)}
                                  >
                                    ✓ {slot.date} at {slot.startTime}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="pending-actions">
                          <Link to="/exchanges" className="btn btn--secondary btn--sm">
                            View All
                          </Link>
                          <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            onClick={() => rejectExchange(req.id)}
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Active / Ongoing Sessions with Scheduled Time Details beside Student Info */}
            {activeSessions.length > 0 && (
              <div className="dashboard-section-card card">
                <div className="dashboard-section-head">
                  <h3 className="dashboard-section-title">
                    <Clock size={18} /> Active Scheduled Sessions
                  </h3>
                  <Link to="/exchanges" className="btn btn--ghost btn--sm">
                    View All
                  </Link>
                </div>

                <div className="active-sessions-list">
                  {activeSessions.map((session) => {
                    const skill = getSkill(session.skillId);
                    const isProvider = session.providerId === user.id;
                    const partner = getStudent(isProvider ? session.requesterId : session.providerId);
                    const slot = session.confirmedSlot;
                    return (
                      <div key={session.id} className="active-session-item">
                        <div className="active-session-info">
                          <span className="badge badge--info">Scheduled</span>
                          <h4>{skill?.title}</h4>
                          <p>
                            Partner: <strong>{partner?.name}</strong> ({partner?.college})
                          </p>
                          {slot ? (
                            <p style={{ fontSize: '12px', color: 'var(--color-primary-600)', fontWeight: 600, marginTop: '2px' }}>
                              📅 {slot.date} • {slot.startTime} – {slot.endTime || ''} ({slot.timezone || 'Local'})
                            </p>
                          ) : (
                            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {session.duration} hour session
                            </p>
                          )}
                        </div>
                        <div className="active-session-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <Link
                            to={`/session/room-${session.id}`}
                            className="btn btn--primary btn--sm"
                          >
                            <Video size={14} /> Join Video Call
                          </Link>
                          <button
                            type="button"
                            className="btn btn--dark btn--sm"
                            onClick={() => completeExchange(session.id)}
                          >
                            <CheckCircle2 size={14} /> Mark Finished
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Exchanges */}
            <div className="dashboard-section-card card">
              <div className="dashboard-section-head">
                <h3 className="dashboard-section-title">Recent Exchanges</h3>
                <Link to="/exchanges" className="btn btn--ghost btn--sm">
                  View Full History <ArrowRight size={14} />
                </Link>
              </div>

              <div className="recent-exchanges-table-wrap">
                <table className="recent-table">
                  <thead>
                    <tr>
                      <th>Skill</th>
                      <th>Partner</th>
                      <th>Duration</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentExchanges.length > 0 ? (
                      recentExchanges.map((ex) => {
                        const skill = getSkill(ex.skillId);
                        const isReq = ex.requesterId === user.id;
                        const partner = getStudent(isReq ? ex.providerId : ex.requesterId);
                        return (
                          <tr key={ex.id}>
                            <td>
                              <strong>{skill?.title || 'Skill Session'}</strong>
                            </td>
                            <td>{partner?.name || 'Student'}</td>
                            <td>{ex.duration} hr ({ex.duration} cr)</td>
                            <td>
                              <StatusBadge status={ex.status} />
                            </td>
                            <td className="text-muted">{ex.requestedAt}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                          No exchanges yet. Explore skills to request your first peer session!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Time Credit Transaction Ledger (Immutable Audit Trail) */}
            <div className="dashboard-section-card card" style={{ marginTop: 'var(--space-6)' }}>
              <div className="dashboard-section-head">
                <h3 className="dashboard-section-title">
                  <History size={18} /> Time Credit Ledger & Audit Trail
                </h3>
                <span className="badge badge--success">
                  {user.credits} Credits Balance
                </span>
              </div>
              <p style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>
                Immutable ledger of earned and spent credits. 1 Hour Teaching = +1 Time Credit.
              </p>

              <div className="recent-exchanges-table-wrap">
                <table className="recent-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Balance</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.filter((tx) => tx.userId === user.id).length > 0 ? (
                      transactions
                        .filter((tx) => tx.userId === user.id)
                        .slice(0, 5)
                        .map((tx) => {
                          const isPositive = tx.amount > 0;
                          return (
                            <tr key={tx.id}>
                              <td>
                                <span
                                  className={`badge ${
                                    isPositive ? 'badge--success' : 'badge--neutral'
                                  }`}
                                >
                                  {isPositive ? (
                                    <ArrowUpRight size={12} />
                                  ) : (
                                    <ArrowDownLeft size={12} />
                                  )}
                                  {tx.type === 'signup_bonus'
                                    ? 'Bonus'
                                    : tx.type === 'teaching_reward'
                                    ? 'Earned'
                                    : 'Spent'}
                                </span>
                              </td>
                              <td>
                                <strong>{tx.description}</strong>
                              </td>
                              <td>
                                <span
                                  style={{
                                    fontWeight: 700,
                                    color: isPositive ? '#10b981' : '#17212b',
                                  }}
                                >
                                  {isPositive ? `+${tx.amount}` : tx.amount} cr
                                </span>
                              </td>
                              <td>
                                <strong>{tx.balanceAfter} Credits</strong>
                              </td>
                              <td className="text-muted">{tx.date}</td>
                            </tr>
                          );
                        })
                    ) : (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                          No credit transactions recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Skills Offered & Trust Center */}
          <div className="dashboard-side-col">
            {/* Skills Offered Summary */}
            <div className="dashboard-section-card card">
              <div className="dashboard-section-head">
                <h3 className="dashboard-section-title">Skills You Teach</h3>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setShowOfferModal(true)}
                >
                  <Plus size={14} /> Add
                </button>
              </div>

              <div className="my-skills-mini-list">
                {mySkills.map((sk) => (
                  <div key={sk.id} className="mini-skill-row">
                    <img src={sk.image} alt={sk.title} className="mini-skill-img" />
                    <div className="mini-skill-details">
                      <Link to={`/skill/${sk.id}`} className="mini-skill-title">
                        {sk.title}
                      </Link>
                      <div className="mini-skill-badges">
                        <SkillVerificationBadge verified={sk.verified} showLabel={false} />
                        <span className="mini-skill-cat">{sk.category}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Community Guidelines & Trust */}
            <div className="dashboard-section-card card trust-summary-card">
              <div className="trust-summary-header">
                <ShieldCheck size={20} className="text-emerald" />
                <h3 className="dashboard-section-title">Community Trust Standards</h3>
              </div>
              <p className="trust-summary-text">
                TimeTrade works on trust, honor, and peer reciprocity. Remember:
              </p>
              <ul className="trust-points">
                <li>✓ Arrive on time for confirmed sessions</li>
                <li>✓ Be patient and encouraging when mentoring</li>
                <li>✓ Provide real GitHub/project links to get verified</li>
                <li>✓ Report bad conduct if an exchange goes wrong</li>
              </ul>
              <Link to="/profile" className="btn btn--ghost btn--sm" style={{ marginTop: 'var(--space-2)' }}>
                View your trust status →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {showOfferModal && (
        <OfferSkillModal onClose={() => setShowOfferModal(false)} />
      )}
    </div>
  );
}
