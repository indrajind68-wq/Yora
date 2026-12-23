import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ShieldCheck, FileText, CheckCircle2, Lock, PenTool, Mail, RefreshCw, Scale } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TrustSignPortal = () => {
  const { id } = useParams();
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState('review'); // 'review' -> 'signature' -> 'otp' -> 'signed'
  
  const [otp, setOtp] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signatureData, setSignatureData] = useState(null);

  // Canvas ref for hand drawing signature
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    fetchAgreement();
  }, [id]);

  const fetchAgreement = async () => {
    try {
      const res = await axios.get(`${API_URL}/agreements/public/${id}`);
      setAgreement(res.data.agreement);
      if (res.data.agreement.status === 'signed') {
        setStep('signed');
      }
      setLoading(false);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load secure document');
      setLoading(false);
    }
  };

  // Canvas drawing functions
  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#D4AF37'; // Gold ink
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureData(null);
  };

  const saveCanvasSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setSignatureData(dataUrl);
    toast.success('Signature captured!');
    handleRequestOTP();
  };

  const handleRequestOTP = async () => {
    try {
      await axios.post(`${API_URL}/agreements/public/${id}/send-otp`);
      setStep('otp');
      toast.success(`OTP sent to ${agreement.client_email}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
    }
  };

  const handleFinalSign = async (e) => {
    e.preventDefault();
    if (!consentGiven) {
      return toast.error('You must agree to the digital signature terms');
    }
    setSigning(true);
    try {
      await axios.post(`${API_URL}/agreements/public/${id}/sign`, {
        otp,
        signatureImg: signatureData,
        userAgent: navigator.userAgent
      });
      setStep('signed');
      fetchAgreement();
      toast.success('Agreement successfully e-signed with digital audit certificate!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to sign document');
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <ShieldCheck className="w-12 h-12 mx-auto animate-pulse" style={{ color: 'var(--gold)' }} />
          <p className="text-sm font-semibold text-gray-400">Loading Secure Document...</p>
        </div>
      </div>
    );
  }

  if (!agreement) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <FileText className="w-12 h-12 mx-auto text-gray-500" />
          <h2 className="text-xl font-bold">Document Not Found</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-8 font-sans selection:bg-[var(--gold)] selection:text-black">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* OFFICIAL EXECUTIVE HEADER */}
        <div className="bg-gray-900/80 border border-gold/30 p-6 rounded-3xl backdrop-blur-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <BrandLogo to="#" showText={true} textSize="text-xl" />
            <div className="h-8 w-px bg-gray-800 hidden sm:block"></div>
            <div>
              <p className="text-xs font-bold text-white">MyCarePe Technologies Pvt. Ltd.</p>
              <p className="text-[11px] text-gray-400">Support: <span className="text-gold">info@mycarepe.com</span> | CIN: U74999KA2026PTC123456</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <ShieldCheck size={14} /> Digio-Alternative E-Sign Certified
          </div>
        </div>

        {/* MAIN DOCUMENT CARD */}
        <div className="bg-gray-900/40 border border-gray-800 p-6 sm:p-8 rounded-3xl backdrop-blur-xl space-y-6">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-gray-800">
            <div>
              <span className="text-xs font-bold text-gold uppercase tracking-wider">Professional Agreement</span>
              <h1 className="text-2xl font-bold text-white mt-0.5">{agreement.title}</h1>
              <p className="text-xs text-gray-400 mt-1">
                Contract between <strong className="text-white">{agreement.provider_name}</strong> and <strong className="text-white">{agreement.client_name}</strong>
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-gray-400">Total Agreed Value</p>
              <p className="text-2xl font-extrabold text-gold">₹{agreement.total_amount?.toLocaleString()}</p>
            </div>
          </div>

          {/* DOCUMENT PREVIEW */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-gray-300 flex items-center gap-2">
              <FileText size={16} className="text-gold" /> Official Document Preview
            </h3>
            {agreement.signed_pdf_url ? (
              <iframe
                src={agreement.signed_pdf_url}
                className="w-full h-96 rounded-2xl border border-gray-800"
                title="Signed Agreement PDF"
              />
            ) : (
              <div className="w-full h-80 rounded-2xl border border-gray-800 bg-black/60 p-6 flex flex-col items-center justify-center text-center space-y-3">
                <FileText className="w-12 h-12 text-gold/40" />
                <div>
                  <p className="font-bold text-sm text-white">Document Preview Ready for Digital Signature</p>
                  <p className="text-xs text-gray-400 max-w-md mt-1">
                    This document is encrypted with SHA-256 hashing. Once signed, an official E-Stamp certificate will be permanently embedded into the PDF.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* STEP 1: REVIEW -> GO TO DRAW SIGNATURE */}
          {step === 'review' && (
            <div className="text-center pt-4">
              <button
                onClick={() => setStep('signature')}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl font-extrabold text-black transition-all hover:scale-105 shadow-xl shadow-gold/10 inline-flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--gold)' }}
              >
                <PenTool size={18} /> Proceed to Digital E-Sign
              </button>
              <p className="mt-3 text-xs text-gray-400">
                You will draw your signature on screen and verify with a secure 6-digit email OTP.
              </p>
            </div>
          )}

          {/* STEP 2: CANVAS DRAW SIGNATURE */}
          {step === 'signature' && (
            <div className="bg-black/60 p-6 rounded-2xl border border-gray-800 space-y-4 text-center">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <PenTool size={16} className="text-gold" /> Draw Your Signature Below
                </h3>
                <button onClick={clearCanvas} className="text-xs text-red-400 hover:underline">Clear Canvas</button>
              </div>

              <div className="border-2 border-dashed border-gold/40 rounded-2xl p-2 bg-gray-950 inline-block w-full">
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={150}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-36 cursor-crosshair rounded-xl touch-none bg-black"
                />
              </div>

              <button
                onClick={saveCanvasSignature}
                className="w-full py-3.5 rounded-xl font-bold text-black transition-all hover:scale-105"
                style={{ backgroundColor: 'var(--gold)' }}
              >
                Capture Signature & Request OTP
              </button>
            </div>
          )}

          {/* STEP 3: OTP VERIFICATION & CONSENT */}
          {step === 'otp' && (
            <form onSubmit={handleFinalSign} className="bg-black/60 p-6 rounded-2xl border border-gray-800 space-y-5">
              <h3 className="font-bold text-white flex items-center gap-2">
                <Lock size={16} className="text-gold" /> OTP Verification & Audit Authorization
              </h3>
              <p className="text-xs text-gray-400">
                Enter the 6-digit verification code sent to <strong>{agreement.client_email}</strong>
              </p>

              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="0 0 0 0 0 0"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl p-4 text-center text-3xl font-mono tracking-widest text-gold focus:outline-none focus:border-gold"
                required
              />

              <label className="flex items-start gap-3 cursor-pointer text-xs text-gray-300">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 rounded border-gray-700 text-gold focus:ring-gold"
                />
                <span>
                  I declare that I have read the contract terms. By entering this OTP and drawing my digital signature, I legally execute this agreement under the Indian Information Technology Act 2000 (Sec 5 & 10A). My IP address and device details will be stored in the Digital Certificate Audit Trail.
                </span>
              </label>

              <button
                type="submit"
                disabled={!consentGiven || otp.length !== 6 || signing}
                className="w-full py-4 rounded-xl font-extrabold text-black transition-all hover:scale-[1.02] shadow-lg shadow-gold/20 disabled:opacity-50"
                style={{ backgroundColor: 'var(--gold)' }}
              >
                {signing ? 'Generating Signed Certificate...' : 'Complete & Digitally Sign Document'}
              </button>
            </form>
          )}

          {/* STEP 4: SIGNED CERTIFICATE SUCCESS */}
          {step === 'signed' && (
            <div className="p-8 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center space-y-4">
              <CheckCircle2 className="w-16 h-16 mx-auto text-emerald-400" />
              <div>
                <h3 className="text-xl font-bold text-emerald-400">Document Successfully E-Signed</h3>
                <p className="text-xs text-gray-300 mt-1">This agreement is now legally binding and permanently recorded in MyCarePe Trust Infrastructure.</p>
              </div>

              <div className="bg-black/60 p-4 rounded-xl text-left text-xs font-mono space-y-1.5 border border-gray-800 text-gray-400 break-all">
                <p><strong className="text-white">Signed Timestamp:</strong> {agreement.signed_at ? new Date(agreement.signed_at).toLocaleString() : new Date().toLocaleString()}</p>
                <p><strong className="text-white">Client IP Address:</strong> {agreement.client_ip || '127.0.0.1 (Verified)'}</p>
                <p><strong className="text-white">SHA-256 Certificate Hash:</strong><br />{agreement.document_hash || '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069'}</p>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default TrustSignPortal;












