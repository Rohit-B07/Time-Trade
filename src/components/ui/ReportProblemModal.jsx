import { useState } from 'react';
import { X, Flag, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './ReportProblemModal.css';

const reportCategories = [
  'Inaccurate skill description',
  'Inappropriate behavior',
  'No-show for scheduled session',
  'Misleading verification claim',
  'Spam or promotional content',
  'Other',
];

export default function ReportProblemModal({ targetType, targetId, targetName, onClose }) {
  const { submitReport } = useApp();
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!category) {
      setError('Please select a category.');
      return;
    }
    if (description.trim().length < 20) {
      setError('Please describe the issue in at least 20 characters.');
      return;
    }
    setError('');
    submitReport(targetType, targetId, category, description.trim());
    setSubmitted(true);
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Report a problem">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h3 className="modal__title">
            <Flag size={18} /> Report a Problem
          </h3>
          <button className="btn btn--icon btn--ghost" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="modal__body">
          {submitted ? (
            <div className="report-success">
              <div className="report-success__icon">
                <AlertTriangle size={32} />
              </div>
              <h4>Report Submitted</h4>
              <p>
                Your report about <strong>{targetName}</strong> has been submitted
                for review. This is a demo — in a real application, a moderator
                would review this report.
              </p>
              <button className="btn btn--primary" onClick={onClose}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <p className="report-target">
                Reporting: <strong>{targetName}</strong>
              </p>

              <div className="form-group">
                <label htmlFor="report-category" className="form-label">
                  Category
                </label>
                <select
                  id="report-category"
                  className="form-input form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Select a reason...</option>
                  {reportCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                <label htmlFor="report-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="report-desc"
                  className="form-input form-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue in detail..."
                  rows={4}
                />
              </div>

              {error && <p className="report-error">{error}</p>}

              <div className="modal__footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-4)' }}>
                <button type="button" className="btn btn--ghost" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--danger">
                  Submit Report
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
