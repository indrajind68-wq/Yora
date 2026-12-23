import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../utils/api";
import toast from "react-hot-toast";
import {
  Mail, Lock, User, Phone, Briefcase, CheckCircle2, ShieldCheck,
  Award, ArrowRight, KeyRound, Sparkles, AlertCircle
} from "lucide-react";
import BrandLogo from "../../components/BrandLogo";
import ThemeToggle from "../../components/ThemeToggle";

const Register = () => {
  const navigate = useNavigate();
  const { register, loginWithGoogle, user, isAuthenticated, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const [googleLoading, setGoogleLoading] = useState(false);

  const initialRoleParam = searchParams.get("role");
  const [role, setRole] = useState(
    initialRoleParam === "professional" ? "professional" : "user",
  );
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    profession: "doctor",
    specialization: "",
    experience: "",
    bio: "",
  });

  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpVerifyLoading, setOtpVerifyLoading] = useState(false);
  const [otpValue, setOtpValue] = useState("");

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated && user) {
      const redirectPath =
        user.role === "professional" ? "/professional/dashboard" : "/user/home";
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  if (authLoading) {
    return (
      <div className="page min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  const professions = [
    { value: "doctor", label: "Doctor" },
    { value: "lawyer", label: "Lawyer" },
    { value: "ca", label: "Chartered Accountant" },
    { value: "financial_planner", label: "Financial Planner" },
    { value: "freelancer", label: "Freelancer" },
    { value: "other", label: "Other" },
  ];

  const handleChange = (e) => {
    if (e.target.name === "email") {
      setOtpSent(false);
      setOtpVerified(false);
      setOtpValue("");
    }
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSendOtp = async () => {
    const email = formData.email.trim();

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error("Enter a valid email address");
      return;
    }

    setOtpLoading(true);
    try {
      const response = await api.post("/auth/send-otp", { email, role });
      setOtpSent(true);
      setOtpVerified(false);
      setOtpValue("");
      toast.success(response.data.message || "OTP sent successfully to email");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send OTP");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const email = formData.email.trim();
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error("Enter a valid email address");
      return;
    }

    if (!otpValue.trim()) {
      toast.error("Enter the OTP received in your email");
      return;
    }

    setOtpVerifyLoading(true);
    try {
      const response = await api.post("/auth/verify-otp", { email, role, otp: otpValue });
      setOtpVerified(true);
      toast.success(response.data.message || "Email verified successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "OTP verification failed");
    } finally {
      setOtpVerifyLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (!otpVerified) {
      toast.error("Please verify your email address before creating an account");
      return;
    }

    setLoading(true);

    const userData = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
    };

    if (role === "professional") {
      userData.profession = formData.profession;
      userData.specialization = formData.specialization;
      userData.experience = parseInt(formData.experience) || 0;
      userData.bio = formData.bio;
    }

    const result = await register(userData, role);

    if (result.success) {
      const redirectPath = role === "professional" ? "/professional/dashboard" : "/user/home";
      navigate(redirectPath);
    }

    setLoading(false);
  };

  const currentStep = otpVerified ? 3 : (otpSent ? 2 : 1);

  return (
    <div className="page min-h-screen flex flex-col justify-between">
      {/* Header */}
      <header className="navbar-glass sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
        <BrandLogo showText textSize="text-2xl" />
        <ThemeToggle />
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Panel */}
          <div className="hidden lg:block lg:col-span-5 space-y-8 pr-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border" style={{ background: 'var(--gold-pale)', borderColor: 'var(--border-2)' }}>
              <Sparkles size={16} className="text-gold" />
              <span className="text-sm font-semibold text-gold">Verified Registration</span>
            </div>

            <h1 className="text-4xl font-extrabold leading-tight">
              Create Your <span className="text-gold-gradient">Account</span>
            </h1>

            <p className="text-muted text-base leading-relaxed">
              {role === 'professional'
                ? "Join hundreds of top practitioners providing premium 1-on-1 consultations across India."
                : "Get instant access to top astrologers, lawyers, doctors, and CAs with zero wait time."}
            </p>

            {/* Step Progress Indicators */}
            <div className="space-y-4 pt-4">
              <div className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${currentStep === 1 ? 'border-gold bg-gold-pale' : 'border-border'}`}>
                <div className={`step-dot ${currentStep > 1 ? 'done' : (currentStep === 1 ? 'active' : '')}`}>1</div>
                <div>
                  <p className="font-bold text-sm">Fill Account Details</p>
                  <p className="text-xs text-muted">Provide your basic info and valid email address.</p>
                </div>
              </div>
              <div className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${currentStep === 2 ? 'border-gold bg-gold-pale' : 'border-border'}`}>
                <div className={`step-dot ${currentStep > 2 ? 'done' : (currentStep === 2 ? 'active' : '')}`}>2</div>
                <div>
                  <p className="font-bold text-sm">Verify Email OTP</p>
                  <p className="text-xs text-muted">Instant verification code sent to your inbox.</p>
                </div>
              </div>
              <div className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${currentStep === 3 ? 'border-gold bg-gold-pale' : 'border-border'}`}>
                <div className={`step-dot ${currentStep === 3 ? 'done' : ''}`}>3</div>
                <div>
                  <p className="font-bold text-sm">Complete Account</p>
                  <p className="text-xs text-muted">Set your password and enter the dashboard.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7 w-full">
            <div className="card-glass p-8 sm:p-10 shadow-2xl">
              
              <div className="text-center mb-8">
                <h2 className="text-3xl font-extrabold mb-2">Get Started</h2>
                <p className="text-muted text-sm">Choose account type and complete verification</p>
              </div>

              {/* Role Toggle Cards */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div
                  onClick={() => setRole('user')}
                  className={`card-hover p-4 text-center cursor-pointer border-2 transition-all ${role === 'user' ? 'border-gold bg-gold-pale' : 'border-border'}`}
                >
                  <User size={24} className={`mx-auto mb-2 ${role === 'user' ? 'text-gold' : 'text-muted'}`} />
                  <p className="font-bold text-sm">Client / User</p>
                  <p className="text-xs text-muted mt-0.5">Book consultations</p>
                </div>
                <div
                  onClick={() => setRole('professional')}
                  className={`card-hover p-4 text-center cursor-pointer border-2 transition-all ${role === 'professional' ? 'border-gold bg-gold-pale' : 'border-border'}`}
                >
                  <Briefcase size={24} className={`mx-auto mb-2 ${role === 'professional' ? 'text-gold' : 'text-muted'}`} />
                  <p className="font-bold text-sm">Professional</p>
                  <p className="text-xs text-muted mt-0.5">Provide consultations</p>
                </div>
              </div>

              {/* Instant Google Sign-In (Firebase Auth) */}
              <div className="mb-6">
                <button
                  type="button"
                  onClick={async () => {
                    setGoogleLoading(true);
                    const result = await loginWithGoogle(role);
                    setGoogleLoading(false);
                    if (result?.success) {
                      navigate(result.user?.role === 'professional' ? '/professional/dashboard' : '/user/home', { replace: true });
                    }
                  }}
                  disabled={googleLoading}
                  className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2.5 transition-opacity disabled:opacity-60"
                  style={{ background: '#F5F5F2', color: '#08090A' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  {googleLoading ? 'Connecting...' : 'Continue with Google (Instant Verified)'}
                </button>
                <div className="flex items-center gap-3 mt-5">
                  <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
                  <span className="text-xs" style={{ color: 'var(--muted-2)' }}>OR USE EMAIL OTP</span>
                  <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Full Name */}
                <div>
                  <label className="input-label">Full Name</label>
                  <div className="input-group">
                    <User size={18} className="input-icon" />
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="John Doe"
                      value={formData.name}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Email with Send OTP Button */}
                <div>
                  <label className="input-label">Email Address</label>
                  <div className="flex gap-2">
                    <div className="input-group flex-1">
                      <Mail size={18} className="input-icon" />
                      <input
                        type="email"
                        name="email"
                        required
                        disabled={otpVerified}
                        placeholder="john@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        className="input-field"
                      />
                    </div>
                    {!otpVerified && (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={otpLoading || !formData.email}
                        className="btn-secondary btn-sm whitespace-nowrap"
                      >
                        {otpLoading ? <div className="spinner-sm" /> : (otpSent ? 'Resend' : 'Send OTP')}
                      </button>
                    )}
                  </div>
                </div>

                {/* OTP Verification Field */}
                {otpSent && !otpVerified && (
                  <div className="p-4 rounded-2xl border bg-gold-pale animate-fade-down" style={{ borderColor: 'var(--gold)' }}>
                    <label className="input-label text-gold">Enter OTP sent to email</label>
                    <div className="flex gap-2">
                      <div className="input-group flex-1">
                        <KeyRound size={18} className="input-icon text-gold" />
                        <input
                          type="text"
                          placeholder="Enter 6-digit OTP"
                          value={otpValue}
                          onChange={(e) => setOtpValue(e.target.value)}
                          className="input-field border-gold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpVerifyLoading || !otpValue}
                        className="btn-primary btn-sm whitespace-nowrap"
                      >
                        {otpVerifyLoading ? <div className="spinner-sm" /> : 'Verify'}
                      </button>
                    </div>
                  </div>
                )}

                {/* OTP Verified Success Chip */}
                {otpVerified && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-success-bg border border-success text-success text-sm font-semibold">
                    <CheckCircle2 size={18} />
                    <span>Email Verified Successfully</span>
                  </div>
                )}

                {/* Phone */}
                <div>
                  <label className="input-label">Phone Number</label>
                  <div className="input-group">
                    <Phone size={18} className="input-icon" />
                    <input
                      type="tel"
                      name="phone"
                      required
                      placeholder="+91 9876543210"
                      value={formData.phone}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Professional Fields */}
                {role === 'professional' && (
                  <div className="space-y-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
                    <h4 className="text-base font-bold text-gold">Professional Qualifications</h4>
                    
                    <div>
                      <label className="input-label">Profession Category</label>
                      <select
                        name="profession"
                        value={formData.profession}
                        onChange={handleChange}
                        className="input-field"
                      >
                        {professions.map((p) => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="input-label">Specialization</label>
                        <input
                          type="text"
                          name="specialization"
                          placeholder="e.g. Vedic Astrology, Corporate Law"
                          value={formData.specialization}
                          onChange={handleChange}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="input-label">Years of Experience</label>
                        <input
                          type="number"
                          name="experience"
                          placeholder="e.g. 5"
                          value={formData.experience}
                          onChange={handleChange}
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="input-label">Short Bio</label>
                      <textarea
                        name="bio"
                        rows="3"
                        placeholder="Tell clients about your background and expertise..."
                        value={formData.bio}
                        onChange={handleChange}
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                {/* Password Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="input-label">Password</label>
                    <div className="input-group">
                      <Lock size={18} className="input-icon" />
                      <input
                        type="password"
                        name="password"
                        required
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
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
                        name="confirmPassword"
                        required
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading || !otpVerified}
                  className="btn-primary btn-lg w-full mt-4"
                >
                  {loading ? <><div className="spinner-sm" /> Creating Account...</> : <>Complete Registration <ArrowRight size={18} /></>}
                </button>
              </form>

              <div className="mt-8 pt-6 border-t text-center text-sm text-muted" style={{ borderColor: 'var(--border)' }}>
                Already have an account?{' '}
                <Link to="/login" className="text-gold font-bold hover:underline">
                  Sign In
                </Link>
              </div>

            </div>
          </div>

        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted border-t" style={{ borderColor: 'var(--border)' }}>
        © {new Date().getFullYear()} MyCarepe Technologies. All rights reserved.
      </footer>
    </div>
  );
};

export default Register;












