import { Link } from 'react-router-dom';
import {
  Code2,
  Globe,
  Palette,
  PenTool,
  BarChart3,
  Camera,
  Music,
  FileText,
  BookOpen,
} from 'lucide-react';
import './CategoryCard.css';

const iconMap = {
  Code2,
  Globe,
  Palette,
  PenTool,
  BarChart3,
  Camera,
  Music,
  FileText,
};

export default function CategoryCard({ category }) {
  const IconComponent = iconMap[category.icon] || BookOpen;

  return (
    <Link to={`/explore?category=${encodeURIComponent(category.name)}`} className="category-card">
      <div className="category-card__image-wrap">
        <img
          src={category.image}
          alt={category.name}
          className="category-card__image"
          loading="lazy"
        />
        <div className="category-card__overlay" />
      </div>
      <div className="category-card__content">
        <div className="category-card__icon-box">
          <IconComponent size={20} />
        </div>
        <div className="category-card__text">
          <h3 className="category-card__title">{category.name}</h3>
          <span className="category-card__count">{category.count} skills listed</span>
        </div>
      </div>
    </Link>
  );
}
