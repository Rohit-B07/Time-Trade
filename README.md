# TimeTrade — Skill Exchange Using Time Credits

A student-focused peer skill exchange platform built with **React + Vite**. College students can exchange peer tutoring and project help without direct monetary payment.

> **Core Business Rule:**  
> **1 Hour of Helping = 1 Time Credit**  
> Example: Teach Python for 1 hour → Earn 1 Time Credit. Spend 1 Time Credit → Learn 1 hour of UI/UX design.

---

## 🚀 Quick Start (Running Locally)

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (version 18+ recommended)
- `npm` (bundled with Node.js)

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Development Server
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173/`.

### 4. Build for Production & Linting
```bash
# Verify build
npm run build

# Run linter
npm run lint
```

---

## 🎨 Visual Design & Palette
Inspired by modern, photographic, and editorial web experiences:
- **Primary Forest Green**: `#064E3B`
- **Dark Deep Green**: `#022C22`
- **Emerald Accent**: `#10B981`
- **Soft Mint Background**: `#F0FDF4`
- **Card & Neutral Backgrounds**: `#FFFFFF` / `#F8FAFC`
- **Dark Body Text**: `#17212B`
- **Typography**: Google Fonts (*Outfit* for bold headings, *Inter* for clean UI text)

---

## 📁 Project Architecture

```
TimeTrade/
├── index.html                  # HTML entry with SEO, viewport, and Google Fonts
├── package.json                # Project dependencies and npm scripts
├── vite.config.js              # Vite configuration
├── src/
│   ├── main.jsx                # Application mounting entry point
│   ├── App.jsx                 # Route definitions and application shell
│   ├── App.css                 # Base layout styles
│   ├── index.css               # Design system tokens (colors, typography, radii, shadows)
│   ├── context/
│   │   └── AppContext.jsx      # Global state with localStorage persistence
│   ├── data/
│   │   └── mockData.js         # Realistic student profiles, skills, reviews, and exchanges
│   ├── components/
│   │   ├── Navbar/             # Glassmorphic header with active links and mobile drawer
│   │   ├── Footer/             # Dark footer with brand links, socials, and disclaimers
│   │   └── ui/                 # Reusable components:
│   │       ├── SkillCard.jsx
│   │       ├── CategoryCard.jsx
│   │       ├── RatingStars.jsx
│   │       ├── StatusBadge.jsx
│   │       ├── SkillVerificationBadge.jsx
│   │       ├── OfferSkillModal.jsx
│   │       ├── RequestSkillModal.jsx
│   │       ├── ReportProblemModal.jsx
│   │       ├── ReviewForm.jsx
│   │       ├── SectionHeading.jsx
│   │       ├── ScrollToTop.jsx
│   │       └── Toast.jsx
│   └── pages/
│       ├── Home/               # Hero, highlights, categories, how it works, stats, testimonials
│       ├── Explore/            # Search bar, category filters, verified toggle, sorting
│       ├── SkillDetails/       # Provider info, trust evidence, reviews, request CTA
│       ├── Profile/            # Edit profile, offered skills with evidence, wanted wishlist
│       ├── Exchanges/          # Tabs (All, Pending, Accepted, Completed), accept/reject, reviews
│       ├── Dashboard/          # Credit balance, pending notifications, active sessions, table
│       └── HowItWorks/         # Comprehensive workflow, comparison matrix, FAQs
```

---

## 🛡️ Trust & Safety Features Implemented

1. **Skill Verification**
   - Students can submit evidence links (GitHub repo, live project, Dribbble, certificate).
   - Distinct visual badges: `Verified` (green) vs `Self-declared` (neutral).
   - Interactive demo admin toggle on the Skill Details page to test moderation flows.

2. **Ratings & Reviews**
   - Displays real mock reviews only when data exists.
   - Interactive review form validates 1-5 star ratings and written comments.
   - Unlocked exclusively for completed skill exchanges.

3. **Report a Problem Modal**
   - Accessible from skill cards and detail pages.
   - Categorized reporting (e.g. inaccurate description, no-show, misleading claim).
   - Persisted in localStorage and tracked in the student's safety history.

---

## 📌 Technology Stack
- **Frontend**: React 19, Vite 8, React Router v7
- **Icons**: Lucide React
- **Styling**: Vanilla CSS with custom properties (CSS design tokens)
- **State**: React Context API + LocalStorage persistence
- **Backend Readiness**: Clean separation between UI and centralized mock data; ready for future integration with Node.js/Express, GraphQL, and Supabase PostgreSQL.
