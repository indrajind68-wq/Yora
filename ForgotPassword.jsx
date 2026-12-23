import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import BrandLogo from '../../components/BrandLogo';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('user');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await api.post('/auth/forgot-password', { email, role });
      setSubmitted(true);
      toast.success('Password reset link sent to your email');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex overflow-hidden">
      
      {/* Left Decoration Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-dark-card border-r border-dark-border overflow-hidden" 
           style={{ background: 'linear-gradient(135deg, #050505 0%, #1a1a1a 100%)' }}>
        
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full gold-glow opacity-20 blur-[100px]" style={{ background: 'var(--gold)' }}></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full gold-glow opacity-20 blur-[80px]" style={{ background: 'var(--gold)' }}></div>
        
        <div className="relative z-10 p-16 flex flex-col justify-between h-full">
          <BrandLogo />
          <div className="mb-20">
            <h1 className="text-4xl lg:text-5xl font-extrabold text-white mb-6 leading-tight">
              Regain access to your <br />
              <span className="text-gold-gradient">Premium Account</span>
            </h1>
            <p className="text-lg text-muted max-w-md">
              Forgot your password? No worries. We'll send you a secure link to reset it and get you back on track.
            </p>
          </div>
          <div className="text-sm text-muted">
            &copy; {new Date().getFullYear()} MyCarepe. All rights reserved.
          </div>
        </div>
      </div>

      {/* Right Content Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 xl:p-20 relative">
        <div className="w-full max-w-md animate-fade-in relative z-10">
          
          <div className="lg:hidden mb-12 flex justify-center">
            <BrandLogo />
          </div>

          <div className="card-glass p-8 sm:p-10 shadow-2xl relative">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold mb-2">Forgot Password</h2>
              <p className="text-muted text-sm">Enter your email and we'll send a reset link</p>
            </div>

            {!submitted ? (
              <>
                <div className="grid grid-cols-2 gap-3 p-1.5 rounded-2xl mb-8 border" style={{ background: 'var(--card-2)', borderColor: 'var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => setRole('user')}
                    className={`py-3 rounded-xl font-bold text-sm transition-all ${role === 'user' ? 'btn-primary shadow-md' : 'text-muted hover:text-white'}`}
                  >
                    Client / User
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('professional')}
                    className={`py-3 rounded-xl font-bold text-sm transition-all ${role === 'professional' ? 'btn-primary shadow-md' : 'text-muted hover:text-white'}`}
                  >
                    Professional
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label className="input-label">Email Address</label>
                    <div className="input-group">
                      <Mail size={18} className="input-icon" />
                      <input
                        type="email"
                        required
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !email}
                    className="btn-primary w-full py-3.5 text-base font-bold flex items-center justify-center"
                  >
                    {loading ? (
                      <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center space-y-6">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto border border-green-500/20">
                  <Mail size={32} className="text-green-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Check your email</h3>
                  <p className="text-muted text-sm px-4">
                    We've sent a password reset link to <br/><span className="text-white font-medium">{email}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSubmitted(false)}
                  className="btn-outline w-full py-3"
                >
                  Try another email
                </button>
              </div>
            )}

            <div className="mt-8 text-center">
              <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold hover:underline" style={{ color: 'var(--gold)' }}>
                <ArrowLeft size={16} /> Back to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;












