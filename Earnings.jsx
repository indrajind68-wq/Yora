import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Loader2, Banknote, TrendingUp, Video, MessageSquare, Phone, PlusCircle } from 'lucide-react';
import adminApi from '../../utils/adminApi';

const Earnings = () => {
  const [loading, setLoading] = useState(true);
  const [earningsData, setEarningsData] = useState(null);

  useEffect(() => {
    fetchEarnings();
  }, []);

  const fetchEarnings = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get('/earnings');
      setEarningsData(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch earnings data');
    } finally {
      setLoading(false);
    }
  };

  const getServiceIcon = (service) => {
    switch (service) {
      case 'videoCall':
        return <Video className="text-blue-500" />;
      case 'messaging':
        return <MessageSquare className="text-green-500" />;
      case 'phoneCall':
        return <Phone className="text-purple-500" />;
      case 'additional':
        return <PlusCircle className="text-orange-500" />;
      default:
        return <Banknote className="text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-4xl text-blue-500" />
      </div>
    );
  }

  if (!earningsData) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Failed to load earnings data</p>
        <button onClick={fetchEarnings} className="btn-primary mt-4">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20">
          <div className="flex items-center justify-between mb-4">
            <Banknote className="text-4xl text-green-500" />
            <span className="text-sm text-gray-400">Platform Earnings</span>
          </div>
          <h3 className="text-3xl font-bold text-green-500">
            ₹{earningsData.earnings.platform.total.toLocaleString()}
          </h3>
          <p className="text-sm text-gray-400 mt-2">
            {earningsData.earnings.platform.bookings} bookings
          </p>
        </div>

        <div className="card bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="text-4xl text-blue-500" />
            <span className="text-sm text-gray-400">Professional Earnings</span>
          </div>
          <h3 className="text-3xl font-bold text-blue-500">
            ₹{earningsData.earnings.professionals.total.toLocaleString()}
          </h3>
          <p className="text-sm text-gray-400 mt-2">
            Pending: ₹{earningsData.earnings.professionals.pending.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Earnings by Service */}
      {earningsData.earningsByService.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-bold mb-6">Earnings by Service Type</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {earningsData.earningsByService.map((item) => (
              <div
                key={item.service}
                className="p-4 bg-gray-800/50 rounded-lg border border-gray-700"
              >
                <div className="flex items-center gap-3 mb-2">
                  {getServiceIcon(item.service)}
                  <span className="text-sm text-gray-400 capitalize">
                    {item.service.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                </div>
                <p className="text-2xl font-bold">₹{item.total.toLocaleString()}</p>
                <p className="text-sm text-gray-400 mt-1">{item.count} bookings</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Monthly Earnings */}
      {earningsData.monthlyEarnings.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-bold mb-6">Monthly Earnings Trend</h2>
          <div className="space-y-4">
            {earningsData.monthlyEarnings.map((month) => {
              const maxEarnings = Math.max(...earningsData.monthlyEarnings.map((m) => m.earnings));
              const percentage = (month.earnings / maxEarnings) * 100;

              return (
                <div key={month.month}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">
                      {new Date(month.month + '-01').toLocaleDateString('en-US', {
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                    <div className="text-right">
                      <span className="font-bold text-green-500">
                        ₹{month.earnings.toLocaleString()}
                      </span>
                      <span className="text-sm text-gray-400 ml-2">
                        ({month.bookings} bookings)
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Earnings;














