import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  WalletCards,
  UsersRound,
  BriefcaseBusiness,
  ShieldAlert,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listUserBookings } from '../../services/firestoreService';

const UserDashboard = () => {
  const { user, authReady } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadDashboard = async () => {
      try {
        const rows = await listUserBookings(user.uid);
        if (active && Array.isArray(rows)) {
          setBookings(rows);
        }
      } catch {
        // Error already logged by handleFirestoreError
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const walletBalance = user?.wallet?.balance ?? 0;
  const upcomingCount = bookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'pending',
  ).length;

  const quickLinks = [
    {
      title: 'Browse Experts',
      desc: 'Consult verified doctors, lawyers, and planners.',
      to: '/user/professionals',
      icon: UsersRound,
    },
    {
      title: 'My Bookings',
      desc: 'View upcoming and past consultations.',
      to: '/user/bookings',
      icon: CalendarDays,
    },
    {
      title: 'Wallet',
      desc: 'Recharge balance and review payment history.',
      to: '/user/wallet',
      icon: WalletCards,
    },
    {
      title: 'Trust Work',
      desc: 'Manage milestone agreements and deliverables.',
      to: '/user/work',
      icon: BriefcaseBusiness,
    },
    {
      title: 'Payment Recovery',
      desc: 'Track overdue invoices and ombudsman cases.',
      to: '/user/recovery',
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl p-6"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
      >
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text)' }}>
          Welcome{user?.name ? `, ${user.name}` : ''}
        </h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Manage your consultations, wallet balance, and trust agreements from one place.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="rounded-2xl p-5"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <p className="text-xs mb-1" style={{ color: 'var(--muted)' }}>
            Wallet Balance
          </p>
          <p className="text-2xl font-bold" style={{ color: 'var(--gold-hi)' }}>
            ₹{Number(walletBalance).toLocaleString('en-IN')}
          </p>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <p className="text-xs mb-1" style={{ color: 'var(--muted)' }}>
            Upcoming Bookings
          </p>
          <p className="text-2xl font-bold" style={{ color: 'var(--text)' }}>
            {loading ? <Loader2 size={20} className="animate-spin inline" /> : upcomingCount}
          </p>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <p className="text-xs mb-1" style={{ color: 'var(--muted)' }}>
            Total Bookings
          </p>
          <p className="text-2xl font-bold" style={{ color: 'var(--text)' }}>
            {loading ? <Loader2 size={20} className="animate-spin inline" /> : bookings.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quickLinks.map(({ title, desc, to, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="rounded-2xl p-5 flex flex-col justify-between transition-colors hover:border-[#D4AF37]/40"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'var(--gold-pale)', color: 'var(--gold-hi)' }}
              >
                <Icon size={20} />
              </div>
              <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text)' }}>
                {title}
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                {desc}
              </p>
            </div>
            <div
              className="mt-4 flex items-center gap-1 text-xs font-semibold"
              style={{ color: 'var(--gold)' }}
            >
              Open <ArrowRight size={14} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default UserDashboard;
