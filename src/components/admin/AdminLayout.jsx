import React, { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCheck, CalendarDays,
  ArrowLeftRight, TrendingUp, LogOut, Menu, X, KeyRound, ChevronRight
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import adminApi from '../../utils/adminApi';
import ThemeToggle from '../ThemeToggle';

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);
  const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

  const menuItems = [
    { path: '/admin/dashboard',     icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/users',         icon: Users,           label: 'Users' },
    { path: '/admin/professionals', icon: UserCheck,       label: 'Professionals' },
    { path: '/admin/bookings',      icon: CalendarDays,    label: 'Bookings' },
    { path: '/admin/transactions',  icon: ArrowLeftRight,  label: 'Transactions' },
    { path: '/admin/earnings',      icon: TrendingUp,      label: 'Earnings' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    toast.success('Logged out successfully');
    navigate('/admin/login');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (passwordData.newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    try {
      setSubmitting(true);
      await adminApi.put('/change-password', { currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword });
      toast.success('Password changed successfully');
      setShowChangePasswordModal(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally { setSubmitting(false); }
  };

  const currentLabel = menuItems.find(i => i.path === location.pathname)?.label || 'Admin Panel';

  return (
    <div className="page min-h-screen flex">

      {/* Sidebar */}
      <aside
        className="sidebar fixed h-full z-30 flex flex-col transition-all duration-300"
        style={{ width: sidebarOpen ? '240px' : '72px' }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b" style={{ borderColor: 'var(--border)' }}>
          {sidebarOpen ? (
            <div>
              <p className="font-bold text-sm" style={{ color: 'var(--gold)' }}>MyCarepe</p>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>Admin Panel</p>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-xl flex items-center justify-center mx-auto"
              style={{ background: 'linear-gradient(135deg,#D4AF37,#B8860B)' }}>
              <span className="text-xs font-black" style={{ color: '#050505' }}>A</span>
            </div>
          )}
          <button onClick={() => setSidebarOpen(o => !o)}
            className="btn-icon" style={{ flexShrink: 0 }}>
            {sidebarOpen ? <X size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {/* Admin user info */}
        {sidebarOpen && adminUser.name && (
          <div className="mx-3 mt-4 p-3 rounded-2xl" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm"
                style={{ background: 'linear-gradient(135deg,#D4AF37,#B8860B)', color: '#050505' }}>
                {adminUser.name?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>{adminUser.name}</p>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Administrator</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav Items */}
        <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto">
          {menuItems.map(({ path, icon: Icon, label }) => {
            const isActive = location.pathname === path;
            return (
              <Link key={path} to={path}
                title={!sidebarOpen ? label : undefined}
                className={`sidebar-item ${isActive ? 'active' : ''}`}
                style={!sidebarOpen ? { padding: '11px', justifyContent: 'center' } : {}}>
                <Icon size={18} />
                {sidebarOpen && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="px-2 pb-4 space-y-1 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
          <button onClick={() => setShowChangePasswordModal(true)}
            className="sidebar-item w-full"
            style={!sidebarOpen ? { padding: '11px', justifyContent: 'center' } : {}}
            title={!sidebarOpen ? 'Change Password' : undefined}>
            <KeyRound size={18} />
            {sidebarOpen && <span>Change Password</span>}
          </button>
          <button onClick={handleLogout}
            className="sidebar-item w-full"
            style={{ color: '#EF4444', ...(!sidebarOpen ? { padding: '11px', justifyContent: 'center' } : {}) }}
            title={!sidebarOpen ? 'Logout' : undefined}>
            <LogOut size={18} />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col transition-all duration-300"
        style={{ marginLeft: sidebarOpen ? '240px' : '72px' }}>

        {/* Top Header */}
        <header className="navbar-glass sticky top-0 z-20 px-6 h-16 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold" style={{ color: 'var(--text)' }}>{currentLabel}</h1>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Welcome back, {adminUser.name}</p>
          </div>
          <ThemeToggle />
        </header>

        {/* Page Content */}
        <div className="flex-1 p-6 animate-fade-up" style={{ background: 'var(--bg-2)' }}>
          <Outlet />
        </div>
      </main>

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <div className="modal-overlay" onClick={() => setShowChangePasswordModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(212,175,55,0.1)', border: '1px solid var(--border)' }}>
                <KeyRound size={18} style={{ color: 'var(--gold)' }} />
              </div>
              <div>
                <h2 className="font-bold text-lg" style={{ color: 'var(--text)' }}>Change Password</h2>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Update your admin password</p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {[
                { label: 'Current Password',     key: 'currentPassword' },
                { label: 'New Password',          key: 'newPassword' },
                { label: 'Confirm New Password',  key: 'confirmPassword' },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--muted)' }}>{label}</label>
                  <input type="password" value={passwordData[key]}
                    onChange={e => setPasswordData({ ...passwordData, [key]: e.target.value })}
                    className="input-field" required minLength={key !== 'currentPassword' ? 6 : undefined} />
                </div>
              ))}

              <div className="divider" />
              <div className="flex gap-3">
                <button type="button" className="btn-secondary flex-1" disabled={submitting}
                  onClick={() => { setShowChangePasswordModal(false); setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' }); }}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1" disabled={submitting}>
                  {submitting ? <><div className="spinner-sm" />Updating...</> : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;












