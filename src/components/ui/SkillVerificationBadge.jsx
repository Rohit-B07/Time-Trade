import { ShieldCheck, AlertCircle, Clock, AlertTriangle, XCircle } from 'lucide-react';

export default function SkillVerificationBadge({ verified, status, showLabel = true }) {
  // Normalize status
  let currentStatus = status;
  if (!currentStatus) {
    currentStatus = verified ? 'verified' : 'self-declared';
  }

  if (currentStatus === 'verified' && verified) {
    return (
      <span className="badge badge--success" title="Skill verified via portfolio/evidence review">
        <ShieldCheck size={14} />
        {showLabel && 'Verified'}
      </span>
    );
  }

  if (currentStatus === 'pending_review') {
    return (
      <span className="badge badge--warning" title="Evidence submitted - Awaiting Moderator Review">
        <Clock size={14} />
        {showLabel && 'Pending Review'}
      </span>
    );
  }

  if (currentStatus === 'rejected') {
    return (
      <span className="badge badge--danger" title="Evidence rejected by reviewer">
        <XCircle size={14} />
        {showLabel && 'Rejected'}
      </span>
    );
  }

  if (currentStatus === 'needs_revision') {
    return (
      <span className="badge badge--danger" title="Reviewer requested changes to evidence">
        <AlertTriangle size={14} />
        {showLabel && 'Needs Revision'}
      </span>
    );
  }

  return (
    <span className="badge badge--neutral" title="Self-declared by student — not yet verified">
      <AlertCircle size={14} />
      {showLabel && 'Self-declared'}
    </span>
  );
}
