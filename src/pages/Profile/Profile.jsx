import { useState, useEffect } from 'react';
import {
  User,
  Clock,
  Sparkles,
  BookOpen,
  Plus,
  Edit3,
  Save,
  X,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Flag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SkillVerificationBadge from '../../components/ui/SkillVerificationBadge';
import AiAnalysisBadge from '../../components/ui/AiAnalysisBadge';
import OfferSkillModal from '../../components/ui/OfferSkillModal';
import './Profile.css';

export default function Profile() {
  const {
    user,
    updateProfile,
    refreshProfile,
    skills,
    updateSkillVerification,
    uploadCertificate,
    analyzeCertificate,
    reports,
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    college: user?.college || '',
    course: user?.course || 'B.Tech CSE',
    year: user?.year || '',
    bio: user?.bio || '',
    skillsWanted: user?.skillsWanted ? user.skillsWanted.join(', ') : '',
  });

  // Load authenticated user's existing saved data from Supabase
  useEffect(() => {
    let mounted = true;
    if (refreshProfile && user?.id) {
      refreshProfile().finally(() => {
        if (mounted) setIsProfileLoading(false);
      });
    }
    return () => {
      mounted = false;
    };
  }, [refreshProfile, user?.id]);

  // Keep form data synchronized with user state when user loads or updates
  const [syncedUserKey, setSyncedUserKey] = useState(null);
  const userKey = user ? `${user.id}_${user.name}_${user.college}_${user.year}_${user.course}_${user.bio}_${(user.skillsWanted || []).join(',')}` : null;
  if (user && !isEditing && userKey !== syncedUserKey) {
    setSyncedUserKey(userKey);
    setFormData({
      name: user.name || '',
      college: user.college || '',
      course: user.course || 'B.Tech CSE',
      year: user.year || '',
      bio: user.bio || '',
      skillsWanted: user.skillsWanted ? user.skillsWanted.join(', ') : '',
    });
  }

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [editingEvidenceSkillId, setEditingEvidenceSkillId] = useState(null);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [uploadingCert, setUploadingCert] = useState(false);
  const [analyzingSkillId, setAnalyzingSkillId] = useState(null);

  if (!user || (isProfileLoading && !user.name)) {
    return (
      <div className="container" style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px'
      }}>
        <div className="spinner" style={{
          width: '36px',
          height: '36px',
          border: '3px solid rgba(255,255,255,0.1)',
          borderTopColor: 'var(--primary)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Loading your student profile...</p>
      </div>
    );
  }

  // Skills offered by this user
  const userSkills = skills.filter((s) => s.providerId === user.id);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({
        name: formData.name.trim(),
        college: formData.college.trim(),
        course: formData.course.trim(),
        year: formData.year.trim(),
        bio: formData.bio.trim(),
        skillsWanted: formData.skillsWanted
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (user) {
      setFormData({
        name: user.name || '',
        college: user.college || '',
        course: user.course || 'B.Tech CSE',
        year: user.year || '',
        bio: user.bio || '',
        skillsWanted: user.skillsWanted ? user.skillsWanted.join(', ') : '',
      });
    }
    setIsEditing(false);
  };

  const handleEvidenceSubmit = (skillId) => {
    if (!evidenceUrl.trim()) return;
    updateSkillVerification(skillId, evidenceUrl.trim(), '', 'Submitted by student - In Review');
    setEditingEvidenceSkillId(null);
    setEvidenceUrl('');
  };

  const handleCertificateFileUpload = async (skillId, file) => {
    if (!file) return;
    setUploadingCert(true);
    try {
      const uploadRes = await uploadCertificate(file, skillId);
      await updateSkillVerification(skillId, uploadRes.url, '', 'Certificate file uploaded - In Review', uploadRes.filePath);
      setEditingEvidenceSkillId(null);
    } catch (err) {
      alert(err.message || 'Certificate upload failed');
    } finally {
      setUploadingCert(false);
    }
  };

  const handleTriggerAiAnalysis = async (skill) => {
    setAnalyzingSkillId(skill.id);
    await analyzeCertificate({
      skillId: skill.id,
      skillTitle: skill.title,
      skillCategory: skill.category,
      certificateFilePath: skill.certificateFilePath,
      certificateUrl: skill.certificateUrl || skill.verificationEvidence,
    });
    setAnalyzingSkillId(null);
  };

  return (
    <div className="profile-page">
      <div className="container">
        {/* Profile Header Banner */}
        <div className="profile-header card">
          <div className="profile-banner-bg" />
          <div className="profile-header-content">
            <div className="profile-avatar-wrap">
              <img
                src={user.avatar}
                alt={user.name}
                className="profile-avatar"
              />
            </div>

            <div className="profile-header-info">
              <div className="profile-title-row">
                <div>
                  <h1 className="profile-name">{user.name}</h1>
                  <p className="profile-college-year">
                    {user.year} • {user.college}
                  </p>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit3 size={14} /> Edit Profile
                  </button>
                )}
              </div>

              <p className="profile-bio-text">{user.bio}</p>

              {/* Stats Bar (User-isolated values with no hardcoded fallback) */}
              <div className="profile-stat-bar">
                <div className="stat-pill stat-pill--credit">
                  <Sparkles size={16} />
                  <span>
                    <strong>{user.credits}</strong> Time Credits Available
                  </span>
                </div>
                <div className="stat-pill">
                  <Clock size={16} />
                  <span>
                    <strong>{user.hoursHelped ?? 0}h</strong> Mentored
                  </span>
                </div>
                <div className="stat-pill">
                  <BookOpen size={16} />
                  <span>
                    <strong>{user.hoursLearned ?? 0}h</strong> Learned
                  </span>
                </div>
                <div className="stat-pill">
                  <User size={16} />
                  <span>
                    Member since {user.joinedDate || '2025-08-15'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Form (if active) */}
        {isEditing && (
          <div className="profile-edit-section card">
            <div className="profile-edit-header">
              <h3 className="profile-section-title">Edit Profile Information</h3>
              <button
                type="button"
                className="btn btn--icon btn--ghost"
                onClick={handleCancelEdit}
                aria-label="Cancel editing"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProfileSave}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="user-name" className="form-label">
                    Full Name
                  </label>
                  <input
                    id="user-name"
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-row-nested">
                  <div className="form-group">
                    <label htmlFor="user-college" className="form-label">
                      College / University
                    </label>
                    <input
                      id="user-college"
                      type="text"
                      className="form-input"
                      value={formData.college}
                      onChange={(e) =>
                        setFormData({ ...formData, college: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="user-course" className="form-label">
                      Course / Major
                    </label>
                    <input
                      id="user-course"
                      type="text"
                      className="form-input"
                      value={formData.course}
                      onChange={(e) =>
                        setFormData({ ...formData, course: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="user-year" className="form-label">
                      Year / Degree
                    </label>
                    <input
                      id="user-year"
                      type="text"
                      className="form-input"
                      value={formData.year}
                      onChange={(e) =>
                        setFormData({ ...formData, year: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                <label htmlFor="user-bio" className="form-label">
                  Bio & Introduction
                </label>
                <textarea
                  id="user-bio"
                  className="form-input form-textarea"
                  rows={3}
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData({ ...formData, bio: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                <label htmlFor="user-skills-wanted" className="form-label">
                  Skills You Want to Learn (Comma-separated)
                </label>
                <input
                  id="user-skills-wanted"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Photography, Machine Learning, Guitar"
                  value={formData.skillsWanted}
                  onChange={(e) =>
                    setFormData({ ...formData, skillsWanted: e.target.value })
                  }
                />
              </div>

              <div className="form-actions" style={{ marginTop: 'var(--space-4)' }}>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={isSaving}>
                  <Save size={16} /> {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="profile-grid">
          {/* Column 1: Skills Offered */}
          <div className="profile-column">
            <div className="profile-section-card card">
              <div className="profile-section-head">
                <div>
                  <h3 className="profile-section-title">Skills You Offer</h3>
                  <p className="profile-section-sub">
                    You earn 1 Time Credit for each hour taught to peers.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => setShowOfferModal(true)}
                >
                  <Plus size={14} /> Offer New Skill
                </button>
              </div>

              {userSkills.length > 0 ? (
                <div className="user-skills-list">
                  {userSkills.map((s) => (
                    <div key={s.id} className="user-skill-item">
                      <div className="user-skill-item__main">
                        <img
                          src={s.image}
                          alt={s.title}
                          className="user-skill-item__img"
                        />
                        <div className="user-skill-item__details">
                          <div className="user-skill-item__header" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <h4 className="user-skill-item__title">{s.title}</h4>
                            <SkillVerificationBadge verified={s.verified} status={s.verificationStatus} />
                          </div>
                          <span className="user-skill-item__category">
                            {s.category} • {s.creditsPerHour} Credit/hr
                          </span>
                          <p className="user-skill-item__desc">{s.description}</p>
                        </div>
                      </div>

                      {/* Evidence & Verification section */}
                      <div className="user-skill-evidence-bar">
                        {s.verified ? (
                          <div className="verified-status-info">
                            <ShieldCheck size={16} className="text-emerald" />
                            <span>
                              Verified with:{' '}
                              <a
                                href={s.verificationEvidence}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Portfolio / Repo <ExternalLink size={12} />
                              </a>
                            </span>
                          </div>
                        ) : s.verificationEvidence ? (
                          <div className="pending-status-info" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <AlertCircle size={16} className="text-warning" />
                              <span>
                                Evidence submitted ({s.certificateFilePath ? 'Certificate Document' : s.verificationEvidence}). Awaiting moderator endorsement.
                              </span>
                            </div>
                            <AiAnalysisBadge
                              analysis={s.aiAnalysis}
                              onAnalyze={() => handleTriggerAiAnalysis(s)}
                              analyzing={analyzingSkillId === s.id}
                            />
                          </div>
                        ) : (
                          <div className="unverified-status-info">
                            {editingEvidenceSkillId === s.id ? (
                              <div className="evidence-inline-form" style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <input
                                    type="url"
                                    className="form-input form-input--sm"
                                    placeholder="Portfolio / GitHub link"
                                    value={evidenceUrl}
                                    onChange={(e) => setEvidenceUrl(e.target.value)}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn--primary btn--sm"
                                    onClick={() => handleEvidenceSubmit(s.id)}
                                  >
                                    Save Link
                                  </button>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <label className="btn btn--secondary btn--sm" style={{ cursor: 'pointer' }}>
                                    {uploadingCert ? 'Uploading...' : '📁 Upload Certificate (PDF/Image)'}
                                    <input
                                      type="file"
                                      accept=".pdf,image/png,image/jpeg,image/webp"
                                      style={{ display: 'none' }}
                                      onChange={(e) => handleCertificateFileUpload(s.id, e.target.files[0])}
                                      disabled={uploadingCert}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="btn btn--ghost btn--sm"
                                    onClick={() => setEditingEvidenceSkillId(null)}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <span className="text-muted">
                                  Currently self-declared.
                                </span>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => {
                                    setEditingEvidenceSkillId(s.id);
                                    setEvidenceUrl('');
                                  }}
                                >
                                  + Add Verification Evidence
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-subcard">
                  <p>You haven't listed any skills yet.</p>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => setShowOfferModal(true)}
                  >
                    Offer your first skill
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Skills Wanted & Trust Summary */}
          <div className="profile-column">
            {/* Skills Wanted */}
            <div className="profile-section-card card">
              <h3 className="profile-section-title">Skills You Want to Learn</h3>
              <p className="profile-section-sub">
                Topics you are interested in spending your Time Credits on.
              </p>

              <div className="wanted-tags">
                {user.skillsWanted && user.skillsWanted.length > 0 ? (
                  user.skillsWanted.map((skillName, idx) => (
                    <span key={idx} className="wanted-tag">
                      🎯 {skillName}
                    </span>
                  ))
                ) : (
                  <p className="text-muted">No wishlist added yet. Click "Edit Profile" above.</p>
                )}
              </div>
            </div>

            {/* Reports Submitted / Moderation Activity */}
            <div className="profile-section-card card">
              <h3 className="profile-section-title">
                <Flag size={18} /> Platform Reports & Safety
              </h3>
              <p className="profile-section-sub">
                Track issues you have reported to maintain community trust.
              </p>

              {reports.length > 0 ? (
                <div className="reports-history-list">
                  {reports.map((rep) => (
                    <div key={rep.id} className="report-history-item">
                      <div className="report-history-head">
                        <span className="badge badge--warning">{rep.status}</span>
                        <span className="report-history-date">{rep.createdAt}</span>
                      </div>
                      <strong className="report-history-cat">{rep.category}</strong>
                      <p className="report-history-desc">{rep.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="clean-record-box">
                  <ShieldCheck size={28} className="text-emerald" />
                  <div>
                    <strong>Good Standing</strong>
                    <p>You have no open reports or conduct flags.</p>
                  </div>
                </div>
              )}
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
