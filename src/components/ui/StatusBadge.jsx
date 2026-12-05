export default function StatusBadge({ status }) {
  const config = {
    pending: { className: 'badge--warning', label: 'Pending' },
    accepted: { className: 'badge--info', label: 'Scheduled' },
    scheduled: { className: 'badge--info', label: 'Scheduled' },
    in_progress: { className: 'badge--purple', label: 'In Progress' },
    completed: { className: 'badge--success', label: 'Completed' },
    cancelled: { className: 'badge--neutral', label: 'Cancelled' },
    expired: { className: 'badge--error', label: 'Expired' },
    rejected: { className: 'badge--error', label: 'Declined' },
    submitted: { className: 'badge--warning', label: 'Submitted' },
    reviewed: { className: 'badge--success', label: 'Reviewed' },
  };

  const { className, label } = config[status] || config.pending;

  return <span className={`badge ${className}`}>{label}</span>;
}
