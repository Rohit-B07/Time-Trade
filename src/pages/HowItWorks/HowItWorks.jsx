import { Link } from 'react-router-dom';
import {
  Clock,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  HelpCircle,
  Zap,
} from 'lucide-react';
import SectionHeading from '../../components/ui/SectionHeading';
import './HowItWorks.css';

export default function HowItWorks() {
  const faqs = [
    {
      q: 'How does 1 hour = 1 Time Credit work in practice?',
      a: 'Whenever you spend 60 minutes teaching a skill to another student, you earn 1 credit. When you need help with another subject, you spend 1 credit for 60 minutes of tutoring from any student offering that skill.',
    },
    {
      q: 'Do I need money or credit cards to use TimeTrade?',
      a: 'Zero money is exchanged on TimeTrade. The entire economy is powered purely by time and peer knowledge sharing.',
    },
    {
      q: 'What if someone doesn’t show up for a session?',
      a: 'Credits are only settled and transferred when an exchange is marked as completed by both participants. In case of a no-show, credits are not deducted, and you can report the incident to our moderators.',
    },
    {
      q: 'How do I get my skills "Verified"?',
      a: 'When offering a skill or editing your profile, attach evidence such as a GitHub repository link, live project URL, Behance/Dribbble portfolio, or course certificate. Platform moderators review and issue the verified badge.',
    },
  ];

  return (
    <div className="how-page">
      {/* Hero Header */}
      <div className="how-hero">
        <div className="container text-center">
          <span className="badge badge--success" style={{ marginBottom: 'var(--space-4)' }}>
            Peer Learning Economy
          </span>
          <h1 className="how-hero__title">
            How TimeTrade Works
          </h1>
          <p className="how-hero__sub">
            Learn anything without money. College students teaching college students through a fair, 1:1 time credit barter system.
          </p>
        </div>
      </div>

      <div className="container">
        {/* Core Steps in Detail */}
        <div className="how-process-grid">
          <div className="process-card card">
            <div className="process-card__step-num">01</div>
            <div className="process-card__icon-box">
              <Zap size={24} />
            </div>
            <h3 className="process-card__title">List What You Can Teach</h3>
            <p className="process-card__desc">
              Create an offered skill listing. It could be C++ pointers, Figma prototyping, Excel financial models, or DSLR photography basics. Add your availability and optional portfolio link.
            </p>
          </div>

          <div className="process-card card">
            <div className="process-card__step-num">02</div>
            <div className="process-card__icon-box">
              <Clock size={24} />
            </div>
            <h3 className="process-card__title">Earn Time Credits</h3>
            <p className="process-card__desc">
              Accept tutoring requests from fellow students on campus. Coordinate a 1-hour session over Google Meet or in the campus library. When the session finishes, you receive 1 Time Credit.
            </p>
          </div>

          <div className="process-card card">
            <div className="process-card__step-num">03</div>
            <div className="process-card__icon-box">
              <Sparkles size={24} />
            </div>
            <h3 className="process-card__title">Spend Credits to Learn</h3>
            <p className="process-card__desc">
              Browse skills you need help with — like web development or machine learning. Spend your earned credits to book mentoring sessions from experienced peers without spending any money.
            </p>
          </div>

          <div className="process-card card">
            <div className="process-card__step-num">04</div>
            <div className="process-card__icon-box">
              <ShieldCheck size={24} />
            </div>
            <h3 className="process-card__title">Review & Build Trust</h3>
            <p className="process-card__desc">
              Leave verified reviews after completed exchanges. High-rated tutors gain reputation on campus, and transparent feedback ensures a reliable learning community.
            </p>
          </div>
        </div>

        {/* Comparison Section: Traditional Tutoring vs TimeTrade */}
        <div className="comparison-section card">
          <SectionHeading
            title="Why TimeTrade is Better for College Students"
            subtitle="Comparing conventional paid tutoring with peer time barter."
            align="center"
          />

          <div className="comparison-table-wrap">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Traditional Paid Tutoring</th>
                  <th className="highlight-col">TimeTrade Platform</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Financial Cost</td>
                  <td className="text-danger">High hourly tuition fees</td>
                  <td className="highlight-col text-emerald">
                    <strong>100% Free</strong> (Exchange time only)
                  </td>
                </tr>
                <tr>
                  <td>Equality</td>
                  <td>Commercial transaction</td>
                  <td className="highlight-col text-emerald">
                    <strong>1 Hour = 1 Credit</strong> for everyone
                  </td>
                </tr>
                <tr>
                  <td>Relevance</td>
                  <td>Generic instructors</td>
                  <td className="highlight-col text-emerald">
                    Same campus, same curriculum, relatable peers
                  </td>
                </tr>
                <tr>
                  <td>Trust System</td>
                  <td>Anonymous reviews</td>
                  <td className="highlight-col text-emerald">
                    Peer verified with GitHub & portfolio evidence
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQs Section */}
        <div className="faq-section">
          <SectionHeading
            title="Frequently Asked Questions"
            subtitle="Everything you need to know about getting started."
            align="center"
          />

          <div className="faq-grid">
            {faqs.map((faq, idx) => (
              <div key={idx} className="faq-item card">
                <div className="faq-q">
                  <HelpCircle size={18} className="text-primary" />
                  <h4>{faq.q}</h4>
                </div>
                <p className="faq-a">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="how-cta text-center">
          <h2>Ready to experience the peer learning exchange?</h2>
          <div className="how-cta-actions">
            <Link to="/explore" className="btn btn--primary btn--lg">
              Explore Available Skills <ArrowRight size={18} />
            </Link>
            <Link to="/dashboard" className="btn btn--secondary btn--lg">
              Go to Your Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
