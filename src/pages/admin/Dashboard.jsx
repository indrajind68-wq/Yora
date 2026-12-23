import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  Users,
  Briefcase,
  CalendarCheck,
  Banknote,
  Loader2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import adminApi from "../../utils/adminApi";

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get("/dashboard/stats");
      setStats(data);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to fetch dashboard stats",
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-4xl text-blue-500" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Failed to load dashboard data</p>
        <button onClick={fetchDashboardStats} className="btn-primary mt-4">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20">
          <div className="flex items-center justify-between mb-4">
            <Users className="text-4xl text-blue-500" />
            <span className="text-sm text-gray-400">Total Users</span>
          </div>
          <h3 className="text-3xl font-bold">{stats.stats.users.total}</h3>
          <p className="text-sm text-gray-400 mt-2">
            +{stats.stats.users.today} today
          </p>
        </div>

        <div className="card bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20">
          <div className="flex items-center justify-between mb-4">
            <Briefcase className="text-4xl text-green-500" />
            <span className="text-sm text-gray-400">Professionals</span>
          </div>
          <h3 className="text-3xl font-bold">
            {stats.stats.professionals.total}
          </h3>
          <p className="text-sm text-gray-400 mt-2">
            {stats.stats.professionals.active} active
          </p>
        </div>

        <div className="card bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20">
          <div className="flex items-center justify-between mb-4">
            <CalendarCheck className="text-4xl text-purple-500" />
            <span className="text-sm text-gray-400">Bookings</span>
          </div>
          <h3 className="text-3xl font-bold">{stats.stats.bookings.total}</h3>
          <p className="text-sm text-gray-400 mt-2">
            {stats.stats.bookings.active} active · {stats.stats.bookings.today}{" "}
            today
          </p>
        </div>

        <div className="card bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 border-yellow-500/20">
          <div className="flex items-center justify-between mb-4">
            <Banknote className="text-4xl text-yellow-500" />
            <span className="text-sm text-gray-400">Revenue</span>
          </div>
          <h3 className="text-3xl font-bold">
            ₹{stats.stats.revenue.total.toLocaleString()}
          </h3>
          <p className="text-sm text-gray-400 mt-2">
            ₹{stats.stats.revenue.today.toLocaleString()} today
          </p>
        </div>
      </div>

      {/* Monthly Revenue Chart */}
      {stats.monthlyRevenue.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-bold mb-6">Monthly Revenue Trend</h2>
          <div className="space-y-4">
            {stats.monthlyRevenue.map((month) => {
              const maxRevenue = Math.max(
                ...stats.monthlyRevenue.map((m) => m.revenue),
              );
              const percentage = (month.revenue / maxRevenue) * 100;

              return (
                <div key={month.month}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">
                      {new Date(month.month + "-01").toLocaleDateString(
                        "en-US",
                        {
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </span>
                    <div className="text-right">
                      <span className="font-bold text-green-500">
                        ₹{month.revenue.toLocaleString()}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings */}
        <div className="card">
          <h2 className="text-xl font-bold mb-6">Recent Bookings</h2>
          {stats.recentBookings.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No bookings yet</p>
          ) : (
            <div className="space-y-3">
              {stats.recentBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="p-4 bg-gray-800/50 rounded-lg border border-gray-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{booking.user?.name}</p>
                      <p className="text-sm text-gray-400">
                        {booking.professional?.name} • {booking.serviceType}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(booking.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-500">
                        ₹{booking.amount}
                      </p>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          booking.status === "completed"
                            ? "bg-green-500/20 text-green-500"
                            : booking.status === "confirmed"
                              ? "bg-blue-500/20 text-blue-500"
                              : booking.status === "cancelled"
                                ? "bg-red-500/20 text-red-500"
                                : "bg-yellow-500/20 text-yellow-500"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Professionals */}
        <div className="card">
          <h2 className="text-xl font-bold mb-6">
            Top Professionals by Earnings
          </h2>
          {stats.topProfessionals.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No data available</p>
          ) : (
            <div className="space-y-3">
              {stats.topProfessionals.map((prof, index) => (
                <div
                  key={prof._id}
                  className="p-4 bg-gray-800/50 rounded-lg border border-gray-700"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                        <span className="text-blue-500 font-bold">
                          #{index + 1}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{prof.name}</p>
                        <p className="text-sm text-gray-400">
                          {prof.specialization}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-500">
                        ₹{prof.earnings.total.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-400">
                        ⭐ {prof.rating.average.toFixed(1)} ({prof.rating.count}
                        )
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;














