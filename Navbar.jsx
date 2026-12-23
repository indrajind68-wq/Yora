import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import {
  House, UsersRound, CalendarDays, WalletCards, UserRound,
  LogOut, Menu, X, ChevronDown, Settings, Headphones,
  BriefcaseBusiness, ShieldAlert, Bell
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
    setMenuOpen(false);
    setProfileOpen(false);
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close mobile menu on route change
  useEffect(() => { setMenuOpen(false); setProfileOpen(false); }, [location.pathname]);

  // Primary nav links by role
  const userNavLinks = [
    { to: '/user/home',          label: 'Home',          icon: House },
    { to: '/user/professionals', label: 'Professionals', icon: UsersRound },
    { to: '/user/bookings',      label: 'Bookings',      icon: CalendarDays },
    { to: '/user/wallet',        label: 'Wallet',        icon: WalletCards },
  ];

  const professionalNavLinks = [
    { to: '/professional/dashboard', label: 'Dashboard', icon: House },
    { to: '/professional/bookings',  label: 'Bookings',  icon: CalendarDays },
    { to: '/professional/earnings',  label: 'Earnings',  icon: WalletCards },
  ];

  const navLinks = isAuthenticated && user
    ? (user.role === 'professional' ? professionalNavLinks : userNavLinks)
    : [];

  const isActive = (path) => location.pathname === path;

  const walletBalance = user?.wallet?.balance;

  const handleNavClick = (e, hashId) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const elem = document.getElementById(hashId);
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
      setMenuOpen(false);
    }
  };

  return (
    <>
      <nav className="navbar-glass sticky top-0 z-50">
        <div className="container-app">
          <div className="flex items-center justify-between h-16 gap-4">

            {/* Logo */}
            <BrandLogo
              to={isAuthenticated
                ? (user?.role === 'professional' ? '/professional/dashboard' : '/user/home')
                : '/'}
            />

            {/* Desktop Primary Nav */}
            {navLinks.length > 0 && (
              <div className="hidden lg:flex items-center gap-1">
                {navLinks.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`nav-link ${isActive(to) ? 'active' : ''}`}
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            )}

            {/* Public nav (unauthenticated) */}
            {!isAuthenticated && (
              <div className="hidden md:flex items-center gap-1">
                <Link to="/#services" onClick={(e) => handleNavClick(e, 'services')} className="nav-link">Services</Link>
                <Link to="/#professionals" onClick={(e) => handleNavClick(e, 'professionals')} className="nav-link">Professionals</Link>
                <Link to="/#why-us" onClick={(e) => handleNavClick(e, 'why-us')} className="nav-link">Why MyCarePe</Link>
              </div>
            )}

            {/* Right side */}
            <div className="flex items-center gap-2">

              {isAuthenticated && user ? (
                <>
                  {/* Wallet balance pill — desktop */}
                  {walletBalance !== undefined && user.role === 'user' && (
                    <Link
                      to="/user/wallet"
                      className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors hover:bg-white/5"
                      style={{ color: 'var(--gold)', fontFamily: 'Manrope, sans-serif' }}
                    >
                      <WalletCards size={15} strokeWidth={1.8} />
                      <span>₹{Number(walletBalance).toFixed(2)}</span>
                    </Link>
                  )}

                  {/* Profile dropdown */}
                  <div className="relative" ref={profileRef}>
                    <button
                      onClick={() => setProfileOpen(o => !o)}
                      className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl transition-colors hover:bg-white/5"
                      aria-haspopup="true"
                      aria-expanded={profileOpen}
                    >
                      <div
                        className="avatar-sm flex-shrink-0 text-sm"
                        style={{ fontFamily: 'Manrope, sans-serif' }}
                      >
                        {user.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <span
                        className="hidden md:block text-sm font-medium max-w-[120px] truncate"
                        style={{ color: 'var(--text)', fontFamily: 'Manrope, sans-serif' }}
                      >
                        {user.name?.split(' ')[0]}
                      </span>
                      <ChevronDown
                        size={14}
                        strokeWidth={2}
                        style={{
                          color: 'var(--muted)',
                          transform: profileOpen ? 'rotate(180deg)' : '',
                          transition: 'transform 0.2s',
                        }}
                      />
                    </button>

                    {profileOpen && (
                      <div
                        className="animate-slide-down absolute right-0 top-full mt-2 w-56 rounded-2xl overflow-hidden"
                        style={{
                          background: 'var(--card)',
                          border: '1px solid var(--border)',
                          boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
                          zIndex: 60,
                        }}
                      >
                        {/* User info header */}
                        <div
                          className="px-4 py-3 border-b"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <p
                            className="text-sm font-semibold truncate"
                            style={{ color: 'var(--text)', fontFamily: 'Manrope, sans-serif' }}
                          >
                            {user.name}
                          </p>
                          <p className="text-xs truncate" style={{ color: 'var(--muted)' }}>
                            {user.email}
                          </p>
                          {walletBalance !== undefined && user.role === 'user' && (
                            <p className="text-xs font-semibold mt-1" style={{ color: 'var(--gold)' }}>
                              Wallet: ₹{Number(walletBalance).toFixed(2)}
                            </p>
                          )}
                        </div>

                        {/* Menu items */}
                        <div className="p-1.5 space-y-0.5">
                          {user.role === 'user' && (
                            <>
                              <Link
                                to="/user/dashboard"
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors hover:bg-white/5"
                                style={{ color: 'var(--muted)', fontFamily: 'Inter, sans-serif' }}
                              >
                                <UserRound size={15} strokeWidth={1.8} />
                                <span>Profile</span>
                              </Link>
                              <Link
                                to="/user/work"
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors hover:bg-white/5"
                                style={{ color: 'var(--muted)', fontFamily: 'Inter, sans-serif' }}
                              >
                                <BriefcaseBusiness size={15} strokeWidth={1.8} />
                                <span>Trust Agreements</span>
                              </Link>
                              <Link
                                to="/user/recovery"
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors hover:bg-white/5"
                                style={{ color: 'var(--muted)', fontFamily: 'Inter, sans-serif' }}
                              >
                                <ShieldAlert size={15} strokeWidth={1.8} />
                                <span>Payment Recovery</span>
                              </Link>
                            </>
                          )}
                          <Link
                            to="/contact-us"
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors hover:bg-white/5"
                            style={{ color: 'var(--muted)', fontFamily: 'Inter, sans-serif' }}
                          >
                            <Headphones size={15} strokeWidth={1.8} />
                            <span>Help & Support</span>
                          </Link>
                        </div>

                        {/* Logout */}
                        <div className="p-1.5 border-t" style={{ borderColor: 'var(--border)' }}>
                          <button
                            onClick={handleLogout}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm w-full transition-colors hover:bg-red-500/10"
                            style={{ color: 'var(--danger)', fontFamily: 'Inter, sans-serif' }}
                          >
                            <LogOut size={15} strokeWidth={1.8} />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mobile hamburger */}
                  <button
                    className="lg:hidden btn-icon"
                    onClick={() => setMenuOpen(o => !o)}
                    aria-label="Toggle menu"
                  >
                    {menuOpen ? <X size={18} strokeWidth={1.8} /> : <Menu size={18} strokeWidth={1.8} />}
                  </button>
                </>
              ) : (
                /* Unauthenticated CTA */
                <div className="flex items-center gap-2">
                  <Link to="/login" className="btn-ghost btn-sm hidden sm:flex">
                    Log In
                  </Link>
                  <Link to="/register" className="btn-primary btn-sm">
                    Get Started
                  </Link>
                  <button
                    className="sm:hidden btn-icon"
                    onClick={() => setMenuOpen(o => !o)}
                    aria-label="Toggle menu"
                  >
                    {menuOpen ? <X size={18} /> : <Menu size={18} />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: 'var(--overlay)' }}
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <div
        className={`fixed top-16 right-0 bottom-0 w-72 z-50 lg:hidden transform transition-transform duration-250 overflow-y-auto ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{
          background: 'var(--card)',
          borderLeft: '1px solid var(--border)',
        }}
      >
        <div className="p-4 space-y-1">
          {/* User info in mobile drawer */}
          {isAuthenticated && user && (
            <div
              className="mb-4 p-3 rounded-xl"
              style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}
            >
              <p className="font-semibold text-sm" style={{ fontFamily: 'Manrope, sans-serif', color: 'var(--text)' }}>
                {user.name}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{user.email}</p>
              {walletBalance !== undefined && user.role === 'user' && (
                <p className="text-xs font-semibold mt-1.5" style={{ color: 'var(--gold)' }}>
                  Wallet: ₹{Number(walletBalance).toFixed(2)}
                </p>
              )}
            </div>
          )}

          {/* Primary nav links */}
          {navLinks.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`sidebar-item w-full ${isActive(to) ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </Link>
          ))}

          {/* Business tools (user only) */}
          {isAuthenticated && user?.role === 'user' && (
            <>
              <div
                className="text-xs font-semibold uppercase tracking-widest mt-4 mb-1 px-3"
                style={{ color: 'var(--muted-2)', fontFamily: 'Inter, sans-serif' }}
              >
                Business Tools
              </div>
              <Link
                to="/user/work"
                className={`sidebar-item w-full ${isActive('/user/work') ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <BriefcaseBusiness size={18} strokeWidth={1.8} />
                <span>Trust Agreements</span>
              </Link>
              <Link
                to="/user/recovery"
                className={`sidebar-item w-full ${isActive('/user/recovery') ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <ShieldAlert size={18} strokeWidth={1.8} />
                <span>Payment Recovery</span>
              </Link>
            </>
          )}

          {/* Unauthenticated links */}
          {!isAuthenticated && (
            <>
              <div className="mb-4">
                <Link to="/#services" className="sidebar-item w-full" onClick={(e) => handleNavClick(e, 'services')}>
                  <span>Services</span>
                </Link>
                <Link to="/#professionals" className="sidebar-item w-full" onClick={(e) => handleNavClick(e, 'professionals')}>
                  <span>Professionals</span>
                </Link>
                <Link to="/#why-us" className="sidebar-item w-full" onClick={(e) => handleNavClick(e, 'why-us')}>
                  <span>Why MyCarePe</span>
                </Link>
              </div>
              <Link to="/login" className="btn-secondary w-full justify-center mt-4">Log In</Link>
              <Link to="/register" className="btn-primary w-full justify-center mt-2">Get Started</Link>
            </>
          )}

          {/* Logout */}
          {isAuthenticated && (
            <div className="pt-4 mt-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <Link
                to="/contact-us"
                className="sidebar-item w-full"
                onClick={() => setMenuOpen(false)}
              >
                <Headphones size={18} strokeWidth={1.8} />
                <span>Help & Support</span>
              </Link>
              <button
                onClick={handleLogout}
                className="sidebar-item w-full mt-1"
                style={{ color: 'var(--danger)' }}
              >
                <LogOut size={18} strokeWidth={1.8} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Navbar;












