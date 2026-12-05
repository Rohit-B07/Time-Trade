import { useState } from 'react';
import { X, Sparkles, Link as LinkIcon, Award, Briefcase, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './OfferSkillModal.css';

export default function OfferSkillModal({ onClose }) {
  const { addSkill, skills, categories, user, uploadCertificate } = useApp();

  // Extract unique existing titles from catalogue for quick selection
  const catalogueTitles = Array.from(new Set(skills.map((s) => s.title)));

  const [selectionType, setSelectionType] = useState('catalogue'); // 'catalogue' | 'custom'
  const [formData, setFormData] = useState({
    catalogueChoice: catalogueTitles[0] || 'Python Programming',
    title: catalogueTitles[0] || 'Python Programming',
    category: 'Programming',
    description: '',
    availability: 'Weekday evenings & Weekends',
    certificateUrl: '',
    certificateFilePath: null,
    certificateFileName: null,
    portfolioUrl: '',
    experienceNotes: '',
    tags: '',
  });
  const [error, setError] = useState('');
  const [uploadingCert, setUploadingCert] = useState(false);

  const handleCatalogueSelect = (e) => {
    const chosen = e.target.value;
    const match = skills.find((s) => s.title === chosen);
    setFormData((prev) => ({
      ...prev,
      catalogueChoice: chosen,
      title: chosen,
      category: match ? match.category : prev.category,
      tags: match ? match.tags.join(', ') : prev.tags,
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCertFileChange = async (file) => {
    if (!file) return;
    setUploadingCert(true);
    setError('');
    try {
      const uploadRes = await uploadCertificate(file, 'new_offer');
      setFormData((prev) => ({
        ...prev,
        certificateUrl: uploadRes.url,
        certificateFilePath: uploadRes.filePath,
        certificateFileName: file.name,
      }));
    } catch (err) {
      setError(err.message || 'Certificate upload failed');
    } finally {
      setUploadingCert(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in or create an account first to offer a skill.');
      return;
    }

    const finalTitle = selectionType === 'catalogue' ? formData.catalogueChoice : formData.title;

    if (!finalTitle.trim()) {
      setError('Please specify a skill title.');
      return;
    }
    if (formData.description.trim().length < 20) {
      setError('Please provide a descriptive explanation (at least 20 characters) of what you will teach.');
      return;
    }

    const categoryImages = {
      Programming: 'https://picsum.photos/id/0/600/400',
      'Web Development': 'https://picsum.photos/id/1/600/400',
      'UI/UX Design': 'https://picsum.photos/id/1080/600/400',
      'Graphic Design': 'https://picsum.photos/id/1060/600/400',
      'Data & Excel': 'https://picsum.photos/id/180/600/400',
      Photography: 'https://picsum.photos/id/1039/600/400',
      'Music & Audio': 'https://picsum.photos/id/453/600/400',
      Writing: 'https://picsum.photos/id/24/600/400',
    };

    addSkill({
      title: finalTitle.trim(),
      category: formData.category,
      description: formData.description.trim(),
      availability: formData.availability,
      verificationEvidence: formData.certificateUrl.trim() || formData.portfolioUrl.trim(),
      certificateFilePath: formData.certificateFilePath,
      certificateUrl: formData.certificateUrl.trim(),
      portfolioUrl: formData.portfolioUrl.trim(),
      experienceNotes: formData.experienceNotes.trim(),
      image: categoryImages[formData.category] || 'https://picsum.photos/id/1/600/400',
      tags: formData.tags
        ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [formData.category],
    });

    onClose();
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Offer a skill">
      <div className="modal offer-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <div>
            <h3 className="modal__title">Teacher Skill Onboarding</h3>
            <p className="offer-modal__subtitle">
              Teach peers • Earn 1 Time Credit per completed teaching hour
            </p>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal__body">
          {/* Skill Source Selection */}
          <div className="form-group">
            <label className="form-label">Skill Source</label>
            <div className="skill-source-toggle">
              <button
                type="button"
                className={`source-btn ${selectionType === 'catalogue' ? 'source-btn--active' : ''}`}
                onClick={() => setSelectionType('catalogue')}
              >
                Select from Catalogue
              </button>
              <button
                type="button"
                className={`source-btn ${selectionType === 'custom' ? 'source-btn--active' : ''}`}
                onClick={() => setSelectionType('custom')}
              >
                Propose Custom Skill
              </button>
            </div>
          </div>

          {selectionType === 'catalogue' ? (
            <div className="form-group">
              <label htmlFor="catalogue-skill" className="form-label">
                Choose Skill from Catalogue *
              </label>
              <select
                id="catalogue-skill"
                name="catalogueChoice"
                className="form-input form-select"
                value={formData.catalogueChoice}
                onChange={handleCatalogueSelect}
              >
                {catalogueTitles.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="skill-title" className="form-label">
                Custom Skill Title *
              </label>
              <input
                id="skill-title"
                name="title"
                type="text"
                className="form-input"
                placeholder="e.g. Docker Containerization, Spanish Conversation"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="skill-category" className="form-label">
                Category *
              </label>
              <select
                id="skill-category"
                name="category"
                className="form-input form-select"
                value={formData.category}
                onChange={handleChange}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="skill-availability" className="form-label">
                Weekly Availability
              </label>
              <input
                id="skill-availability"
                name="availability"
                type="text"
                className="form-input"
                placeholder="e.g., Weekends, Fri evenings"
                value={formData.availability}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="skill-description" className="form-label">
              Detailed Teaching Plan & Description *
            </label>
            <textarea
              id="skill-description"
              name="description"
              className="form-input form-textarea"
              placeholder="Outline what topics you will teach, session breakdown, prerequisites, and how you mentor fellow students..."
              rows={3}
              value={formData.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="skill-tags" className="form-label">
              Tags (comma separated)
            </label>
            <input
              id="skill-tags"
              name="tags"
              type="text"
              className="form-input"
              placeholder="e.g., Beginner-Friendly, Hands-on, Code Review"
              value={formData.tags}
              onChange={handleChange}
            />
          </div>

          {/* TEACHER CREDENTIALS & VERIFICATION SECTION */}
          <div className="verification-box">
            <div className="verification-box__header">
              <div className="verification-box__title">
                <Award size={16} className="text-emerald" />
                <strong>Credentials & Verification Evidence</strong>
              </div>
              <span className="badge badge--neutral">Moderation Review</span>
            </div>
            <p className="verification-box__hint">
              Attach links to substantiate your teaching competency. Submissions are reviewed by peer moderators before receiving a <strong>Verified</strong> badge.
            </p>

            <div className="verification-fields">
              <div className="form-group">
                <label htmlFor="cert-link" className="form-label form-label--sm">
                  <LinkIcon size={12} /> Certificate / Course Credential URL
                </label>
                <input
                  id="cert-link"
                  name="certificateUrl"
                  type="url"
                  className="form-input"
                  placeholder="https://coursera.org/verify/... or certificate link"
                  value={formData.certificateUrl}
                  onChange={handleChange}
                />
                <div style={{ marginTop: '6px' }}>
                  <label className="btn btn--secondary btn--sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    📁 {uploadingCert ? 'Uploading...' : formData.certificateFileName ? `Attached: ${formData.certificateFileName}` : 'Or Upload Certificate File (PDF/Image <= 5MB)'}
                    <input
                      type="file"
                      style={{ display: 'none' }}
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) => handleCertFileChange(e.target.files[0])}
                      disabled={uploadingCert}
                    />
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="portfolio-link" className="form-label form-label--sm">
                  <Briefcase size={12} /> GitHub / Portfolio / Project URL
                </label>
                <input
                  id="portfolio-link"
                  name="portfolioUrl"
                  type="url"
                  className="form-input"
                  placeholder="https://github.com/username or portfolio link"
                  value={formData.portfolioUrl}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="exp-notes" className="form-label form-label--sm">
                  <FileText size={12} /> Relevant Teaching / Practical Experience
                </label>
                <textarea
                  id="exp-notes"
                  name="experienceNotes"
                  className="form-input form-textarea"
                  placeholder="e.g. TA for semester 3, mentored 4 hackathon teams, 2 personal production projects..."
                  rows={2}
                  value={formData.experienceNotes}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          {error && <p className="offer-modal__error">{error}</p>}

          <div className="modal__footer" style={{ padding: 'var(--space-3) 0 0', marginTop: 'var(--space-3)' }}>
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              <Sparkles size={16} /> Submit & Publish Skill
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
