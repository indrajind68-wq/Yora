import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, ArrowLeft, Clock } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const BookingCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing');
  const [bookingDetails, setBookingDetails] = useState(null);
  const [pollCount, setPollCount] = useState(0);
  const maxPolls = 30; // 30 polls = 2.5 minutes max

  const bookingId = searchParams.get('bookingId');
  const orderId = searchParams.get('orderId');

  useEffect(() => {
    if (!bookingId || !orderId) {
      toast.error('Invalid booking session');
      navigate('/user/bookings');
      return;
    }

    checkBookingStatus(0);
  }, [bookingId, orderId]);

  const checkBookingStatus = async (nextPollCount = 0) => {
    try {
      setPollCount(nextPollCount);

      if (nextPollCount === 0) {
        try {
          await api.post(`/bookings/${bookingId}/verify-payment`, {});
        } catch (verifyError) {
          console.log('Payment verification error:', verifyError.response?.data?.message || verifyError.message);
        }
      }

      const response = await api.get(`/bookings/${bookingId}/status`);
      const booking = response.data.booking;
      
      setBookingDetails(booking);

      if (booking.paymentStatus === 'paid' && (booking.status === 'confirmed' || booking.status === 'completed')) {
        setStatus('success');
      } else if (booking.paymentStatus === 'failed' || booking.status === 'cancelled') {
        setStatus('failed');
      } else if (booking.paymentStatus === 'pending' || booking.status === 'pending') {
        if (nextPollCount < maxPolls) {
          setTimeout(() => checkBookingStatus(nextPollCount + 1), 3000);
        } else {
          setStatus('timeout');
        }
      } else if (nextPollCount < maxPolls) {
        setTimeout(() => checkBookingStatus(nextPollCount + 1), 3000);
      } else {
        setStatus('timeout');
      }
    } catch (error) {
      console.error('Status check error:', error);
      if (nextPollCount >= 5) {
        setStatus('error');
      } else if (nextPollCount < maxPolls) {
        setTimeout(() => checkBookingStatus(nextPollCount + 1), 3000);
      } else {
        setStatus('error');
      }
    }
  };

  const handleNavigate = (path) => {
    navigate(path);
  };

  const progressPct = Math.min(100, Math.round((pollCount / maxPolls) * 100));

  return (
    <div className="page min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full text-center space-y-6 p-8 animate-fade-in relative overflow-hidden">
        
        {/* ── PROCESSING ── */}
        {status === 'processing' && (
          <div className="relative z-10 flex flex-col items-center animate-fade-up">
            <div className="relative mb-6 text-gold">
              <Loader2 size={64} className="animate-spin" />
            </div>
            <h2 className="text-2xl font-heading font-bold mb-2">Processing Booking...</h2>
            <p className="text-muted text-sm mb-2">
              Please wait while we confirm your payment...
            </p>
            {bookingDetails?.status === 'pending' && (
              <p className="text-xs text-warning mb-6 py-1 px-3 rounded-full border border-warning/20 bg-[var(--warning-bg)]">
                Awaiting payment confirmation
              </p>
            )}
            
            <div className="w-full bg-[var(--card-2)] rounded-full h-1.5 mb-6 overflow-hidden">
              <div 
                className="bg-gold h-1.5 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${progressPct}%` }}
              ></div>
            </div>
            
            <p className="text-xs text-muted-2">
              Attempt {pollCount} of {maxPolls}
            </p>
          </div>
        )}

        {/* ── SUCCESS ── */}
        {status === 'success' && (
          <div className="relative z-10 animate-fade-up">
            <div className="w-20 h-20 mx-auto bg-[var(--success-bg)] rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 size={40} className="text-success" />
            </div>
            <h2 className="text-2xl font-heading font-bold mb-2">Booking Confirmed!</h2>
            <p className="text-muted text-sm mb-6">
              Your consultation has been successfully booked and payment is confirmed.
            </p>

            <div className="bg-[var(--card-2)] rounded-xl p-4 mb-6 text-left border border-[var(--border)]">
              <h4 className="text-sm font-semibold text-muted-2 uppercase tracking-wider mb-3">Booking Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between pb-2 border-b border-dashed border-[var(--border)]">
                  <span className="text-muted">Booking ID</span>
                  <span className="font-mono">{bookingId.substring(0, 8)}...</span>
                </div>
                <div className="flex justify-between pb-2 border-b border-dashed border-[var(--border)]">
                  <span className="text-muted">Amount Paid</span>
                  <span className="font-bold text-gold">₹{bookingDetails?.amount}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-muted">Status</span>
                  <span className="badge-success px-2 py-0.5 rounded text-xs font-semibold">Confirmed</span>
                </div>
              </div>
            </div>

            <button 
              onClick={() => handleNavigate('/user/bookings')}
              className="btn-primary w-full"
            >
              View My Bookings
            </button>
          </div>
        )}

        {/* ── FAILED ── */}
        {status === 'failed' && (
          <div className="relative z-10 animate-fade-up">
            <div className="w-20 h-20 mx-auto bg-[var(--danger-bg)] rounded-full flex items-center justify-center mb-6">
              <XCircle size={40} className="text-danger" />
            </div>
            <h2 className="text-2xl font-heading font-bold mb-2">Payment Failed</h2>
            <p className="text-muted text-sm mb-6">
              We couldn't process your payment. Any deducted amount will be refunded within 5-7 business days.
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => handleNavigate(`/user/book/${bookingDetails?.professional}`)}
                className="btn-primary w-full"
              >
                Try Booking Again
              </button>
              <button 
                onClick={() => handleNavigate('/user/home')}
                className="btn-secondary w-full"
              >
                Return to Home
              </button>
            </div>
          </div>
        )}

        {/* ── TIMEOUT ── */}
        {status === 'timeout' && (
          <div className="relative z-10 animate-fade-up">
            <div className="w-20 h-20 mx-auto bg-[var(--warning-bg)] rounded-full flex items-center justify-center mb-6">
              <Clock size={40} className="text-warning" />
            </div>
            <h2 className="text-2xl font-heading font-bold mb-2">Payment Pending</h2>
            <p className="text-muted text-sm mb-6">
              We haven't received confirmation from your bank yet. Please check your bookings later. If money was deducted but booking fails, it will be refunded automatically.
            </p>
            <button 
              onClick={() => handleNavigate('/user/bookings')}
              className="btn-primary w-full"
            >
              Check My Bookings
            </button>
          </div>
        )}

        {/* ── ERROR ── */}
        {status === 'error' && (
          <div className="relative z-10 animate-fade-up">
            <div className="w-20 h-20 mx-auto bg-[var(--danger-bg)] rounded-full flex items-center justify-center mb-6">
              <XCircle size={40} className="text-danger" />
            </div>
            <h2 className="text-2xl font-heading font-bold mb-2">System Error</h2>
            <p className="text-muted text-sm mb-6">
              There was a problem verifying your payment status.
            </p>
            <button 
              onClick={() => handleNavigate('/user/bookings')}
              className="btn-primary w-full"
            >
              Go to Bookings
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingCallback;












