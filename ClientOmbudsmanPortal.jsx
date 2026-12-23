import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  ShieldCheck, AlertTriangle, FileText, CheckCircle2,
  Clock, ArrowRight, Building, CreditCard, Lock, Scale
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const ClientOmbudsmanPortal = () => {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [actionTab, setActionTab] = useState('pay'); // 'pay', 'genuine', 'soon'
  
  // Form State
  const [stallingText, setStallingText] = useState('It is under process and will be done soon');
  const [firmDate, setFirmDate] = useState('');
  const [stallingAlert, setStallingAlert] = useState(null);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/recovery/public/${id}`);
      setInvoice(res.data.invoice);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load ombudsman portal');
    } finally {
      setLoading(false);
    }
  };

  const handlePayInvoice = async () => {
    setPaying(true);
    try {
      const res = await axios.post(`${API_URL}/recovery/public/${id}/pay`);
      toast.success(res.data.message || 'Payment completed successfully!');
      fetchInvoice();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleRespond = async (actionType) => {
    try {
      const res = await axios.post(`${API_URL}/recovery/public/${id}/respond`, {
        actionType,
        stallingText,
        firmDate
      });

      if (res.data.isStallingEscalated) {
        setStallingAlert(true);
        toast.error('Vague stalling phrase detected! Statutory Audit Notice issued.');
      } else {
        toast.success(res.data.message);
      }
      fetchInvoice();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit response');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <ShieldCheck className="w-12 h-12 mx-auto animate-pulse" style={{ color: 'var(--gold)' }} />
          <p className="text-sm font-semibold text-gray-400">Loading Secure Corporate Representative Ombudsman Portal...</p>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <AlertTriangle className="w-12 h-12 mx-auto text-red-500" />
          <h2 className="text-xl font-bold">Invoice Recovery Record Not Found</h2>
        </div>
      </div>
    );
  }

  const isPaid = invoice.status === 'paid_collected' || invoice.client_response === 'paid';
  const isStalled = invoice.status === 'stalling_escalated' || stallingAlert;

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-8 font-sans selection:bg-[var(--gold)] selection:text-black">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* BRAND HEADER */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-gold/10 text-gold border border-gold/30">
            <Scale size={16} /> MYCAREPE TRUST DESK • CORPORATE OMBUDSMAN PROTOCOL
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Official Corporate Dues Recovery Notice
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 max-w-lg mx-auto">
            This notice is issued by MyCarePe Corporate Trust Representative Desk on behalf of <strong>{invoice.vendor_name}</strong> under the 15-Day Guaranteed Recovery Protocol.
          </p>
        </div>

        {/* INVOICE CARD */}
        <div className="bg-gray-900/60 border border-gold/30 p-6 sm:p-8 rounded-3xl backdrop-blur-xl space-y-6">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-gray-800">
            <div>
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Invoice Details</p>
              <h2 className="text-xl font-bold text-white mt-1">Invoice #{invoice.invoice_number}</h2>
              <p className="text-xs text-gray-400">Issued to: <span className="text-white font-semibold">{invoice.client_name}</span> {invoice.client_company ? `(${invoice.client_company})` : ''}</p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-gray-400">Total Outstanding Due</p>
              <p className="text-3xl font-black" style={{ color: 'var(--gold)' }}>₹{invoice.invoice_amount?.toLocaleString()}</p>
              <p className="text-[11px] text-red-400 font-semibold mt-0.5">30-Day Due Date Passed: {new Date(invoice.due_date).toLocaleDateString()}</p>
            </div>
          </div>

          {/* STATUS NOTICES */}
          {isPaid ? (
            <div className="p-6 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400" />
              <h3 className="text-xl font-bold text-emerald-400">Payment Successfully Completed</h3>
              <p className="text-xs text-gray-300">
                ₹{invoice.invoice_amount?.toLocaleString()} has been received and credited to {invoice.vendor_name}'s bank account. This case is closed.
              </p>
            </div>
          ) : isStalled ? (
            <div className="p-6 bg-red-500/15 border border-red-500/40 rounded-2xl space-y-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-red-400 shrink-0" />
                <div>
                  <h3 className="text-lg font-bold text-red-400">Statutory Financial Audit Notice Issued</h3>
                  <p className="text-xs text-gray-300">Vague stalling phrase identified: <em>"{invoice.stalling_reason || stallingText}"</em></p>
                </div>
              </div>

              <div className="bg-black/50 p-4 rounded-xl text-xs space-y-2 border border-red-500/20 text-gray-300">
                <p className="font-bold text-white">Legal Accountability Notice under MSME Samadhaan & Indian Contract Act (Sec. 73):</p>
                <p>
                  Generic responses such as "it's under process / will be done soon" without a binding payment date do not constitute legal defense. Continued delay incurs statutory compound interest at <strong>18% per annum</strong> and formal MSME arbitration escalation.
                </p>
              </div>

              <button
                onClick={handlePayInvoice}
                disabled={paying}
                className="w-full py-4 rounded-xl font-extrabold text-black transition-all hover:scale-[1.02] shadow-lg shadow-yellow-500/20"
                style={{ backgroundColor: 'var(--gold)' }}
              >
                {paying ? 'Processing Payment...' : 'Clear Dues Immediately to Avoid Legal Escalation'}
              </button>
            </div>
          ) : (
            <>
              {/* ACTION SELECTION TABS */}
              <div className="space-y-4">
                <p className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Select Response Action (Corporate Ombudsman Portal)</p>
                
                <div className="grid grid-cols-3 gap-2 p-1.5 bg-black/60 rounded-xl border border-gray-800">
                  <button
                    onClick={() => setActionTab('pay')}
                    className={`py-2.5 rounded-lg text-xs font-bold transition-all ${
                      actionTab === 'pay' ? 'bg-gold text-black shadow-md' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    💳 Pay Instantly
                  </button>
                  <button
                    onClick={() => setActionTab('genuine')}
                    className={`py-2.5 rounded-lg text-xs font-bold transition-all ${
                      actionTab === 'genuine' ? 'bg-gold text-black shadow-md' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    📅 Declare Genuine Delay
                  </button>
                  <button
                    onClick={() => setActionTab('soon')}
                    className={`py-2.5 rounded-lg text-xs font-bold transition-all ${
                      actionTab === 'soon' ? 'bg-gold text-black shadow-md' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    ⚠️ "Under Process / Soon"
                  </button>
                </div>

                {/* TAB 1: PAY INSTANTLY */}
                {actionTab === 'pay' && (
                  <div className="bg-black/40 p-6 rounded-2xl border border-gray-800 space-y-4">
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <CreditCard size={18} className="text-gold" /> Direct Bank & Escrow Settlement
                    </h3>
                    <p className="text-xs text-gray-400">
                      Clear your outstanding invoice ₹{invoice.invoice_amount?.toLocaleString()} directly into {invoice.vendor_name}'s verified bank account with 100% digital receipt.
                    </p>
                    <button
                      onClick={handlePayInvoice}
                      disabled={paying}
                      className="w-full py-4 rounded-xl font-bold text-black transition-all hover:scale-[1.02] shadow-lg shadow-gold/20"
                      style={{ backgroundColor: 'var(--gold)' }}
                    >
                      {paying ? 'Processing Payment...' : `Pay ₹${invoice.invoice_amount?.toLocaleString()} Now`}
                    </button>
                  </div>
                )}

                {/* TAB 2: DECLARE GENUINE DELAY */}
                {actionTab === 'genuine' && (
                  <div className="bg-black/40 p-6 rounded-2xl border border-gray-800 space-y-4">
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <Clock size={18} className="text-purple-400" /> State Genuine Reason & Committed Date
                    </h3>
                    <p className="text-xs text-gray-400">
                      If you have a legitimate, verifiable reason for delay, specify a firm binding payment commitment date.
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Committed Payment Date *</label>
                      <input
                        type="date"
                        required
                        value={firmDate}
                        onChange={(e) => setFirmDate(e.target.value)}
                        className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-gold"
                      />
                    </div>

                    <button
                      onClick={() => handleRespond('genuine_delay')}
                      className="w-full py-3.5 rounded-xl font-bold border border-purple-500/40 text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 transition-all text-xs"
                    >
                      Submit Firm Payment Commitment
                    </button>
                  </div>
                )}

                {/* TAB 3: UNDER PROCESS / SOON (STALLING DETECTOR) */}
                {actionTab === 'soon' && (
                  <div className="bg-red-500/10 p-6 rounded-2xl border border-red-500/30 space-y-4">
                    <h3 className="font-bold text-red-400 flex items-center gap-2">
                      <AlertTriangle size={18} /> Stalling Excuse Alert: "Under Process / Soon"
                    </h3>
                    <p className="text-xs text-gray-300">
                      Our system detects vague excuses like "under process / will do soon". In reality, vague promises cause severe vendor cash-flow paralysis.
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Your Response Statement:</label>
                      <input
                        type="text"
                        value={stallingText}
                        onChange={(e) => setStallingText(e.target.value)}
                        className="w-full bg-black border border-red-500/40 rounded-xl p-3 text-sm text-white focus:outline-none"
                      />
                    </div>

                    <button
                      onClick={() => handleRespond('stalling_soon')}
                      className="w-full py-3.5 rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white transition-all text-xs shadow-md"
                    >
                      Submit Response (Triggers Statutory Audit Escalation)
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

        </div>

      </div>
    </div>
  );
};

export default ClientOmbudsmanPortal;












