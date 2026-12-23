import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Calendar, Clock, Video, Phone, MessageCircle,
  IndianRupee, CheckCircle, Loader2, Wallet, AlertTriangle,
  ShieldCheck, Zap, ChevronRight
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const BookAppointment = () => {
  const { professionalId } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [loading, setLoading] = useState(false);
  const [professional, setProfessional] = useState(null);
  const [walletBalance, setWalletBalance] = useState(user?.wallet?.balance || 0);
  const [selectedService, setSelectedService] = useState(null);
  const [bookingData, setBookingData] = useState({
    date: '',
    time: '',
    duration: 1,
    description: ''
  });
  // Success state
  const [bookingSuccess, setBookingSuccess] = useState(null);

  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    fetchProfessional();
    fetchWalletBalance();
  }, [professionalId]);

  useEffect(() => {
    if (bookingData.date) {
      fetchSlots();
    } else {
      setAvailableSlots([]);
    }
  }, [bookingData.date, bookingData.duration]);

  const fetchSlots = async () => {
    try {
      setLoadingSlots(true);
      const res = await api.get(`/bookings/professional/${professionalId}/slots`, {
        params: {
          date: bookingData.date,
          duration: bookingData.duration
        }
      });
      setAvailableSlots(res.data.slots || []);
      // Reset selected time if it's no longer available
      if (bookingData.time && !(res.data.slots || []).includes(bookingData.time)) {
        setBookingData(prev => ({ ...prev, time: '' }));
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load availability');
    } finally {
      setLoadingSlots(false);
    }
  };

  const fetchProfessional = async () => {
    try {
      const response = await api.get(`/professionals/${professionalId}`);
      setProfessional(response.data.professional);
    } catch (error) {
      toast.error('Failed to load professional details');
      navigate('/user/professionals');
    }
  };

  const fetchWalletBalance = async () => {
    try {
      const res = await api.get('/auth/me');
      setWalletBalance(res.data.user?.wallet?.balance || 0);
    } catch (_) {}
  };

  const calculateAmount = () => {
    if (!selectedService || !professional?.services) return 0;
    if (selectedService.startsWith('additional_')) {
      const serviceId = selectedService.replace('additional_', '');
      const additionalService = professional.additionalServices?.find(s => s._id === serviceId);
      return additionalService?.price || 0;
    }
    const service = professional.services[selectedService];
    if (!service) return 0;
    if (selectedService === 'videoCall')  return (service.pricePerMinute || 0) * bookingData.duration;
    if (selectedService === 'phoneCall')  return (service.pricePerMinute || 0) * bookingData.duration;
    if (selectedService === 'messaging')  return service.pricePerMonth || 0;
    return 0;
  };

  const getServiceDisplayName = () => {
    if (!selectedService) return 'Not selected';
    if (selectedService.startsWith('additional_')) {
      const serviceId = selectedService.replace('additional_', '');
      const additionalService = professional?.additionalServices?.find(s => s._id === serviceId);
      return additionalService?.serviceName || 'Additional Service';
    }
    return selectedService.replace(/([A-Z])/g, ' $1').trim();
  };

  // Custom time state for hour/minute pickers
  const [selectedHour, setSelectedHour] = useState('');
  const [selectedMinute, setSelectedMinute] = useState('00');

  const handleTimeChange = (hour, minute) => {
    if (hour === '') {
      setBookingData({ ...bookingData, time: '' });
      return;
    }
    const hh = hour.toString().padStart(2, '0');
    const mm = minute.toString().padStart(2, '0');
    setBookingData({ ...bookingData, time: `${hh}:${mm}` });
  };

  const getMinDate = () => {
    // Return today's date in IST formatted as YYYY-MM-DD
    const today = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    const d = new Date(today);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getMaxDate = () => {
    const today = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + 30);
    return `${maxDate.getFullYear()}-${String(maxDate.getMonth() + 1).padStart(2, '0')}-${String(maxDate.getDate()).padStart(2, '0')}`;
  };

  const amount = calculateAmount();
  const COMMISSION_RATE = 0.20;
  const professionalEarning = Math.round(amount * (1 - COMMISSION_RATE) * 100) / 100;
  const hasEnoughBalance = walletBalance >= amount && amount > 0;
  const shortfall = Math.max(0, amount - walletBalance);

  // ── Handle Wallet Booking ─────────────────────────────────────────────────
  const handleWalletBooking = async () => {
    if (!selectedService) return toast.error('Please select a service');
    if (!bookingData.date)  return toast.error('Please select a date');
    if (!bookingData.time)  return toast.error('Please select a time');
    if (!hasEnoughBalance) {
      toast.error(`Insufficient balance. Add ₹${shortfall.toFixed(2)} to your wallet first.`);
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/bookings/create-wallet', {
        professional: professionalId,
        serviceType: selectedService,
        scheduledDate: bookingData.date,
        scheduledTime: bookingData.time,
        duration: bookingData.duration,
        description: bookingData.description
      });

      if (response.data.success) {
        // Update wallet balance in state
        setWalletBalance(response.data.payment.userBalanceAfter);
        setBookingSuccess(response.data);
        toast.success('🎉 Booking confirmed! Payment deducted from wallet.');
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Booking failed';
      if (error.response?.status === 402) {
        toast.error(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Success Screen ─────────────────────────────────────────────────────────
  if (bookingSuccess) {
    const { booking, payment } = bookingSuccess;
    return (
      <div className="page min-h-screen flex items-center justify-center px-4">
        <div className="max-w-lg w-full">
          {/* Success Card */}
          <div className="card-glass rounded-3xl p-8 border text-center" style={{ borderColor: 'var(--gold)' }}>
            {/* Animated Check */}
            <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #22c55e20, #22c55e10)', border: '2px solid #22c55e40' }}>
              <CheckCircle size={40} className="text-green-500" />
            </div>

            <h2 className="text-2xl font-bold text-gold-gradient mb-2">Booking Confirmed!</h2>
            <p className="text-muted text-sm mb-8">Your payment was processed instantly from your wallet.</p>

            {/* Receipt Card */}
            <div className="rounded-2xl p-5 mb-6 text-left space-y-3"
              style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--muted)' }}>Receipt ID</span>
                <span className="font-mono font-bold" style={{ color: 'var(--text)' }}>
                  RCP-{String(booking._id).slice(-8).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--muted)' }}>Professional</span>
                <span className="font-semibold" style={{ color: 'var(--text)' }}>{professional?.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--muted)' }}>Service</span>
                <span className="font-semibold capitalize" style={{ color: 'var(--text)' }}>{booking.serviceType}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--muted)' }}>Date & Time</span>
                <span className="font-semibold" style={{ color: 'var(--text)' }}>
                  {new Date(booking.scheduledDate).toLocaleDateString('en-IN')} @ {booking.scheduledTime} (IST)
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--muted)' }}>Duration</span>
                <span className="font-semibold" style={{ color: 'var(--text)' }}>{booking.duration} minutes</span>
              </div>

              <div className="border-t pt-3 mt-3" style={{ borderColor: 'var(--border)' }}>
                <div className="flex justify-between text-sm mb-1">
                  <span style={{ color: 'var(--muted)' }}>Total Paid</span>
                  <span className="font-bold text-base" style={{ color: 'var(--gold)' }}>₹{payment.amountPaid}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span style={{ color: 'var(--muted)' }}>Platform Fee (20%)</span>
                  <span style={{ color: 'var(--muted)' }}>₹{payment.commissionAmount}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span style={{ color: 'var(--muted)' }}>Professional Receives</span>
                  <span className="text-green-400">₹{payment.professionalEarning}</span>
                </div>
              </div>

              <div className="border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--muted)' }}>Wallet Balance After</span>
                  <span className="font-bold" style={{ color: 'var(--text)' }}>₹{payment.userBalanceAfter?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span style={{ color: 'var(--muted)' }}>Payment Method</span>
                  <span className="flex items-center gap-1 font-medium" style={{ color: 'var(--text)' }}>
                    <Wallet size={11} /> MyCarepe Wallet
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => navigate('/user/bookings')}
                className="flex-1 btn-primary py-3 font-bold flex items-center justify-center gap-2"
              >
                View My Bookings <ChevronRight size={16} />
              </button>
              <button
                onClick={() => navigate('/user/wallet')}
                className="px-4 py-3 rounded-xl border font-semibold text-sm transition-colors hover:bg-black/20"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                Wallet
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="page min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-gold animate-spin" />
      </div>
    );
  }

  return (
    <div className="page min-h-screen pb-12">
      {/* Header */}
      <div className="glass sticky top-0 z-40 border-b border-border">
        <div className="container-app py-4 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gold-gradient">Book Appointment</h1>
            <p className="text-sm text-muted">Instant confirmation via wallet</p>
          </div>
        </div>
      </div>

      <div className="container-app py-8 max-w-6xl animate-fade-up">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Left column ── */}
          <div className="lg:col-span-2 space-y-8">
            {/* Professional Card */}
            <div className="card-glass relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gold/5 rounded-full blur-3xl -mr-32 -mt-32" />
              <div className="relative flex items-center gap-6">
                <div className="relative">
                  <img
                    src={professional.profileImage || 'https://res.cloudinary.com/dsa4zu6en/image/upload/v1765163288/no-image_qkynm8.jpg'}
                    alt={professional.name}
                    className="w-24 h-24 rounded-2xl object-cover border-2 border-gold shadow-lg"
                  />
                  <div className="absolute -bottom-2 -right-2 bg-[var(--bg)] rounded-full p-1">
                    <div className="bg-success w-4 h-4 rounded-full border-2 border-[var(--bg)] animate-pulse" />
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gold-gradient mb-1">{professional.name}</h2>
                  <p className="text-gold-lt font-medium mb-3">{professional.specialization}</p>
                  <div className="flex items-center gap-4 text-sm text-muted">
                    <span className="flex items-center gap-1"><Clock size={14} className="text-gold" /> {professional.experience} years</span>
                    {professional.rating?.average > 0 && (
                      <span className="flex items-center gap-1"><span className="text-warning">★</span> {professional.rating.average.toFixed(1)}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1: Choose Service */}
            <div className="card">
              <h3 className="text-xl font-bold text-gold flex items-center gap-2 mb-6 border-b border-border pb-3">
                <span className="w-6 h-6 rounded-full bg-gold/10 flex items-center justify-center text-sm font-bold">1</span>
                Choose Service
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {professional.services?.videoCall?.enabled && (
                  <button
                    onClick={() => { setSelectedService('videoCall'); setBookingData({ ...bookingData, duration: 1 }); }}
                    className={`relative p-5 rounded-xl border-2 transition-all duration-300 text-center ${
                      selectedService === 'videoCall'
                        ? 'border-gold bg-gold/5 shadow-[0_0_15px_rgba(212,175,55,0.15)]'
                        : 'border-border hover:border-gold/50 bg-[var(--bg-2)]'
                    }`}
                  >
                    <Video className={`mx-auto mb-3 ${selectedService === 'videoCall' ? 'text-gold' : 'text-blue-400'}`} size={28} />
                    <p className="font-semibold mb-1 text-gold-lt">Video Call</p>
                    <p className="text-xs text-muted">₹{professional.services.videoCall.pricePerMinute}/min</p>
                  </button>
                )}
                {professional.services?.phoneCall?.enabled && (
                  <button
                    onClick={() => { setSelectedService('phoneCall'); setBookingData({ ...bookingData, duration: 1 }); }}
                    className={`relative p-5 rounded-xl border-2 transition-all duration-300 text-center ${
                      selectedService === 'phoneCall'
                        ? 'border-gold bg-gold/5 shadow-[0_0_15px_rgba(212,175,55,0.15)]'
                        : 'border-border hover:border-gold/50 bg-[var(--bg-2)]'
                    }`}
                  >
                    <Phone className={`mx-auto mb-3 ${selectedService === 'phoneCall' ? 'text-gold' : 'text-green-400'}`} size={28} />
                    <p className="font-semibold mb-1 text-gold-lt">Phone Call</p>
                    <p className="text-xs text-muted">₹{professional.services.phoneCall.pricePerMinute}/min</p>
                  </button>
                )}
                {professional.services?.messaging?.enabled && (
                  <button
                    onClick={() => setSelectedService('messaging')}
                    className={`relative p-5 rounded-xl border-2 transition-all duration-300 text-center ${
                      selectedService === 'messaging'
                        ? 'border-gold bg-gold/5 shadow-[0_0_15px_rgba(212,175,55,0.15)]'
                        : 'border-border hover:border-gold/50 bg-[var(--bg-2)]'
                    }`}
                  >
                    <MessageCircle className={`mx-auto mb-3 ${selectedService === 'messaging' ? 'text-gold' : 'text-purple-400'}`} size={28} />
                    <p className="font-semibold mb-1 text-gold-lt">Messaging</p>
                    <p className="text-xs text-muted">₹{professional.services.messaging.pricePerMonth}/month</p>
                  </button>
                )}
              </div>

              {/* Additional Services */}
              {professional.additionalServices?.some(s => s.enabled) && (
                <div className="mt-8 pt-6 border-t border-border">
                  <h4 className="text-sm font-bold text-gold uppercase tracking-wider mb-4">Additional Services</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {professional.additionalServices.filter(s => s.enabled).map((service) => (
                      <button
                        key={service._id}
                        onClick={() => setSelectedService(`additional_${service._id}`)}
                        className={`p-4 rounded-xl border-2 transition-all duration-300 text-left flex justify-between items-center ${
                          selectedService === `additional_${service._id}`
                            ? 'border-gold bg-gold/5 shadow-[0_0_15px_rgba(212,175,55,0.15)]'
                            : 'border-border hover:border-gold/50 bg-[var(--bg-2)]'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-gold-lt">{service.serviceName}</p>
                          {service.duration && <p className="text-xs text-muted mt-1">{service.duration} mins</p>}
                        </div>
                        <p className="font-bold text-gold">₹{service.price}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Date & Time */}
            {selectedService && (
              <div className="card animate-fade-up">
                <h3 className="text-xl font-bold text-gold flex items-center gap-2 mb-6 border-b border-border pb-3">
                  <span className="w-6 h-6 rounded-full bg-gold/10 flex items-center justify-center text-sm font-bold">2</span>
                  Select Date & Time
                </h3>
                <div className="space-y-8">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-gold-lt">
                      <Calendar size={16} /> Date
                    </label>
                    <input
                      type="date"
                      min={getMinDate()}
                      max={getMaxDate()}
                      value={bookingData.date}
                      onChange={(e) => setBookingData({ ...bookingData, date: e.target.value })}
                      className="input-field w-full text-lg"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-gold-lt">
                      <Clock size={16} /> Select Time
                    </label>
                    
                    <div className="bg-[var(--bg-2)] p-4 rounded-xl border border-border mt-4">
  <label className="text-sm font-semibold text-gold-lt mb-2 block">Manual Time Entry (AM/PM)</label>
  <input 
    type="time"
    value={bookingData.time}
    onChange={(e) => setBookingData(prev => ({ ...prev, time: e.target.value }))}
    className="w-full bg-[var(--bg-1)] border border-border text-[var(--text)] p-3 rounded-xl focus:border-gold focus:outline-none transition-colors"
    required
  />
</div>
                      {/* Selected time preview */}
                    {bookingData.time && (
                      <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gold/40 bg-gold/5">
                        <Clock size={14} className="text-gold" />
                        <span className="font-bold text-gold text-sm">{bookingData.time} (IST)</span>
                        <span className="text-xs text-muted">selected</span>
                      </div>
                    )}
                  </div>

                  {(selectedService === 'phoneCall' || selectedService === 'videoCall') && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <label className="text-sm font-semibold text-gold-lt">Duration</label>
                        <span className="text-xs px-2 py-1 rounded-lg font-medium"
                          style={{ background: 'var(--gold-5)', color: 'var(--gold)', border: '1px solid var(--gold-border)' }}>
                          ₹{professional.services[selectedService]?.pricePerMinute || 0}/min
                        </span>
                      </div>

                      {/* Slider */}
                      <input
                        type="range"
                        min={1}
                        max={180}
                        step={1}
                        value={bookingData.duration}
                        onChange={(e) => setBookingData({ ...bookingData, duration: parseInt(e.target.value) })}
                        className="w-full mb-3"
                        style={{ accentColor: 'var(--gold)' }}
                      />

                      {/* Number input */}
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setBookingData({ ...bookingData, duration: Math.max(1, bookingData.duration - 1) })}
                          className="w-10 h-10 rounded-xl border font-bold text-lg flex items-center justify-center hover:bg-gold/10 transition-colors"
                          style={{ borderColor: 'var(--border)', color: 'var(--gold)' }}
                        >−</button>

                        <div className="flex-1 text-center">
                          <input
                            type="number"
                            min={1}
                            max={180}
                            value={bookingData.duration}
                            onChange={(e) => {
                              const v = Math.min(180, Math.max(1, parseInt(e.target.value) || 1));
                              setBookingData({ ...bookingData, duration: v });
                            }}
                            className="input-field w-full text-center font-bold text-lg"
                          />
                          <p className="text-xs text-muted mt-1">minutes</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setBookingData({ ...bookingData, duration: Math.min(180, bookingData.duration + 1) })}
                          className="w-10 h-10 rounded-xl border font-bold text-lg flex items-center justify-center hover:bg-gold/10 transition-colors"
                          style={{ borderColor: 'var(--border)', color: 'var(--gold)' }}
                        >+</button>
                      </div>

                      {/* Quick pick buttons */}
                      <div className="flex gap-2 mt-3 flex-wrap">
                        {[1, 5, 10, 15, 30, 45, 60].map((min) => (
                          <button
                            key={min}
                            type="button"
                            onClick={() => setBookingData({ ...bookingData, duration: min })}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                              bookingData.duration === min
                                ? 'border-gold bg-gold/10 text-gold'
                                : 'border-border text-muted hover:border-gold/40'
                            }`}
                          >
                            {min}m
                          </button>
                        ))}
                      </div>

                      {/* Live cost preview */}
                      <div className="mt-4 p-3 rounded-xl flex justify-between items-center"
                        style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
                        <span className="text-sm text-muted">
                          {bookingData.duration} min × ₹{professional.services[selectedService]?.pricePerMinute || 0}
                        </span>
                        <span className="font-bold text-base" style={{ color: 'var(--gold)' }}>
                          = ₹{(professional.services[selectedService]?.pricePerMinute || 0) * bookingData.duration}
                        </span>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold mb-3 text-gold-lt">Description (Optional)</label>
                    <textarea
                      value={bookingData.description}
                      onChange={(e) => setBookingData({ ...bookingData, description: e.target.value })}
                      placeholder="Share your concerns briefly..."
                      rows="3"
                      className="input-field w-full resize-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Right Sticky Summary ── */}
          <div className="lg:col-span-1">
            <div className="card-gold p-1 sticky top-24 shadow-2xl">
              <div className="bg-[var(--bg)] rounded-xl p-6">
                <h3 className="text-xl font-bold text-gold mb-5 border-b border-border pb-3">Booking Summary</h3>

                <div className="space-y-3 mb-6">
                  {/* Service */}
                  <div className="bg-[var(--bg-2)] p-4 rounded-xl border border-border">
                    <p className="text-xs text-muted mb-1">Service</p>
                    <p className="font-semibold text-gold-lt capitalize">{getServiceDisplayName()}</p>
                  </div>

                  {/* Date */}
                  {bookingData.date && (
                    <div className="bg-[var(--bg-2)] p-4 rounded-xl border border-border flex justify-between items-center">
                      <div>
                        <p className="text-xs text-muted mb-1">Date</p>
                        <p className="font-semibold text-gold-lt">
                          {new Date(bookingData.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </p>
                      </div>
                      <Calendar size={20} className="text-gold opacity-50" />
                    </div>
                  )}

                  {/* Time */}
                  {bookingData.time && (
                    <div className="bg-[var(--bg-2)] p-4 rounded-xl border border-border flex justify-between items-center">
                      <div>
                        <p className="text-xs text-muted mb-1">Time</p>
                        <p className="font-semibold text-gold-lt">{bookingData.time}</p>
                      </div>
                      <Clock size={20} className="text-gold opacity-50" />
                    </div>
                  )}

                  {/* Duration */}
                  {(selectedService === 'phoneCall' || selectedService === 'videoCall') && (
                    <div className="bg-[var(--bg-2)] p-4 rounded-xl border border-border flex justify-between items-center">
                      <div>
                        <p className="text-xs text-muted mb-1">Duration</p>
                        <p className="font-semibold text-gold-lt">{bookingData.duration} minutes</p>
                      </div>
                      <Clock size={20} className="text-gold opacity-50" />
                    </div>
                  )}
                </div>

                {/* Amount Breakdown */}
                {amount > 0 && (
                  <div className="rounded-xl p-4 mb-4 space-y-2" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted">Service Amount</span>
                      <span className="font-bold" style={{ color: 'var(--gold)' }}>₹{amount}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted">
                      <span>Platform Fee (20%)</span>
                      <span>₹{(amount * 0.20).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted">
                      <span>Professional Receives</span>
                      <span className="text-green-400">₹{professionalEarning.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {/* Wallet Balance Section */}
                <div className={`rounded-xl p-4 mb-5 border ${
                  hasEnoughBalance
                    ? 'border-green-500/30 bg-green-500/5'
                    : 'border-red-500/30 bg-red-500/5'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Wallet size={14} className={hasEnoughBalance ? 'text-green-400' : 'text-red-400'} />
                      <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Wallet Balance</span>
                    </div>
                    <span className={`font-bold text-sm ${hasEnoughBalance ? 'text-green-400' : 'text-red-400'}`}>
                      ₹{Number(walletBalance).toFixed(2)}
                    </span>
                  </div>
                  {amount > 0 && !hasEnoughBalance && (
                    <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                      <AlertTriangle size={10} />
                      Need ₹{shortfall.toFixed(2)} more to proceed
                    </p>
                  )}
                  {amount > 0 && hasEnoughBalance && (
                    <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
                      <CheckCircle size={10} />
                      Sufficient balance • Balance after: ₹{(walletBalance - amount).toFixed(2)}
                    </p>
                  )}
                </div>

                {/* Pay Button or Add Money */}
                {hasEnoughBalance ? (
                  <button
                    onClick={handleWalletBooking}
                    disabled={loading}
                    className="btn-primary w-full py-4 text-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 className="animate-spin" size={22} />
                    ) : (
                      <>
                        <Zap size={18} /> Pay ₹{amount} from Wallet
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <button
                      onClick={() => navigate('/user/wallet')}
                      className="w-full py-4 text-base font-bold flex items-center justify-center gap-2 rounded-xl border-2 transition-all hover:scale-[1.02]"
                      style={{ borderColor: 'var(--gold)', color: 'var(--gold)', background: 'var(--gold-5)' }}
                    >
                      <Wallet size={18} /> Add ₹{shortfall.toFixed(2)} to Wallet
                    </button>
                    <p className="text-center text-xs text-muted">Recharge your wallet to book instantly</p>
                  </div>
                )}

                {/* Trust Badge */}
                <div className="mt-4 flex gap-3 p-3 bg-success/5 rounded-xl border border-success/20">
                  <ShieldCheck className="text-success flex-shrink-0" size={16} />
                  <p className="text-xs text-muted leading-relaxed">
                    Instant confirmation. Full refund if you cancel before the session.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;












