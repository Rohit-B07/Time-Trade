import { useState } from 'react';
import { Star } from 'lucide-react';
import './ReviewForm.css';

export default function ReviewForm({ onSubmit, onCancel }) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Please select a rating.');
      return;
    }
    if (comment.trim().length < 10) {
      setError('Review must be at least 10 characters.');
      return;
    }
    setError('');
    onSubmit(rating, comment.trim());
  };

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h4 className="review-form__title">Write a Review</h4>

      <div className="review-form__stars" role="radiogroup" aria-label="Select rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className="review-form__star-btn"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
          >
            <Star
              size={28}
              className={`star ${
                star <= (hovered || rating) ? 'star--filled' : 'star--empty'
              }`}
            />
          </button>
        ))}
        {rating > 0 && (
          <span className="review-form__rating-text">{rating}/5</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="review-comment" className="form-label">
          Your Review
        </label>
        <textarea
          id="review-comment"
          className="form-input form-textarea"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience with this skill exchange..."
          rows={4}
        />
      </div>

      {error && <p className="review-form__error">{error}</p>}

      <div className="review-form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn--primary">
          Submit Review
        </button>
      </div>
    </form>
  );
}
