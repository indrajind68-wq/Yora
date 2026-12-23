import React, { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ArrowRight, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import BrandLogo from '../../components/BrandLogo';

const ResetPassword = () => {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const role = searchParams.get('role') || 'user';
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (password.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }

    try {
      setLoading(true);
      await api.put(`/auth/reset-password/${token}`, { password, role });
      setSuccess(true);
      toast.success('Password reset successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reset password. Token may be expired.');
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
              Create your new <br />
              <span className="text-gold-gradient">Secure Password</span>
            </h1>
            <p className="text-lg text-muted max-w-md">
              Choose a strong password that you haven't used before to protect your premium account.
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
              <h2 className="text-3xl font-extrabold mb-2">Reset Password</h2>
              <p className="text-muted text-sm">Please enter your new password</p>
            </div>

            {!success ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="input-label">New Password</label>
                  <div className="input-group">
                    <Lock size={18} className="input-icon" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="input-label">Confirm Password</label>
                  <div className="input-group">
                    <Lock size={18} className="input-icon" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !password || !confirmPassword}
                  className="btn-primary w-full py-3.5 text-base font-bold flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <>Update Password <ArrowRight size={18} /></>
                  )}
                </button>
              </form>
            ) : (
              <div className="text-center space-y-6">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto border border-green-500/20">
                  <CheckCircle size={32} className="text-green-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Password Updated!</h3>
                  <p className="text-muted text-sm">
                    Your password has been successfully reset. You can now log in with your new password.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/login')}
                  className="btn-primary w-full py-3"
                >
                  Go to Login
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;












