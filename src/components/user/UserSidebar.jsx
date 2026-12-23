import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  House, UsersRound, CalendarDays, WalletCards, LayoutDashboard,
  BriefcaseBusiness, ShieldAlert, Headphones, LogOut,
  ChevronLeft, ChevronRight, Settings, UserRound
} from 'lucide-react';
import BrandLogo from '../BrandLogo';

const SECTIONS = [
  {
    label: 'Main',
    items: [
      { name: 'Home',           href: '/user/home',          icon: House },
      { name: 'Professionals',  href: '/user/professionals', icon: UsersRound },
      { name: 'Bookings',       href: '/user/bookings',      icon: CalendarDays },
    ],
  },
  {
    label: 'Finance',
    items: [
      { name: 'Wallet',             href: '/user/wallet',    icon: WalletCards },
      { name: 'Payment Recovery',   href: '/user/recovery',  icon: ShieldAlert },
    ],
  },
  {
    label: 'Work',
    items: [
      { name: 'Trust Agreements', href: '/user/work', icon: BriefcaseBusiness },
    ],
  },
  {
    label: 'Account',
    items: [
      { name: 'Dashboard',    href: '/user/dashboard', icon: LayoutDashboard },
      { name: 'Help & Support', href: '/contact-us',   icon: Headphones },
    ],
  },
];

const UserSidebar = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      className="hidden md:flex flex-col min-h-screen sticky top-0 transition-all duration-250 sidebar"
      style={{ width: collapsed ? '64px' : '224px', flexShrink: 0 }}
    >
      {/* Logo */}
      <div
        className="flex items-center h-16 px-3 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        {!collapsed && <BrandLogo to="/user/home" showText={true} textSize="text-base" />}
        {collapsed && (
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center mx-auto flex-shrink-0"
            style={{ background: 'var(--gold-pale-2)', border: '1px solid var(--border-gold-sm)' }}
          >
            <span
              className="text-xs font-black"
              style={{ color: 'var(--gold)', fontFamily: 'Manrope, sans-serif' }}
            >M</span>
          </div>
        )}
      </div>

      {/* User info — collapsed hidden */}
      {!collapsed && user && (
        <div
          className="mx-3 mt-3 mb-1 p-3 rounded-xl"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="avatar-sm flex-shrink-0 text-xs" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {user.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="text-sm font-semibold truncate"
                style={{ color: 'var(--text)', fontFamily: 'Manrope, sans-serif' }}
              >
                {user.name?.split(' ')[0]}
              </p>
              {user.wallet?.balance !== undefined && (
                <p
                  className="text-xs font-semibold"
                  style={{ color: 'var(--gold)' }}
                >
                  ₹{Number(user.wallet.balance).toFixed(2)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Navigation sections */}
      <nav className="flex-1 px-2 py-2 overflow-y-auto space-y-0.5">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <div className="sidebar-section-label">{section.label}</div>
            )}
            {collapsed && <div className="my-1.5 h-px mx-2" style={{ background: 'var(--border)' }} />}

            {section.items.map(({ name, href, icon: Icon }) => (
              <NavLink
                key={href}
                to={href}
                title={collapsed ? name : undefined}
                className={({ isActive }) =>
                  `sidebar-item w-full ${isActive ? 'active' : ''} ${
                    collapsed ? 'justify-center px-0 w-12 mx-auto' : ''
                  }`
                }
                style={collapsed ? { padding: '0.625rem', justifyContent: 'center', width: '40px', margin: '2px auto' } : {}}
              >
                <Icon size={17} strokeWidth={1.8} />
                {!collapsed && <span>{name}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Bottom — collapse + logout */}
      <div
        className="px-2 pb-4 pt-2 space-y-1 border-t"
        style={{ borderColor: 'var(--border)' }}
      >
        <button
          onClick={() => setCollapsed(c => !c)}
          className="sidebar-item w-full"
          title={collapsed ? 'Expand' : 'Collapse'}
          style={collapsed ? { padding: '0.625rem', justifyContent: 'center', width: '40px', margin: '2px auto' } : {}}
        >
          {collapsed
            ? <ChevronRight size={17} strokeWidth={1.8} />
            : <><ChevronLeft size={17} strokeWidth={1.8} /><span>Collapse</span></>
          }
        </button>

        <button
          onClick={handleLogout}
          className="sidebar-item w-full"
          style={{
            color: 'var(--danger)',
            ...(collapsed ? { padding: '0.625rem', justifyContent: 'center', width: '40px', margin: '2px auto' } : {}),
          }}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <LogOut size={17} strokeWidth={1.8} />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

export default UserSidebar;












