import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, TrendingUp, Loader2 } from 'lucide-react';
import api from '../../utils/api';
import BrandLogo from '../../components/BrandLogo';

const ProfessionalEarnings = () => {
  const [earnings, setEarnings] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadEarnings = async () => {
      try {
        const [overviewRes, txRes] = await Promise.all([
          api.get('/professionals/earnings/overview'),
          api.get('/professionals/earnings/transactions'),
        ]);
        if (active) {
          setEarnings(overviewRes?.data?.earnings || overviewRes?.data || null);
          setTransactions(
            Array.isArray(txRes?.data?.transactions) ? txRes.data.transactions : [],
          );
        }
      } catch {
        // Keep page resilient when backend API is offline
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEarnings();
    return () => {
      active = false;
    };
  }, []);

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
          Earnings Overview
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Earned', value: earnings?.total ?? 0 },
            { label: 'Available Balance', value: earnings?.available ?? 0 },
            { label: 'Pending Clearance', value: earnings?.pending ?? 0 },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl p-5"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            >
              <p className="text-xs mb-1" style={{ color: 'var(--muted)' }}>
                {item.label}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--gold-hi)' }}>
                {loading ? (
                  <Loader2 size={20} className="animate-spin inline" />
                ) : (
                  `₹${Number(item.value).toLocaleString('en-IN')}`
                )}
              </p>
            </div>
          ))}
        </div>

        <div
          className="rounded-2xl p-6"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} style={{ color: 'var(--gold)' }} />
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
              Recent Transactions
            </h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={24} className="animate-spin" style={{ color: 'var(--gold)' }} />
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              No earning transactions recorded yet.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {transactions.map((tx) => (
                <div key={tx._id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p style={{ color: 'var(--text)' }}>{tx.description || tx.type}</p>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('en-IN') : ''}
                    </p>
                  </div>
                  <span className="font-semibold" style={{ color: 'var(--success)' }}>
                    +₹{Number(tx.amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ProfessionalEarnings;
