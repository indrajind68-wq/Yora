import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShieldCheck, Briefcase, User, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/BrandLogo';

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, user, isAuthenticated, loading: authLoading } = useAuth();

  const initialRole = searchParams.get('role') === 'professional' ? 'professional' : 'user';
  const [role, setRole] = useState(initialRole);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'professional' ? '/professional/dashboard' : '/user/home', {
        replace: true,
      });
    }
  }, [isAuthenticated, user, navigate]);

  if (authLoading) {
    return (
      <div className="page min-h-screen flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await login(formData.email.trim(), formData.password, role);
    setSubmitting(false);

    if (result?.success) {
      const target =
        result.user?.role === 'professional' ? '/professional/dashboard' : '/user/home';
      navigate(target, { replace: true });
    }
  };

  return (
    <div
      className="page min-h-screen flex items-center justify-center px-4 py-12"
      style={{ background: 'var(--bg)' }}
    >
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <BrandLogo to="/" showText={true} textSize="text-2xl" />
        </div>

        <div
          className="rounded-2xl p-6 sm:p-8"
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
          }}
        >
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text)' }}>
              Welcome back
            </h1>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Sign in to manage consultations, trust agreements, and payments.
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-2 p-1 rounded-xl mb-6"
            style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}
          >
            <button
              type="button"
              onClick={() => setRole('user')}
              className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all"
              style={{
                background: role === 'user' ? 'var(--gold-pale-2)' : 'transparent',
                color: role === 'user' ? 'var(--gold-hi)' : 'var(--muted)',
                border:
                  role === 'user' ? '1px solid var(--border-gold)' : '1px solid transparent',
              }}
            >
              <User size={16} />
              Client
            </button>
            <button
              type="button"
              onClick={() => setRole('professional')}
              className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all"
              style={{
                background: role === 'professional' ? 'var(--gold-pale-2)' : 'transparent',
                color: role === 'professional' ? 'var(--gold-hi)' : 'var(--muted)',
                border:
                  role === 'professional'
                    ? '1px solid var(--border-gold)'
                    : '1px solid transparent',
              }}
            >
              <Briefcase size={16} />
              Professional
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--text-2)' }}
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--muted-2)' }}
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-colors"
                  style={{
                    background: 'var(--bg-2)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-2)' }}
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium hover:underline"
                  style={{ color: 'var(--gold)' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--muted-2)' }}
                />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-colors"
                  style={{
                    background: 'var(--bg-2)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-opacity disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, #D4AF37, #B8860B)',
                color: '#08090A',
              }}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div
            className="mt-6 pt-5 flex items-center justify-center gap-2 text-xs"
            style={{ borderTop: '1px solid var(--border)', color: 'var(--muted)' }}
          >
            <ShieldCheck size={14} style={{ color: 'var(--gold)' }} />
            <span>Protected by MyCarePe Trust Infrastructure</span>
          </div>

          <p className="text-center text-sm mt-5" style={{ color: 'var(--muted)' }}>
            New to MyCarePe?{' '}
            <Link
              to={`/register?role=${role}`}
              className="font-semibold hover:underline"
              style={{ color: 'var(--gold-hi)' }}
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
