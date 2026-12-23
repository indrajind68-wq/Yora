import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Search, Stethoscope, Scale, Calculator, ChartNoAxesCombined, Laptop, 
  Video, Phone, MessageSquare, Star, Clock, BadgeCheck, ArrowLeft, Filter, UserRound 
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const BrowseProfessionals = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [professionals, setProfessionals] = useState([]);
  const [filteredProfessionals, setFilteredProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();

  // Map incoming categories to profession filter values
  const getInitialProfession = () => {
    const category = location.state?.category;
    if (category === 'medical') return 'doctor';
    if (category === 'freelancer' || category === 'freelance') return 'freelancer';
    return 'all';
  };

  const [selectedProfession, setSelectedProfession] = useState(getInitialProfession());

  const professionFilters = [
    { value: 'all', label: 'All Experts', icon: Search },
    { value: 'doctor', label: 'Doctors', icon: Stethoscope },
    // { value: 'lawyer', label: 'Lawyers', icon: Scale },
    // { value: 'ca', label: 'CAs', icon: Calculator },
    // { value: 'financial_planner', label: 'Financial Planners', icon: ChartNoAxesCombined },
    { value: 'freelancer', label: 'Freelancers', icon: Laptop },
  ];

  useEffect(() => {
    fetchProfessionals();
  }, []);

  useEffect(() => {
    filterProfessionals();
  }, [professionals, selectedProfession, searchTerm]);

  const fetchProfessionals = async () => {
    setLoading(true);
    try {
      const response = await api.get('/professionals');
      const fetched = response.data.professionals || [];
      const filteredPros = fetched.filter(p => !['lawyer', 'ca', 'financial_planner'].includes(p.profession));
      setProfessionals(filteredPros);
    } catch (error) {
      toast.error('Failed to load professionals');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const filterProfessionals = () => {
    let filtered = [...professionals];

    if (selectedProfession !== 'all') {
      filtered = filtered.filter(prof => prof.profession === selectedProfession);
    }

    if (searchTerm) {
      filtered = filtered.filter(prof => 
        prof.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (prof.specialization?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        prof.profession.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProfessionals(filtered);
  };

  const getProfessionIcon = (profession) => {
    const filter = professionFilters.find(f => f.value === profession);
    return filter ? filter.icon : UserRound;
  };

  const formatProfession = (profession) => {
    const labels = {
      'doctor': 'Doctor',
      'lawyer': 'Lawyer',
      'ca': 'CA',
      'financial_planner': 'Financial Planner',
      'freelancer': 'Freelancer',
      'other': 'Other'
    };
    return labels[profession] || profession;
  };

  const SkeletonCard = () => (
    <div className="pro-card card-glass p-6 animate-pulse flex flex-col h-full" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
      <div className="flex items-start gap-4 mb-4">
        <div className="avatar-lg skeleton rounded-full flex-shrink-0"></div>
        <div className="flex-1 w-full space-y-2">
          <div className="h-5 skeleton rounded w-3/4"></div>
          <div className="h-4 skeleton rounded w-1/2"></div>
        </div>
      </div>
      <div className="flex gap-4 mb-4">
        <div className="h-4 skeleton rounded w-1/4"></div>
        <div className="h-4 skeleton rounded w-1/4"></div>
      </div>
      <div className="space-y-2 mb-6 flex-1">
        <div className="h-3 skeleton rounded w-full"></div>
        <div className="h-3 skeleton rounded w-5/6"></div>
      </div>
      <div className="divider my-4"></div>
      <div className="space-y-3 mb-4">
        <div className="h-4 skeleton rounded w-1/3 mb-2"></div>
        <div className="h-5 skeleton rounded w-full"></div>
      </div>
      <div className="h-10 skeleton rounded-lg w-full mt-auto"></div>
    </div>
  );

  return (
    <div className="page min-h-screen pb-10" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      <div className="container-app py-6 md:py-10 px-4 max-w-7xl mx-auto">
        
        {/* Header Area */}
        <div className="mb-8 animate-fade-in">
          <button onClick={() => navigate('/user/home')} className="btn-ghost flex items-center gap-2 mb-4">
            <ArrowLeft size={16} />
            <span className="text-sm">Back to Home</span>
          </button>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-heading font-bold mb-2">Find a Professional</h1>
              <p className="text-muted">Connect with verified experts in medical, legal, financial and more</p>
            </div>
            
            {/* Search Bar */}
            <div className="input-group w-full md:w-80 relative">
              <span className="input-icon absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <Search size={18} />
              </span>
              <input
                type="text"
                placeholder="Search name, specialty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10 w-full"
                style={{ background: 'var(--bg-2)' }}
              />
            </div>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="mb-10 animate-fade-in" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-2 mb-4">
            <Filter size={16} className="text-gold" />
            <h2 className="section-label m-0 text-sm font-bold uppercase tracking-wider text-muted-2">Filter by Specialty</h2>
          </div>
          
          <div className="flex overflow-x-auto pb-4 gap-3 no-scrollbar">
            {professionFilters.map((filter) => {
              const Icon = filter.icon;
              const isSelected = selectedProfession === filter.value;
              return (
                <button
                  key={filter.value}
                  onClick={() => setSelectedProfession(filter.value)}
                  className={`filter-chip flex items-center gap-2 px-5 py-2.5 rounded-full whitespace-nowrap transition-all ${
                    isSelected ? 'active' : ''
                  }`}
                  style={isSelected ? { background: 'var(--gold)', color: 'var(--bg)', border: '1px solid var(--gold)' } : { background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border)' }}
                >
                  <Icon size={16} />
                  <span className="text-sm font-medium">{filter.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Info */}
        <div className="mb-6 flex justify-between items-center animate-fade-in">
          <p className="text-muted text-sm font-medium">
            {loading ? 'Finding experts...' : `${filteredProfessionals.length} professional${filteredProfessionals.length !== 1 ? 's' : ''} found`}
          </p>
        </div>

        {/* Professionals Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : filteredProfessionals.length === 0 ? (
          <div className="empty-state text-center py-20 animate-fade-up flex flex-col items-center justify-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="empty-state-icon mb-6">
              <Search size={48} className="text-muted" />
            </div>
            <h3 className="text-xl font-heading font-bold mb-2">No professionals found</h3>
            <p className="text-muted mb-6 max-w-md mx-auto">
              Try adjusting your filters or search term to find what you're looking for.
            </p>
            <button
              onClick={() => { setSearchTerm(''); setSelectedProfession('all'); }}
              className="btn-outline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProfessionals.map((professional, idx) => {
              const ProfIcon = getProfessionIcon(professional.profession);
              
              return (
                <div 
                  key={professional._id} 
                  className="pro-card card p-6 flex flex-col h-full animate-fade-up"
                  style={{ animationDelay: `${(idx % 10) * 50}ms`, background: 'var(--card)', border: '1px solid var(--border)' }}
                >
                  {/* Header */}
                  <div className="flex items-start gap-4 mb-4">
                    <div className="relative flex-shrink-0">
                      {professional.profileImage ? (
                        <img
                          src={professional.profileImage}
                          alt={professional.name}
                          className="avatar-lg rounded-full object-cover"
                        />
                      ) : (
                        <div className="avatar-lg rounded-full flex items-center justify-center font-heading font-bold text-lg" style={{ background: 'var(--bg-2)', color: 'var(--text)' }}>
                          {professional.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      {professional.isVerified && (
                        <div className="absolute -bottom-1 -right-1" style={{ color: 'var(--success)', background: 'var(--card)', borderRadius: '50%' }}>
                          <BadgeCheck size={18} className="bg-card" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-heading font-bold text-lg mb-0.5 truncate">{professional.name}</h4>
                      <p className="text-xs font-bold text-gold uppercase tracking-wider mb-1 truncate">{formatProfession(professional.profession)}</p>
                      <p className="text-sm text-muted truncate">{professional.specialization || 'General Practice'}</p>
                    </div>
                  </div>

                  {/* Experience & Rating */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex items-center gap-1.5 text-xs text-muted-2 px-2.5 py-1 rounded-md" style={{ background: 'var(--bg)' }}>
                      <Clock size={12} />
                      <span className="font-medium">{professional.experience || 0} Yrs Exp</span>
                    </div>
                    {professional.rating > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-warning px-2.5 py-1 rounded-md" style={{ background: 'var(--bg)' }}>
                        <Star size={12} fill="currentColor" />
                        <span className="font-bold">{professional.rating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>

                  {/* Bio */}
                  <p className="text-muted text-sm mb-6 line-clamp-2 flex-1">
                    {professional.bio || `Experienced ${formatProfession(professional.profession).toLowerCase()} offering professional consultation services.`}
                  </p>

                  {/* Services & Pricing */}
                  <div className="border-t border-dark-border pt-4 mb-5 space-y-2" style={{ borderColor: 'var(--border)' }}>
                    <p className="text-[10px] text-muted-2 font-bold uppercase tracking-widest mb-3">Consultation Options</p>

                    {professional.services?.videoCall?.enabled && (
                      <div className="flex items-center justify-between text-sm py-1">
                        <div className="flex items-center gap-2.5 text-text">
                          <Video size={14} className="text-info" />
                          <span>Video</span>
                        </div>
                        {professional.services.videoCall.pricePerMinute > 0
                          ? <span className="font-bold">₹{professional.services.videoCall.pricePerMinute}<span className="text-muted text-xs font-normal">/min</span></span>
                          : <span className="text-xs font-semibold text-success">Free</span>}
                      </div>
                    )}

                    {professional.services?.phoneCall?.enabled && (
                      <div className="flex items-center justify-between text-sm py-1">
                        <div className="flex items-center gap-2.5 text-text">
                          <Phone size={14} className="text-success" />
                          <span>Phone</span>
                        </div>
                        {professional.services.phoneCall.pricePerMinute > 0
                          ? <span className="font-bold">₹{professional.services.phoneCall.pricePerMinute}<span className="text-muted text-xs font-normal">/min</span></span>
                          : <span className="text-xs font-semibold text-success">Free</span>}
                      </div>
                    )}

                    {professional.services?.messaging?.enabled && (
                      <div className="flex items-center justify-between text-sm py-1">
                        <div className="flex items-center gap-2.5 text-text">
                          <MessageSquare size={14} className="text-gold" />
                          <span>Message</span>
                        </div>
                        {professional.services.messaging.pricePerMonth > 0
                          ? <span className="font-bold">₹{professional.services.messaging.pricePerMonth}<span className="text-muted text-xs font-normal">/mo</span></span>
                          : <span className="text-xs font-semibold text-success">Free</span>}
                      </div>
                    )}

                    {/* Additional custom services count */}
                    {(professional.additionalServices || []).filter(s => s.enabled).length > 0 && (
                      <div className="text-xs text-muted-2 pt-1">
                        + {professional.additionalServices.filter(s => s.enabled).length} more service{professional.additionalServices.filter(s => s.enabled).length > 1 ? 's' : ''} available
                      </div>
                    )}

                    {/* No services */}
                    {!professional.services?.videoCall?.enabled &&
                     !professional.services?.phoneCall?.enabled &&
                     !professional.services?.messaging?.enabled &&
                     !(professional.additionalServices || []).some(s => s.enabled) && (
                      <div className="text-sm text-muted-2 italic py-1">No services listed</div>
                    )}
                  </div>

                  {/* Action Button */}
                  <Link
                    to={`/user/professional/${professional._id}`}
                    className="btn-primary btn-sm w-full text-center mt-auto justify-center flex items-center"
                  >
                    View Profile
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowseProfessionals;












