import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, ArrowLeft, BriefcaseBusiness, Edit3, Send, 
  CheckCircle2, XCircle, Clock, Download, Trash2, RefreshCw, 
  Sparkles, Link2, IndianRupee, Calendar, User, ExternalLink
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createTrustAgreement,
  deleteTrustAgreement,
  listUserTrustAgreements,
  updateTrustAgreement,
} from '../../services/firestoreService';
import toast from 'react-hot-toast';

const mapAgreement = (agr) => ({
  ...agr,
  client_name: agr.clientName || agr.client_name || '',
  scope_text: agr.description || agr.scope_text || '',
  total_amount: Number(agr.totalAmount ?? agr.total_amount ?? 0),
});

const Work = () => {
  const { user, authReady } = useAuth();
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list'); // 'list', 'new', 'draft', 'detail'
  
  // State for new agreement
  const [approach, setApproach] = useState('ai');
  const [sentence, setSentence] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [generating, setGenerating] = useState(false);
  
  // State for blank form
  const [blankTitle, setBlankTitle] = useState('');
  const [blankScope, setBlankScope] = useState('');
  const [blankAmount, setBlankAmount] = useState(0);

  // State for draft review & AI refinement
  const [currentDraft, setCurrentDraft] = useState(null);
  const [currentPhases, setCurrentPhases] = useState([]);
  const [refinePrompt, setRefinePrompt] = useState('');
  const [refining, setRefining] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setLoading(false);
      return;
    }
    fetchAgreements();
  }, [authReady, user?.uid, view]);

  const fetchAgreements = async () => {
    try {
      setLoading(true);
      const rows = await listUserTrustAgreements(user.uid);
      setAgreements((rows || []).map(mapAgreement));
    } catch (err) {
      console.error(err);
      toast.error('Failed to load agreements');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDraft = async (e) => {
    if (e) e.preventDefault();
    if (!sentence || !clientName || !clientEmail) return toast.error('Sentence, Client Name, and Email are required');
    setGenerating(true);
    try {
      const amountMatch = sentence.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
      const parsedAmount = amountMatch ? Number(amountMatch[1]) : 0;
      const created = await createTrustAgreement({
        title: sentence.slice(0, 60) || 'Service Agreement',
        clientName,
        totalAmount: parsedAmount,
        description: sentence,
      });
      setCurrentDraft(mapAgreement(created));
      setCurrentPhases([]);
      setView('draft');
      toast.success('Agreement drafted and saved to Firebase!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate draft');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateBlank = async (e) => {
    e.preventDefault();
    if (!clientName || !clientEmail || !blankTitle) return toast.error('Client details and title are required');
    setGenerating(true);
    try {
      const created = await createTrustAgreement({
        title: blankTitle,
        clientName,
        totalAmount: Number(blankAmount) || 0,
        description: blankScope,
      });
      setCurrentDraft(mapAgreement(created));
      setCurrentPhases([]);
      toast.success('Agreement saved to Firebase!');
      setView('detail');
    } catch (err) {
      console.error(err);
      toast.error('Failed to create agreement');
    } finally {
      setGenerating(false);
    }
  };

  const handleAIRefine = async (e) => {
    e.preventDefault();
    if (!refinePrompt.trim()) return toast.error('Please enter a modification instruction');
    setRefining(true);
    try {
      const updatedScope = `${currentDraft.scope_text || ''}\n\nUpdate: ${refinePrompt}`.trim();
      await updateTrustAgreement(currentDraft._id, { description: updatedScope });
      setCurrentDraft({ ...currentDraft, scope_text: updatedScope, description: updatedScope });
      setRefinePrompt('');
      toast.success('Agreement terms updated!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to refine agreement');
    } finally {
      setRefining(false);
    }
  };

  const handleUpdateDraft = async () => {
    try {
      await updateTrustAgreement(currentDraft._id, {
        title: currentDraft.title,
        description: currentDraft.scope_text,
        totalAmount: currentDraft.total_amount,
      });
      toast.success('Agreement updated');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update agreement');
    }
  };

  const handleSaveAsAgreement = async () => {
    await handleUpdateDraft();
    setView('detail');
  };

  const handleSendForSignature = async () => {
    setSending(true);
    try {
      await updateTrustAgreement(currentDraft._id, {
        title: currentDraft.title,
        description: currentDraft.scope_text,
        totalAmount: currentDraft.total_amount,
        status: 'sent',
      });
      setCurrentDraft({ ...currentDraft, status: 'sent' });
      toast.success('Agreement marked as Sent!');
      setView('detail');
    } catch (err) {
      console.error(err);
      toast.error('Failed to send agreement');
    } finally {
      setSending(false);
    }
  };

  const handleMarkPaid = async () => {
    try {
      await updateTrustAgreement(currentDraft._id, { status: 'completed' });
      setCurrentDraft({ ...currentDraft, status: 'completed' });
      toast.success('Agreement marked as completed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this agreement?')) return;
    try {
      await deleteTrustAgreement(currentDraft._id);
      toast.success('Agreement deleted');
      setView('list');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete agreement');
    }
  };

  const openDetails = async (id) => {
    const found = agreements.find((a) => a._id === id);
    if (found) {
      setCurrentDraft(found);
      setCurrentPhases([]);
      setView('detail');
      return;
    }
    toast.error('Agreement not found');
    setView('list');
  };

  const copyESignLink = (agreementId) => {
    const link = `${window.location.origin}${window.location.pathname}#/trust/sign/${agreementId}`;
    navigator.clipboard.writeText(link);
    toast.success('Signing link copied to clipboard!');
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'signed':
        return <span className="badge-success">Signed</span>;
      case 'sent_for_signing':
        return <span className="badge-info">Sent</span>;
      case 'paid':
        return <span className="badge-gold">Paid</span>;
      case 'disputed':
        return <span className="badge-danger">Disputed</span>;
      default:
        return <span className="badge-muted">Draft</span>;
    }
  };

  return (
    <div className="page min-h-screen pb-16">
      <div className="container-app mx-auto px-4 py-8 max-w-6xl animate-fade-in space-y-8">
        
        {/* Header Bar */}
        {view === 'list' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
                Trust Agreements
              </h1>
              <p className="text-sm text-muted mt-1 font-body">
                Create, send, and manage structured project agreements with digital signatures
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => { setView('new'); setApproach('ai'); setSentence(''); setClientName(''); setClientEmail(''); setBlankTitle(''); setBlankScope(''); setBlankAmount(0); }}
                className="btn-primary btn-sm flex items-center gap-2 font-bold"
              >
                <Plus size={16} />
                <span>New Agreement</span>
              </button>
            </div>
          </div>
        )}

        {/* LIST VIEW */}
        {view === 'list' && (
          <div className="space-y-6">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[1,2,3,4].map(i => (
                  <div key={i} className="card-glass rounded-3xl p-6 border border-border h-36 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="skeleton h-5 w-1/2 rounded"></div>
                      <div className="skeleton h-3 w-1/3 rounded"></div>
                    </div>
                    <div className="skeleton h-4 w-1/4 rounded"></div>
                  </div>
                ))}
              </div>
            ) : agreements.length === 0 ? (
              <div className="card-glass rounded-3xl p-12 text-center border border-border space-y-5 max-w-2xl mx-auto empty-state">
                <div className="w-16 h-16 rounded-2xl bg-card text-muted flex items-center justify-center mx-auto border border-border empty-state-icon">
                  <FileText size={32} />
                </div>
                <h3 className="text-xl font-bold text-white font-heading">No agreements yet</h3>
                <p className="text-sm text-muted max-w-md mx-auto">
                  Create your first agreement to protect your business dealings and ensure clear expectations.
                </p>
                <button
                  onClick={() => setView('new')}
                  className="btn-primary px-8 py-3.5 font-bold mt-4"
                >
                  Create Agreement
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {agreements.map((agr) => (
                  <div 
                    key={agr._id} 
                    className="card-interactive rounded-3xl p-6 flex flex-col justify-between relative group"
                  >
                    <div onClick={() => openDetails(agr._id)} className="cursor-pointer">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="font-bold text-base text-white font-heading pr-2">
                          {agr.title || 'Untitled Agreement'}
                        </h3>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(agr.status)}
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              if(window.confirm('Are you sure you want to delete this agreement?')) {
                                deleteTrustAgreement(agr._id)
                                  .then(() => {
                                    toast.success('Agreement deleted');
                                    fetchAgreements();
                                  })
                                  .catch(err => {
                                    console.error(err);
                                    toast.error('Failed to delete agreement');
                                  });
                              }
                            }}
                            className="p-1.5 bg-card border border-border rounded-lg text-muted hover:text-danger hover:bg-danger/10 opacity-0 group-hover:opacity-100 transition-all"
                            title="Delete Agreement"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs text-muted mb-4 space-y-1">
                        <div className="flex items-center gap-1.5"><User size={12}/> <span className="text-white font-medium">{agr.client_name}</span></div>
                        {agr.createdAt && <div className="flex items-center gap-1.5"><Calendar size={12}/> {new Date(agr.createdAt).toLocaleDateString()}</div>}
                      </div>
                    </div>

                    <div onClick={() => openDetails(agr._id)} className="pt-4 border-t border-border flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-[10px] text-muted uppercase font-semibold">Amount</div>
                        <div className="text-lg font-bold text-white">
                          ₹{Number(agr.total_amount || 0).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-muted flex items-center gap-1 group-hover:text-white transition-colors">
                        View Details <ArrowLeft size={12} className="rotate-180" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NEW AGREEMENT VIEW */}
        {view === 'new' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4 pb-4 border-b border-border">
              <button onClick={() => setView('list')} className="p-2 hover:bg-card rounded-lg text-muted hover:text-white transition-colors">
                <ArrowLeft size={20} />
              </button>
              <h2 className="text-xl font-bold text-white font-heading">New Agreement</h2>
            </div>
            
            <div className="flex gap-3 mb-6">
              <button
                onClick={() => setApproach('ai')}
                className={`flex-1 py-4 px-4 rounded-xl border font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                  approach === 'ai' ? 'bg-card border-gold text-gold' : 'bg-transparent border-border text-muted hover:text-white'
                }`}
              >
                <Sparkles size={16} /> Describe your project
              </button>
              <button
                onClick={() => setApproach('blank')}
                className={`flex-1 py-4 px-4 rounded-xl border font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                  approach === 'blank' ? 'bg-card border-white text-white' : 'bg-transparent border-border text-muted hover:text-white'
                }`}
              >
                <FileText size={16} /> Start from blank
              </button>
            </div>

            <div className="card-glass rounded-3xl p-6 sm:p-10 border border-border">
              <form onSubmit={approach === 'ai' ? handleGenerateDraft : handleCreateBlank} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="input-label">Counterparty Name *</label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={e => setClientName(e.target.value)}
                      className="input-field text-sm"
                      placeholder="e.g. Acme Corp"
                    />
                  </div>
                  <div>
                    <label className="input-label">Counterparty Email *</label>
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={e => setClientEmail(e.target.value)}
                      className="input-field text-sm"
                      placeholder="client@acme.com"
                    />
                  </div>
                </div>

                {approach === 'ai' ? (
                  <div>
                    <label className="input-label flex items-center gap-1.5"><Sparkles size={12} className="text-gold"/> Describe the project, deliverables, payment terms and any deadlines... *</label>
                    <textarea
                      required
                      rows={5}
                      value={sentence}
                      onChange={e => setSentence(e.target.value)}
                      className="input-field text-sm resize-none"
                      placeholder="e.g. We will build a custom website with a CMS for Acme Corp for ₹50,000, split into a 50% upfront payment and 50% upon launch in 4 weeks."
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="input-label">Agreement Title *</label>
                      <input
                        type="text"
                        required
                        value={blankTitle}
                        onChange={e => setBlankTitle(e.target.value)}
                        className="input-field text-sm"
                        placeholder="e.g. Website Redesign Services"
                      />
                    </div>
                    <div>
                      <label className="input-label">Total Amount (₹)</label>
                      <input
                        type="number"
                        value={blankAmount}
                        onChange={e => setBlankAmount(Number(e.target.value))}
                        className="input-field text-sm font-mono"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="input-label">Scope & Terms</label>
                      <textarea
                        rows={5}
                        value={blankScope}
                        onChange={e => setBlankScope(e.target.value)}
                        className="input-field text-sm resize-none"
                        placeholder="Enter the full agreement text here..."
                      />
                    </div>
                  </>
                )}

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={generating}
                    className="btn-primary w-full py-4 font-bold flex items-center justify-center gap-2"
                  >
                    {generating ? (
                      <>
                        <div className="spinner-sm"></div>
                        <span>{approach === 'ai' ? 'Drafting...' : 'Saving...'}</span>
                      </>
                    ) : (
                      <>
                        {approach === 'ai' ? <Sparkles size={18} /> : <CheckCircle2 size={18} />}
                        <span>{approach === 'ai' ? 'Draft Agreement' : 'Save Agreement'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DRAFT REVIEW VIEW */}
        {view === 'draft' && currentDraft && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-4 pb-4 border-b border-border">
              <button onClick={() => setView('new')} className="p-2 hover:bg-card rounded-lg text-muted hover:text-white transition-colors">
                <ArrowLeft size={20} />
              </button>
              <h2 className="text-xl font-bold text-white font-heading">Review Agreement Draft</h2>
            </div>
            
            {/* AI Refinement Bar */}
            <div className="card-glass rounded-2xl p-4 sm:p-5 border border-border bg-card-2 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles size={16} className="text-gold" />
                  <span>Draft with AI</span>
                </div>
                <p className="text-xs text-muted">Instruct the AI to modify scope, change milestones, or adjust pricing clauses.</p>
              </div>
              <form onSubmit={handleAIRefine} className="flex gap-2 w-full md:w-auto">
                <input
                  type="text"
                  value={refinePrompt}
                  onChange={e => setRefinePrompt(e.target.value)}
                  placeholder="e.g. Split the payment into 3 parts"
                  className="input-field text-sm py-2 px-3 min-w-[240px]"
                />
                <button
                  type="submit"
                  disabled={refining}
                  className="btn-secondary btn-sm text-xs font-bold"
                >
                  {refining ? 'Updating...' : 'Regenerate Draft'}
                </button>
              </form>
            </div>

            <div className="card-glass rounded-3xl p-6 border border-border space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Agreement Title</label>
                  <input 
                    type="text" 
                    value={currentDraft.title} 
                    onChange={e => setCurrentDraft({...currentDraft, title: e.target.value})} 
                    className="input-field text-sm" 
                  />
                </div>
                <div>
                  <label className="input-label">Total Amount (₹)</label>
                  <input 
                    type="number" 
                    value={currentDraft.total_amount} 
                    onChange={e => setCurrentDraft({...currentDraft, total_amount: Number(e.target.value)})} 
                    className="input-field text-sm font-mono" 
                  />
                </div>
              </div>

              <div>
                <label className="input-label">Scope & Terms</label>
                <textarea 
                  rows={10} 
                  value={currentDraft.scope_text} 
                  onChange={e => setCurrentDraft({...currentDraft, scope_text: e.target.value})} 
                  className="input-field text-sm resize-none" 
                />
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                <label className="input-label">Milestones</label>
                {currentPhases.map((phase, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input 
                      type="text" 
                      value={phase.label} 
                      onChange={e => {
                        const newP = [...currentPhases]; newP[idx].label = e.target.value; setCurrentPhases(newP);
                      }} 
                      className="input-field flex-1 text-sm py-2" 
                      placeholder="Milestone description"
                    />
                    <div className="flex items-center gap-2 w-1/3">
                      <span className="text-muted">₹</span>
                      <input 
                        type="number" 
                        value={phase.amount} 
                        onChange={e => {
                          const newP = [...currentPhases]; newP[idx].amount = Number(e.target.value); setCurrentPhases(newP);
                        }} 
                        className="input-field w-full text-sm py-2 font-mono" 
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-6 flex gap-3">
                <button
                  onClick={handleSaveAsAgreement}
                  className="btn-primary flex-1 py-4 font-bold flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={18} />
                  <span>Save as Agreement</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DETAILS VIEW */}
        {view === 'detail' && currentDraft && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
              <div className="flex items-center gap-4">
                <button onClick={() => setView('list')} className="p-2 hover:bg-card rounded-lg text-muted hover:text-white transition-colors">
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold text-white font-heading">{currentDraft.title || 'Untitled Agreement'}</h2>
              </div>
              <div className="flex items-center gap-3">
                {getStatusBadge(currentDraft.status)}
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                <div className="card-glass rounded-3xl p-6 border border-border space-y-5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="text-muted">Counterparty: <span className="text-white">{currentDraft.client_name}</span></div>
                    <div className="text-muted">{currentDraft.client_email}</div>
                  </div>
                  
                  <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                    <div className="text-xs font-bold text-muted uppercase tracking-wider">Agreement Terms</div>
                    <div className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed font-body">
                      {currentDraft.scope_text || 'No terms specified.'}
                    </div>
                  </div>

                  {currentPhases && currentPhases.length > 0 && (
                    <div className="space-y-4 pt-4 border-t border-border">
                      <div className="text-xs font-bold text-muted uppercase tracking-wider">Milestones</div>
                      <div className="space-y-3">
                        {currentPhases.map((phase, idx) => (
                          <div key={phase._id || idx} className="flex items-center justify-between p-3 rounded-xl bg-card border border-border">
                            <div className="flex items-center gap-3">
                              <div className="w-6 h-6 rounded-full bg-card-2 flex items-center justify-center text-xs text-muted border border-border">
                                {idx + 1}
                              </div>
                              <div>
                                <div className="text-sm font-medium text-white">{phase.label}</div>
                                {phase.status === 'paid' && <div className="text-[10px] text-emerald-400 mt-0.5">Paid</div>}
                              </div>
                            </div>
                            <div className="font-mono text-sm font-bold text-white">
                              ₹{Number(phase.amount || 0).toLocaleString('en-IN')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Sidebar Actions */}
              <div className="space-y-4">
                <div className="card-glass rounded-3xl p-5 border border-border space-y-4">
                  <div className="text-xs font-bold text-muted uppercase tracking-wider">Actions</div>
                  
                  <div className="space-y-2">
                    {(currentDraft.status === 'draft' || !currentDraft.status) && (
                      <>
                        <button
                          onClick={handleSendForSignature}
                          disabled={sending}
                          className="btn-primary w-full py-3 text-sm font-bold flex items-center justify-center gap-2"
                        >
                          {sending ? <div className="spinner-sm"></div> : <Send size={16} />}
                          <span>Send for Signature</span>
                        </button>
                        <button
                          onClick={handleDelete}
                          className="btn-ghost w-full py-3 text-sm font-medium flex items-center justify-center gap-2 text-danger hover:bg-danger/10"
                        >
                          <Trash2 size={16} /> Delete
                        </button>
                      </>
                    )}

                    {currentDraft.status === 'sent_for_signing' && (
                      <>
                        <button
                          onClick={() => handleMarkPaid(null)}
                          className="btn-primary w-full py-3 text-sm font-bold flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 size={16} /> Mark as Paid
                        </button>
                        <div className="flex gap-2">
                          <button
                            onClick={() => copyESignLink(currentDraft._id)}
                            className="btn-secondary flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5"
                          >
                            <Link2 size={14} /> Copy Link
                          </button>
                          <a
                            href={`${window.location.origin}/trust/sign/${currentDraft._id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5"
                          >
                            <ExternalLink size={14} /> View Link
                          </a>
                        </div>
                      </>
                    )}

                    {currentDraft.status === 'signed' && (
                      <button
                        onClick={() => handleMarkPaid(null)}
                        className="btn-primary w-full py-3 text-sm font-bold flex items-center justify-center gap-2 mt-2"
                      >
                        <CheckCircle2 size={16} /> Mark as Paid
                      </button>
                    )}

                    {currentDraft._id && (
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="btn-secondary w-full py-3 text-sm font-medium flex items-center justify-center gap-2 mt-2"
                      >
                        <Download size={16} /> Print / Save PDF
                      </button>
                    )}
                  </div>
                </div>

                <div className="card-glass rounded-3xl p-5 border border-border">
                  <div className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Total Amount</div>
                  <div className="text-2xl font-bold text-white font-mono">
                    ₹{Number(currentDraft.total_amount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Work;












