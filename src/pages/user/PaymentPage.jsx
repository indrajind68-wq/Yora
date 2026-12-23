import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  Loader2,
  QrCode,
  ExternalLink,
  IndianRupee,
  Phone,
  User,
  CheckCircle,
  Clock,
} from 'lucide-react';

const PaymentPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [amount, setAmount] = useState('100');
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [paymentData, setPaymentData] = useState(location.state?.paymentData || null);
  const [callbackUrl] = useState(location.state?.callbackUrl || '/user/success');
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    if (!paymentData) return;
    const interval = setInterval(async () => {
      try {
        setIsChecking(true);
        const response = await api.post('/payments/verify-status', { orderId: paymentData.orderId });
        if (response.data?.success && response.data?.status === 'success') {
          clearInterval(interval);
          navigate(callbackUrl);
        }
      } catch (error) {
        console.error('Polling error:', error);
      } finally {
        setIsChecking(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [paymentData, navigate]);

  const handlePayNow = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/payments/initiate', {
        amount: Number(amount),
        mobile,
        name,
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Payment initiation failed');
      }

      setPaymentData(response.data);
      toast.success('Payment initiated. Scan the QR code or use the link below.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: 'var(--bg)' }}
    >
      <div
        className="card w-full animate-fade-up"
        style={{ maxWidth: 520 }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <div
            className="flex items-center justify-center rounded-xl"
            style={{
              background: 'rgba(212,175,55,0.10)',
              width: 44,
              height: 44,
            }}
          >
            <IndianRupee size={20} style={{ color: 'var(--gold)' }} />
          </div>
          <div>
            <h1
              className="text-2xl font-heading font-bold"
              style={{ color: 'var(--text)' }}
            >
              Dhankubera Payment
            </h1>
            <p className="text-muted text-xs">
              Scan the QR code with any UPI app or use the fallback link.
            </p>
          </div>
        </div>

        <div className="divider my-5" />

        {!paymentData ? (
          /* ── Payment initiation form ── */
          <form onSubmit={handlePayNow} className="space-y-4">
            {/* Amount */}
            <div>
              <label className="input-label">Amount (₹)</label>
              <div className="input-group">
                <span className="input-icon">
                  <IndianRupee size={16} style={{ color: 'var(--muted-2)' }} />
                </span>
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  type="number"
                  placeholder="Enter amount"
                  className="input-field"
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>
            </div>

            {/* Mobile */}
            <div>
              <label className="input-label">Mobile Number</label>
              <div className="input-group">
                <span className="input-icon">
                  <Phone size={16} style={{ color: 'var(--muted-2)' }} />
                </span>
                <input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  type="tel"
                  placeholder="10-digit mobile number"
                  className="input-field"
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="input-label">Full Name</label>
              <div className="input-group">
                <span className="input-icon">
                  <User size={16} style={{ color: 'var(--muted-2)' }} />
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  type="text"
                  placeholder="As on UPI account"
                  className="input-field"
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
              style={{ marginTop: '0.5rem' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Processing…
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <IndianRupee size={16} />
                  Pay Now
                </span>
              )}
            </button>
          </form>
        ) : (
          /* ── Payment pending / QR view ── */
          <div className="space-y-5">
            {/* Success banner */}
            <div
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm"
              style={{
                background: 'rgba(34,197,94,0.10)',
                border: '1px solid rgba(34,197,94,0.25)',
                color: 'var(--success)',
              }}
            >
              <CheckCircle size={18} style={{ flexShrink: 0 }} />
              <span>
                Payment initiated successfully. Please complete the payment in
                your UPI app.
              </span>
            </div>

            {/* QR Code */}
            {paymentData.qr_code && (
              <div
                className="flex flex-col items-center rounded-xl p-6"
                style={{
                  background: 'var(--card-2)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <QrCode size={16} style={{ color: 'var(--muted)' }} />
                  <span
                    className="text-xs font-medium"
                    style={{ color: 'var(--muted)' }}
                  >
                    Scan with any UPI app
                  </span>
                </div>
                <img
                  src={paymentData.qr_code}
                  alt="UPI QR Code"
                  className="rounded-lg object-contain"
                  style={{
                    width: 224,
                    height: 224,
                    background: '#fff',
                    padding: 8,
                  }}
                />
              </div>
            )}

            {/* Fallback link */}
            {(paymentData.url || paymentData.short_link) && (
              <a
                href={paymentData.url || paymentData.short_link}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary w-full flex items-center justify-center gap-2"
              >
                <ExternalLink size={16} />
                Can't scan? Open payment link
              </a>
            )}

            {/* Polling status */}
            <div
              className="flex items-center gap-2 text-xs rounded-lg px-3 py-2"
              style={{
                background: 'var(--card-2)',
                color: 'var(--muted)',
              }}
            >
              {isChecking ? (
                <>
                  <Loader2 size={13} className="animate-spin" style={{ color: 'var(--gold)' }} />
                  <span>Checking payment status…</span>
                </>
              ) : (
                <>
                  <Clock size={13} />
                  <span>We'll redirect you automatically once payment is confirmed.</span>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentPage;












