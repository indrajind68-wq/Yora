import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Star, Video, Phone, MessageCircle, 
  Calendar, Clock, GraduationCap, Award,
  MapPin, Briefcase, User, LogOut,
  CheckCircle, Languages, ShieldCheck,
  Loader2, Zap, DollarSign, Package
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const ProfessionalProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [professional, setProfessional] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    fetchProfessional();
    fetchReviews();
  }, [id]);

  const fetchProfessional = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/professionals/${id}`);
      setProfessional(response.data.professional);
    } catch (error) {
      toast.error('Failed to load professional details');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    setReviewsLoading(true);
    try {
      const response = await api.get(`/reviews/professional/${id}`);
      setReviews(response.data.reviews || []);
    } catch (error) {
      console.error('Failed to load reviews:', error);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const formatProfession = (profession) => {
    const labels = {
      'doctor': 'Doctor',
      'lawyer': 'Lawyer',
      'ca': 'Chartered Accountant',
      'financial_planner': 'Financial Planner',
      'freelancer': 'Freelancer',
      'other': 'Other'
    };
    return labels[profession] || profession;
  };

  // Build list of all enabled services dynamically
  const getEnabledServices = (prof) => {
    const services = [];
    if (prof.services?.videoCall?.enabled) {
      services.push({
        key: 'videoCall',
        label: 'Video Consultation',
        desc: 'Face-to-face video session',
        icon: Video,
        iconBg: 'bg-blue-500/10',
        iconColor: 'text-blue-400',
        price: prof.services.videoCall.pricePerMinute,
        unit: '/min',
        extra: prof.services.videoCall.duration ? `${prof.services.videoCall.duration} min session` : null,
        bookRoute: `/user/appointment/${prof._id}`,
      });
    }
    if (prof.services?.phoneCall?.enabled) {
      services.push({
        key: 'phoneCall',
        label: 'Phone Consultation',
        desc: 'Voice call consultation',
        icon: Phone,
        iconBg: 'bg-green-500/10',
        iconColor: 'text-green-400',
        price: prof.services.phoneCall.pricePerMinute,
        unit: '/min',
        extra: null,
        bookRoute: `/user/appointment/${prof._id}`,
      });
    }
    if (prof.services?.messaging?.enabled) {
      services.push({
        key: 'messaging',
        label: 'Messaging Support',
        desc: 'Chat-based consultation',
        icon: MessageCircle,
        iconBg: 'bg-purple-500/10',
        iconColor: 'text-purple-400',
        price: prof.services.messaging.pricePerMonth,
        unit: '/month',
        extra: 'Unlimited messages',
        bookRoute: `/user/appointment/${prof._id}`,
      });
    }
    // Additional custom services
    (prof.additionalServices || []).filter(s => s.enabled).forEach(s => {
      services.push({
        key: s._id,
        label: s.serviceName,
        desc: s.description || 'Custom consultation service',
        icon: Package,
        iconBg: 'bg-yellow-500/10',
        iconColor: 'text-yellow-400',
        price: s.price,
        unit: `/ ${s.duration || 30} min`,
        extra: null,
        bookRoute: `/user/appointment/${prof._id}`,
        isAdditional: true,
      });
    });
    return services;
  };

  if (loading) {
    return (
      <div className="page min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-gold animate-spin" />
          <p className="text-muted">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="page min-h-screen flex items-center justify-center">
        <div className="card text-center max-w-md animate-scale-in">
          <div className="text-6xl mb-4">😕</div>
          <h2 className="text-2xl font-bold mb-2 text-gold-gradient">Professional Not Found</h2>
          <p className="text-muted mb-6">This professional doesn't exist or has been removed.</p>
          <button onClick={() => navigate('/user/professionals')} className="btn-primary w-full">
            Browse Professionals
          </button>
        </div>
      </div>
    );
  }

  const enabledServices = getEnabledServices(professional);

  return (
    <div className="page min-h-screen pb-12">
      <div className="container-app pt-8 max-w-7xl animate-fade-up">
        <button 
          onClick={() => navigate('/user/professionals')} 
          className="btn-ghost mb-8 flex items-center gap-2"
        >
          <ArrowLeft size={18} /> Back to Browse
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── LEFT: Main Info ──────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">
            {/* Hero Card */}
            <div className="card relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-r from-[var(--gold-dk)] to-[var(--bg)] opacity-20"></div>
              
              <div className="relative z-10 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                <div className="relative group">
                  <img
                    src={professional.profileImage || 'https://res.cloudinary.com/dsa4zu6en/image/upload/v1765163288/no-image_qkynm8.jpg'}
                    alt={professional.name}
                    className="w-32 h-32 rounded-2xl object-cover border-2 border-gold shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-transform duration-300 group-hover:scale-105"
                  />
                  {professional.isAvailable && (
                    <div className="absolute -bottom-2 -right-2 bg-[var(--bg)] rounded-full p-1">
                      <div className="bg-success w-4 h-4 rounded-full border-2 border-[var(--bg)] animate-pulse"></div>
                    </div>
                  )}
                </div>
                
                <div className="flex-1 w-full">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-bold text-gold-gradient mb-1">{professional.name}</h1>
                      <p className="text-gold text-lg mb-1">{professional.specialization}</p>
                      <p className="text-muted">{formatProfession(professional.profession)}</p>
                    </div>
                    {professional.isAvailable ? (
                      <span className="badge-success inline-flex items-center gap-1 self-start">
                        <CheckCircle size={14} /> Available Now
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20 self-start">
                        Unavailable
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-border/50 text-sm">
                    <div className="flex items-center gap-2">
                      <Briefcase className="text-gold" size={16} />
                      <span className="text-muted">Experience:</span>
                      <span className="font-semibold text-gold">{professional.experience} years</span>
                    </div>
                    {professional.rating?.average > 0 && (
                      <div className="flex items-center gap-2">
                        <Star className="text-warning fill-warning" size={16} />
                        <span className="font-semibold text-gold">{professional.rating.average.toFixed(1)}</span>
                        <span className="text-muted">({professional.rating.count} reviews)</span>
                      </div>
                    )}
                    {professional.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="text-danger" size={16} />
                        <span className="text-muted">{professional.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* About */}
            {professional.bio && (
              <div className="card-glass">
                <h2 className="text-xl font-bold text-gold mb-4 flex items-center gap-2 border-b border-border pb-3">
                  <User size={20} /> About
                </h2>
                <p className="text-muted leading-relaxed whitespace-pre-wrap">{professional.bio}</p>
              </div>
            )}

            {/* Services & Pricing — Full width on mobile */}
            <div className="card-glass lg:hidden">
              <ServicesPricingCard
                services={enabledServices}
                profId={id}
                navigate={navigate}
              />
            </div>

            {/* Education */}
            {professional.qualifications && professional.qualifications.length > 0 && (
              <div className="card-glass">
                <h2 className="text-xl font-bold text-gold mb-6 flex items-center gap-2 border-b border-border pb-3">
                  <GraduationCap size={20} /> Education & Qualifications
                </h2>
                <div className="space-y-6">
                  {professional.qualifications.map((qual, index) => (
                    <div key={index} className="relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:bg-gold before:rounded-full before:shadow-[0_0_8px_rgba(212,175,55,0.8)] after:absolute after:left-1 after:top-4 after:bottom-[-24px] after:w-px after:bg-border last:after:hidden">
                      <h3 className="font-semibold text-lg">{qual.degree}</h3>
                      <p className="text-muted">{qual.institution}</p>
                      {qual.year && <p className="text-gold-lt text-sm mt-1">{qual.year}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications */}
            {professional.certifications && professional.certifications.length > 0 && (
              <div className="card-glass">
                <h2 className="text-xl font-bold text-gold mb-6 flex items-center gap-2 border-b border-border pb-3">
                  <Award size={20} /> Certifications
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {professional.certifications.map((cert, index) => (
                    <div key={index} className="bg-[var(--bg-2)] p-4 rounded-xl border border-border hover:border-gold/30 transition-colors">
                      <h3 className="font-semibold mb-1 text-gold-lt">{cert.name}</h3>
                      {cert.issuedBy && <p className="text-muted text-sm">{cert.issuedBy}</p>}
                      {cert.year && <p className="text-gold/60 text-xs mt-2">{cert.year}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Languages */}
            {professional.languages && professional.languages.length > 0 && (
              <div className="card-glass">
                <h2 className="text-xl font-bold text-gold mb-4 flex items-center gap-2 border-b border-border pb-3">
                  <Languages size={20} /> Languages
                </h2>
                <div className="flex flex-wrap gap-2">
                  {professional.languages.map((lang, index) => (
                    <span key={index} className="px-4 py-1.5 bg-[var(--bg-2)] border border-gold/30 rounded-full text-sm font-medium text-gold-lt">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="card-glass">
              <h2 className="text-xl font-bold text-gold mb-6 flex items-center gap-2 border-b border-border pb-3">
                <Star size={20} className="text-warning fill-warning" /> Reviews & Ratings
              </h2>
              {reviewsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 text-gold animate-spin" />
                </div>
              ) : reviews.length > 0 ? (
                <div className="space-y-6">
                  {reviews.map((review) => (
                    <div key={review._id} className="border-b border-border pb-6 last:border-b-0 last:pb-0">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-semibold text-gold-lt">{review.user?.name || 'Anonymous'}</p>
                          <div className="flex items-center gap-1 mt-1">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} size={14} className={i < review.rating ? 'text-warning fill-warning' : 'text-muted'} />
                            ))}
                          </div>
                        </div>
                        <span className="text-muted text-sm">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-muted">{review.comment}</p>
                      {review.professionalResponse && (
                        <div className="mt-4 ml-6 p-4 bg-[var(--bg-2)] rounded-xl border border-gold/20 relative">
                          <div className="absolute -left-2 top-4 w-4 h-px bg-gold/20"></div>
                          <p className="text-xs text-gold uppercase tracking-wider mb-2 font-bold">Response from professional</p>
                          <p className="text-sm text-muted">{review.professionalResponse}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Star size={48} className="text-muted mx-auto mb-4 opacity-50" />
                  <p className="text-muted font-medium">No reviews yet</p>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Sticky Sidebar ─────────────────────────────── */}
          <div className="lg:col-span-1 hidden lg:block">
            <div className="sticky top-24 space-y-6">
              <div className="card-gold p-1">
                <div className="bg-[var(--bg)] rounded-xl p-6 h-full w-full">
                  <ServicesPricingCard
                    services={enabledServices}
                    profId={id}
                    navigate={navigate}
                  />
                </div>
              </div>

              {/* Quick Info */}
              <div className="card-glass">
                <h3 className="font-bold mb-4 text-gold text-lg">Quick Info</h3>
                <div className="space-y-4 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-2)] flex items-center justify-center">
                      <ShieldCheck className="text-success" size={16} />
                    </div>
                    <span className="text-muted font-medium">Verified Professional</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-2)] flex items-center justify-center">
                      <Clock className="text-blue-400" size={16} />
                    </div>
                    <span className="text-muted font-medium">Quick Response</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-2)] flex items-center justify-center">
                      <Award className="text-warning" size={16} />
                    </div>
                    <span className="text-muted font-medium">{professional.experience}+ Years Experience</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Services & Pricing Card Component ───────────────────────────────────── */
const ServicesPricingCard = ({ services, profId, navigate }) => {
  return (
    <>
      <h2 className="text-xl font-bold text-gold mb-1 border-b border-border pb-3">
        Services & Pricing
      </h2>
      <p className="text-muted text-xs mb-5">Select a service to book an appointment</p>

      {services.length === 0 ? (
        /* No services configured */
        <div className="text-center py-8">
          <div className="w-14 h-14 rounded-2xl bg-[var(--bg-2)] border border-border flex items-center justify-center mx-auto mb-4">
            <DollarSign size={24} className="text-muted opacity-50" />
          </div>
          <p className="font-semibold text-sm mb-1" style={{ color: 'var(--text)' }}>
            No services listed yet
          </p>
          <p className="text-muted text-xs">
            This professional hasn't set up services yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((svc) => {
            const Icon = svc.icon;
            return (
              <button
                key={svc.key}
                onClick={() => navigate(`/user/appointment/${profId}`)}
                className="group w-full border border-border rounded-xl p-4 hover:border-gold/60 hover:bg-[var(--bg-2)] transition-all duration-200 text-left"
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className={`p-2 ${svc.iconBg} rounded-lg group-hover:scale-110 transition-transform flex-shrink-0`}>
                    <Icon className={svc.iconColor} size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm mb-0.5" style={{ color: 'var(--text)' }}>
                      {svc.label}
                    </h3>
                    <p className="text-muted text-xs truncate">{svc.desc}</p>
                  </div>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-border/50">
                  <div>
                    {svc.price > 0 ? (
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl font-bold text-gold">₹{svc.price}</span>
                        <span className="text-muted text-xs">{svc.unit}</span>
                      </div>
                    ) : (
                      <span className="text-sm font-semibold text-success">Free / Negotiable</span>
                    )}
                    {svc.extra && (
                      <p className="text-muted text-xs mt-0.5">{svc.extra}</p>
                    )}
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gold/10 text-gold border border-gold/20 group-hover:bg-gold group-hover:text-black transition-colors">
                    Book →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Book Appointment CTA */}
      <button
        onClick={() => navigate(`/user/appointment/${profId}`)}
        className="btn-primary w-full mt-6 flex items-center justify-center gap-2 py-4"
      >
        <Calendar size={18} />
        Book Appointment
      </button>
    </>
  );
};

export default ProfessionalProfile;












