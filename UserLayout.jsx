import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import UserSidebar from './user/UserSidebar';
import Navbar from './Navbar';
import {
  House, UsersRound, CalendarDays, WalletCards,
  BriefcaseBusiness, ShieldAlert, LogOut, X, Menu,
  Headphones, LayoutDashboard
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

const MOBILE_NAV = [
  { name: 'Home',          href: '/user/home',          icon: House },
  { name: 'Experts',       href: '/user/professionals', icon: UsersRound },
  { name: 'Bookings',      href: '/user/bookings',      icon: CalendarDays },
  { name: 'Wallet',        href: '/user/wallet',        icon: WalletCards },
];

const UserLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
    setDrawerOpen(false);
  };

  return (
    <div className="page min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>

      {/* ── MOBILE HEADER (hidden on md+) ─────────────────────────────── */}
      <header
        className="md:hidden sticky top-0 z-50 navbar-glass flex items-center justify-between px-4 h-14"
      >
        <BrandLogo to="/user/home" showText={true} textSize="text-base" />

        <div className="flex items-center gap-2">
          {/* Wallet balance */}
          {user?.wallet?.balance !== undefined && (
            <NavLink
              to="/user/wallet"
              className="text-xs font-semibold px-2 py-1 rounded-lg"
              style={{ color: 'var(--gold)', fontFamily: 'Manrope, sans-serif', background: 'var(--gold-pale)' }}
            >
              ₹{Number(user.wallet.balance).toFixed(2)}
            </NavLink>
          )}
          {/* Hamburger */}
          <button
            className="btn-icon"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* ── LAYOUT BODY ───────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Desktop Sidebar */}
        <UserSidebar />

        {/* Main content */}
        <main
          className="flex-1 min-w-0 overflow-auto"
          style={{ background: 'var(--bg-2)' }}
        >
          {/* Mobile top nav bar (tab bar style) — hidden on md+ */}
          <div
            className="md:hidden flex items-center border-b overflow-x-auto no-scrollbar"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            {MOBILE_NAV.map(({ name, href, icon: Icon }) => (
              <NavLink
                key={href}
                to={href}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 flex-1 min-w-[64px] py-2.5 text-center transition-colors border-b-2 ${
                    isActive
                      ? 'border-gold text-gold'
                      : 'border-transparent'
                  }`
                }
                style={({ isActive }) => ({
                  color: isActive ? 'var(--gold)' : 'var(--muted)',
                  borderColor: isActive ? 'var(--gold)' : 'transparent',
                })}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span
                  className="text-[10px] font-medium leading-none"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  {name}
                </span>
              </NavLink>
            ))}
          </div>

          {/* Page content */}
          <div className="p-4 sm:p-6 lg:p-8 animate-fade-up">
            <div className="max-w-6xl mx-auto w-full">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      {/* ── MOBILE FULL DRAWER ────────────────────────────────────────── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[60] md:hidden"
          style={{ background: 'var(--overlay)' }}
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div
        className={`fixed top-0 right-0 bottom-0 z-[70] w-72 md:hidden transform transition-transform duration-250 overflow-y-auto ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ background: 'var(--card)', borderLeft: '1px solid var(--border)' }}
      >
        {/* Drawer header */}
        <div
          className="flex items-center justify-between px-4 h-14 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <BrandLogo to="/user/home" showText={true} textSize="text-base" />
          <button
            className="btn-icon"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        {/* User info */}
        {user && (
          <div className="p-4">
            <div
              className="p-3 rounded-xl"
              style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-3">
                <div className="avatar-md text-base" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {user.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <p
                    className="font-semibold text-sm truncate"
                    style={{ color: 'var(--text)', fontFamily: 'Manrope, sans-serif' }}
                  >
                    {user.name}
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--muted)' }}>{user.email}</p>
                  {user.wallet?.balance !== undefined && (
                    <p className="text-xs font-semibold mt-1" style={{ color: 'var(--gold)' }}>
                      ₹{Number(user.wallet.balance).toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Nav items */}
        <nav className="px-3 space-y-0.5 pb-4">
          {[
            { name: 'Home',             href: '/user/home',          icon: House, label: 'MAIN' },
            { name: 'Professionals',    href: '/user/professionals', icon: UsersRound },
            { name: 'Bookings',         href: '/user/bookings',      icon: CalendarDays },
            { name: 'Wallet',           href: '/user/wallet',        icon: WalletCards, label: 'FINANCE' },
            { name: 'Payment Recovery', href: '/user/recovery',      icon: ShieldAlert },
            { name: 'Trust Agreements', href: '/user/work',          icon: BriefcaseBusiness, label: 'WORK' },
            { name: 'Dashboard',        href: '/user/dashboard',     icon: LayoutDashboard, label: 'ACCOUNT' },
            { name: 'Help & Support',   href: '/contact-us',         icon: Headphones },
          ].map(({ name, href, icon: Icon, label }) => (
            <React.Fragment key={href}>
              {label && (
                <div
                  className="pt-3 pb-1 px-1 text-xs font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--muted-2)', fontFamily: 'Inter, sans-serif', letterSpacing: '0.10em' }}
                >
                  {label}
                </div>
              )}
              <NavLink
                to={href}
                className={({ isActive }) =>
                  `sidebar-item w-full ${isActive ? 'active' : ''}`
                }
                onClick={() => setDrawerOpen(false)}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{name}</span>
              </NavLink>
            </React.Fragment>
          ))}

          <div className="pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={handleLogout}
              className="sidebar-item w-full"
              style={{ color: 'var(--danger)' }}
            >
              <LogOut size={17} strokeWidth={1.8} />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};

export default UserLayout;











