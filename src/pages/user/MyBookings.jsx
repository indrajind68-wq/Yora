import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CalendarDays, Clock, Video, Phone, MessageSquare, 
  CheckCircle2, XCircle, ArrowLeft, Eye,
  IndianRupee, Star, Filter, Loader2, UserRound
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listUserBookings, updateBookingStatusFirestore } from '../../services/firestoreService';
import toast from 'react-hot-toast';

const MyBookings = () => {
  const { user, authReady } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingBooking, setCancellingBooking] = useState(null);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setLoading(false);
      return;
    }
    fetchBookings();
  }, [authReady, user?.uid, filter, page]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const rows = await listUserBookings(user.uid);
      const filtered = filter !== 'all' ? rows.filter((b) => b.status === filter) : rows;
      setBookings(filtered);
      setTotalPages(Math.max(1, Math.ceil(filtered.length / 10)));
    } catch (error) {
      toast.error('Failed to load bookings');
      console.error('Fetch bookings error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setCancellingBooking(bookingId);
    setShowCancelModal(true);
  };

  const confirmCancelBooking = async () => {
    if (!cancellingBooking) return;

    try {
      await updateBookingStatusFirestore(cancellingBooking, 'cancelled');
      toast.success('Booking cancelled successfully');
      setShowCancelModal(false);
      setCancelReason('');
      setCancellingBooking(null);
      fetchBookings();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONFIRMED':
        return <span className="badge-success"><CheckCircle2 size={12} /> Confirmed</span>;
      case 'COMPLETED':
        return <span className="badge-info"><CheckCircle2 size={12} /> Completed</span>;
      case 'CANCELLED_BY_CUSTOMER':
        return <span className="badge-danger"><XCircle size={12} /> Cancelled</span>;
      default:
        return <span className="badge-warning"><Clock size={12} /> Pending</span>;
    }
  };

  const getServiceIcon = (serviceType) => {
    switch (serviceType) {
      case 'videoCall':
        return <Video size={16} />;
      case 'phoneCall':
        return <Phone size={16} />;
      case 'messaging':
        return <MessageSquare size={16} />;
      default:
        return <CalendarDays size={16} />;
    }
  };

  const formatServiceType = (type) => {
    if (type === 'videoCall') return 'Video Call';
    if (type === 'phoneCall') return 'Phone Call';
    if (type === 'messaging') return 'Messaging';
    return type;
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (time) => {
    if (!time) return 'N/A';
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }) + ' IST';
  };

  const handleViewDetails = (booking) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const SkeletonCard = () => (
    <div className="card animate-pulse p-5">
      <div className="flex flex-col md:flex-row gap-5">
        <div className="flex items-center gap-4 md:w-1/3 border-b md:border-b-0 md:border-r border-dashed border-[var(--border)] pb-4 md:pb-0 md:pr-4">
          <div className="w-14 h-14 rounded-full bg-[var(--card-2)]"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-[var(--card-2)] rounded w-3/4"></div>
            <div className="h-3 bg-[var(--card-2)] rounded w-1/2"></div>
            <div className="h-5 bg-[var(--card-2)] rounded-full w-20 mt-2"></div>
          </div>
        </div>
        <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2"><div className="h-3 bg-[var(--card-2)] rounded w-1/2"></div><div className="h-4 bg-[var(--card-2)] rounded w-3/4"></div></div>
          <div className="space-y-2"><div className="h-3 bg-[var(--card-2)] rounded w-1/2"></div><div className="h-4 bg-[var(--card-2)] rounded w-3/4"></div></div>
          <div className="space-y-2"><div className="h-3 bg-[var(--card-2)] rounded w-1/2"></div><div className="h-4 bg-[var(--card-2)] rounded w-3/4"></div></div>
          <div className="space-y-2"><div className="h-3 bg-[var(--card-2)] rounded w-1/2"></div><div className="h-8 bg-[var(--card-2)] rounded w-full"></div></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page min-h-screen">
      <div className="container-app py-8">
        {/* Header Section */}
        <div className="mb-8 animate-fade-in">
          <button
            onClick={() => navigate('/user/home')}
            className="flex items-center gap-2 text-muted hover:text-white mb-4 transition-colors text-sm font-medium"
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </button>
          <h1 className="text-3xl font-heading font-bold mb-2">My Consultations</h1>
          <p className="text-muted text-sm md:text-base">Manage and track your appointment history and upcoming sessions</p>
        </div>

        {/* Filter Tabs */}
        <div className="mb-8 flex flex-wrap gap-2 animate-fade-in" style={{ animationDelay: '100ms' }}>
          {['all', 'PENDING_CONFIRMATION', 'CONFIRMED', 'COMPLETED', 'CANCELLED_BY_CUSTOMER'].map((status) => (
            <button
              key={status}
              onClick={() => {
                setFilter(status);
                setPage(1);
              }}
              className={`filter-chip capitalize ${filter === status ? 'active' : ''}`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-state animate-fade-up card">
            <div className="empty-state-icon">
              <CalendarDays size={32} />
            </div>
            <h3>No consultations yet</h3>
            <p>
              You don't have any {filter !== 'all' ? filter : ''} consultations. Connect with a professional to get started.
            </p>
            <button
              onClick={() => navigate('/user/professionals')}
              className="btn-primary mt-4"
            >
              Browse Professionals
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking, idx) => (
              <div 
                key={booking._id} 
                className="card-interactive p-5 animate-fade-up"
                style={{ animationDelay: `${idx * 50}ms` }}
                onClick={() => handleViewDetails(booking)}
              >
                <div className="flex flex-col md:flex-row gap-5">
                  {/* Professional Info */}
                  <div className="flex items-start gap-4 md:w-1/3 border-b md:border-b-0 md:border-r border-dashed" style={{ borderColor: 'var(--border)' }}>
                    <div className="relative flex-shrink-0">
                      {booking.professional?.profileImage ? (
                        <img
                          src={booking.professional.profileImage}
                          alt={booking.professional.name}
                          className="w-14 h-14 rounded-full object-cover"
                          style={{ border: '1px solid var(--border)' }}
                        />
                      ) : (
                        <div className="avatar-lg">{booking.professional?.name?.[0] || 'U'}</div>
                      )}
                      <div 
                        className="absolute -bottom-1 -right-1 p-1 rounded-full flex items-center justify-center"
                        style={{ background: 'var(--card-2)', border: '1px solid var(--border)', color: 'var(--muted)' }}
                      >
                        {getServiceIcon(booking.serviceType)}
                      </div>
                    </div>
                    <div className="min-w-0 pr-4">
                      <h3 className="font-heading font-bold text-base truncate">{booking.professional?.name}</h3>
                      <p className="text-muted-2 text-xs font-medium uppercase tracking-wider mb-2 truncate">
                        {booking.professional?.profession || 'Professional'}
                      </p>
                      {getStatusBadge(booking.status)}
                    </div>
                  </div>

                  {/* Booking Details */}
                  <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                    <div>
                      <div className="text-muted-2 text-xs font-medium uppercase tracking-wider mb-1 flex items-center gap-1.5"><CalendarDays size={12}/> Date</div>
                      <p className="font-medium text-sm">{booking.scheduledDate ? formatDate(booking.scheduledDate) : 'TBD'}</p>
                    </div>
                    
                    <div>
                      <div className="text-muted-2 text-xs font-medium uppercase tracking-wider mb-1 flex items-center gap-1.5"><Clock size={12}/> Time</div>
                      <p className="font-medium text-sm">{booking.scheduledTime ? formatTime(booking.scheduledTime) : 'TBD'}</p>
                    </div>

                    <div>
                      <div className="text-muted-2 text-xs font-medium uppercase tracking-wider mb-1">Amount</div>
                      <p className="font-semibold text-sm">₹{booking.amount}</p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 w-full md:items-end justify-center">
                      {booking.status === 'CONFIRMED' && booking.paymentStatus === 'paid' && (
                        (() => {
                          const scheduled = new Date(booking.startTime);
                          const now = new Date();
                          const diffMins = (now - scheduled) / (1000 * 60);
                          const duration = booking.duration || 60;
                          const isTimeValid = true;

                          if (isTimeValid) {
                            return (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/user/video-consultation/${booking._id}`);
                                }}
                                className="btn-primary btn-sm w-full md:w-auto flex justify-center"
                              >
                                Join Now
                              </button>
                            );
                          } else if (diffMins < -10) {
                            return (
                              <button disabled className="btn-primary btn-sm w-full md:w-auto flex justify-center opacity-50 cursor-not-allowed">
                                Starts at {booking.scheduledTime}
                              </button>
                            );
                          } else {
                            return (
                              <button disabled className="btn-ghost btn-sm w-full md:w-auto flex justify-center opacity-50 cursor-not-allowed">
                                Session Expired
                              </button>
                            );
                          }
                        })()
                      )}
                      
                      {booking.status === 'PENDING_CONFIRMATION' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCancelBooking(booking._id);
                          }}
                          className="btn-ghost btn-sm w-full md:w-auto"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex justify-center gap-2 animate-fade-in">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary btn-sm disabled:opacity-50"
            >
              Prev
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium flex items-center justify-center transition-colors ${
                    page === p
                      ? 'bg-gold text-[var(--bg)]'
                      : 'bg-transparent text-muted hover:bg-[var(--card-2)] border border-transparent hover:border-[var(--border)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-secondary btn-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* View Details Modal */}
      {showDetailsModal && selectedBooking && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading">Consultation Details</h2>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="btn-icon"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Professional Profile */}
              <div className="flex items-center gap-4 p-4 rounded-xl" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
                {selectedBooking.professional?.profileImage ? (
                  <img
                    src={selectedBooking.professional.profileImage}
                    alt={selectedBooking.professional.name}
                    className="w-16 h-16 rounded-full object-cover"
                    style={{ border: '1px solid var(--border)' }}
                  />
                ) : (
                  <div className="avatar-xl">{selectedBooking.professional?.name?.[0] || 'U'}</div>
                )}
                <div>
                  <h3 className="text-lg font-heading font-bold">{selectedBooking.professional?.name}</h3>
                  <p className="text-muted-2 text-xs font-semibold uppercase tracking-wider mb-1">{selectedBooking.professional?.profession}</p>
                  <p className="text-sm text-muted">{selectedBooking.professional?.specialization}</p>
                </div>
              </div>

              {/* Grid Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                  <div className="text-xs text-muted-2 mb-1 font-semibold uppercase tracking-wider">Booking ID</div>
                  <p className="font-mono text-xs truncate" style={{ color: 'var(--text-2)' }}>{selectedBooking._id}</p>
                </div>

                <div className="p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                  <div className="text-xs text-muted-2 mb-1 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    Service Type
                  </div>
                  <p className="font-medium flex items-center gap-1.5">
                    {getServiceIcon(selectedBooking.serviceType)}
                    {formatServiceType(selectedBooking.serviceType)}
                  </p>
                </div>

                {selectedBooking.scheduledDate && (
                  <div className="p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                    <div className="text-xs text-muted-2 mb-1 font-semibold uppercase tracking-wider flex items-center gap-1.5"><CalendarDays size={12}/> Date</div>
                    <p className="font-medium">{formatDate(selectedBooking.scheduledDate)}</p>
                  </div>
                )}

                {selectedBooking.scheduledTime && (
                  <div className="p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                    <div className="text-xs text-muted-2 mb-1 font-semibold uppercase tracking-wider flex items-center gap-1.5"><Clock size={12}/> Time</div>
                    <p className="font-medium">{formatTime(selectedBooking.scheduledTime)}</p>
                  </div>
                )}

                <div className="p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                  <div className="text-xs text-muted-2 mb-2 font-semibold uppercase tracking-wider">Status</div>
                  <div>{getStatusBadge(selectedBooking.status)}</div>
                </div>

                <div className="p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                  <div className="text-xs text-muted-2 mb-2 font-semibold uppercase tracking-wider">Payment</div>
                  <span className={`badge ${
                    selectedBooking.paymentStatus === 'paid' ? 'badge-success' :
                    selectedBooking.paymentStatus === 'PENDING_CONFIRMATION' ? 'badge-warning' :
                    'badge-danger'
                  }`}>
                    {selectedBooking.paymentStatus}
                  </span>
                </div>

                <div className="p-3 rounded-xl col-span-2 flex items-center justify-between" style={{ background: 'var(--card-2)' }}>
                  <div>
                    <div className="text-xs text-muted-2 mb-1 font-semibold uppercase tracking-wider">Amount</div>
                    <p className="font-bold text-lg">₹{selectedBooking.amount}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-2 mb-1 font-semibold uppercase tracking-wider">Duration</div>
                    <p className="font-medium">{selectedBooking.duration} mins</p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedBooking.notes && (
                <div>
                  <div className="text-xs text-muted-2 mb-2 font-semibold uppercase tracking-wider">Client Notes</div>
                  <p className="text-sm leading-relaxed p-3 rounded-xl" style={{ background: 'var(--card-2)' }}>
                    {selectedBooking.notes}
                  </p>
                </div>
              )}

              {/* Contact Info */}
              {selectedBooking.status === 'CONFIRMED' && (
                <div className="p-4 rounded-xl border border-dashed" style={{ borderColor: 'var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                  <h4 className="text-xs font-semibold text-muted-2 mb-3 uppercase tracking-wider">Professional Contact</h4>
                  <div className="space-y-2 text-sm">
                    {selectedBooking.professional?.email && (
                      <div className="flex gap-2">
                        <span className="text-muted w-16">Email:</span> 
                        <span>{selectedBooking.professional.email}</span>
                      </div>
                    )}
                    {selectedBooking.professional?.phone && (
                      <div className="flex gap-2">
                        <span className="text-muted w-16">Phone:</span> 
                        <span>{selectedBooking.professional.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t mt-6" style={{ borderColor: 'var(--border)' }}>
                {selectedBooking.status === 'PENDING_CONFIRMATION' ? (
                  <>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="btn-secondary flex-1"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => {
                        handleCancelBooking(selectedBooking._id);
                        setShowDetailsModal(false);
                      }}
                      className="btn-danger flex-1"
                    >
                      Cancel Booking
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="btn-primary w-full"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
              <XCircle size={24} />
            </div>
            <h3 className="text-xl font-heading font-bold mb-2">Cancel Consultation</h3>
            <p className="text-muted text-sm mb-6">Are you sure you want to cancel this consultation? This action cannot be undone.</p>
            
            <div className="mb-6">
              <label className="input-label">Reason (Optional)</label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="input-field w-full resize-none h-24"
                placeholder="Tell us why you're cancelling..."
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setCancelReason('');
                  setCancellingBooking(null);
                }}
                className="btn-secondary flex-1"
              >
                Keep Booking
              </button>
              <button
                onClick={confirmCancelBooking}
                className="btn-danger flex-1"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;












