import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShieldCheck, Briefcase, User, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/BrandLogo';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, loginWithGoogle, user, isAuthenticated, loading: authLoading } = useAuth();

  const initialRole = searchParams.get('role') === 'professional' ? 'professional' : 'user';
  const [role, setRole] = useState(initialRole);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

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

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    const result = await loginWithGoogle(role);
    setGoogleLoading(false);
    if (result?.success) {
      const target =
        result.user?.role === 'professional' ? '/professional/dashboard' : '/user/home';
      navigate(target, { replace: true });
    }
  };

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
              Sign in instantly with Google or manage your MyCarePe account.
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-2 p-1 rounded-xl mb-5"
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

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2.5 mb-5 transition-opacity disabled:opacity-60"
            style={{
              background: '#F5F5F2',
              color: '#08090A',
            }}
          >
            {googleLoading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
            <span className="text-xs" style={{ color: 'var(--muted-2)' }}>
              OR
            </span>
            <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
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
                  Sign in with Email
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
