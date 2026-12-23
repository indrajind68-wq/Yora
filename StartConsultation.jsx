import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import { Video, Phone, MessageSquare, Loader2 } from 'lucide-react';

const StartConsultation = ({ booking }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const bookingId = booking._id;

  const consultationTypes = [
    {
      type: 'video',
      icon: Video,
      title: 'Video Call',
      description: 'Face-to-face video consultation',
      color: 'from-blue-500 to-cyan-500',
      available: booking.serviceType === 'videoCall'
    },
    {
      type: 'phone',
      icon: Phone,
      title: 'Phone Call',
      description: 'Audio-only consultation',
      color: 'from-green-500 to-emerald-500',
      available: booking.serviceType === 'phoneCall'
    },
    {
      type: 'messaging',
      icon: MessageSquare,
      title: 'Messaging',
      description: 'Text-based consultation',
      color: 'from-purple-500 to-pink-500',
      available: booking.serviceType === 'messaging'
    }
  ];

  const handleStartConsultation = async (consultationType) => {
    try {
      setLoading(true);

      // Check wallet balance if it's a per-minute consultation
      // Note: In this system, we'll assume video calls are per-minute if pricePerSession is 0
      const professional = booking.professional;
      const isPerMinute = consultationType === 'video' && (!professional.services?.videoCall?.pricePerSession || professional.services.videoCall.pricePerSession === 0);
      
      if (isPerMinute) {
        const ratePerMinute = professional.services?.videoCall?.pricePerMinute || 10;
        const userRes = await api.get('/auth/me'); // Refresh user data to get latest balance
        const currentBalance = userRes.data.user.wallet.balance;

        if (currentBalance < ratePerMinute) {
          toast.error(`Insufficient balance. You need at least ₹${ratePerMinute} for 1 minute of consultation.`);
          setLoading(false);
          return;
        }
      }

      // Initialize consultation
      const response = await api.post('/consultations/initialize', {
        bookingId: booking._id,
        consultationType
      });

      const { consultation } = response.data;

      toast.success('Consultation initialized');

      // Navigate to appropriate page
      if (consultationType === 'messaging') {
        navigate(`/user/messaging-consultation/${consultation._id}`);
      } else {
        navigate(`/user/video-consultation/${consultation._id}`);
      }
    } catch (error) {
      console.error('Error starting consultation:', error);
      toast.error(error.response?.data?.message || 'Failed to start consultation');
    } finally {
      setLoading(false);
    }
  };

  const availableConsultation = consultationTypes.find(c => c.available);

  if (!availableConsultation) {
    return (
      <div className="card">
        <p className="text-gray-400">No consultation method available for this booking</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-xl font-bold mb-4">Start Your Consultation</h3>
      <p className="text-gray-400 mb-6">
        Choose how you'd like to consult with {booking.professional?.name}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {consultationTypes.map((consultation) => {
          const Icon = consultation.icon;
          const isAvailable = consultation.available;

          return (
            <button
              key={consultation.type}
              onClick={() => isAvailable && handleStartConsultation(consultation.type)}
              disabled={!isAvailable || loading}
              className={`relative overflow-hidden rounded-xl p-6 transition-all duration-200 ${
                isAvailable
                  ? 'hover:scale-105 cursor-pointer'
                  : 'opacity-50 cursor-not-allowed'
              } ${
                isAvailable ? 'border-2 border-transparent hover:border-primary-500' : 'border border-gray-700'
              }`}
              style={{
                background: isAvailable
                  ? `linear-gradient(135deg, ${consultation.color.split(' ')[0].replace('from-', 'var(--tw-gradient-stops)')}`
                  : 'rgba(55, 65, 81, 0.5)'
              }}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${consultation.color} ${isAvailable ? 'opacity-100' : 'opacity-30'}`} />
              
              <div className="relative z-10 text-white">
                <Icon className="text-4xl mb-3" />
                <h4 className="font-bold text-lg mb-1">{consultation.title}</h4>
                <p className="text-sm opacity-90">{consultation.description}</p>
                
                {!isAvailable && (
                  <span className="inline-block mt-2 px-2 py-1 bg-gray-700 rounded text-xs">
                    Not available
                  </span>
                )}
                
                {loading && isAvailable && (
                  <Spinner className="animate-spin text-2xl mt-3 mx-auto" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <p className="text-sm text-blue-400">
          💡 <strong>Note:</strong> Make sure you have a stable internet connection and your camera/microphone permissions are enabled for video/phone calls.
        </p>
      </div>
    </div>
  );
};

StartConsultation.propTypes = {
  booking: PropTypes.object.isRequired
};

export default StartConsultation;












