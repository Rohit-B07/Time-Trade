import { useState, useMemo } from 'react';
import { X, Clock, Sparkles, AlertCircle, Calendar, Plus, Trash2, Info, Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './RequestSkillModal.css';

const TIME_OPTIONS = [
  '08:00 AM',
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
  '09:00 PM',
];

const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

// Helper to compute end time given start time string and duration in hours
function calculateEndTime(startTimeStr, durationHours) {
  if (!startTimeStr) return '';
  const match = startTimeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return '';
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const ampm = match[3].toUpperCase();

  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;

  hours = (hours + Number(durationHours)) % 24;

  const newAmpm = hours >= 12 ? 'PM' : 'AM';
  let formattedHour = hours % 12;
  if (formattedHour === 0) formattedHour = 12;
  const hourPadded = formattedHour < 10 ? `0${formattedHour}` : formattedHour;

  return `${hourPadded}:${minutes} ${newAmpm}`;
}

export default function RequestSkillModal({ skill, provider, onClose }) {
  const { user, requestExchange } = useApp();
  const [duration, setDuration] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Detect user local timezone or fallback
  const localTimezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    } catch {
      return 'Asia/Kolkata';
    }
  }, []);

  const [timezone, setTimezone] = useState(localTimezone);

  // Default dates: tomorrow and day after tomorrow
  const tomorrow = useMemo(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().split('T')[0];
  }, []);

  const dayAfterTomorrow = useMemo(() => {
    const d = new Date(Date.now() + 172800000);
    return d.toISOString().split('T')[0];
  }, []);

  // Learner proposes 1 to 3 slots
  const [preferredSlots, setPreferredSlots] = useState([
    {
      id: 'slot-1',
      date: tomorrow,
      startTime: '02:00 PM',
      duration: 1,
      endTime: '03:00 PM',
      timezone: localTimezone,
    },
    {
      id: 'slot-2',
      date: dayAfterTomorrow,
      startTime: '05:00 PM',
      duration: 1,
      endTime: '06:00 PM',
      timezone: localTimezone,
    },
  ]);

  const creditsNeeded = duration * (skill.creditsPerHour || 1);
  const userBalance = user?.credits ?? 0;
  const hasEnoughCredits = userBalance >= creditsNeeded;

  const handleDurationChange = (newDuration) => {
    const d = Number(newDuration);
    setDuration(d);
    // Recalculate end times for all slots
    setPreferredSlots((prev) =>
      prev.map((s) => ({
        ...s,
        duration: d,
        endTime: calculateEndTime(s.startTime, d),
      }))
    );
  };

  const handleTimezoneChange = (newTz) => {
    setTimezone(newTz);
    setPreferredSlots((prev) =>
      prev.map((s) => ({
        ...s,
        timezone: newTz,
      }))
    );
  };

  const handleAddSlot = () => {
    if (preferredSlots.length >= 3) return;
    const newId = `slot-${Date.now()}`;
    const defaultStart = '06:00 PM';
    setPreferredSlots((prev) => [
      ...prev,
      {
        id: newId,
        date: tomorrow,
        startTime: defaultStart,
        duration,
        endTime: calculateEndTime(defaultStart, duration),
        timezone,
      },
    ]);
  };

  const handleRemoveSlot = (id) => {
    if (preferredSlots.length <= 1) return;
    setPreferredSlots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdateSlotField = (id, field, value) => {
    setPreferredSlots((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const updated = { ...s, [field]: value };
        if (field === 'startTime') {
          updated.endTime = calculateEndTime(value, duration);
        }
        return updated;
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('Please sign in to request a skill exchange.');
      return;
    }

    if (!hasEnoughCredits) {
      setError(`You have ${userBalance} credits, but ${creditsNeeded} are required for this session.`);
      return;
    }

    if (preferredSlots.length === 0) {
      setError('Please provide at least one preferred time slot.');
      return;
    }

    // Validate that slots have valid dates and times
    for (const slot of preferredSlots) {
      if (!slot.date || !slot.startTime) {
        setError('Please choose a valid date and time for each proposed slot.');
        return;
      }
    }

    // Ensure slot duration, end time, and timezone are populated
    const formattedSlots = preferredSlots.map((s) => ({
      ...s,
      duration,
      endTime: s.endTime || calculateEndTime(s.startTime, duration),
      timezone: s.timezone || timezone,
    }));

    setSubmitting(true);
    const success = await requestExchange(
      skill.id,
      provider.id,
      duration,
      message.trim(),
      formattedSlots
    );
    setSubmitting(false);

    if (success) {
      onClose();
    }
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Request skill exchange">
      <div className="modal request-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <div>
            <h3 className="modal__title">Request Skill Exchange</h3>
            <p className="request-modal__subtitle">1 hour of learning = 1 Time Credit</p>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal__body">
          {/* Target Skill Summary */}
          <div className="request-modal__target">
            <img src={skill.image} alt={skill.title} className="request-modal__target-img" />
            <div className="request-modal__target-info">
              <span className="badge badge--primary">{skill.category}</span>
              <h4 className="request-modal__target-title">{skill.title}</h4>
              <p className="request-modal__target-provider">
                Taught by <strong>{provider.name}</strong> • {provider.college} ({provider.year})
              </p>
            </div>
          </div>

          {/* Session Duration Selector */}
          <div className="form-group">
            <label className="form-label" htmlFor="req-duration">
              <Clock size={15} /> Session Duration
            </label>
            <div className="duration-selector">
              {[1, 2].map((hrs) => (
                <button
                  type="button"
                  key={hrs}
                  className={`duration-btn ${duration === hrs ? 'duration-btn--active' : ''}`}
                  onClick={() => handleDurationChange(hrs)}
                >
                  <span className="duration-btn__hours">{hrs} Hour{hrs > 1 ? 's' : ''}</span>
                  <span className="duration-btn__cost">{hrs * (skill.creditsPerHour || 1)} Credit{hrs > 1 ? 's' : ''}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Timezone Preference */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label className="form-label" htmlFor="req-timezone" style={{ margin: 0 }}>
                <Globe size={15} /> Session Timezone
              </label>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Auto-detected: {localTimezone}
              </span>
            </div>
            <select
              id="req-timezone"
              className="form-select"
              value={timezone}
              onChange={(e) => handleTimezoneChange(e.target.value)}
            >
              {!COMMON_TIMEZONES.includes(timezone) && (
                <option value={timezone}>{timezone} (Current)</option>
              )}
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          {/* PROPOSE 1-3 TIME SLOTS (Prompt 2 Requirement) */}
          <div className="form-group">
            <div className="slots-header">
              <label className="form-label">
                <Calendar size={15} /> Propose 1–3 Preferred Session Slots
              </label>
              {preferredSlots.length < 3 && (
                <button
                  type="button"
                  className="add-slot-btn"
                  onClick={handleAddSlot}
                >
                  <Plus size={14} /> Add Slot ({preferredSlots.length}/3)
                </button>
              )}
            </div>
            <p className="slots-hint">
              Suggest up to 3 options so <strong>{provider.name}</strong> can confirm a slot that fits both your schedules.
            </p>

            <div className="slots-list">
              {preferredSlots.map((slot, index) => (
                <div key={slot.id} className="slot-item card">
                  <div className="slot-item-header">
                    <span className="slot-badge">Option #{index + 1}</span>
                    <span className="slot-time-range-summary">
                      {slot.startTime} – {slot.endTime || calculateEndTime(slot.startTime, duration)} ({timezone})
                    </span>
                    {preferredSlots.length > 1 && (
                      <button
                        type="button"
                        className="slot-delete-btn"
                        onClick={() => handleRemoveSlot(slot.id)}
                        title="Remove slot"
                        aria-label="Remove slot"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div className="slot-inputs-grid">
                    <div>
                      <label className="slot-sublabel">Date</label>
                      <input
                        type="date"
                        className="form-input form-input--sm"
                        min={tomorrow}
                        value={slot.date}
                        onChange={(e) => handleUpdateSlotField(slot.id, 'date', e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="slot-sublabel">Start Time</label>
                      <select
                        className="form-select form-select--sm"
                        value={slot.startTime}
                        onChange={(e) => handleUpdateSlotField(slot.id, 'startTime', e.target.value)}
                      >
                        {TIME_OPTIONS.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="slot-sublabel">End Time ({duration}h)</label>
                      <input
                        type="text"
                        className="form-input form-input--sm"
                        value={slot.endTime || calculateEndTime(slot.startTime, duration)}
                        readOnly
                        style={{ background: 'rgba(0,0,0,0.03)', color: 'var(--text-muted)' }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Message / Topic Note */}
          <div className="form-group">
            <label className="form-label" htmlFor="req-message">
              Message or Specific Topics to Learn
            </label>
            <textarea
              id="req-message"
              className="form-textarea"
              rows={2}
              placeholder={`Hi ${provider.name.split(' ')[0]}, I'd like help with ${skill.title}, specifically...`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={250}
            />
          </div>

          {/* Cost and Balance Summary */}
          <div className="request-summary card">
            <div className="request-summary__row">
              <span>Required Time Credits:</span>
              <strong className="text-primary">{creditsNeeded} Credit{creditsNeeded > 1 ? 's' : ''}</strong>
            </div>
            <div className="request-summary__row">
              <span>Your Current Balance:</span>
              <strong>{userBalance} Credit{userBalance !== 1 ? 's' : ''}</strong>
            </div>
            <div className="request-summary__row">
              <span>Balance After Exchange:</span>
              <strong className={userBalance - creditsNeeded < 0 ? 'text-danger' : 'text-emerald'}>
                {userBalance - creditsNeeded} Credit{userBalance - creditsNeeded !== 1 ? 's' : ''}
              </strong>
            </div>
            <div className="request-summary__disclaimer">
              <Info size={13} />
              <span>
                Credits are held in escrow and transferred only when you and {provider.name} finish the session.
                The teacher has 24 hours to accept one of your proposed slots.
              </span>
            </div>
          </div>

          {error && (
            <div className="alert alert--danger">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="modal__footer">
            <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting || !hasEnoughCredits}
            >
              <Sparkles size={16} />
              {submitting ? 'Sending Request...' : `Send Request (${creditsNeeded} cr)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
