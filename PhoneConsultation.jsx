import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StreamVideo, StreamVideoClient, StreamCall, CallControls, StreamTheme, useCallStateHooks } from '@stream-io/video-react-sdk';
import '@stream-io/video-react-sdk/dist/css/styles.css';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Loader2, Phone, Mic, MicOff } from 'lucide-react';

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const AudioCallUI = () => {
  const { useMicrophoneState } = useCallStateHooks();
  const { microphone, isMute } = useMicrophoneState();

  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="text-center text-white">
        <div className="mb-8">
          <div className="w-32 h-32 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <Phone className="text-6xl" />
          </div>
          <p className="text-2xl font-semibold">Phone Consultation</p>
          <p className="text-lg mt-2 opacity-90">Audio Only</p>
        </div>
        <div className="flex items-center justify-center space-x-4">
          <div className={`p-4 rounded-full ${isMute ? 'bg-red-500' : 'bg-green-500'} bg-opacity-80`}>
            {isMute ? <MicOff className="text-2xl" /> : <Mic className="text-2xl" />}
          </div>
        </div>
      </div>
    </div>
  );
};

const PhoneConsultation = () => {
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [client, setClient] = useState(null);
  const [call, setCall] = useState(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [consultation, setConsultation] = useState(null);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current) {
      initializePhoneCall();
      isInitialized.current = true;
    }

    return () => {
      if (call) {
        call.leave().catch(err => console.error('Error leaving call:', err));
      }
      if (client) {
        client.disconnectUser().catch(err => console.error('Error disconnecting:', err));
      }
    };
  }, []);

  const initializePhoneCall = async () => {
    try {
      if (!user || !consultationId) return;

      // Fetch consultation details (includes populated user data)
      const consultRes = await api.get(`/consultations/${consultationId}`);
      const consultationData = consultRes.data.consultation;
      setConsultation(consultationData);

      // Verify this professional is assigned to this consultation
      const assignedProfessionalId = consultationData.professional?._id || consultationData.professional;
      if (assignedProfessionalId !== user._id) {
        throw new Error('You are not authorized to join this consultation');
      }

      // Get Stream token
      const tokenRes = await api.get('/consultations/stream-token');
      const streamToken = tokenRes.data.token;

      // Initialize Stream Video Client
      const videoClient = new StreamVideoClient({
        apiKey: STREAM_API_KEY,
        user: {
          id: user._id,
          name: user.name,
          image: user.profileImage || ''
        },
        token: streamToken
      });

      // Join phone call (audio only)
      const callId = consultationData.callId;
      const phoneCall = videoClient.call('default', callId);
      
      // Get or create the call (members already set by user)
      await phoneCall.getOrCreate();
      
      // Join the call
      await phoneCall.join();

      // Disable camera for audio-only
      await phoneCall.camera.disable();

      setClient(videoClient);
      setCall(phoneCall);
      setIsConnecting(false);
      
      toast.success('Joined phone consultation');

      // Mark consultation as started if not already
      if (consultationData.status === 'scheduled') {
        await api.put(`/consultations/${consultationId}/start`);
      }

    } catch (error) {
      console.error('Error initializing phone call:', error);
      const errorMessage = error?.message || 'Failed to join consultation';
      toast.error(errorMessage);
      setIsConnecting(false);
    }
  };

  const handleEndCall = async () => {
    try {
      // End consultation
      await api.put(`/consultations/${consultationId}/end`);
      
      toast.success('Consultation ended successfully');
      navigate('/professional/dashboard');
    } catch (error) {
      console.error('Error ending consultation:', error);
      toast.error('Failed to end consultation');
    }
  };

  if (isConnecting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin text-6xl text-blue-600 mx-auto mb-4" />
          <p className="text-xl text-gray-600">Connecting to consultation...</p>
        </div>
      </div>
    );
  }

  if (!client || !call) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-red-600">Unable to connect to consultation</p>
          <button
            onClick={() => navigate('/professional/dashboard')}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-900">
      <StreamVideo client={client}>
        <StreamCall call={call}>
          <StreamTheme>
            <div className="h-screen flex flex-col">
              {/* Header */}
              <div className="bg-gray-800 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Phone className="text-white text-xl" />
                  <div>
                    <h2 className="text-white font-semibold">
                      Phone Consultation with {consultation?.user?.name || 'Patient'}
                    </h2>
                    <p className="text-gray-400 text-sm">Professional Session - Audio Only</p>
                  </div>
                </div>
                <button
                  onClick={handleEndCall}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  End Consultation
                </button>
              </div>

              {/* Audio Call UI */}
              <div className="flex-1">
                <AudioCallUI />
              </div>

              {/* Controls */}
              <div className="bg-gray-800 py-4">
                <CallControls onLeave={handleEndCall} />
              </div>
            </div>
          </StreamTheme>
        </StreamCall>
      </StreamVideo>
    </div>
  );
};

export default PhoneConsultation;













