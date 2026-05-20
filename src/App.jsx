import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TwoFactorProvider, useTwoFactor } from './contexts/TwoFactorContext';
import TwoFactorModal from './components/twofactor/TwoFactorModal';

// Layout Components
import Header from './components/Header';
import Footer from './components/Footer';
import NewsletterSignup from './components/NewsletterSignup';
import SearchBar from './components/SearchBar';
import FeaturedArticles from './components/FeaturedArticles';
import FeaturedTutorials from './components/FeaturedTutorials';

// Pages
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import CreatePostPage from './pages/CreatePostPage';
import BrowsePage from './pages/BrowsePage';
import FindQuestionPage from './pages/FindQuestionPage';
import SearchResults from './pages/SearchResults';
import PricingPlan from './components/PricingPlan';
import PaymentGateway from './components/PaymentGateway';
import PaymentSuccess from './components/PaymentSuccess';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import ArticlesPage from './pages/ArticlesPage';
import ProfilePage from './pages/ProfilePage';
import MessagesPage from './pages/MessagesPage';
import TutorialsPage from './pages/TutorialsPage';
import TutorialDetail from './pages/TutorialDetail';
import PlantDashboard from './pages/PlantDashboard';

// A wrapper for protected routes
const PrivateRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();
  const { otpRequired, isBusy } = useTwoFactor();
  const location = useLocation();
  
  if (loading || isBusy) {
    return <div className="min-h-screen flex items-center justify-center">Loading secure content...</div>;
  }
  
  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (otpRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="max-w-md text-center p-8 bg-white shadow rounded-xl">
          <h2 className="text-xl font-semibold mb-4">Two-factor verification required</h2>
          <p className="text-slate-600">Check your email for a passcode and enter it to continue.</p>
        </div>
      </div>
    );
  }

  return children;
};

// A wrapper for public-only routes (login/register when already logged in)
const PublicRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!currentUser) return children;
  const target = location.state?.from || '/';
  return <Navigate to={target} replace />;
};

const HomePage = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">Welcome to DEV@Deakin</h1>
        <SearchBar />
        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-4">Featured Articles</h2>
          <FeaturedArticles />
        </div>
        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-4">Featured Tutorials</h2>
          <FeaturedTutorials />
        </div>
        <div className="mt-12">
          <NewsletterSignup />
        </div>
      </div>
    </div>
  );
};

const AppContent = () => {
  return (
    <div className="min-h-screen font-sans w-full m-0 p-0 bg-slate-50">
      <Header />
      <TwoFactorModal />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          
          {/* Public routes */}
          <Route path="/login" element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } />
          
          <Route path="/register" element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } />
          
          {/* Protected routes */}
          <Route path="/messages" element={
            <PrivateRoute>
              <MessagesPage />
            </PrivateRoute>
          } />

          <Route path="/tutorials" element={
            <PrivateRoute>
              <TutorialsPage />
            </PrivateRoute>
          } />

          <Route path="/tutorials/:tutorialId" element={
            <PrivateRoute>
              <TutorialDetail />
            </PrivateRoute>
          } />

          <Route path="/create-post" element={
            <PrivateRoute>
              <CreatePostPage />
            </PrivateRoute>
          } />
          
          {/* Public routes */}
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/find-question" element={<FindQuestionPage />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/pricing" element={<PricingPlan />} />
          
          {/* Payment routes */}
          <Route path="/payment" element={
            <PrivateRoute>
              <PaymentGateway />
            </PrivateRoute>
          } />
          
          <Route path="/payment-success" element={
            <PrivateRoute>
              <PaymentSuccess />
            </PrivateRoute>
          } />

          <Route path="/analytics" element={
            <PrivateRoute>
              <AnalyticsDashboard />
            </PrivateRoute>
          } />

          <Route path="/articles" element={
            <PrivateRoute>
              <ArticlesPage />
            </PrivateRoute>
          } />

          <Route path="/plant-dashboard" element={
            <PrivateRoute>
              <PlantDashboard />
            </PrivateRoute>
          } />

          <Route path="/profile" element={
            <PrivateRoute>
              <ProfilePage />
            </PrivateRoute>
          } />
          
          {/* 404 route */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <TwoFactorProvider>
          <AppContent />
        </TwoFactorProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;