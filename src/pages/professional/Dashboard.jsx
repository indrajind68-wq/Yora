import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, TrendingUp, UserCheck, LogOut, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listProfessionalBookings } from '../../services/firestoreService';
import BrandLogo from '../../components/BrandLogo';

const ProfessionalDashboard = () => {
  const { user, authReady, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadStats = async () => {
      try {
        const bookings = await listProfessionalBookings(user.uid);
        if (active) {
          setStats({
            totalBookings: bookings.length,
            pendingBookings: bookings.filter((b) => b.status === 'pending').length,
            totalEarnings: bookings
              .filter((b) => b.status === 'completed')
              .reduce((sum, b) => sum + Number(b.amount || 0), 0),
          });
        }
      } catch {
        // Error logged by handleFirestoreError
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const cards = [
    {
      label: 'Total Bookings',
      value: stats?.totalBookings ?? 0,
    },
    {
      label: 'Pending Requests',
      value: stats?.pendingBookings ?? 0,
    },
    {
      label: 'Total Earnings',
      value: `₹${Number(stats?.totalEarnings ?? user?.earnings?.total ?? 0).toLocaleString('en-IN')}`,
    },
  ];

  return (
    <div className="page min-h-screen" style={{ background: 'var(--bg)' }}>
      <header
        className="sticky top-0 z-40 px-4 sm:px-8 h-16 flex items-center justify-between"
        style={{ background: 'var(--bg-2)', borderBottom: '1px solid var(--border)' }}
      >
        <BrandLogo to="/professional/dashboard" showText={true} textSize="text-lg" />
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium"
          style={{ color: 'var(--muted)', border: '1px solid var(--border)' }}
        >
          <LogOut size={15} /> Logout
        </button>
      </header>

      <main className="container-app py-8 space-y-6">
        <div
          className="rounded-2xl p-6"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text)' }}>
            Professional Dashboard
          </h1>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            Signed in as {user?.name || user?.email || 'Professional'}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl p-5"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            >
              <p className="text-xs mb-1" style={{ color: 'var(--muted)' }}>
                {card.label}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--gold-hi)' }}>
                {loading ? <Loader2 size={20} className="animate-spin inline" /> : card.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Bookings',
              desc: 'Review upcoming consultations and start sessions.',
              to: '/professional/bookings',
              icon: CalendarDays,
            },
            {
              title: 'Earnings',
              desc: 'Track completed payouts and transaction history.',
              to: '/professional/earnings',
              icon: TrendingUp,
            },
            {
              title: 'Profile & Services',
              desc: 'Update pricing, availability, and bank details.',
              to: '/professional/profile',
              icon: UserCheck,
            },
          ].map(({ title, desc, to, icon: Icon }) => (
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
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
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
      </main>
    </div>
  );
};

export default ProfessionalDashboard;
