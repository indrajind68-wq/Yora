import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Clock, Wallet, RefreshCw, Home } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const MAX_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 3000;

const WalletCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { verifyToken } = useAuth();

  const [status, setStatus] = useState('checking'); // checking | success | failed | timeout
  const [attempt, setAttempt] = useState(0);
  const [paymentInfo, setPaymentInfo] = useState({ amount: null, utr: null, balance: null });
  const [failReason, setFailReason] = useState('');

  const timeoutRef = useRef(null);
  const mountedRef = useRef(true);

  const orderId = searchParams.get('order_id');

  useEffect(() => {
    mountedRef.current = true;

    if (!orderId) {
      toast.error('Invalid payment link — no order ID found');
      navigate('/user/wallet');
      return;
    }

    verifyRecharge(0);

    return () => {
      mountedRef.current = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [orderId]);

  const verifyRecharge = async (currentAttempt) => {
    if (!mountedRef.current) return;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setAttempt(currentAttempt);

    try {
      const response = await api.post('/wallet/verify', { orderId });
      const data = response.data;

      if (!mountedRef.current) return;

      if (data.success === true) {
        setPaymentInfo({
          amount: data.amount,
          utr: data.utr || null,
          balance: data.balance,
        });
        setStatus('success');
        toast.success('Wallet recharged successfully!');
        await verifyToken();
        return;
      }

      if (data.status === 'failed') {
        setFailReason(data.message || 'Payment was declined by gateway');
        setStatus('failed');
        return;
      }
      
      if (data.status === 'pending' && data.message) {
        setFailReason(data.message);
      }

      if (currentAttempt < MAX_ATTEMPTS - 1) {
        timeoutRef.current = setTimeout(() => verifyRecharge(currentAttempt + 1), POLL_INTERVAL_MS);
      } else {
        setStatus('timeout');
      }

    } catch (error) {
      if (!mountedRef.current) return;

      const resData = error.response?.data || {};
      const resStatus = (resData.status || '').toString().toLowerCase();

      if (resStatus === 'failed') {
        setFailReason(resData.message || 'Payment was declined by gateway');
        setStatus('failed');
        return;
      }

      if (currentAttempt < MAX_ATTEMPTS - 1) {
        timeoutRef.current = setTimeout(() => verifyRecharge(currentAttempt + 1), POLL_INTERVAL_MS);
      } else {
        setStatus('timeout');
      }
    }
  };

  const progressPct = Math.min(100, Math.round((attempt / MAX_ATTEMPTS) * 100));

  return (
    <div className="page min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-8 text-center animate-scale-in">
        
        {/* CHECKING STATE */}
        {status === 'checking' && (
          <div className="flex flex-col items-center">
            <div className="relative mb-6 text-gold">
              <Loader2 size={64} className="animate-spin" />
            </div>
            <h2 className="text-2xl font-heading font-bold mb-2">Verifying Payment</h2>
            <p className="text-muted text-sm mb-6">
              Please wait while we confirm your recharge with the bank. Do not close this window.
            </p>
            
            {failReason && (
              <p className="text-xs text-warning mb-6 py-1 px-3 rounded-full border border-warning/20 bg-[var(--warning-bg)]">
                {failReason}
              </p>
            )}

            <div className="w-full bg-[var(--card-2)] rounded-full h-1.5 mb-2 overflow-hidden">
              <div 
                className="bg-gold h-1.5 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${progressPct}%` }}
              ></div>
            </div>
            <p className="text-xs text-muted-2">
              Attempt {attempt} of {MAX_ATTEMPTS}
            </p>
          </div>
        )}

        {/* SUCCESS STATE */}
        {status === 'success' && (
          <div className="flex flex-col items-center animate-fade-up">
            <div className="w-20 h-20 bg-[var(--success-bg)] rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 size={40} className="text-success" />
            </div>
            
            <h2 className="text-2xl font-heading font-bold mb-2">Recharge Successful!</h2>
            <p className="text-muted text-sm mb-6">
              Your wallet has been credited successfully.
            </p>

            <div className="w-full bg-[var(--card-2)] border border-[var(--border)] rounded-xl p-5 mb-8">
              <div className="text-center mb-4">
                <span className="text-xs text-muted-2 font-semibold uppercase tracking-wider block mb-1">Amount Added</span>
                <span className="text-3xl font-bold text-success">₹{paymentInfo.amount}</span>
              </div>
              
              <div className="space-y-3 pt-4 border-t border-dashed border-[var(--border)] text-sm text-left">
                {paymentInfo.utr && (
                  <div className="flex justify-between">
                    <span className="text-muted">Transaction ID</span>
                    <span className="font-mono text-muted-2">{paymentInfo.utr}</span>
                  </div>
                )}
                {paymentInfo.balance !== null && (
                  <div className="flex justify-between">
                    <span className="text-muted">New Balance</span>
                    <span className="font-bold text-white">₹{paymentInfo.balance}</span>
                  </div>
                )}
              </div>
            </div>

            <button 
              onClick={() => navigate('/user/wallet')}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Wallet size={18} /> Go to Wallet
            </button>
          </div>
        )}

        {/* FAILED STATE */}
        {status === 'failed' && (
          <div className="flex flex-col items-center animate-fade-up">
            <div className="w-20 h-20 bg-[var(--danger-bg)] rounded-full flex items-center justify-center mb-6">
              <XCircle size={40} className="text-danger" />
            </div>
            
            <h2 className="text-2xl font-heading font-bold mb-2">Payment Failed</h2>
            <p className="text-muted text-sm mb-6">
              We couldn't process your recharge. Any deducted amount will be refunded within 5-7 business days.
            </p>

            {failReason && (
              <div className="w-full bg-[var(--card-2)] border border-[var(--border)] rounded-xl p-4 mb-8">
                <p className="text-sm text-danger">{failReason}</p>
              </div>
            )}

            <div className="flex flex-col gap-3 w-full">
              <button 
                onClick={() => navigate('/user/wallet')}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} /> Try Again
              </button>
              <button 
                onClick={() => navigate('/user/home')}
                className="btn-secondary w-full flex items-center justify-center gap-2"
              >
                <Home size={18} /> Return Home
              </button>
            </div>
          </div>
        )}

        {/* TIMEOUT STATE */}
        {status === 'timeout' && (
          <div className="flex flex-col items-center animate-fade-up">
            <div className="w-20 h-20 bg-[var(--warning-bg)] rounded-full flex items-center justify-center mb-6">
              <Clock size={40} className="text-warning" />
            </div>
            
            <h2 className="text-2xl font-heading font-bold mb-2">Status Pending</h2>
            <p className="text-muted text-sm mb-8">
              We haven't received confirmation from the bank yet. Your wallet will be automatically updated once we receive the status.
            </p>

            <button 
              onClick={() => navigate('/user/wallet')}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Wallet size={18} /> Check Wallet Later
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default WalletCallback;












