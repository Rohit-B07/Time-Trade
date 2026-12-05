import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ShieldCheck, X, Sparkles, BookOpen } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SkillCard from '../../components/ui/SkillCard';
import SectionHeading from '../../components/ui/SectionHeading';
import OfferSkillModal from '../../components/ui/OfferSkillModal';
import './Explore.css';

export default function Explore() {
  const { skills, getStudent, categories, user } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'All';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [learningGoalsOnly, setLearningGoalsOnly] = useState(false);
  const [sortBy, setSortBy] = useState('rating'); // 'rating' | 'reviews' | 'newest'
  const [showOfferModal, setShowOfferModal] = useState(false);

  // Filter skills based on search, category, and verification status
  const filteredSkills = useMemo(() => {
    return skills.filter((skill) => {
      const provider = getStudent(skill.providerId);
      const providerName = provider ? provider.name.toLowerCase() : '';
      const query = searchQuery.toLowerCase().trim();

      // Search match: skill title, description, tags, provider name
      const matchesSearch =
        !query ||
        skill.title.toLowerCase().includes(query) ||
        skill.description.toLowerCase().includes(query) ||
        providerName.includes(query) ||
        (skill.tags && skill.tags.some((t) => t.toLowerCase().includes(query)));

      // Category match
      const matchesCategory =
        selectedCategory === 'All' || skill.category === selectedCategory;

      // Verified match
      const matchesVerified = !verifiedOnly || skill.verified;

      // Personalized Learning Preferences match
      const matchesLearningGoals =
        !learningGoalsOnly ||
        !user?.skillsWanted ||
        user.skillsWanted.length === 0 ||
        user.skillsWanted.some((goal) => {
          const g = goal.toLowerCase();
          return (
            skill.title.toLowerCase().includes(g) ||
            skill.description.toLowerCase().includes(g) ||
            (skill.tags && skill.tags.some((t) => t.toLowerCase().includes(g))) ||
            skill.category.toLowerCase().includes(g)
          );
        });

      return matchesSearch && matchesCategory && matchesVerified && matchesLearningGoals;
    }).sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'reviews') return b.reviewCount - a.reviewCount;
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });
  }, [skills, getStudent, searchQuery, selectedCategory, verifiedOnly, learningGoalsOnly, sortBy, user?.skillsWanted]);

  const handleCategoryChange = (catName) => {
    setSelectedCategory(catName);
    if (catName === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ category: catName });
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setVerifiedOnly(false);
    setLearningGoalsOnly(false);
    setSortBy('rating');
    searchParams.delete('category');
    setSearchParams(searchParams);
  };

  return (
    <div className="explore-page">
      <div className="explore-header">
        <div className="container">
          <SectionHeading
            title="Explore Campus Skills"
            subtitle="Find fellow students ready to tutor and collaborate. Filter by subject or search specifically for what you need."
            align="center"
          />

          {/* Search Bar */}
          <div className="explore-search-wrap">
            <div className="search-bar">
              <Search size={20} className="search-bar__icon" />
              <input
                type="text"
                className="search-bar__input"
                placeholder="Search by skill name, keyword, or student name (e.g. Python, Arjun, Figma)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-bar__clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container explore-body">
        {/* Filter Controls Row */}
        <div className="explore-controls">
          {/* Category Pills */}
          <div className="category-pills" role="tablist" aria-label="Skill categories">
            <button
              type="button"
              className={`category-pill ${selectedCategory === 'All' ? 'category-pill--active' : ''}`}
              onClick={() => handleCategoryChange('All')}
            >
              All Skills ({skills.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`category-pill ${selectedCategory === cat.name ? 'category-pill--active' : ''}`}
                onClick={() => handleCategoryChange(cat.name)}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>

          {/* Secondary Filters Bar */}
          <div className="filters-meta">
            <div className="filters-meta__left">
              <label className="checkbox-toggle">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                />
                <ShieldCheck size={16} className="text-emerald" />
                <span>Verified skills only</span>
              </label>

              {user?.skillsWanted && user.skillsWanted.length > 0 && (
                <label className="checkbox-toggle" style={{ marginLeft: '12px' }}>
                  <input
                    type="checkbox"
                    checked={learningGoalsOnly}
                    onChange={(e) => setLearningGoalsOnly(e.target.checked)}
                  />
                  <Sparkles size={16} className="text-emerald" />
                  <span>Matches My Learning Goals ({user.skillsWanted.length})</span>
                </label>
              )}

              {(searchQuery || selectedCategory !== 'All' || verifiedOnly || learningGoalsOnly) && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm clear-filters-btn"
                  onClick={handleClearFilters}
                >
                  Reset filters
                </button>
              )}
            </div>

            <div className="filters-meta__right">
              <label htmlFor="sort-select" className="sort-label">
                Sort by:
              </label>
              <select
                id="sort-select"
                className="form-input form-select sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="rating">Highest Rated</option>
                <option value="reviews">Most Reviewed</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Counter */}
        <div className="results-count">
          Showing <strong>{filteredSkills.length}</strong> available skills
        </div>

        {/* Results Grid or Empty State */}
        {filteredSkills.length > 0 ? (
          <div className="skills-grid">
            {filteredSkills.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                provider={getStudent(skill.providerId)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <div className="empty-state__icon">
              <BookOpen size={40} />
            </div>
            <h3 className="empty-state__title">No skills match your filters</h3>
            <p className="empty-state__desc">
              We couldn't find any student skills matching "{searchQuery || selectedCategory}".
              Try broadening your search or offering this skill yourself!
            </p>
            <div className="empty-state__actions">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={handleClearFilters}
              >
                Clear all filters
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setShowOfferModal(true)}
              >
                <Sparkles size={16} /> Offer this skill
              </button>
            </div>
          </div>
        )}
      </div>

      {showOfferModal && (
        <OfferSkillModal onClose={() => setShowOfferModal(false)} />
      )}
    </div>
  );
}
