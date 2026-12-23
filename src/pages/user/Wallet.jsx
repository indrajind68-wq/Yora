import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  WalletCards, Plus, History, ArrowLeft,
  IndianRupee, CheckCircle2, Loader2,
  ArrowUpRight, ArrowDownLeft, XCircle, Clock,
  Building2, Smartphone, ArrowLeftRight, Star
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const TYPE_CONFIG = {
  recharge:       { label: 'Wallet Recharge',       Icon: ArrowDownLeft,  sign: '+', color: 'var(--success)' },
  booking:        { label: 'Consultation Payment',  Icon: ArrowUpRight,   sign: '-', color: 'var(--danger)'   },
  earning:        { label: 'Booking Earning',       Icon: ArrowDownLeft,  sign: '+', color: 'var(--success)' },
  withdrawal:     { label: 'Withdrawal',            Icon: ArrowUpRight,   sign: '-', color: 'var(--warning)' },
  refund:         { label: 'Refund',                Icon: ArrowDownLeft,  sign: '+', color: 'var(--success)'  },
  commission:     { label: 'Commission',            Icon: ArrowLeftRight, sign: '',  color: 'var(--muted)' },
  mobile_recharge:{ label: 'Mobile Recharge',       Icon: Smartphone,     sign: '-', color: 'var(--danger)'},
};

const STATUS_CONFIG = {
  success:   { label: 'Success',    badgeClass: 'badge-success', Icon: CheckCircle2 },
  failed:    { label: 'Failed',     badgeClass: 'badge-danger',  Icon: XCircle },
  pending:   { label: 'Pending',    badgeClass: 'badge-warning', Icon: Clock },
  processing:{ label: 'Processing', badgeClass: 'badge-warning', Icon: Loader2 },
  refunded:  { label: 'Refunded',   badgeClass: 'badge-success', Icon: CheckCircle2 },
};

const TransactionCard = ({ tx }) => {
  const typeConfig = TYPE_CONFIG[tx.type] || { label: tx.type, Icon: ArrowLeftRight, sign: '', color: 'var(--muted)' };
  const statusConfig = STATUS_CONFIG[tx.status] || { label: tx.status, badgeClass: 'badge-muted', Icon: Clock };
  
  const TypeIcon = typeConfig.Icon;
  const StatusIcon = statusConfig.Icon;
  
  const utr = tx.utr || tx.paymentGatewayResponse?.paymentId || null;

  // Context labels
  const professionalName = tx.professional?.name || null;
  const userName         = tx.user?.name || null;
  const bookingService   = tx.booking?.serviceType || null;
  const bookingDate      = tx.booking?.scheduledDate
    ? new Date(tx.booking.scheduledDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    : null;

  return (
    <div className="p-4 rounded-xl border transition-all hover:bg-black/20 card-glass" style={{ borderColor: 'var(--border)' }}>
      <div className="flex items-start justify-between gap-4">
        {/* Left: icon + details */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--bg-2)', border: '1px solid var(--border)' }}>
            <TypeIcon className="w-5 h-5" style={{ color: 'var(--muted)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-heading font-semibold text-sm" style={{ color: 'var(--text)' }}>{typeConfig.label}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-2)' }}>
              {new Date(tx.createdAt).toLocaleString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
              })}
            </p>

            {/* Booking payment: show professional name + service */}
            {tx.type === 'booking' && professionalName && (
              <p className="text-xs mt-1 font-medium" style={{ color: 'var(--text)' }}>
                To: {professionalName}
                {bookingService && <span style={{ color: 'var(--muted)' }}> · {bookingService}{bookingDate ? ` · ${bookingDate}` : ''}</span>}
              </p>
            )}

            {/* Earning: show client name + service */}
            {tx.type === 'earning' && userName && (
              <p className="text-xs mt-1 font-medium" style={{ color: 'var(--text)' }}>
                From: {userName}
                {bookingService && <span style={{ color: 'var(--muted)' }}> · {bookingService}{bookingDate ? ` · ${bookingDate}` : ''}</span>}
              </p>
            )}

            {/* Earning: show commission deducted */}
            {tx.type === 'earning' && tx.commissionAmount > 0 && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                After 20% platform fee (₹{tx.commissionAmount} deducted)
              </p>
            )}

            {/* Refund: show booking ref */}
            {tx.type === 'refund' && tx.booking && (
              <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                Refund for Booking #{String(tx.booking._id || tx.booking).slice(-8)}
              </p>
            )}

            {/* UTR */}
            {utr && tx.type === 'recharge' && (
              <p className="text-xs mt-1 font-mono flex items-center gap-1.5 p-1.5 rounded w-fit" style={{ backgroundColor: 'var(--bg-2)', color: 'var(--muted)' }}>
                <Building2 className="w-3 h-3" />
                UTR: <span className="select-all" style={{ color: 'var(--text)' }}>{utr}</span>
              </p>
            )}

            {/* Balance after */}
            {tx.status === 'success' && tx.balanceAfter != null && (
              <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                Balance after: <span className="font-semibold" style={{ color: 'var(--text)' }}>₹{Number(tx.balanceAfter).toFixed(2)}</span>
              </p>
            )}

            {/* Failure Reason */}
            {(tx.status === 'failed' || tx.status === 'pending') && (tx.failureReason || (tx.auditLogs && tx.auditLogs.length > 0)) && (
              <div className="mt-2 p-2 rounded text-xs" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <span className="font-bold">Info:</span> {tx.failureReason || tx.auditLogs[tx.auditLogs.length - 1].message}
              </div>
            )}
          </div>
        </div>

        {/* Right: amount + status */}
        <div className="text-right flex-shrink-0">
          <p className="font-bold text-base" style={{ color: typeConfig.color }}>
            {typeConfig.sign} ₹{Number(tx.amount).toFixed(2)}
          </p>
          <div className="mt-1.5 flex justify-end">
             <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${statusConfig.badgeClass}`}>
               <StatusIcon className={`w-3 h-3 ${statusConfig.badgeClass === 'badge-warning' && tx.status === 'processing' ? 'animate-spin' : ''}`} />
               {statusConfig.label}
             </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const Wallet = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [balance, setBalance] = useState(user?.wallet?.balance || 0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addAmount, setAddAmount] = useState('');
  const [addingMoneyLoading, setAddingMoneyLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState('All'); // All, Credit, Debit, Pending

  useEffect(() => {
    fetchBalance();
    fetchTransactions();
  }, [page, filter]);

  const fetchBalance = async () => {
    try {
      const res = await api.get('/auth/me');
      setBalance(res.data.user.wallet.balance);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page, limit: 10 });
      
      // Adapt new filter UI to API parameters
      if (filter === 'Pending') {
        params.append('status', 'pending');
      } else if (filter === 'Credit') {
        params.append('type', 'credit'); // Using type parameter assuming backend supports it
      } else if (filter === 'Debit') {
        params.append('type', 'debit');
      }

      const res = await api.get(`/payments/transactions?${params}`);
      setTransactions(res.data.transactions);
      setTotalTransactions(res.data.total);
      setTotalPages(res.data.pages || Math.ceil(res.data.total / 10));
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to load transaction history');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMoney = async () => {
    const amt = Number(addAmount);
    if (!amt || amt < 10) {
      toast.error('Minimum recharge amount is ₹10');
      return;
    }
    setAddingMoneyLoading(true);
    try {
      const response = await api.post('/wallet/create-order', { amount: amt });
      const { paymentUrl } = response.data;
      if (!paymentUrl) {
        toast.error('Payment URL not returned from server');
        return;
      }
      window.location.href = paymentUrl;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to initiate recharge');
    } finally {
      setAddingMoneyLoading(false);
    }
  };

  const presetAmounts = [100, 200, 500, 1000, 2000];
  const filterOptions = ['All', 'Credit', 'Debit', 'Pending'];

  return (
    <div className="page min-h-screen pb-12 animate-fade-in" style={{ backgroundColor: 'var(--bg)' }}>
      <div className="container-app mx-auto px-4 py-6 max-w-5xl">
        {/* Page Header */}
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate(-1)} className="btn-icon card-glass border" style={{ borderColor: 'var(--border)' }}>
            <ArrowLeft className="w-5 h-5" style={{ color: 'var(--muted)' }} />
          </button>
          <div>
            <h1 className="text-2xl font-heading font-bold" style={{ color: 'var(--text)' }}>Wallet</h1>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Manage your balance and transactions</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left Column: Balance & Add Money ── */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Wallet Balance Card */}
            <div className="wallet-card card-glass rounded-3xl p-8 relative overflow-hidden border" style={{ borderColor: 'var(--border)', background: 'radial-gradient(circle at top right, var(--bg-2), var(--bg))' }}>
              <div className="relative z-10">
                <p className="text-sm font-semibold tracking-wider uppercase mb-2" style={{ color: 'var(--muted)' }}>Available Balance</p>
                <h2 className="text-4xl font-heading font-bold flex items-center gap-1 mb-8" style={{ color: 'var(--text)' }}>
                  <IndianRupee className="w-8 h-8" /> {Number(balance).toFixed(2)}
                </h2>
                
                <div className="flex gap-3">
                  <button 
                    onClick={() => document.getElementById('add-money-section').scrollIntoView({ behavior: 'smooth' })}
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Add Money
                  </button>
                  <button 
                    onClick={() => document.getElementById('transaction-history-section').scrollIntoView({ behavior: 'smooth' })}
                    className="btn-secondary flex-1 flex items-center justify-center gap-2"
                  >
                    <History className="w-4 h-4" /> History
                  </button>
                </div>
              </div>
            </div>

            {/* Add Money Section */}
            <div id="add-money-section" className="card-glass rounded-2xl p-6 border" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-heading font-bold mb-5 text-lg" style={{ color: 'var(--text)' }}>Add Money</h3>
              
              <div className="space-y-5">
                {/* Preset Chips */}
                <div className="flex flex-wrap gap-2">
                  {presetAmounts.map(amt => (
                    <button
                      key={amt}
                      onClick={() => setAddAmount(amt.toString())}
                      className={`filter-chip ${addAmount === amt.toString() ? 'active' : ''}`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                {/* Custom Amount Input */}
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--muted)' }} />
                  <input
                    type="number"
                    placeholder="Enter amount (min ₹10)"
                    className="w-full bg-transparent border rounded-lg py-3 pl-10 pr-4 text-sm font-semibold focus:outline-none transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                    value={addAmount}
                    onChange={(e) => setAddAmount(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddMoney()}
                  />
                </div>

                {/* Action Button */}
                <button
                  onClick={handleAddMoney}
                  disabled={addingMoneyLoading || !addAmount || Number(addAmount) < 10}
                  className="btn-primary w-full py-3 flex items-center justify-center gap-2"
                >
                  {addingMoneyLoading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Proceed to Pay'}
                </button>

                <p className="text-xs text-center flex items-center justify-center gap-1.5" style={{ color: 'var(--muted)' }}>
                  Powered by secure payment gateway
                </p>
              </div>
            </div>
            
            {/* Why use Wallet */}
            <div className="card-glass rounded-2xl p-6 border" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-heading font-bold mb-4 flex items-center gap-3 text-base" style={{ color: 'var(--text)' }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--bg-2)', border: '1px solid var(--border)' }}>
                  <Star className="w-4 h-4" style={{ color: 'var(--gold)' }} />
                </div>
                Why use Wallet?
              </h3>
              <ul className="space-y-3 text-sm" style={{ color: 'var(--muted-2)' }}>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--success)' }} />
                  <span>Instant payments for hassle-free consultations</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--success)' }} />
                  <span>No need to enter card details every time</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--success)' }} />
                  <span>Automatic per-minute billing support for experts</span>
                </li>
              </ul>
            </div>
          </div>

          {/* ── Right Column: Transaction History ── */}
          <div id="transaction-history-section" className="lg:col-span-2">
            <div className="card-glass rounded-2xl p-5 md:p-6 border h-full flex flex-col" style={{ borderColor: 'var(--border)' }}>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <h2 className="text-lg font-heading font-bold flex items-center gap-2" style={{ color: 'var(--text)' }}>
                  Transactions
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-2)', color: 'var(--muted)', border: '1px solid var(--border)' }}>
                    {totalTransactions}
                  </span>
                </h2>

                {/* Filter Chips */}
                <div className="flex gap-2 flex-wrap">
                  {filterOptions.map(f => (
                    <button
                      key={f}
                      onClick={() => { setFilter(f); setPage(1); }}
                      className={`filter-chip ${filter === f ? 'active' : ''}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  <Loader2 className="animate-spin w-10 h-10 mb-4" style={{ color: 'var(--gold)' }} />
                  <p className="font-medium" style={{ color: 'var(--muted)' }}>Loading transactions...</p>
                </div>
              ) : transactions.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: 'var(--bg-2)', border: '1px dashed var(--border)' }}>
                    <WalletCards className="w-8 h-8" style={{ color: 'var(--muted)' }} />
                  </div>
                  <p className="text-lg font-heading font-medium mb-2" style={{ color: 'var(--text)' }}>
                    No transactions yet
                  </p>
                  <p className="text-sm max-w-sm mb-6" style={{ color: 'var(--muted)' }}>
                    {filter !== 'All' 
                      ? `You don't have any ${filter.toLowerCase()} transactions at the moment.` 
                      : 'Your transaction history will appear here once you add money or make a payment.'}
                  </p>
                  {filter === 'All' && (
                    <button
                      onClick={() => document.getElementById('add-money-section').scrollIntoView({ behavior: 'smooth' })}
                      className="btn-outline text-sm"
                    >
                      Add money to get started
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((tx) => (
                    <TransactionCard key={tx._id} tx={tx} />
                  ))}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-6 mt-8 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
                      <button
                        disabled={page === 1}
                        onClick={() => setPage(p => p - 1)}
                        className="btn-outline btn-sm disabled:opacity-50"
                      >
                        ← Previous
                      </button>
                      <span className="text-sm font-bold" style={{ color: 'var(--muted)' }}>
                        Page {page} of {totalPages}
                      </span>
                      <button
                        disabled={page >= totalPages}
                        onClick={() => setPage(p => p + 1)}
                        className="btn-outline btn-sm disabled:opacity-50"
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Wallet;












