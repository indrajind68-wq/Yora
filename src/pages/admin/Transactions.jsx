import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Filter, Loader2, CheckCircle2, XCircle, Banknote } from 'lucide-react';
import adminApi from '../../utils/adminApi';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: 'all',
    status: 'all',
    page: 1
  });
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const [totals, setTotals] = useState({});

  useEffect(() => {
    fetchTransactions();
  }, [filters]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.type !== 'all') params.append('type', filters.type);
      if (filters.status !== 'all') params.append('status', filters.status);
      params.append('page', filters.page);

      const { data } = await adminApi.get(`/transactions?${params}`);
      setTransactions(data.transactions);
      setPagination(data.pagination);
      setTotals(data.totals);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-500/20 text-yellow-500',
      processing: 'bg-blue-500/20 text-blue-500',
      success: 'bg-green-500/20 text-green-500',
      failed: 'bg-red-500/20 text-red-500',
      refunded: 'bg-purple-500/20 text-purple-500'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-500';
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'booking':
        return <CheckCircle2 className="text-green-500" />;
      case 'refund':
        return <XCircle className="text-red-500" />;
      default:
        return <Banknote className="text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      {Object.keys(totals).length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(totals).map(([status, data]) => (
            <div key={status} className="card bg-gradient-to-br from-blue-500/10 to-blue-500/5">
              <p className="text-sm text-gray-400 capitalize">{status} Transactions</p>
              <p className="text-2xl font-bold text-green-500 mt-2">₹{data.amount.toLocaleString()}</p>
              <p className="text-sm text-gray-400 mt-1">{data.count} transactions</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-4">
          <Filter className="text-gray-400" />
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Types</option>
            <option value="booking">Booking</option>
            <option value="recharge">Recharge</option>
            <option value="refund">Refund</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Transactions List */}
      <div className="card">
        <h2 className="text-xl font-bold mb-6">Transactions ({pagination.total})</h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-4xl text-blue-500" />
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-gray-400 py-12">No transactions found</p>
        ) : (
          <>
            <div className="space-y-3">
              {transactions.map((transaction) => (
                <div
                  key={transaction._id}
                  className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-2xl">{getTransactionIcon(transaction.type)}</div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium capitalize">{transaction.type.replace('_', ' ')}</p>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusColor(transaction.status)}`}>
                          {transaction.status}
                        </span>
                      </div>
                      {transaction.user && (
                        <p className="text-sm text-gray-400 mt-1">
                          User: {transaction.user.name} ({transaction.user.email})
                        </p>
                      )}
                      {transaction.professional && (
                        <p className="text-sm text-gray-400 mt-1">
                          Professional: {transaction.professional.name}
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(transaction.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-green-500">
                      ₹{transaction.amount.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {transaction.paymentMethod}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                  disabled={filters.page === 1}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-gray-400">
                  Page {filters.page} of {pagination.pages}
                </span>
                <button
                  onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                  disabled={filters.page === pagination.pages}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Transactions;














