import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Loader2, Video, MessageSquare, Phone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listProfessionalBookings } from '../../services/firestoreService';
import BrandLogo from '../../components/BrandLogo';

const ProfessionalBookings = () => {
  const { user, authReady } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadBookings = async () => {
      try {
        const rows = await listProfessionalBookings(user.uid);
        if (active && Array.isArray(rows)) {
          setBookings(rows);
        }
      } catch {
        // Error logged by handleFirestoreError
      } finally {
        if (active) setLoading(false);
      }
    };
    loadBookings();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const getJoinRoute = (booking) => {
    if (booking.serviceType === 'messaging') {
      return `/professional/messaging-consultation/${booking._id}`;
    }
    if (booking.serviceType === 'phoneCall') {
      return `/professional/phone-consultation/${booking._id}`;
    }
    return `/professional/video-consultation/${booking._id}`;
  };

  const renderIcon = (serviceType) => {
    if (serviceType === 'messaging') return <MessageSquare size={15} />;
    if (serviceType === 'phoneCall') return <Phone size={15} />;
    return <Video size={15} />;
  };

  return (
    <div className="page min-h-screen" style={{ background: 'var(--bg)' }}>
      <header
        className="sticky top-0 z-40 px-4 sm:px-8 h-16 flex items-center justify-between"
        style={{ background: 'var(--bg-2)', borderBottom: '1px solid var(--border)' }}
      >
        <BrandLogo to="/professional/dashboard" showText={true} textSize="text-lg" />
        <Link
          to="/professional/dashboard"
          className="flex items-center gap-2 text-sm font-medium"
          style={{ color: 'var(--muted)' }}
        >
          <ArrowLeft size={15} /> Back to dashboard
        </Link>
      </header>

      <main className="container-app py-8 space-y-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>
          Consultation Bookings
        </h1>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={28} className="animate-spin" style={{ color: 'var(--gold)' }} />
          </div>
        ) : bookings.length === 0 ? (
          <div
            className="rounded-2xl p-10 text-center"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <CalendarDays size={32} className="mx-auto mb-3" style={{ color: 'var(--muted-2)' }} />
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              No bookings found yet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
              >
                <div>
                  <p className="font-semibold text-base" style={{ color: 'var(--text)' }}>
                    {booking.user?.name || 'Client Consultation'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                    {booking.scheduledDate
                      ? new Date(booking.scheduledDate).toLocaleString('en-IN')
                      : 'Scheduled slot pending'}{' '}
                    · Status: {booking.status || 'pending'}
                  </p>
                </div>
                <Link
                  to={getJoinRoute(booking)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
                  style={{
                    background: 'linear-gradient(135deg, #D4AF37, #B8860B)',
                    color: '#08090A',
                  }}
                >
                  {renderIcon(booking.serviceType)}
                  Join Session
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ProfessionalBookings;
