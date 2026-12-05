import { Link } from 'react-router-dom';
import { Clock, Star } from 'lucide-react';
import SkillVerificationBadge from './SkillVerificationBadge';
import './SkillCard.css';

export default function SkillCard({ skill, provider }) {
  return (
    <article className="skill-card card">
      <div className="skill-card__image-wrap">
        <img
          src={skill.image}
          alt={skill.title}
          className="skill-card__image card__image"
          loading="lazy"
        />
        <span className="skill-card__category">{skill.category}</span>
      </div>
      <div className="skill-card__body card__body">
        <h3 className="skill-card__title">{skill.title}</h3>
        <p className="skill-card__desc">{skill.description}</p>

        {/* Provider info */}
        {provider && (
          <div className="skill-card__provider">
            <img
              src={provider.avatar}
              alt={provider.name}
              className="skill-card__provider-avatar"
              loading="lazy"
            />
            <div>
              <span className="skill-card__provider-name">{provider.name}</span>
              <span className="skill-card__provider-college">{provider.college}</span>
            </div>
          </div>
        )}

        <div className="skill-card__meta">
          <div className="skill-card__rating">
            <Star size={14} className="skill-card__star" />
            <span>{skill.rating}</span>
            <span className="skill-card__review-count">({skill.reviewCount})</span>
          </div>
          <div className="skill-card__credit">
            <Clock size={14} />
            <span>{skill.creditsPerHour} Credit/hr</span>
          </div>
        </div>

        <div className="skill-card__footer">
          <SkillVerificationBadge verified={skill.verified} status={skill.verificationStatus} />
          <Link to={`/skill/${skill.id}`} className="btn btn--primary btn--sm">
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
