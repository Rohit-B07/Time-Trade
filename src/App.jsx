import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import ScrollToTop from './components/ui/ScrollToTop';
import Toast from './components/ui/Toast';
import ProtectedRoute from './components/ui/ProtectedRoute';
import './App.css';

// Public Pages
import Home from './pages/Home/Home';
import Explore from './pages/Explore/Explore';
import SkillDetails from './pages/SkillDetails/SkillDetails';
import HowItWorks from './pages/HowItWorks/HowItWorks';

// Authentication & Onboarding Pages
import Login from './pages/Auth/Login';
import SignUp from './pages/Auth/SignUp';
import Onboarding from './pages/Onboarding/Onboarding';

// Protected Authenticated Pages
import Profile from './pages/Profile/Profile';
import Exchanges from './pages/Exchanges/Exchanges';
import Dashboard from './pages/Dashboard/Dashboard';
import LiveSession from './pages/LiveSession/LiveSession';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="app-shell">
          <Navbar />
          <div className="app-content">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/skill/:id" element={<SkillDetails />} />
              <Route path="/how-it-works" element={<HowItWorks />} />

              {/* Authentication Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />

              {/* Guided Onboarding */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <Onboarding />
                  </ProtectedRoute>
                }
              />

              {/* Protected Authenticated Routes */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exchanges"
                element={
                  <ProtectedRoute>
                    <Exchanges />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/session/:roomId"
                element={
                  <ProtectedRoute>
                    <LiveSession />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
          <Toast />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
