import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, IndianRupee, Clock, CheckCircle2,
  AlertTriangle, FileText, Plus, X, Calendar, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createRecoveryCase,
  listUserRecoveryCases,
  updateRecoveryCaseStatus,
} from '../../services/firestoreService';
import toast from 'react-hot-toast';

const VendorRecoveryDashboard = () => {
  const { user, authReady } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [metrics, setMetrics] = useState({
    totalProtectedAmount: 0,
    activeRecoveryAmount: 0,
    totalRecoveredAmount: 0,
    activeRecoveryCount: 0,
    stallingEscalatedCount: 0,
    vendorSavedHours: 0
  });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');

  // Form State
  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    clientCompany: '',
    invoiceNumber: '',
    invoiceAmount: '',
    subscriptionTier: 'pro_vendor'
  });

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setLoading(false);
      return;
    }
    fetchInvoices();
  }, [authReady, user?.uid]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const rows = await listUserRecoveryCases(user.uid);
      const mapped = (rows || []).map((r) => ({
        ...r,
        invoiceAmount: r.amount,
        recoveryStatus: r.status === 'open' ? 'within_30_days' : r.status === 'in_review' ? 'recovery_active' : r.status === 'resolved' ? 'paid_collected' : 'stalling_escalated',
      }));
      setInvoices(mapped);
      const totalProtectedAmount = mapped.reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const totalRecoveredAmount = mapped
        .filter((r) => r.status === 'resolved')
        .reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const activeRows = mapped.filter((r) => r.status === 'open' || r.status === 'in_review');
      setMetrics({
        totalProtectedAmount,
        activeRecoveryAmount: activeRows.reduce((sum, r) => sum + Number(r.amount || 0), 0),
        totalRecoveredAmount,
        activeRecoveryCount: activeRows.length,
        stallingEscalatedCount: mapped.filter((r) => r.status === 'closed').length,
        vendorSavedHours: mapped.length * 4,
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to load recovery dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!formData.clientName || !formData.clientEmail || !formData.invoiceNumber || !formData.invoiceAmount) {
      return toast.error('Please fill in all required invoice details');
    }

    setSubmitting(true);
    try {
      await createRecoveryCase({
        clientName: formData.clientName,
        invoiceNumber: formData.invoiceNumber,
        amount: Number(formData.invoiceAmount),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        notes: formData.clientCompany ? `Company: ${formData.clientCompany}` : '',
      });
      toast.success('Invoice recovery case saved to Firebase!');
      setShowModal(false);
      setFormData({
        clientName: '',
        clientEmail: '',
        clientPhone: '',
        clientCompany: '',
        invoiceNumber: '',
        invoiceAmount: '',
        subscriptionTier: 'pro_vendor'
      });
      fetchInvoices();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save recovery case');
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivateRecovery = async (invoiceId) => {
    try {
      await updateRecoveryCaseStatus(invoiceId, 'in_review');
      toast.success('Recovery status updated to In Review');
      fetchInvoices();
    } catch (err) {
      console.error(err);
      toast.error('Failed to activate recovery protocol');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'within_30_days':
      case 'recovery_active':
        return (
          <span className="badge-warning inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
            <Clock size={12} /> Active
          </span>
        );
      case 'stalling_escalated':
        return (
          <span className="badge-danger inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20">
            <AlertTriangle size={12} /> Escalated
          </span>
        );
      case 'genuine_delay_committed':
      case 'paid_collected':
        return (
          <span className="badge-success inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500 border border-green-500/20">
            <CheckCircle2 size={12} /> Resolved
          </span>
        );
      default:
        return null;
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Active' && ['within_30_days', 'recovery_active'].includes(inv.status)) return true;
    if (activeFilter === 'Resolved' && ['paid_collected', 'genuine_delay_committed'].includes(inv.status)) return true;
    if (activeFilter === 'Stalled' && inv.status === 'stalling_escalated') return true;
    return false;
  });

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-white mb-2">Payment Recovery</h1>
          <p className="text-muted text-sm max-w-xl">
            Track and recover outstanding payments with our structured dispute resolution process
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: 'var(--gold)', color: '#000' }}
        >
          <Plus size={18} /> Protect New Payment
        </button>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card p-6 rounded-2xl border flex items-start gap-4" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}>
          <div className="p-3 rounded-xl" style={{ backgroundColor: 'rgba(212,175,55,0.1)' }}>
            <IndianRupee size={24} className="text-gold" style={{ color: 'var(--gold)' }} />
          </div>
          <div>
            <p className="text-sm text-muted">Total Protected</p>
            <p className="text-2xl font-bold text-white mt-1">₹{metrics.totalProtectedAmount?.toLocaleString() || 0}</p>
          </div>
        </div>

        <div className="stat-card p-6 rounded-2xl border flex items-start gap-4" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}>
          <div className="p-3 rounded-xl bg-blue-500/10">
            <Clock size={24} className="text-blue-400" />
          </div>
          <div>
            <p className="text-sm text-muted">Active Recoveries</p>
            <p className="text-2xl font-bold text-white mt-1">{metrics.activeRecoveryCount || 0}</p>
          </div>
        </div>

        <div className="stat-card p-6 rounded-2xl border flex items-start gap-4" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}>
          <div className="p-3 rounded-xl bg-green-500/10">
            <CheckCircle2 size={24} className="text-green-500" />
          </div>
          <div>
            <p className="text-sm text-muted">Amount Recovered</p>
            <p className="text-2xl font-bold text-white mt-1">₹{metrics.totalRecoveredAmount?.toLocaleString() || 0}</p>
          </div>
        </div>
      </div>

      {/* INVOICE LIST HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mt-8">
        <h2 className="text-xl font-heading font-bold text-white">
          Protected Invoices
        </h2>
        <div className="flex flex-wrap gap-2">
          {['All', 'Active', 'Resolved', 'Stalled'].map(filter => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`filter-chip px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                activeFilter === filter 
                  ? 'bg-white text-black border-white' 
                  : 'bg-transparent text-muted hover:text-white'
              }`}
              style={{ borderColor: activeFilter === filter ? 'white' : 'var(--border)' }}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* INVOICE LIST */}
      {loading ? (
        <div className="py-16 text-center">
          <RefreshCw className="animate-spin text-3xl mx-auto mb-3 text-muted" />
          <p className="text-sm text-muted">Loading protected payments...</p>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="empty-state p-12 text-center rounded-3xl border flex flex-col items-center justify-center space-y-4" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}>
          <ShieldCheck className="empty-state-icon w-16 h-16 opacity-40 text-muted" />
          <h3 className="text-lg font-heading font-bold text-white">No protected invoices yet</h3>
          <p className="text-sm text-muted max-w-md mx-auto">
            Add your first invoice to start protecting your payments
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary mt-4 px-6 py-2.5 rounded-xl font-bold text-sm inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
            style={{ backgroundColor: 'var(--gold)', color: '#000' }}
          >
            <Plus size={18} /> Protect a Payment
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInvoices.map(inv => {
            const invoiceDate = new Date(inv.invoice_date);
            const daysSinceCreated = Math.floor((new Date() - invoiceDate) / (1000 * 60 * 60 * 24));
            
            return (
              <div key={inv._id} className="card p-6 rounded-2xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all hover:border-gray-700" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-heading font-bold text-white">{inv.client_name}</h3>
                    {getStatusBadge(inv.status)}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted">
                    <span className="flex items-center gap-1.5"><FileText size={14} /> #{inv.invoice_number}</span>
                    <span className="flex items-center gap-1.5"><Calendar size={14} /> {daysSinceCreated >= 0 ? `${daysSinceCreated} days ago` : 'Just created'}</span>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                  <div className="text-left md:text-right">
                    <p className="text-sm text-muted mb-0.5">Amount</p>
                    <p className="text-xl font-bold text-white flex items-center justify-start md:justify-end">
                      <IndianRupee size={18} className="mr-0.5" /> {inv.invoice_amount?.toLocaleString()}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <a
                      href={`/recovery/portal/${inv._id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline px-4 py-2 rounded-xl text-sm font-medium border hover:bg-gray-800 transition-colors"
                      style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                    >
                      View Details
                    </a>
                    {inv.status === 'within_30_days' && (
                      <button
                        onClick={() => handleActivateRecovery(inv._id)}
                        className="btn-primary px-4 py-2 rounded-xl text-sm font-medium bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 transition-colors"
                      >
                        Escalate
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE PROTECTED INVOICE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="card border rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-2)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between items-start border-b pb-4" style={{ borderColor: 'var(--border)' }}>
              <div>
                <h3 className="text-xl font-heading font-bold text-white flex items-center gap-2">
                   Protect New Payment
                </h3>
                <p className="text-sm text-muted mt-1">Enter invoice details to start protection</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-white">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4 text-left">
              <div>
                <label className="input-label block text-sm font-medium text-gray-300 mb-1">Client Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.clientName}
                  onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                  className="input-field w-full bg-black border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gray-500"
                  style={{ borderColor: 'var(--border)' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label block text-sm font-medium text-gray-300 mb-1">Client Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.clientEmail}
                    onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })}
                    placeholder="client@company.com"
                    className="input-field w-full bg-black border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gray-500"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
                <div>
                  <label className="input-label block text-sm font-medium text-gray-300 mb-1">Client Phone</label>
                  <input
                    type="text"
                    value={formData.clientPhone}
                    onChange={(e) => setFormData({ ...formData, clientPhone: e.target.value })}
                    placeholder="+91 9876543210"
                    className="input-field w-full bg-black border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gray-500"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
              </div>

              <div>
                <label className="input-label block text-sm font-medium text-gray-300 mb-1">Company Name</label>
                <input
                  type="text"
                  value={formData.clientCompany}
                  onChange={(e) => setFormData({ ...formData, clientCompany: e.target.value })}
                  placeholder="e.g. Acme Tech Solutions"
                  className="input-field w-full bg-black border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gray-500"
                  style={{ borderColor: 'var(--border)' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label block text-sm font-medium text-gray-300 mb-1">Invoice Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    placeholder="INV-2026-001"
                    className="input-field w-full bg-black border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gray-500"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
                <div>
                  <label className="input-label block text-sm font-medium text-gray-300 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={formData.invoiceAmount}
                    onChange={(e) => setFormData({ ...formData, invoiceAmount: e.target.value })}
                    placeholder="50000"
                    className="input-field w-full bg-black border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gray-500"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-outline flex-1 py-3 rounded-xl border text-sm font-medium text-gray-300 hover:bg-gray-800 transition-colors"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex-1 py-3 rounded-xl text-sm font-bold text-black transition-all hover:opacity-90"
                  style={{ backgroundColor: 'var(--gold)' }}
                >
                  {submitting ? 'Protecting...' : 'Protect Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorRecoveryDashboard;












