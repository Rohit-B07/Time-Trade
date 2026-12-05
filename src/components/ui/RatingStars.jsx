import { Star } from 'lucide-react';
import './RatingStars.css';

export default function RatingStars({ rating, size = 16, showValue = true, count }) {
  const full = Math.floor(rating);
  const hasHalf = rating - full >= 0.25;
  const stars = [];

  for (let i = 0; i < 5; i++) {
    if (i < full) {
      stars.push(<Star key={i} size={size} className="star star--filled" />);
    } else if (i === full && hasHalf) {
      stars.push(<Star key={i} size={size} className="star star--half" />);
    } else {
      stars.push(<Star key={i} size={size} className="star star--empty" />);
    }
  }

  return (
    <div className="rating-stars" aria-label={`Rating: ${rating} out of 5`}>
      <div className="rating-stars__icons">{stars}</div>
      {showValue && <span className="rating-stars__value">{rating}</span>}
      {count !== undefined && (
        <span className="rating-stars__count">({count} reviews)</span>
      )}
    </div>
  );
}
