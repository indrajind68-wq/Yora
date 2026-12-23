import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Stethoscope, Scale, ChartNoAxesCombined, ShieldCheck,
  BriefcaseBusiness, ShieldAlert, WalletCards, CalendarDays,
  ArrowRight, UserRound, Star, Clock, Plus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  listAvailableProfessionals,
  listUserBookings,
  listUserTrustAgreements,
} from '../../services/firestoreService';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

const Home = () => {
  const { user, authReady } = useAuth();
  const navigate = useNavigate();
  const [greeting, setGreeting] = useState('');
  
  const [professionals, setProfessionals] = useState([]);
  const [loadingPros, setLoadingPros] = useState(true);
  
  const [bookings, setBookings] = useState([]);
  const [walletData, setWalletData] = useState(null);
  
  const [agreementsCount, setAgreementsCount] = useState(0);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  useEffect(() => {
    if (!authReady) return;
    fetchData();
  }, [authReady, user?.uid]);

  const fetchData = async () => {
    try {
      setLoadingPros(true);
      const [prosRes, bookRes, agrRes] = await Promise.allSettled([
        listAvailableProfessionals(),
        user?.uid ? listUserBookings(user.uid) : Promise.resolve([]),
        user?.uid ? listUserTrustAgreements(user.uid) : Promise.resolve([]),
      ]);

      if (prosRes.status === 'fulfilled' && Array.isArray(prosRes.value)) {
        const filteredPros = prosRes.value.filter(p => !['lawyer', 'ca', 'financial_planner'].includes(p.profession));
        setProfessionals(filteredPros.slice(0, 4));
      }
      if (bookRes.status === 'fulfilled' && Array.isArray(bookRes.value)) {
        setBookings(bookRes.value);
      }
      if (user?.wallet) {
        setWalletData(user.wallet);
      }
      if (agrRes.status === 'fulfilled' && Array.isArray(agrRes.value)) {
        setAgreementsCount(agrRes.value.length);
      }
    } catch (error) {
      console.error('Error fetching home data', error);
    } finally {
      setLoadingPros(false);
    }
  };

  const walletBalance = walletData?.balance ?? user?.wallet?.balance ?? 0;
  
  // Row 2 Chips
  const quickActions = [
    { icon: Stethoscope, label: 'Book Medical Consultation', cat: 'medical' },
    { icon: BriefcaseBusiness, label: 'Freelance & Consulting', cat: 'freelancer' }
  ];

  // Row 3 Services
  const services = [
    {
      title: 'Medical Consultations',
      desc: 'Instant video consultations with top doctors.',
      icon: Stethoscope
    },
    {
      title: 'Freelance & Consulting',
      desc: 'Connect with verified freelancers, developers, and consultants.',
      icon: BriefcaseBusiness
    }
  ];

  const banners = [
    {
      title: "Expert Consultations",
      subtitle: "Connect with verified professionals across industries",
      image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80",
    },
    {
      title: "Medical Care",
      subtitle: "Top doctors and health specialists at your fingertips",
      image: "https://images.unsplash.com/photo-1551076805-e1869035e561?auto=format&fit=crop&q=80",
    },
    /* {
      title: "Legal Advice",
      subtitle: "Experienced lawyers for personal & business matters",
      image: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80",
    },
    {
      title: "Financial Planning",
      subtitle: "Certified CAs and advisors to grow your wealth",
      image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80",
    }, */

    {
      title: "IT & Tech Support",
      subtitle: "Top developers and tech consultants for your business",
      image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80",
    },
    {
      title: "Business Consulting",
      subtitle: "Growth strategies, auditing, and management support",
      image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&q=80",
    },
    {
      title: "Life Coaching",
      subtitle: "Guidance and mentoring for personal development",
      image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80",
    }
  ];

  const nextBooking = bookings.find(b => b.status === 'scheduled' || b.status === 'pending');

  return (
    <div className="page min-h-screen pb-20">
      <div className="container-app mx-auto px-4 py-8 max-w-7xl space-y-12">
        
        {/* Row 0: Greeting Header (No Wallet) */}
        <div className="flex flex-col animate-fade-in">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-heading">
            {greeting}, <span className="text-gold">{user?.name?.split(' ')[0] || 'Member'}</span>
          </h1>
          <p className="text-muted mt-2">What would you like help with today?</p>
        </div>

        {/* Row 1: Swiper Banner */}
        <div className="rounded-3xl overflow-hidden shadow-2xl animate-fade-in relative border border-white/5">
          <Swiper
            modules={[Autoplay, Pagination, Navigation]}
            spaceBetween={0}
            slidesPerView={1}
            autoplay={{ delay: 3500, disableOnInteraction: false }}
            pagination={{ clickable: true, dynamicBullets: true }}
            navigation={true}
            className="w-full h-[180px] sm:h-[240px] lg:h-[280px] home-banner-swiper"
          >
            {banners.map((banner, index) => (
              <SwiperSlide key={index}>
                <div className="relative w-full h-full">
                  <div className="absolute inset-0 bg-black/60 z-10"></div>
                  <img 
                    src={banner.image} 
                    alt={banner.title} 
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="relative z-20 flex flex-col items-center justify-center h-full text-center px-4">
                    <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gold mb-2 font-heading drop-shadow-lg">
                      {banner.title}
                    </h2>
                    <p className="text-xs sm:text-base text-white max-w-xl mx-auto drop-shadow-md">
                      {banner.subtitle}
                    </p>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Row 2: Trust & Security Tools */}
        <div className="animate-fade-up delay-100 mb-10">
          <h2 className="text-xl md:text-2xl font-extrabold font-heading mb-5 text-white flex items-center gap-3">
            Trust & Security
            <div className="h-[1px] flex-1 bg-gradient-to-r from-border to-transparent ml-4"></div>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div 
              onClick={() => navigate('/user/work')}
              className="group card p-6 cursor-pointer hover:-translate-y-1 hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 bg-gradient-to-br from-[#151719] to-[#0A0B0C] relative overflow-hidden"
            >
              <div className="absolute right-0 top-0 w-32 h-32 bg-gold/5 rounded-full blur-[40px] group-hover:bg-gold/10 transition-all"></div>
              <div className="flex items-start gap-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold shadow-inner group-hover:scale-110 group-hover:bg-gold/10 transition-all duration-300">
                  <BriefcaseBusiness size={26} strokeWidth={1.5} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-2 font-heading group-hover:text-gold transition-colors">Trust Agreements</h3>
                  <p className="text-sm text-muted/80 leading-relaxed">Create milestones and secure digital contracts for your projects</p>
                </div>
                {agreementsCount > 0 && (
                  <div className="px-3 py-1.5 rounded-full text-xs font-bold text-gold border border-gold/30 bg-gold/10 whitespace-nowrap">
                    {agreementsCount} Active
                  </div>
                )}
              </div>
            </div>
            
            <div 
              onClick={() => navigate('/user/recovery')}
              className="group card p-6 cursor-pointer hover:-translate-y-1 hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 bg-gradient-to-br from-[#151719] to-[#0A0B0C] relative overflow-hidden"
            >
              <div className="absolute right-0 top-0 w-32 h-32 bg-gold/5 rounded-full blur-[40px] group-hover:bg-gold/10 transition-all"></div>
              <div className="flex items-start gap-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold shadow-inner group-hover:scale-110 group-hover:bg-gold/10 transition-all duration-300">
                  <ShieldAlert size={26} strokeWidth={1.5} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-2 font-heading group-hover:text-gold transition-colors">Payment Recovery</h3>
                  <p className="text-sm text-muted/80 leading-relaxed">Protect your funds with our 15-day vendor payment recovery</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 4: Featured Professionals */}
        <div className="animate-fade-up delay-300 mb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold font-heading text-white mb-2">Top Professionals</h2>
              <p className="text-sm text-muted/80">Connect with highly rated experts instantly</p>
            </div>
            <Link to="/user/professionals" className="text-sm font-bold text-gold hover:text-white transition-colors flex items-center gap-2 bg-gold/5 px-4 py-2 rounded-lg border border-gold/10 hover:bg-gold/10">
              View All Experts <ArrowRight size={16} />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {loadingPros ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card p-6 flex flex-col h-full bg-gradient-to-br from-card to-[#0A0B0C]">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="skeleton w-14 h-14 rounded-full shrink-0"></div>
                    <div className="space-y-2 flex-1">
                      <div className="skeleton h-4 w-3/4 rounded"></div>
                      <div className="skeleton h-3 w-1/2 rounded"></div>
                    </div>
                  </div>
                  <div className="space-y-2 mb-6">
                    <div className="skeleton h-3 w-full rounded"></div>
                    <div className="skeleton h-3 w-4/5 rounded"></div>
                  </div>
                  <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                    <div className="skeleton h-6 w-16 rounded"></div>
                    <div className="skeleton h-8 w-24 rounded-lg"></div>
                  </div>
                </div>
              ))
            ) : professionals.length > 0 ? (
              professionals.map((pro) => (
                <div key={pro._id} className="group card p-6 flex flex-col h-full hover:-translate-y-1 hover:border-gold/30 hover:shadow-[0_8px_30px_rgba(212,175,55,0.06)] transition-all duration-300 bg-gradient-to-br from-card to-[#0A0B0C] relative overflow-hidden">
                  <div className="absolute -right-6 -top-6 w-24 h-24 bg-gold/5 rounded-full blur-2xl group-hover:bg-gold/10 transition-colors pointer-events-none"></div>
                  <div className="flex items-start gap-4 mb-4 relative z-10">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-card-2 to-card border border-gold/20 flex items-center justify-center text-gold overflow-hidden shrink-0 shadow-inner group-hover:border-gold/40 transition-colors">
                      {pro.image ? <img src={pro.image} alt={pro.name} className="w-full h-full object-cover" /> : <UserRound size={26} strokeWidth={1.5} />}
                    </div>
                    <div className="flex-1 min-w-0 pt-1">
                      <h3 className="font-bold text-white text-base truncate font-heading group-hover:text-gold transition-colors">{pro.name}</h3>
                      <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded text-[10px] font-extrabold tracking-wider uppercase bg-gold/10 text-gold border border-gold/20 shadow-sm">
                        {pro.profession}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm text-muted/80 mb-6 flex-1 line-clamp-2 leading-relaxed relative z-10">
                    {Array.isArray(pro.specialization) ? pro.specialization.join(', ') : (pro.specialization || 'Specialist')}
                  </div>
                  <div className="mt-auto relative z-10">
                    <div className="h-[1px] w-full bg-gradient-to-r from-border via-border to-transparent mb-4"></div>
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted uppercase tracking-wider font-bold mb-0.5">Session Fee</span>
                        <span className="text-lg font-bold text-white flex items-center gap-0.5">
                          <span className="text-gold">₹</span>{pro.consultationFee || 0}
                        </span>
                      </div>
                      <button 
                        onClick={() => navigate(`/user/professional/${pro._id}`)}
                        className="btn-primary py-2 px-5 text-sm font-bold shadow-lg shadow-gold/10 group-hover:shadow-gold/20 transition-all hover:scale-105"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-muted border border-dashed border-border rounded-2xl bg-card-2/50">
                <Search size={32} className="mx-auto mb-3 text-gold/30" />
                <p>No experts found at the moment.</p>
              </div>
            )}
          </div>
        </div>



        

        {/* Row 3: Our Services */}
        <div className="animate-fade-up delay-200 mb-12">
          <h2 className="text-xl md:text-2xl font-extrabold font-heading text-white flex items-center mb-6">
            Our Services
            <div className="h-[1px] flex-1 bg-gradient-to-r from-border to-transparent ml-4"></div>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
            {services.map((svc, i) => (
              <div 
                key={i} 
                className="group card p-6 flex flex-col gap-4 hover:-translate-y-1 hover:border-gold/30 transition-all duration-300 cursor-pointer bg-gradient-to-br from-card to-[#0A0B0C] relative overflow-hidden"
                onClick={() => navigate(`/user/professionals?category=${svc.title.split(' ')[0].toLowerCase()}`)}
              >
                <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-2 group-hover:translate-x-0">
                  <ArrowRight size={18} className="text-gold" />
                </div>
                <div className="w-14 h-14 rounded-2xl bg-gold/5 border border-gold/10 flex items-center justify-center text-gold group-hover:bg-gold/10 group-hover:scale-110 transition-all duration-300">
                  <svc.icon size={26} strokeWidth={1.5} />
                </div>
                <div className="mt-1">
                  <h3 className="text-lg font-bold text-white mb-2 font-heading leading-tight group-hover:text-gold transition-colors">{svc.title}</h3>
                  <p className="text-sm text-muted/80 leading-relaxed">{svc.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row 5: Active Bookings Summary */}
        {bookings.length > 0 && (
          <div className="animate-fade-up delay-300">
            <div className="card p-6 flex flex-col sm:flex-row items-center justify-between gap-6 border-gold/20 bg-gradient-to-r from-card to-[#0A0B0C] relative overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay"></div>
              
              <div className="flex items-center gap-5 relative z-10">
                <div className="w-14 h-14 rounded-full bg-gold/10 text-gold flex items-center justify-center border border-gold/20 shadow-inner">
                  <CalendarDays size={26} strokeWidth={1.5} />
                </div>
                <div>
                  <div className="text-sm text-muted/80 font-medium mb-1">Active Consultations</div>
                  <div className="text-2xl font-bold text-white font-heading">{bookings.length}</div>
                </div>
              </div>
              
              {nextBooking && (
                <div className="flex items-center gap-4 px-5 py-3 bg-card-2/80 rounded-xl border border-white/5 relative z-10 flex-1 justify-center sm:max-w-xs">
                  <Clock size={20} className="text-gold" />
                  <div className="text-sm flex flex-col">
                    <span className="text-muted/70 text-xs font-bold uppercase tracking-wider">Next Appointment</span>
                    <span className="font-bold text-white">{new Date(nextBooking.date || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              )}
              
              <Link to="/user/bookings" className="btn-secondary px-6 py-2.5 relative z-10 w-full sm:w-auto text-center font-bold hover:bg-white hover:text-black transition-colors">
                View Bookings
              </Link>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Home;












