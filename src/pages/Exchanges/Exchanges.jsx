import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Check,
  X,
  CheckCircle2,
  Star,
  ArrowRight,
  Sparkles,
  Inbox,
  Send,
  MessageSquare,
  Video,
  Calendar,
  Ban,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatusBadge from '../../components/ui/StatusBadge';
import ReviewForm from '../../components/ui/ReviewForm';
import './Exchanges.css';

export default function Exchanges() {
  const {
    user,
    exchanges,
    skills,
    getStudent,
    acceptExchange,
    rejectExchange,
    cancelExchange,
    completeExchange,
    addReview,
    hasReviewed,
  } = useApp();

  const [activeTab, setActiveTab] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'learning' | 'teaching'
  const [reviewingSkillId, setReviewingSkillId] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  // Update clock every 30 seconds for live expiry countdowns
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Filter user's exchanges (either as requester or provider)
  const userExchanges = exchanges.filter((e) => {
    if (!user) return false;
    const isParticipant = e.requesterId === user.id || e.providerId === user.id;
    if (!isParticipant) return false;

    // Status filter
    if (activeTab === 'pending' && e.status !== 'pending') return false;
    if (activeTab === 'accepted' && e.status !== 'accepted' && e.status !== 'scheduled') return false;
    if (activeTab === 'completed' && e.status !== 'completed') return false;
    if (
      activeTab === 'closed' &&
      e.status !== 'rejected' &&
      e.status !== 'cancelled' &&
      e.status !== 'expired'
    )
      return false;

    // Role filter
    if (roleFilter === 'learning' && e.requesterId !== user.id) return false;
    if (roleFilter === 'teaching' && e.providerId !== user.id) return false;

    return true;
  });

  const getSkill = (skillId) => skills.find((s) => s.id === skillId);

  const handleReviewSubmit = (rating, comment) => {
    if (reviewingSkillId) {
      addReview(reviewingSkillId, rating, comment);
      setReviewingSkillId(null);
    }
  };

  // Helper to format remaining expiry time
  const formatTimeRemaining = (expiresAt) => {
    if (!expiresAt) return null;
    const diff = new Date(expiresAt).getTime() - now;
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m left`;
  };

  return (
    <div className="exchanges-page">
      <div className="container">
        {/* Page Header */}
        <div className="exchanges-header">
          <div>
            <h1 className="exchanges-title">My Skill Exchanges</h1>
            <p className="exchanges-subtitle">
              Manage scheduled tutoring sessions, accept peer time slots, and complete exchanges to update credits.
            </p>
          </div>
          <Link to="/explore" className="btn btn--primary">
            Find New Skills <ArrowRight size={16} />
          </Link>
        </div>

        {/* Status Tabs */}
        <div className="exchanges-nav-bar">
          <div className="tabs">
            {[
              { id: 'all', label: 'All Exchanges' },
              { id: 'pending', label: 'Pending Slots' },
              { id: 'accepted', label: 'Scheduled Sessions' },
              { id: 'completed', label: 'Completed' },
              { id: 'closed', label: 'Expired / Cancelled' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab ${activeTab === tab.id ? 'tab--active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Role Filter toggle */}
          <div className="role-filter-group">
            <span className="role-filter-label">Role:</span>
            <button
              type="button"
              className={`role-btn ${roleFilter === 'all' ? 'role-btn--active' : ''}`}
              onClick={() => setRoleFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`role-btn ${roleFilter === 'learning' ? 'role-btn--active' : ''}`}
              onClick={() => setRoleFilter('learning')}
            >
              <Send size={12} /> Learning (Sent)
            </button>
            <button
              type="button"
              className={`role-btn ${roleFilter === 'teaching' ? 'role-btn--active' : ''}`}
              onClick={() => setRoleFilter('teaching')}
            >
              <Inbox size={12} /> Teaching (Received)
            </button>
          </div>
        </div>

        {/* Modal for Review Submission */}
        {reviewingSkillId && (
          <div className="overlay" onClick={() => setReviewingSkillId(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal__header">
                <h3 className="modal__title">
                  <Star size={18} className="text-warning" /> Rate Completed Exchange
                </h3>
                <button
                  type="button"
                  className="btn btn--icon btn--ghost"
                  onClick={() => setReviewingSkillId(null)}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="modal__body" style={{ padding: 'var(--space-4)' }}>
                <ReviewForm
                  onSubmit={handleReviewSubmit}
                  onCancel={() => setReviewingSkillId(null)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Exchanges List */}
        {userExchanges.length > 0 ? (
          <div className="exchanges-list">
            {userExchanges.map((ex) => {
              const skill = getSkill(ex.skillId) || {
                title: 'Skill Session',
                category: 'General',
                image: 'https://picsum.photos/id/1/200/200',
              };
              const isRequester = ex.requesterId === user?.id;
              const otherStudentId = isRequester ? ex.providerId : ex.requesterId;
              const otherStudent = getStudent(otherStudentId);
              const userAlreadyReviewed = hasReviewed(ex.skillId);
              const timeLeft = formatTimeRemaining(ex.expiresAt);
              const isExpired = ex.status === 'expired' || timeLeft === 'Expired';

              return (
                <article key={ex.id} className="exchange-card card">
                  <div className="exchange-card__grid">
                    {/* 1. Skill & Image */}
                    <div className="exchange-card__skill">
                      <img
                        src={skill.image}
                        alt={skill.title}
                        className="exchange-card__skill-img"
                      />
                      <div>
                        <span className="exchange-card__category">{skill.category}</span>
                        <h3 className="exchange-card__title">
                          <Link to={`/skill/${ex.skillId}`}>{skill.title}</Link>
                        </h3>
                        <div className="exchange-card__role-tag">
                          {isRequester ? (
                            <span className="role-tag role-tag--learning">
                              <Send size={12} /> You requested to learn
                            </span>
                          ) : (
                            <span className="role-tag role-tag--teaching">
                              <Inbox size={12} /> You are teaching
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 2. Partner Student Details */}
                    <div className="exchange-card__partner">
                      <span className="partner-label">
                        {isRequester ? 'Tutor / Mentor:' : 'Student Learner:'}
                      </span>
                      <div className="partner-info">
                        <img
                          src={otherStudent.avatar}
                          alt={otherStudent.name}
                          className="partner-avatar"
                        />
                        <div>
                          <strong className="partner-name">{otherStudent.name}</strong>
                          <span className="partner-college">{otherStudent.college}</span>
                        </div>
                      </div>
                    </div>

                    {/* 3. Duration & Credit */}
                    <div className="exchange-card__metrics">
                      <div className="metric-box">
                        <Clock size={16} />
                        <span>
                          <strong>{ex.duration} Hour{ex.duration > 1 ? 's' : ''}</strong>
                        </span>
                      </div>
                      <div className="metric-box metric-box--credit">
                        <Sparkles size={16} />
                        <span>
                          <strong>{ex.duration} Credit{ex.duration > 1 ? 's' : ''}</strong>
                        </span>
                      </div>
                    </div>

                    {/* 4. Status & Actions */}
                    <div className="exchange-card__status-col">
                      <div className="status-wrap">
                        <StatusBadge status={ex.status} />
                        <span className="status-date">
                          {ex.completedAt ? `Done: ${ex.completedAt}` : `Req: ${ex.requestedAt}`}
                        </span>

                        {/* 24-Hour Expiry Indicator */}
                        {ex.status === 'pending' && timeLeft && (
                          <span
                            className={`expiry-indicator ${isExpired ? 'expiry-indicator--expired' : 'expiry-indicator--active'}`}
                          >
                            <Clock size={11} />
                            {timeLeft}
                          </span>
                        )}
                      </div>

                      {/* Action buttons based on status & role */}
                      <div className="exchange-actions">
                        {/* Pending & Teacher view: Decline */}
                        {ex.status === 'pending' && !isRequester && (
                          <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            onClick={() => rejectExchange(ex.id)}
                          >
                            <X size={14} /> Decline
                          </button>
                        )}

                        {/* Pending & Learner view: Cancel Request */}
                        {ex.status === 'pending' && isRequester && (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                            <span className="waiting-notice">
                              Waiting for {otherStudent.name} to confirm
                            </span>
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm text-danger"
                              onClick={() => cancelExchange(ex.id)}
                            >
                              <Ban size={14} /> Cancel Request
                            </button>
                          </div>
                        )}

                        {/* Accepted/Scheduled: Join Live Video Call & Mark Complete */}
                        {(ex.status === 'accepted' || ex.status === 'scheduled') && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' }}>
                            {ex.confirmedSlot && (
                              <span style={{ fontSize: '11px', color: 'var(--color-primary-600)', fontWeight: 600 }}>
                                📅 {ex.confirmedSlot.date} {ex.confirmedSlot.startTime}
                              </span>
                            )}
                            <Link
                              to={`/session/room-${ex.id}`}
                              className="btn btn--primary btn--sm"
                              title={`Scheduled: ${ex.confirmedSlot?.date || ''} ${ex.confirmedSlot?.startTime || ''}`}
                            >
                              <Video size={14} /> Join Video Call
                            </Link>
                            <button
                              type="button"
                              className="btn btn--dark btn--sm"
                              onClick={() => completeExchange(ex.id)}
                            >
                              <CheckCircle2 size={14} /> Mark Completed
                            </button>
                          </div>
                        )}

                        {/* Completed: Review CTA */}
                        {ex.status === 'completed' && isRequester && !userAlreadyReviewed && (
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm review-cta-btn"
                            onClick={() => setReviewingSkillId(ex.skillId)}
                          >
                            <Star size={14} /> Leave a Review
                          </button>
                        )}

                        {ex.status === 'completed' && isRequester && userAlreadyReviewed && (
                          <span className="reviewed-check">✓ Review Submitted</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Confirmed Schedule Callout (When Accepted) */}
                  {(ex.status === 'accepted' || ex.status === 'scheduled') && ex.confirmedSlot && (
                    <div className="confirmed-schedule-callout">
                      <Calendar size={16} />
                      <span>
                        <strong>Confirmed Class Schedule:</strong> {ex.confirmedSlot.date} • {ex.confirmedSlot.startTime} – {ex.confirmedSlot.endTime || ''} ({ex.confirmedSlot.timezone || 'Local'}) • {ex.duration} Hour session
                      </span>
                    </div>
                  )}

                  {/* Pending Slots Proposal for Teacher (Allows selecting and confirming a slot) */}
                  {ex.status === 'pending' && !isRequester && ex.preferredSlots && ex.preferredSlots.length > 0 && (
                    <div className="slots-proposal-panel">
                      <h4 className="slots-proposal-title">
                        <Calendar size={14} />
                        Learner's Proposed Time Slots (Click to confirm one):
                      </h4>
                      <div className="slots-chips-row">
                        {ex.preferredSlots.map((slot) => (
                          <button
                            type="button"
                            key={slot.id}
                            className="slot-choice-btn"
                            onClick={() => acceptExchange(ex.id, slot)}
                            title="Accept this time slot"
                          >
                            <Check size={14} className="text-emerald" />
                            <span>
                              <strong>{slot.date}</strong> • {slot.startTime} – {slot.endTime || ''} ({slot.timezone || 'Local'})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pending Slots Preview for Learner */}
                  {ex.status === 'pending' && isRequester && ex.preferredSlots && ex.preferredSlots.length > 0 && (
                    <div className="slots-proposal-panel">
                      <h4 className="slots-proposal-title">
                        <Calendar size={14} />
                        Your Proposed Time Slots:
                      </h4>
                      <div className="slots-chips-row">
                        {ex.preferredSlots.map((slot) => (
                          <span key={slot.id} className="badge badge--neutral">
                            {slot.date} • {slot.startTime} – {slot.endTime || ''} ({slot.timezone || 'Local'})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Note message if any */}
                  {ex.message && (
                    <div className="exchange-card__message">
                      <MessageSquare size={14} />
                      <p>"{ex.message}"</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state card">
            <div className="empty-state__icon">
              <Clock size={40} />
            </div>
            <h3 className="empty-state__title">No exchanges in this view</h3>
            <p className="empty-state__desc">
              Browse available skills and request your first exchange, or check a different filter tab!
            </p>
            <Link to="/explore" className="btn btn--primary">
              Explore Skills
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
