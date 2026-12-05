import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Calendar,
  ExternalLink,
  Flag,
  Share2,
  ArrowLeft,
  MessageSquare,
  Sparkles,
  CheckCircle,
  AlertCircle,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import RatingStars from '../../components/ui/RatingStars';
import SkillVerificationBadge from '../../components/ui/SkillVerificationBadge';
import RequestSkillModal from '../../components/ui/RequestSkillModal';
import ReportProblemModal from '../../components/ui/ReportProblemModal';
import './SkillDetails.css';

export default function SkillDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    skills,
    getStudent,
    getReviewsForSkill,
    reviewTeacherSkill,
  } = useApp();

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const skill = skills.find((s) => s.id === id);

  if (!skill) {
    return (
      <div className="container skill-not-found">
        <h2>Skill Not Found</h2>
        <p>The skill you are looking for does not exist or has been removed.</p>
        <Link to="/explore" className="btn btn--primary">
          <ArrowLeft size={16} /> Back to Explore
        </Link>
      </div>
    );
  }

  const provider = getStudent(skill.providerId) || {
    name: 'Student Mentor',
    college: 'Campus Peer',
    avatar: 'https://picsum.photos/id/1012/200/200',
    bio: 'Dedicated peer tutor on TimeTrade.',
    year: 'Undergraduate',
  };

  const isOwnSkill = user ? skill.providerId === user.id : false;
  const reviews = getReviewsForSkill(skill.id);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="skill-details-page">
      <div className="container">
        {/* Navigation Breadcrumb */}
        <div className="skill-breadcrumb">
          <button
            type="button"
            className="btn btn--ghost btn--sm back-btn"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <span>/</span>
          <Link to="/explore">Explore</Link>
          <span>/</span>
          <Link to={`/explore?category=${encodeURIComponent(skill.category)}`}>
            {skill.category}
          </Link>
          <span>/</span>
          <span className="current-crumb">{skill.title}</span>
        </div>

        <div className="skill-layout">
          {/* Main Column */}
          <main className="skill-main">
            {/* Hero Image & Category */}
            <div className="skill-hero-card card">
              <div className="skill-hero-image-wrap">
                <img
                  src={skill.image}
                  alt={skill.title}
                  className="skill-hero-image"
                />
                <span className="skill-category-badge">{skill.category}</span>
              </div>

              <div className="skill-hero-body">
                <div className="skill-header-meta">
                  <SkillVerificationBadge verified={skill.verified} status={skill.verificationStatus} />
                  {skill.verified ? (
                    <span className="verification-subtext text-emerald">
                      Evidence verified by platform moderator
                    </span>
                  ) : skill.verificationStatus === 'pending_review' ? (
                    <span className="verification-subtext text-warning">
                      Evidence submitted • Pending moderator review
                    </span>
                  ) : skill.verificationStatus === 'needs_revision' ? (
                    <span className="verification-subtext text-danger">
                      Revision requested by reviewer
                    </span>
                  ) : (
                    <span className="verification-subtext">
                      Self-declared by student • Awaiting peer endorsement
                    </span>
                  )}
                </div>

                <h1 className="skill-title">{skill.title}</h1>

                <div className="skill-meta-row">
                  {reviews.length > 0 ? (
                    <RatingStars
                      rating={skill.rating}
                      count={reviews.length}
                      size={18}
                    />
                  ) : (
                    <span className="badge badge--neutral">No reviews yet</span>
                  )}

                  <div className="skill-credit-tag">
                    <Clock size={16} />
                    <span>{skill.creditsPerHour} Time Credit per hour</span>
                  </div>

                  <span className="skill-date">
                    Added on {skill.createdAt || '2025-09-01'}
                  </span>
                </div>

                {/* Tags */}
                {skill.tags && (
                  <div className="skill-tags">
                    {skill.tags.map((tag, idx) => (
                      <span key={idx} className="skill-tag">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Description Card */}
            <div className="skill-section-card card">
              <h2 className="skill-section-title">About This Exchange</h2>
              <p className="skill-description-text">{skill.description}</p>

              <div className="exchange-logistics">
                <div className="logistics-item">
                  <Calendar size={18} className="text-primary" />
                  <div>
                    <strong>Availability:</strong>
                    <p>{skill.availability || 'Flexible schedule — coordinate via exchange request'}</p>
                  </div>
                </div>
                <div className="logistics-item">
                  <Clock size={18} className="text-primary" />
                  <div>
                    <strong>Format:</strong>
                    <p>1-on-1 virtual or in-campus peer tutoring session</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification & Trust Evidence Card */}
            <div className="skill-section-card card">
              <div className="verification-card-header">
                <h2 className="skill-section-title">Trust & Skill Verification</h2>
                <SkillVerificationBadge verified={skill.verified} status={skill.verificationStatus} />
              </div>

              {skill.verificationEvidence || skill.portfolioUrl || skill.experienceNotes ? (
                <div className="evidence-box">
                  {skill.verificationEvidence && (
                    <div className="evidence-box__info">
                      <CheckCircle size={18} className="text-emerald" />
                      <div>
                        <strong>Certificate / Evidence Link:</strong>
                        <p className="evidence-link-text">
                          <a
                            href={skill.verificationEvidence}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="evidence-anchor"
                          >
                            {skill.verificationEvidence} <ExternalLink size={14} />
                          </a>
                        </p>
                      </div>
                    </div>
                  )}

                  {skill.portfolioUrl && (
                    <div className="evidence-box__info" style={{ marginTop: 'var(--space-2)' }}>
                      <CheckCircle size={18} className="text-emerald" />
                      <div>
                        <strong>Portfolio / Project Showcase:</strong>
                        <p className="evidence-link-text">
                          <a
                            href={skill.portfolioUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="evidence-anchor"
                          >
                            {skill.portfolioUrl} <ExternalLink size={14} />
                          </a>
                        </p>
                      </div>
                    </div>
                  )}

                  {skill.experienceNotes && (
                    <div className="evidence-experience-notes" style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-sm)' }}>
                      <strong>Teaching & Practical Background:</strong>
                      <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>{skill.experienceNotes}</p>
                    </div>
                  )}

                  {skill.verificationNote && (
                    <p className="evidence-note">
                      <strong>Moderator Status Note:</strong> {skill.verificationNote}
                    </p>
                  )}
                </div>
              ) : (
                <div className="unverified-box">
                  <AlertCircle size={18} className="text-neutral" />
                  <div>
                    <strong>Self-Declared Skill</strong>
                    <p>
                      The provider has not yet attached external certificates, GitHub portfolios, or project evidence.
                      Exchanges are still protected by the peer review system.
                    </p>
                  </div>
                </div>
              )}

              {/* Reviewer / Moderator Actions */}
              <div className="demo-admin-bar">
                <span className="demo-admin-label">
                  Moderator Action:
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => reviewTeacherSkill(skill.id, 'verified', 'Approved by Campus Reviewer')}
                  >
                    ✓ Verify Skill
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => reviewTeacherSkill(skill.id, 'needs_revision', 'Please provide a working project link')}
                  >
                    Request Revision
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => reviewTeacherSkill(skill.id, 'self-declared', 'Revoked to self-declared status')}
                  >
                    Revoke
                  </button>
                </div>
              </div>
            </div>

            {/* Ratings & Reviews Section */}
            <div className="skill-section-card card" id="reviews">
              <div className="reviews-header">
                <div>
                  <h2 className="skill-section-title">Student Reviews</h2>
                  <p className="reviews-subtitle">
                    Feedback from peers who completed an exchange for this skill.
                  </p>
                </div>
                {reviews.length > 0 && (
                  <div className="reviews-score-badge">
                    <span className="reviews-score-num">{skill.rating}</span>
                    <RatingStars rating={skill.rating} showValue={false} size={14} />
                    <span className="reviews-score-total">{reviews.length} reviews</span>
                  </div>
                )}
              </div>

              {reviews.length > 0 ? (
                <div className="reviews-list">
                  {reviews.map((rev) => {
                    const reviewer = getStudent(rev.reviewerId) || {
                      name: 'Student Reviewer',
                      college: 'Campus Peer',
                      avatar: 'https://picsum.photos/id/1012/100/100',
                    };
                    return (
                      <div key={rev.id} className="review-item">
                        <div className="review-item__header">
                          <img
                            src={reviewer.avatar}
                            alt={reviewer.name}
                            className="review-item__avatar"
                          />
                          <div>
                            <strong className="review-item__author">
                              {reviewer.name}
                            </strong>
                            <span className="review-item__college">
                              {reviewer.college}
                            </span>
                          </div>
                          <span className="review-item__date">{rev.createdAt}</span>
                        </div>
                        <div className="review-item__stars">
                          <RatingStars rating={rev.rating} size={14} showValue={false} />
                        </div>
                        <p className="review-item__comment">{rev.comment}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="no-reviews-box">
                  <MessageSquare size={32} />
                  <h4>No reviews yet</h4>
                  <p>
                    Be the first student to exchange time and learn this skill! Once your session is completed,
                    you will be invited to leave a verified review.
                  </p>
                </div>
              )}
            </div>
          </main>

          {/* Sidebar Column */}
          <aside className="skill-sidebar">
            {/* CTA Request Card */}
            <div className="sidebar-card card">
              <div className="sidebar-card__price">
                <span className="price-amount">1 Time Credit</span>
                <span className="price-unit">per 1 hour session</span>
              </div>

              <div className="sidebar-credit-check">
                <span>Your Balance:</span>
                <strong>{user ? `${user.credits} Time Credits` : 'Sign in to trade'}</strong>
              </div>

              {isOwnSkill ? (
                <div className="own-skill-notice">
                  <p>This is your own skill listing.</p>
                  <Link to="/profile" className="btn btn--secondary btn--sm">
                    Edit in Profile
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary btn--lg request-action-btn"
                  onClick={() => {
                    if (!user) {
                      navigate('/login', { state: { from: { pathname: `/skill/${skill.id}` } } });
                    } else {
                      setShowRequestModal(true);
                    }
                  }}
                >
                  <Sparkles size={18} /> Request Skill Exchange
                </button>
              )}

              <p className="sidebar-guarantee">
                ✓ 100% cashless • Protected by Time Credit escrow
              </p>

              <div className="sidebar-actions-row">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={handleShare}
                >
                  <Share2 size={14} /> {copiedLink ? 'Copied Link!' : 'Share'}
                </button>

                <button
                  type="button"
                  className="btn btn--ghost btn--sm report-btn"
                  onClick={() => setShowReportModal(true)}
                >
                  <Flag size={14} /> Report a Problem
                </button>
              </div>
            </div>

            {/* Provider Profile Card */}
            <div className="sidebar-card card provider-card">
              <h3 className="sidebar-card__title">About the Student</h3>

              <div className="provider-header">
                <img
                  src={provider.avatar}
                  alt={provider.name}
                  className="provider-avatar"
                />
                <div>
                  <h4 className="provider-name">{provider.name}</h4>
                  <p className="provider-college">{provider.college}</p>
                  <span className="provider-year">{provider.year}</span>
                </div>
              </div>

              <p className="provider-bio">{provider.bio}</p>

              <div className="provider-stats">
                <div className="provider-stat">
                  <strong>{provider.hoursHelped || 10}h</strong>
                  <span>Taught</span>
                </div>
                <div className="provider-stat">
                  <strong>{provider.hoursLearned || 6}h</strong>
                  <span>Learned</span>
                </div>
                <div className="provider-stat">
                  <strong>{provider.credits || 12}</strong>
                  <span>Credits</span>
                </div>
              </div>

              <div className="provider-footer">
                <span className="student-badge">
                  <UserCheck size={14} /> Verified Student Profile
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Request Modal */}
      {showRequestModal && (
        <RequestSkillModal
          skill={skill}
          provider={provider}
          onClose={() => setShowRequestModal(false)}
        />
      )}

      {/* Report Modal */}
      {showReportModal && (
        <ReportProblemModal
          targetType="skill"
          targetId={skill.id}
          targetName={skill.title}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
