import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Stethoscope, 
  Scale, 
  ChartNoAxesCombined, 
  ShieldCheck, 
  Lock, 
  Clock, 
  BadgeCheck,
  BriefcaseBusiness,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Users
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import api from '../../utils/api';

const Landing = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [professionals, setProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Redirect logged-in users to their respective home/dashboard
  useEffect(() => {
    if (isAuthenticated && user) {
      const redirectPath = user.role === 'professional' 
        ? '/professional/dashboard' 
        : '/user/home';
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    const fetchProfessionals = async () => {
      try {
        const res = await api.get('/professionals');
        const fetched = res.data?.professionals || res.data?.data || (Array.isArray(res.data) ? res.data : []);
        const filtered = fetched.filter(p => !['lawyer', 'ca', 'financial_planner'].includes(p.profession));
        setProfessionals(filtered.slice(0, 6));
      } catch (err) {
        console.error('Failed to fetch professionals:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfessionals();
  }, []);

  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const elem = document.getElementById(location.hash.slice(1));
      if (elem) {
        elem.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location]);

  if (isAuthenticated) return null;

  return (
    <div className="page min-h-screen relative overflow-hidden" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      {/* Section 1: Navbar */}
      <Navbar />

      {/* Section 2: Hero */}
      <section className="relative pt-32 pb-20" style={{ background: 'var(--bg)' }}>
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[0%] left-1/2 -translate-x-1/2 w-[600px] h-[500px] rounded-full blur-[120px] opacity-10" style={{ background: 'radial-gradient(circle, var(--text) 0%, transparent 70%)' }}></div>
        </div>
        
        <div className="container-app relative z-10 text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border glass-pill mb-8" style={{ borderColor: 'var(--border)' }}>
            <Users size={14} className="text-muted" />
            <span className="text-xs font-semibold tracking-wide uppercase text-muted">Trusted by 10,000+ users</span>
          </div>
          
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black mb-6 tracking-tight max-w-4xl mx-auto leading-tight font-heading text-white">
            Find the right professional for what matters most
          </h2>
          
          <p className="text-lg sm:text-xl mb-10 max-w-2xl mx-auto text-muted font-normal leading-relaxed">
            Connect with verified doctors, consultants, and freelance experts. Real consultations, real outcomes.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-14">
            <Link to="/login" className="btn-primary text-base px-8 py-3.5 w-full sm:w-auto font-bold flex items-center justify-center gap-2">
              Browse Professionals <ArrowRight size={18} />
            </Link>
            <a href="#services" className="btn-ghost text-base px-6 py-3.5 w-full sm:w-auto flex items-center justify-center font-bold text-white">
              How it works
            </a>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12 text-sm font-semibold text-muted">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-muted" />
              <span>500+ Verified Experts</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-muted" />
              <span>Secure Payments</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-muted" />
              <span>Instant Booking</span>
            </div>
          </div>
        </div>
      </section>

      {/* SEO Section: Core Value Proposition */}
      <section className="py-24 border-b relative overflow-hidden" style={{ background: 'var(--bg-2)', borderColor: 'var(--border)' }}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-gold/5 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="container-app relative z-10">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/20 bg-gold/5 text-gold text-xs font-bold tracking-wider uppercase mb-4">
              <ShieldCheck size={14} /> Trust Infrastructure
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-6 font-heading tracking-tight">
              Trust Infrastructure & Instant Payment Recovery for <span className="text-gold">Professional Services</span>
            </h1>
            <p className="text-base sm:text-lg text-muted max-w-3xl mx-auto leading-relaxed">
              MyCarePe helps doctors, consultants, and experts get paid instantly and eliminate bad debt. 
              Our payment escrow secures client funds upfront, while multi-service agreements guarantee that milestones are fulfilled with complete transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            <div className="p-8 rounded-3xl border bg-gradient-to-br from-card to-[#0A0B0C] hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 relative overflow-hidden group" style={{ borderColor: 'var(--border)' }}>
              <div className="w-12 h-12 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold mb-6 group-hover:scale-110 transition-transform">
                <Lock size={22} strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-bold text-white mb-3 font-heading group-hover:text-gold transition-colors">Payment Escrow</h2>
              <p className="text-sm text-muted leading-relaxed">Securely hold client funds in escrow before starting any engagement. Guaranteed peace of mind and payment protection for both parties.</p>
            </div>

            <div className="p-8 rounded-3xl border bg-gradient-to-br from-card to-[#0A0B0C] hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 relative overflow-hidden group" style={{ borderColor: 'var(--border)' }}>
              <div className="w-12 h-12 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold mb-6 group-hover:scale-110 transition-transform">
                <Clock size={22} strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-bold text-white mb-3 font-heading group-hover:text-gold transition-colors">Instant Settlement</h2>
              <p className="text-sm text-muted leading-relaxed">Receive your earnings immediately upon milestone approval or consultation finish. Bypass net 30/45 payment cycles completely.</p>
            </div>

            <div className="p-8 rounded-3xl border bg-gradient-to-br from-card to-[#0A0B0C] hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 relative overflow-hidden group" style={{ borderColor: 'var(--border)' }}>
              <div className="w-12 h-12 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold mb-6 group-hover:scale-110 transition-transform">
                <BadgeCheck size={22} strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-bold text-white mb-3 font-heading group-hover:text-gold transition-colors">Trust Score Building</h2>
              <p className="text-sm text-muted leading-relaxed">Build a verifiable public history with every successfully completed milestone, helping you win higher-ticket clients and charge premium rates.</p>
            </div>

            <div className="p-8 rounded-3xl border bg-gradient-to-br from-card to-[#0A0B0C] hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 relative overflow-hidden group" style={{ borderColor: 'var(--border)' }}>
              <div className="w-12 h-12 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold mb-6 group-hover:scale-110 transition-transform">
                <ShieldCheck size={22} strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-bold text-white mb-3 font-heading group-hover:text-gold transition-colors">Client Verification</h2>
              <p className="text-sm text-muted leading-relaxed">Filter out high-risk counterparties with up-front verification and deposits before you invest valuable time into a project.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Featured Professionals */}
      <section id="professionals" className="py-20" style={{ background: 'var(--bg-2)' }}>
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 font-heading">Meet our experts</h2>
            <p className="text-muted text-lg">Real professionals, verified credentials</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              [...Array(6)].map((_, i) => (
                <div key={i} className="pro-card p-6 rounded-2xl skeleton h-64 border" style={{ borderColor: 'var(--border)' }}></div>
              ))
            ) : professionals.length === 0 ? (
              <div className="col-span-full text-center py-12 text-muted">
                <p>No professionals available at the moment.</p>
              </div>
            ) : (
              professionals.map(pro => (
                <div key={pro._id} className="pro-card p-6 rounded-2xl border flex flex-col items-center text-center bg-card hover:-translate-y-1 hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 relative overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full blur-[40px] pointer-events-none"></div>
                  
                  <div className="avatar-lg rounded-full flex items-center justify-center text-xl font-bold text-white mb-4 border border-gold/20 shadow-inner relative z-10" style={{ background: 'var(--bg-2)', width: '64px', height: '64px' }}>
                    {pro.image ? <img src={pro.image} alt={pro.name} className="w-full h-full object-cover rounded-full" /> : (pro.name?.charAt(0) || 'P')}
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1 font-heading relative z-10 group-hover:text-gold transition-colors">{pro.name || 'Professional'}</h3>
                  <span className="text-[10px] font-extrabold tracking-wider uppercase bg-gold/10 text-gold border border-gold/20 shadow-sm mb-3 px-2 py-0.5 rounded relative z-10">{pro.profession || 'Expert'}</span>
                  <p className="text-sm text-muted mb-6 line-clamp-2 relative z-10">{pro.specialization || 'Consultant'} {pro.experience ? `• ${pro.experience} yrs exp` : ''}</p>
                  
                  <div className="mt-auto w-full pt-4 border-t flex items-center justify-between relative z-10" style={{ borderColor: 'var(--border)' }}>
                    <div className="text-left">
                      <div className="text-[10px] text-muted uppercase font-semibold">Consultation</div>
                      <div className="text-lg font-bold text-white flex items-center gap-0.5"><span className="text-gold">₹</span>{pro.consultationFee || pro.pricing?.consultation || 500}</div>
                    </div>
                    <Link to={isAuthenticated ? `/professionals/${pro._id}` : '/login'} className="btn-primary py-2 px-4 text-sm font-bold shadow-lg shadow-gold/10 hover:shadow-gold/20 hover:scale-105 transition-all">
                      View Profile
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Section 4: Primary Services */}
      <section id="services" className="py-20" style={{ background: 'var(--bg)' }}>
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 font-heading">Our Services</h2>
            <p className="text-muted text-lg">Expert help across every area of your life</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="service-card p-6 rounded-2xl border flex flex-col h-full bg-card hover:-translate-y-1 transition-transform cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => navigate('/login')}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--bg-2)' }}>
                <Stethoscope size={24} className="text-white" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Medical Consultation</h4>
              <p className="text-sm text-muted mb-6 flex-1">Connect with certified doctors for online consultations, diagnoses, and health guidance</p>
              <span className="text-sm font-bold text-gold flex items-center gap-1 mt-auto">Consult Now <ArrowRight size={16} /></span>
            </div>

            {/* <div className="service-card p-6 rounded-2xl border flex flex-col h-full bg-card hover:-translate-y-1 transition-transform cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => navigate('/login')}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--bg-2)' }}>
                <Scale size={24} className="text-white" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Legal Advice</h4>
              <p className="text-sm text-muted mb-6 flex-1">Get clarity on legal matters with experienced lawyers who understand your rights</p>
              <span className="text-sm font-bold text-gold flex items-center gap-1 mt-auto">Consult Now <ArrowRight size={16} /></span>
            </div>

            <div className="service-card p-6 rounded-2xl border flex flex-col h-full bg-card hover:-translate-y-1 transition-transform cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => navigate('/login')}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--bg-2)' }}>
                <ChartNoAxesCombined size={24} className="text-white" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Financial Planning</h4>
              <p className="text-sm text-muted mb-6 flex-1">Plan your finances with CAs and financial advisors you can trust</p>
              <span className="text-sm font-bold text-gold flex items-center gap-1 mt-auto">Consult Now <ArrowRight size={16} /></span>
            </div> */}

            <div className="service-card p-6 rounded-2xl border flex flex-col h-full bg-card hover:-translate-y-1 transition-transform cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => navigate('/login')}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--bg-2)' }}>
                <BriefcaseBusiness size={24} className="text-white" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Freelance & Consulting</h4>
              <p className="text-sm text-muted mb-6 flex-1">Hire verified developers, designers, and specialists with protected milestone escrow</p>
              <span className="text-sm font-bold text-gold flex items-center gap-1 mt-auto">Consult Now <ArrowRight size={16} /></span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Why MyCarePe */}
      <section id="why-us" className="py-20" style={{ background: 'var(--bg-2)' }}>
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 font-heading">Why professionals choose MyCarePe</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white mb-4" style={{ background: 'var(--bg)' }}>
                <ShieldCheck size={24} />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Verified Credentials</h4>
              <p className="text-sm text-muted leading-relaxed">Every professional is background checked and credential-verified before joining</p>
            </div>
            
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white mb-4" style={{ background: 'var(--bg)' }}>
                <Lock size={24} />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Secure & Private</h4>
              <p className="text-sm text-muted leading-relaxed">Your consultations and personal data are protected with end-to-end encryption</p>
            </div>
            
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white mb-4" style={{ background: 'var(--bg)' }}>
                <Clock size={24} />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Instant Availability</h4>
              <p className="text-sm text-muted leading-relaxed">Book same-day appointments. Video, phone, or message — you choose</p>
            </div>
            
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white mb-4" style={{ background: 'var(--bg)' }}>
                <BadgeCheck size={24} />
              </div>
              <h4 className="text-lg font-bold text-white mb-2 font-heading">Transparent Pricing</h4>
              <p className="text-sm text-muted leading-relaxed">No hidden fees. See exactly what you pay before booking</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Business Tools */}
      <section className="py-20 border-t" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
        <div className="container-app">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 font-heading">Business Protection Tools</h2>
            <p className="text-muted text-base">Built for freelancers, consultants and business owners</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="p-6 rounded-2xl border flex items-start gap-4 bg-card" style={{ borderColor: 'var(--border)' }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'var(--bg-2)' }}>
                <BriefcaseBusiness size={20} className="text-white" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-white mb-2 font-heading">Trust Agreements</h4>
                <p className="text-sm text-muted mb-4 leading-relaxed">Create legally structured agreements with milestone tracking, digital signatures, and secure documentation.</p>
                <Link to="/login" className="text-sm font-bold text-white flex items-center gap-1 hover:text-gold transition-colors">
                  Learn More <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            <div className="p-6 rounded-2xl border flex items-start gap-4 bg-card" style={{ borderColor: 'var(--border)' }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'var(--bg-2)' }}>
                <ShieldAlert size={20} className="text-white" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-white mb-2 font-heading">Payment Recovery</h4>
                <p className="text-sm text-muted mb-4 leading-relaxed">Recover unpaid invoices with our structured recovery system and legal escalation support.</p>
                <Link to="/login" className="text-sm font-bold text-white flex items-center gap-1 hover:text-gold transition-colors">
                  Learn More <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: CTA Banner */}
      <section className="py-20" style={{ background: 'var(--bg)' }}>
        <div className="container-app">
          <div className="rounded-3xl p-10 md:p-16 text-center border relative overflow-hidden" style={{ background: 'var(--bg-2)', borderColor: 'var(--border)' }}>
            <div className="absolute top-0 right-0 w-64 h-64 opacity-5 blur-[100px] rounded-full" style={{ background: 'var(--gold)' }}></div>
            
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 font-heading">Ready to get started?</h2>
              <p className="text-lg text-muted mb-10">Join thousands of users connecting with verified professionals every day.</p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register" className="btn-primary px-8 py-3.5 font-bold">Create Free Account</Link>
                <Link to="/login" className="btn-secondary px-8 py-3.5 font-bold bg-card border hover:bg-card-2" style={{ borderColor: 'var(--border)' }}>Browse Professionals</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Footer */}
      <footer className="py-12 border-t" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
        <div className="container-app">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
               <div className="text-xl font-bold text-white mb-4 font-heading">MyCarePe</div>
               <p className="text-sm text-muted mb-4 max-w-sm">Professional services marketplace connecting you with verified experts.</p>
               <div className="text-xs text-muted">© {new Date().getFullYear()} MyCarePe. All rights reserved.</div>
            </div>
            
            <div>
               <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Services</h4>
               <ul className="space-y-3 text-sm text-muted">
                 <li><Link to="/login" className="hover:text-gold transition-colors">Medical</Link></li>
                 <li><Link to="/login" className="hover:text-gold transition-colors">Freelance & Consulting</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Company</h4>
               <ul className="space-y-3 text-sm text-muted">
                 <li><Link to="/terms-and-conditions" className="hover:text-gold transition-colors">Terms of Service</Link></li>
                 <li><Link to="/privacy-policy" className="hover:text-gold transition-colors">Privacy Policy</Link></li>
                 <li><Link to="/refund-policy" className="hover:text-gold transition-colors">Refund Policy</Link></li>
                 <li><Link to="/contact-us" className="hover:text-gold transition-colors">Contact Us</Link></li>
               </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;












