import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';

// Public Pages
import Landing from './pages/public/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import TermsAndConditions from './pages/public/TermsAndConditions';
import PrivacyPolicy from './pages/public/PrivacyPolicy';
import RefundPolicy from './pages/public/RefundPolicy';
import ContactUs from './pages/public/ContactUs';

// User Pages
import Home from './pages/user/Home';
import UserDashboard from './pages/user/Dashboard';
import BrowseProfessionals from './pages/user/BrowseProfessionals';
import ProfessionalProfilePage from './pages/user/ProfessionalProfile';
import BookingPage from './pages/user/BookingPage';
import MyBookings from './pages/user/MyBookings';
import UserProfile from './pages/user/Profile';
import BookAppointment from './pages/user/BookAppointment';
import BookingCallback from './pages/user/BookingCallback';
import VideoConsultation from './pages/user/VideoConsultation';
import MessagingConsultation from './pages/user/MessagingConsultation';

import Wallet from './pages/user/Wallet';
import TrustSignPortal from './pages/public/TrustSignPortal';
import ClientOmbudsmanPortal from './pages/public/ClientOmbudsmanPortal';
import Work from './pages/user/Work';
import VendorRecoveryDashboard from './pages/user/VendorRecoveryDashboard';
import WalletCallback from './pages/user/WalletCallback';
import PaymentPage from './pages/user/PaymentPage';

// Professional Pages
import ProfessionalDashboard from './pages/professional/Dashboard';
import ProfessionalBookings from './pages/professional/Bookings';
import ProfessionalEarnings from './pages/professional/Earnings';
import ProfessionalProfile from './pages/professional/Profile';
import ProfessionalVideoConsultation from './pages/professional/VideoConsultation';
import ProfessionalPhoneConsultation from './pages/professional/PhoneConsultation';
import ProfessionalMessagingConsultation from './pages/professional/MessagingConsultation';

// Admin Pages
import { Login as AdminLogin, Dashboard as AdminDashboard, Users as AdminUsers, Professionals as AdminProfessionals, Bookings as AdminBookings, Transactions as AdminTransactions, Earnings as AdminEarnings } from './pages/admin';
import AdminLayout from './components/admin/AdminLayout';

// Protected Route Components
import ProtectedRoute from './components/ProtectedRoute';
import ProtectedAdminRoute from './components/ProtectedAdminRoute';
import UserLayout from './components/UserLayout';
import SharedLayout from './components/SharedLayout';

function SEOUpdater() {
  const location = useLocation();
  React.useEffect(() => {
    const path = location.pathname;
    let title = 'MyCarePe | Trust Infrastructure & Instant Payment Recovery';
    let desc = 'MyCarePe is the leading trust infrastructure and milestone escrow platform for professional services, doctors, and consultants.';
    
    if (path.includes('/login')) {
      title = 'Login | MyCarePe';
    } else if (path.includes('/register')) {
      title = 'Register | MyCarePe';
    } else if (path.includes('/professionals')) {
      title = 'Browse Experts | MyCarePe';
      desc = 'Find and consult with verified doctors, lawyers, and financial planners on MyCarePe.';
    } else if (path.includes('/trust/sign')) {
      title = 'E-Sign Agreement | MyCarePe Trust Desk';
    }
    
    document.title = title;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [location.pathname]);
  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
        <Router>
          <SEOUpdater />
          <div className="min-h-screen page transition-theme">
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3500,
                style: {
                  background: '#141414',
                  color: '#FFFFFF',
                  border: '1px solid rgba(212,175,55,0.2)',
                  borderRadius: '14px',
                  fontSize: '0.9rem',
                  fontFamily: 'Inter, sans-serif',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                },
                success: {
                  iconTheme: { primary: '#22C55E', secondary: '#141414' },
                  style: { borderColor: 'rgba(34,197,94,0.2)' },
                },
                error: {
                  iconTheme: { primary: '#EF4444', secondary: '#141414' },
                  style: { borderColor: 'rgba(239,68,68,0.2)' },
                },
              }}
            />

            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />
              
              {/* Public Routes */}
              <Route path="/trust/sign/:id" element={<TrustSignPortal />} />
              <Route path="/recovery/portal/:id" element={<ClientOmbudsmanPortal />} />

              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/refund-policy" element={<RefundPolicy />} />
              <Route path="/contact-us" element={<ContactUs />} />
              
              {/* Admin Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/*" element={<ProtectedAdminRoute><AdminLayout /></ProtectedAdminRoute>}>
                <Route path="dashboard"     element={<AdminDashboard />} />
                <Route path="users"         element={<AdminUsers />} />
                <Route path="professionals" element={<AdminProfessionals />} />
                <Route path="bookings"      element={<AdminBookings />} />
                <Route path="transactions"  element={<AdminTransactions />} />
                <Route path="earnings"      element={<AdminEarnings />} />
                <Route path="" element={<Navigate to="/admin/dashboard" replace />} />
              </Route>

              {/* Shared Layout Routes — Navbar only, NO Sidebar */}
              <Route path="/user" element={<ProtectedRoute role="user"><SharedLayout /></ProtectedRoute>}>
                <Route path="home"                        element={<Home />} />
                <Route path="professionals"               element={<BrowseProfessionals />} />
                <Route path="professional/:id"            element={<ProfessionalProfilePage />} />
                <Route path="book/:professionalId"        element={<BookingPage />} />
                <Route path="appointment/:professionalId" element={<BookAppointment />} />
                <Route path="booking-callback"            element={<BookingCallback />} />
                <Route path="profile"                     element={<Navigate to="/user/dashboard" replace />} />
                <Route path="payment"                     element={<PaymentPage />} />
              </Route>

              {/* User Dashboard Routes — Sidebar Layout */}
              <Route path="/user" element={<ProtectedRoute role="user"><UserLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="/user/home" replace />} />
                <Route path="dashboard"                      element={<UserDashboard />} />
                <Route path="bookings"                       element={<MyBookings />} />
                
                <Route path="wallet"                         element={<Wallet />} />
                <Route path="work"                           element={<Work />} />
                <Route path="recovery"                       element={<VendorRecoveryDashboard />} />
                <Route path="wallet-callback"                element={<WalletCallback />} />
              </Route>

              {/* Full-screen Consultation Routes */}
              <Route path="/user/video-consultation/:consultationId"     element={<ProtectedRoute role="user"><VideoConsultation /></ProtectedRoute>} />
              <Route path="/user/messaging-consultation/:consultationId" element={<ProtectedRoute role="user"><MessagingConsultation /></ProtectedRoute>} />

              {/* Professional Routes */}
              <Route path="/professional/dashboard"                              element={<ProtectedRoute role="professional"><ProfessionalDashboard /></ProtectedRoute>} />
              <Route path="/professional/bookings"                               element={<ProtectedRoute role="professional"><ProfessionalBookings /></ProtectedRoute>} />
              <Route path="/professional/earnings"                               element={<ProtectedRoute role="professional"><ProfessionalEarnings /></ProtectedRoute>} />
              <Route path="/professional/profile"                                element={<ProtectedRoute role="professional"><ProfessionalProfile /></ProtectedRoute>} />
              <Route path="/professional/video-consultation/:consultationId"     element={<ProtectedRoute role="professional"><ProfessionalVideoConsultation /></ProtectedRoute>} />
              <Route path="/professional/phone-consultation/:consultationId"     element={<ProtectedRoute role="professional"><ProfessionalPhoneConsultation /></ProtectedRoute>} />
              <Route path="/professional/messaging-consultation/:consultationId" element={<ProtectedRoute role="professional"><ProfessionalMessagingConsultation /></ProtectedRoute>} />

              {/* Catch all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;












