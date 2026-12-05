import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Upload,
  Link as LinkIcon,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SkillVerificationBadge from '../../components/ui/SkillVerificationBadge';
import AiAnalysisBadge from '../../components/ui/AiAnalysisBadge';
import './Onboarding.css';

const POPULAR_SKILLS = [
  'Python Programming',
  'React & Frontend Development',
  'Data Structures & Algorithms',
  'UI/UX Design with Figma',
  'Machine Learning & Data Science',
  'Full Stack Web Development',
  'Public Speaking & Debate',
  'Guitar & Music Theory',
  'French Language Basics',
  'Video Editing (Premiere / DaVinci)',
  'Digital Marketing & SEO',
  'Graphic Design (Photoshop / Illustrator)',
  'SQL & Database Architecture',
  'Competitive Programming',
  'Academic Writing & Research',
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, completeOnboarding, uploadCertificate, analyzeCertificate } = useApp();

  // If user has already completed onboarding, redirect straight to dashboard
  useEffect(() => {
    if (user?.onboardingCompleted) {
      navigate('/dashboard', { replace: true });
    }
  }, [user?.onboardingCompleted, navigate]);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Profile details
  const [profile, setProfile] = useState({
    name: user?.name || '',
    college: user?.college || 'IIT Delhi',
    course: user?.course || 'B.Tech CSE',
    year: user?.year || '2nd Year',
    bio: user?.bio || 'Campus student eager to exchange skills on TimeTrade.',
    avatar: user?.avatar || 'https://picsum.photos/id/1012/200/200',
  });

  const [syncedOnboardingUserId, setSyncedOnboardingUserId] = useState(null);
  if (user && user.id !== syncedOnboardingUserId) {
    setSyncedOnboardingUserId(user.id);
    setProfile((prev) => ({
      name: prev.name || user.name || '',
      college: prev.college && prev.college !== 'IIT Delhi' ? prev.college : (user.college || 'IIT Delhi'),
      course: prev.course && prev.course !== 'B.Tech CSE' ? prev.course : (user.course || 'B.Tech CSE'),
      year: prev.year && prev.year !== '2nd Year' ? prev.year : (user.year || '2nd Year'),
      bio: prev.bio && prev.bio !== 'Campus student eager to exchange skills on TimeTrade.' ? prev.bio : (user.bio || 'Campus student eager to exchange skills on TimeTrade.'),
      avatar: user.avatar || prev.avatar,
    }));
  }

  // Step 2: Teaching Skills & Evidence
  const [teachingSkills, setTeachingSkills] = useState([
    {
      title: 'Python Programming',
      category: 'Programming',
      portfolioUrl: '',
      certificateFilePath: null,
      certificateUrl: null,
      certificateFileName: null,
      experienceNotes: '',
      uploading: false,
      uploadError: '',
    },
  ]);
  const [customTeachTitle, setCustomTeachTitle] = useState('');
  const [customTeachCategory, setCustomTeachCategory] = useState('Programming');
  const [showAddCustomTeach, setShowAddCustomTeach] = useState(false);

  // Step 3: Learning Preferences (Wanted Skills)
  const [learningSkills, setLearningSkills] = useState([
    'UI/UX Design with Figma',
    'Machine Learning & Data Science',
  ]);
  const [customLearnTitle, setCustomLearnTitle] = useState('');

  // Handle Profile changes
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  // Toggle teaching skill from popular list
  const togglePopularTeachingSkill = (skillTitle) => {
    const exists = teachingSkills.some((s) => s.title === skillTitle);
    if (exists) {
      setTeachingSkills((prev) => prev.filter((s) => s.title !== skillTitle));
    } else {
      setTeachingSkills((prev) => [
        ...prev,
        {
          title: skillTitle,
          category: 'Programming',
          portfolioUrl: '',
          certificateFilePath: null,
          certificateUrl: null,
          certificateFileName: null,
          experienceNotes: '',
          uploading: false,
          uploadError: '',
        },
      ]);
    }
  };

  // Add custom teaching skill
  const handleAddCustomTeachingSkill = (e) => {
    e.preventDefault();
    if (!customTeachTitle.trim()) return;
    const title = customTeachTitle.trim();
    if (!teachingSkills.some((s) => s.title.toLowerCase() === title.toLowerCase())) {
      setTeachingSkills((prev) => [
        ...prev,
        {
          title,
          category: customTeachCategory,
          portfolioUrl: '',
          certificateFilePath: null,
          certificateUrl: null,
          certificateFileName: null,
          experienceNotes: '',
          uploading: false,
          uploadError: '',
        },
      ]);
    }
    setCustomTeachTitle('');
    setShowAddCustomTeach(false);
  };

  // Remove teaching skill
  const handleRemoveTeachingSkill = (index) => {
    setTeachingSkills((prev) => prev.filter((_, i) => i !== index));
  };

  // Update teaching skill evidence fields
  const handleUpdateTeachingEvidence = (index, field, value) => {
    setTeachingSkills((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  };

  // Certificate file upload handler
  const handleCertificateUpload = async (index, file) => {
    if (!file) return;

    // Validate type and size
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      handleUpdateTeachingEvidence(index, 'uploadError', 'Only PDF and images (JPEG, PNG, WebP) are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      handleUpdateTeachingEvidence(index, 'uploadError', 'File size exceeds 5 MB limit.');
      return;
    }

    handleUpdateTeachingEvidence(index, 'uploading', true);
    handleUpdateTeachingEvidence(index, 'uploadError', '');

    try {
      const uploadRes = await uploadCertificate(file, `skill_${index}`);
      setTeachingSkills((prev) =>
        prev.map((s, i) =>
          i === index
            ? {
                ...s,
                certificateFilePath: uploadRes.filePath,
                certificateUrl: uploadRes.url,
                certificateFileName: file.name,
                uploading: false,
                uploadError: '',
              }
            : s
        )
      );
    } catch (err) {
      handleUpdateTeachingEvidence(index, 'uploading', false);
      handleUpdateTeachingEvidence(index, 'uploadError', err.message || 'Upload failed');
    }
  };

  // AI Certificate Relevance Analysis during Onboarding
  const handleOnboardingAiAnalysis = async (index) => {
    const teach = teachingSkills[index];
    if (!teach.certificateFilePath && !teach.certificateUrl) return;

    handleUpdateTeachingEvidence(index, 'analyzingAi', true);
    const result = await analyzeCertificate({
      skillId: `onboarding_skill_${index}`,
      skillTitle: teach.title,
      skillCategory: teach.category,
      certificateFilePath: teach.certificateFilePath,
      certificateUrl: teach.certificateUrl,
    });
    handleUpdateTeachingEvidence(index, 'aiAnalysis', result);
    handleUpdateTeachingEvidence(index, 'analyzingAi', false);
  };

  // Toggle learning skill
  const togglePopularLearningSkill = (skillTitle) => {
    setLearningSkills((prev) =>
      prev.includes(skillTitle)
        ? prev.filter((s) => s !== skillTitle)
        : [...prev, skillTitle]
    );
  };

  // Add custom learning skill
  const handleAddCustomLearningSkill = (e) => {
    e.preventDefault();
    if (!customLearnTitle.trim()) return;
    const title = customLearnTitle.trim();
    if (!learningSkills.includes(title)) {
      setLearningSkills((prev) => [...prev, title]);
    }
    setCustomLearnTitle('');
  };

  // Finish onboarding
  const handleComplete = async () => {
    setSubmitting(true);
    const result = await completeOnboarding({
      profile,
      teachingSkills,
      learningSkills,
    });
    setSubmitting(false);

    if (result.success) {
      navigate('/dashboard', { replace: true });
    }
  };

  return (
    <div className="onboarding-page">
      <div className="onboarding-container">
        <div className="onboarding-wizard">
          {/* Stepper */}
          <div className="wizard-stepper">
            <div
              className="wizard-stepper-progress"
              style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }}
            />
            {[
              { num: 1, label: 'Profile' },
              { num: 2, label: 'Skills to Teach' },
              { num: 3, label: 'Skills to Learn' },
            ].map((s) => (
              <div
                key={s.num}
                className={`step-node ${step === s.num ? 'step-node--active' : ''} ${step > s.num ? 'step-node--completed' : ''}`}
              >
                <div className="step-circle">
                  {step > s.num ? <Check size={18} /> : s.num}
                </div>
                <span className="step-label">{s.label}</span>
              </div>
            ))}
          </div>

          {/* STEP 1: Academic & Profile Details */}
          {step === 1 && (
            <div className="wizard-step-content">
              <div className="wizard-header">
                <h2 className="wizard-title">Let's set up your student profile</h2>
                <p className="wizard-desc">
                  Tell your campus peers about yourself so they can connect with you for skill exchanges.
                </p>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label" htmlFor="ob-name">Full Name</label>
                <input
                  id="ob-name"
                  name="name"
                  type="text"
                  className="form-input"
                  placeholder="Your full name"
                  value={profile.name}
                  onChange={handleProfileChange}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="ob-college">College / University</label>
                  <input
                    id="ob-college"
                    name="college"
                    type="text"
                    className="form-input"
                    placeholder="e.g. IIT Delhi"
                    value={profile.college}
                    onChange={handleProfileChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="ob-course">Course / Degree</label>
                  <input
                    id="ob-course"
                    name="course"
                    type="text"
                    className="form-input"
                    placeholder="e.g. B.Tech CSE"
                    value={profile.course}
                    onChange={handleProfileChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label" htmlFor="ob-year">Year of Study</label>
                <select
                  id="ob-year"
                  name="year"
                  className="form-input"
                  value={profile.year}
                  onChange={handleProfileChange}
                >
                  <option value="1st Year">1st Year Undergraduate</option>
                  <option value="2nd Year">2nd Year Undergraduate</option>
                  <option value="3rd Year">3rd Year Undergraduate</option>
                  <option value="4th Year">4th Year (Senior)</option>
                  <option value="Postgraduate">Postgraduate / Masters</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="ob-bio">Short Bio & Introduction</label>
                <textarea
                  id="ob-bio"
                  name="bio"
                  rows={3}
                  className="form-input form-textarea"
                  placeholder="Share your interests, projects, or what you enjoy helping students with..."
                  value={profile.bio}
                  onChange={handleProfileChange}
                />
              </div>

              <div className="wizard-footer">
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Step 1 of 3
                </span>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setStep(2)}
                  disabled={!profile.name.trim() || !profile.college.trim()}
                >
                  Next: Skills I Can Teach <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Teaching Skills & Skill Proof Uploads */}
          {step === 2 && (
            <div className="wizard-step-content">
              <div className="wizard-header">
                <h2 className="wizard-title">What skills can you teach?</h2>
                <p className="wizard-desc">
                  Select what you're confident helping other students with. You can attach a portfolio link or certificate proof.
                </p>
              </div>

              {/* Skills Picker Chips */}
              <div className="skills-picker-grid">
                {POPULAR_SKILLS.slice(0, 10).map((skillName) => {
                  const isSelected = teachingSkills.some((s) => s.title === skillName);
                  return (
                    <button
                      type="button"
                      key={skillName}
                      className={`skill-chip-btn ${isSelected ? 'skill-chip-btn--selected' : ''}`}
                      onClick={() => togglePopularTeachingSkill(skillName)}
                    >
                      <span>{skillName}</span>
                      {isSelected ? <Check size={14} /> : <Plus size={14} />}
                    </button>
                  );
                })}
              </div>

              {/* Add Custom Teaching Skill Toggle */}
              {!showAddCustomTeach ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginBottom: 'var(--space-6)' }}
                  onClick={() => setShowAddCustomTeach(true)}
                >
                  <Plus size={14} /> Add a Custom Skill to Teach
                </button>
              ) : (
                <form onSubmit={handleAddCustomTeachingSkill} className="card" style={{ padding: '16px', marginBottom: 'var(--space-6)' }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem' }}>Add Custom Teaching Skill</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Next.js & Tailwind, Chess Tactics, Robotics"
                      value={customTeachTitle}
                      onChange={(e) => setCustomTeachTitle(e.target.value)}
                      required
                    />
                    <select
                      className="form-input"
                      value={customTeachCategory}
                      onChange={(e) => setCustomTeachCategory(e.target.value)}
                    >
                      <option value="Programming">Programming</option>
                      <option value="Design">Design</option>
                      <option value="Academics">Academics</option>
                      <option value="Music">Music</option>
                      <option value="Languages">Languages</option>
                      <option value="Productivity">Productivity</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn btn--primary btn--sm">Add Skill</button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShowAddCustomTeach(false)}>Cancel</button>
                  </div>
                </form>
              )}

              {/* Teaching Proof & Evidence Upload Cards */}
              <h3 style={{ fontSize: '1.1rem', margin: 'var(--space-6) 0 var(--space-3)' }}>
                Skill Proof & Credentials ({teachingSkills.length} selected)
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0 0 var(--space-4)' }}>
                Provide a GitHub repo, project portfolio, or certificate upload (PDF/image up to 5MB) for peer confidence.
              </p>

              {teachingSkills.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                  <p style={{ color: 'var(--text-muted)' }}>Please select at least one skill you can teach.</p>
                </div>
              ) : (
                <div className="teaching-proof-list">
                  {teachingSkills.map((teach, idx) => (
                    <div key={teach.title} className="proof-card">
                      <div className="proof-card-header">
                        <div className="proof-skill-title">
                          <span>{teach.title}</span>
                          <SkillVerificationBadge
                            verified={false}
                            status={teach.certificateUrl || teach.portfolioUrl ? 'pending_review' : 'self-declared'}
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn--icon btn--ghost"
                          onClick={() => handleRemoveTeachingSkill(idx)}
                          title="Remove skill"
                        >
                          <Trash2 size={16} className="text-danger" />
                        </button>
                      </div>

                      {/* Evidence Link */}
                      <div className="form-group" style={{ marginBottom: '12px' }}>
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>
                          <LinkIcon size={12} style={{ marginRight: '4px' }} />
                          Project / GitHub / Portfolio Link
                        </label>
                        <input
                          type="url"
                          className="form-input"
                          placeholder="https://github.com/your-username/project or portfolio link"
                          value={teach.portfolioUrl}
                          onChange={(e) => handleUpdateTeachingEvidence(idx, 'portfolioUrl', e.target.value)}
                        />
                      </div>

                      {/* Certificate Upload to Supabase Storage */}
                      <div className="form-group" style={{ marginBottom: '12px' }}>
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>
                          <Upload size={12} style={{ marginRight: '4px' }} />
                          Certificate Upload (Supabase Storage: PDF / Image up to 5MB)
                        </label>

                        {teach.certificateFileName ? (
                          <div className="proof-file-uploaded" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span>📄 {teach.certificateFileName} (Uploaded)</span>
                              <span className="badge badge--warning">Pending Review</span>
                            </div>
                            <AiAnalysisBadge
                              analysis={teach.aiAnalysis}
                              onAnalyze={() => handleOnboardingAiAnalysis(idx)}
                              analyzing={teach.analyzingAi}
                            />
                          </div>
                        ) : (
                          <div className="proof-upload-box">
                            <input
                              type="file"
                              id={`cert-upload-${idx}`}
                              style={{ display: 'none' }}
                              accept=".pdf,image/png,image/jpeg,image/webp"
                              onChange={(e) => handleCertificateUpload(idx, e.target.files[0])}
                              disabled={teach.uploading}
                            />
                            <label htmlFor={`cert-upload-${idx}`} style={{ cursor: 'pointer', display: 'block' }}>
                              <Upload size={20} style={{ margin: '0 auto 6px', color: 'var(--primary)' }} />
                              <p style={{ margin: '0', fontSize: '0.85rem', color: 'var(--text-main)' }}>
                                {teach.uploading ? 'Uploading to secure storage...' : 'Click to select certificate file'}
                              </p>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                PDF, PNG, JPG up to 5MB • Stored privately
                              </span>
                            </label>
                          </div>
                        )}

                        {teach.uploadError && (
                          <p style={{ color: '#f87171', fontSize: '0.8rem', margin: '4px 0 0' }}>
                            {teach.uploadError}
                          </p>
                        )}
                      </div>

                      {/* Experience Notes */}
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>
                          Experience & Practical Background
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Built 3 production React apps; completed DSA course with A grade"
                          value={teach.experienceNotes}
                          onChange={(e) => handleUpdateTeachingEvidence(idx, 'experienceNotes', e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="wizard-footer">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setStep(3)}
                  disabled={teachingSkills.length === 0}
                >
                  Next: Skills I Want to Learn <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Learning Preferences */}
          {step === 3 && (
            <div className="wizard-step-content">
              <div className="wizard-header">
                <h2 className="wizard-title">What skills do you want to learn?</h2>
                <p className="wizard-desc">
                  Select what you'd like to spend your Time Credits on. We'll personalize your recommendations!
                </p>
              </div>

              {/* Skills Picker Chips */}
              <div className="skills-picker-grid">
                {POPULAR_SKILLS.map((skillName) => {
                  const isSelected = learningSkills.includes(skillName);
                  return (
                    <button
                      type="button"
                      key={skillName}
                      className={`skill-chip-btn ${isSelected ? 'skill-chip-btn--selected' : ''}`}
                      onClick={() => togglePopularLearningSkill(skillName)}
                    >
                      <span>{skillName}</span>
                      {isSelected ? <Check size={14} /> : <Plus size={14} />}
                    </button>
                  );
                })}
              </div>

              {/* Add Custom Learning Goal */}
              <form onSubmit={handleAddCustomLearningSkill} style={{ display: 'flex', gap: '10px', marginBottom: 'var(--space-6)' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Add custom learning goal (e.g. Flutter, Blockchain, Quantum Computing)"
                  value={customLearnTitle}
                  onChange={(e) => setCustomLearnTitle(e.target.value)}
                />
                <button type="submit" className="btn btn--secondary" style={{ whiteSpace: 'nowrap' }}>
                  <Plus size={14} /> Add Goal
                </button>
              </form>

              {/* Selected Learning Goals Summary */}
              <div className="card" style={{ padding: '16px', background: 'rgba(99, 102, 241, 0.05)', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={16} className="text-emerald" />
                  Your Learning Preferences ({learningSkills.length} selected)
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {learningSkills.map((goal) => (
                    <span
                      key={goal}
                      className="badge badge--info"
                      style={{ padding: '6px 10px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      {goal}
                      <button
                        type="button"
                        onClick={() => togglePopularLearningSkill(goal)}
                        style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="wizard-footer">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleComplete}
                  disabled={submitting || learningSkills.length === 0}
                >
                  {submitting ? 'Completing Setup...' : 'Finish & Claim 10 Credits 🎉'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
