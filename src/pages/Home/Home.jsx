import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Sparkles,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { platformStats, testimonials, howItWorksSteps } from '../../data/mockData';
import SkillCard from '../../components/ui/SkillCard';
import CategoryCard from '../../components/ui/CategoryCard';
import SectionHeading from '../../components/ui/SectionHeading';
import OfferSkillModal from '../../components/ui/OfferSkillModal';
import './Home.css';

export default function Home() {
  const { skills, getStudent, categories } = useApp();
  const [showOfferModal, setShowOfferModal] = useState(false);

  // Take top 4 skills for featured showcase
  const featuredSkills = skills.slice(0, 4);

  // Popular 6 categories for the grid
  const popularCategories = categories.slice(0, 6);

  return (
    <div className="home-page">
      {/* 1. HERO SECTION */}
      <section className="hero">
        <div className="container hero__container">
          <div className="hero__content">
            <div className="hero__badge">
              <span className="hero__badge-pulse" />
              <span>Campus Skill Barter Community</span>
            </div>

            <h1 className="hero__title">
              Share Your Skills. <br />
              <span className="hero__title--gradient">Earn Time.</span> <br />
              Learn Together.
            </h1>

            <p className="hero__description">
              TimeTrade empowers college students to exchange peer tutoring and project help without money.
              Teach what you know, earn Time Credits, and learn anything from your fellow campus creators.
            </p>

            <div className="hero__actions">
              <Link to="/explore" className="btn btn--primary btn--lg">
                Explore Skills <ArrowRight size={18} />
              </Link>
              <button
                type="button"
                className="btn btn--secondary btn--lg"
                onClick={() => setShowOfferModal(true)}
              >
                Offer a Skill
              </button>
            </div>

            {/* Quick value badges */}
            <div className="hero__perks">
              <div className="hero__perk">
                <CheckCircle2 size={16} className="text-emerald" />
                <span>Zero financial cost</span>
              </div>
              <div className="hero__perk">
                <CheckCircle2 size={16} className="text-emerald" />
                <span>1 Hour = 1 Credit</span>
              </div>
              <div className="hero__perk">
                <CheckCircle2 size={16} className="text-emerald" />
                <span>Peer-to-peer verified</span>
              </div>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__image-wrapper">
              <img
                src="https://picsum.photos/id/1078/800/600"
                alt="College students collaborating on coding and design projects"
                className="hero__main-image"
                loading="eager"
              />

              {/* Floating Pill Card: 1 Hour = 1 Time Credit */}
              <div className="hero__floating-card hero__floating-card--credit">
                <div className="floating-card__icon-box">
                  <Clock size={24} />
                </div>
                <div>
                  <span className="floating-card__headline">Core Rule</span>
                  <strong className="floating-card__value">1 Hour = 1 Time Credit</strong>
                  <p className="floating-card__sub">Fair exchange for every student</p>
                </div>
              </div>

              {/* Floating Pill Card: Recent exchange */}
              <div className="hero__floating-card hero__floating-card--badge">
                <div className="floating-card__avatar-group">
                  <span className="avatar-chip">Python</span>
                  <span className="exchange-arrow">⇄</span>
                  <span className="avatar-chip">Figma</span>
                </div>
                <div className="floating-card__status">
                  <Sparkles size={14} className="text-emerald" />
                  <span>Successful 1-hr Exchange</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PLATFORM HIGHLIGHTS */}
      <section className="section section--gray highlights-section">
        <div className="container">
          <div className="highlights-grid">
            <div className="highlight-card">
              <div className="highlight-card__icon">
                <Sparkles size={24} />
              </div>
              <h3 className="highlight-card__title">Skill Sharing</h3>
              <p className="highlight-card__desc">
                Learn everything from Data Structures and Full Stack web dev to UX wireframing and DSLR photography directly from peers.
              </p>
            </div>

            <div className="highlight-card">
              <div className="highlight-card__icon">
                <Clock size={24} />
              </div>
              <h3 className="highlight-card__title">No Direct Payment</h3>
              <p className="highlight-card__desc">
                Everyone's time is valued equally. One hour of Python tutoring earns you one credit to spend on one hour of Photoshop mentoring.
              </p>
            </div>

            <div className="highlight-card">
              <div className="highlight-card__icon">
                <Users size={24} />
              </div>
              <h3 className="highlight-card__title">Student Community</h3>
              <p className="highlight-card__desc">
                Built specifically for college students to build genuine collaborative relationships, portfolio projects, and lifelong skills.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. EXPLORE POPULAR SKILLS (CATEGORY GRID) */}
      <section className="section categories-section">
        <div className="container">
          <div className="section-head-with-action">
            <SectionHeading
              title="Explore Popular Categories"
              subtitle="Browse high-demand student skills and start exchanging your knowledge today."
              align="left"
            />
            <Link to="/explore" className="btn btn--secondary">
              View All Categories <ArrowRight size={16} />
            </Link>
          </div>

          <div className="categories-grid">
            {popularCategories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="section section--tinted how-section" id="how-it-works">
        <div className="container">
          <SectionHeading
            title="How TimeTrade Works"
            subtitle="Four simple steps to start learning any skill without spending a single rupee."
            align="center"
          />

          <div className="how-steps-grid">
            {howItWorksSteps.map((item) => (
              <div key={item.step} className="how-step-card">
                <div className="how-step-card__number">0{item.step}</div>
                <h3 className="how-step-card__title">{item.title}</h3>
                <p className="how-step-card__desc">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="how-section__cta">
            <Link to="/how-it-works" className="btn btn--dark">
              Learn More About The Workflow <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. TIME CREDITS VISUAL EXPLANATION */}
      <section className="section section--dark time-credits-section">
        <div className="container">
          <div className="time-credits-grid">
            <div className="time-credits-content">
              <div className="badge badge--success" style={{ marginBottom: 'var(--space-4)' }}>
                Democratic Campus Economy
              </div>
              <h2 className="time-credits-title">
                The Time Credit System
              </h2>
              <p className="time-credits-desc">
                Traditional tutoring is costly, and free favors can feel one-sided. Time Credits make skill-sharing equal, transparent, and mutually beneficial.
              </p>

              <div className="time-credits-rules">
                <div className="rule-item">
                  <div className="rule-item__check">✓</div>
                  <div>
                    <h4>Standardized 1:1 Value</h4>
                    <p>Every skill is valued equally: 1 hour of mentoring = 1 earned Time Credit.</p>
                  </div>
                </div>

                <div className="rule-item">
                  <div className="rule-item__check">✓</div>
                  <div>
                    <h4>Earn by Teaching</h4>
                    <p>Help a peer with Python loops or debug an issue to bank credits in your account.</p>
                  </div>
                </div>

                <div className="rule-item">
                  <div className="rule-item__check">✓</div>
                  <div>
                    <h4>Spend to Level Up</h4>
                    <p>Use your banked credits whenever you need help with design, exam prep, or code review.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="time-credits-card">
              <div className="exchange-diagram">
                <div className="exchange-user">
                  <img
                    src="https://picsum.photos/id/1012/120/120"
                    alt="Arjun"
                    className="exchange-user__avatar"
                  />
                  <span className="exchange-user__name">Arjun (You)</span>
                  <span className="exchange-user__role">Teaches Python</span>
                </div>

                <div className="exchange-flow">
                  <div className="exchange-flow__line">
                    <span className="exchange-flow__label">+1 Time Credit</span>
                  </div>
                  <Clock size={28} className="exchange-flow__icon" />
                  <div className="exchange-flow__line">
                    <span className="exchange-flow__label">-1 Time Credit</span>
                  </div>
                </div>

                <div className="exchange-user">
                  <img
                    src="https://picsum.photos/id/1027/120/120"
                    alt="Priya"
                    className="exchange-user__avatar"
                  />
                  <span className="exchange-user__name">Priya</span>
                  <span className="exchange-user__role">Teaches Figma</span>
                </div>
              </div>

              <div className="exchange-diagram__summary">
                <strong>Result:</strong> Arjun learns UI/UX design, Priya masters Python, and neither spent any cash.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FEATURED SKILLS SHOWCASE */}
      <section className="section featured-section">
        <div className="container">
          <div className="section-head-with-action">
            <SectionHeading
              title="Featured Student Skills"
              subtitle="Verified knowledge offered by high-rated student mentors across top universities."
              align="left"
            />
            <Link to="/explore" className="btn btn--secondary">
              Browse All Skills <ArrowRight size={16} />
            </Link>
          </div>

          <div className="skills-grid">
            {featuredSkills.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                provider={getStudent(skill.providerId)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 7. COMMUNITY STATISTICS (EXPLICITLY DEMO/ILLUSTRATIVE) */}
      <section className="section section--gray stats-section">
        <div className="container">
          <div className="stats-header text-center">
            <span className="stats-tag">Community Milestones</span>
            <h2 className="stats-title">Growing Campus Knowledge Exchange</h2>
            <p className="stats-disclaimer">
              * The figures below represent illustrative demo metrics for the academic platform demonstration.
            </p>
          </div>

          <div className="stats-grid">
            {platformStats.map((stat, idx) => (
              <div key={idx} className="stat-card">
                <span className="stat-card__value">{stat.value}</span>
                <span className="stat-card__label">{stat.label}</span>
                <span className="stat-card__note">{stat.note}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. TESTIMONIALS (EXPLICITLY DEMO) */}
      <section className="section testimonials-section">
        <div className="container">
          <SectionHeading
            title="What Students Are Saying"
            subtitle="Demonstration student testimonials reflecting authentic peer learning experiences."
            align="center"
          />

          <div className="testimonials-grid">
            {testimonials.map((t) => (
              <div key={t.id} className="testimonial-card card">
                <p className="testimonial-card__quote">"{t.quote}"</p>
                <div className="testimonial-card__author">
                  <img src={t.avatar} alt={t.name} className="testimonial-card__avatar" />
                  <div>
                    <h4 className="testimonial-card__name">{t.name}</h4>
                    <span className="testimonial-card__college">{t.college}</span>
                    <span className="testimonial-card__demo-tag">Demo Student Story</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FINAL CALL TO ACTION */}
      <section className="section section--tinted final-cta-section">
        <div className="container">
          <div className="final-cta-card">
            <h2 className="final-cta__title">Start Exchanging Skills Today</h2>
            <p className="final-cta__desc">
              Join students across departments. Offer your first skill in under 2 minutes and unlock a world of collaborative peer learning.
            </p>
            <div className="final-cta__actions">
              <Link to="/explore" className="btn btn--primary btn--lg">
                Explore Skills <ArrowRight size={18} />
              </Link>
              <button
                type="button"
                className="btn btn--dark btn--lg"
                onClick={() => setShowOfferModal(true)}
              >
                Offer a Skill Now
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Modal for Offering Skill */}
      {showOfferModal && (
        <OfferSkillModal onClose={() => setShowOfferModal(false)} />
      )}
    </div>
  );
}
