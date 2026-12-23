import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StreamChat } from 'stream-chat';
import { Chat, Channel, Window, ChannelHeader, MessageList, MessageInput, Thread } from 'stream-chat-react';
import 'stream-chat-react/dist/css/v2/index.css';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Loader2, MessageSquare } from 'lucide-react';

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const MessagingConsultation = () => {
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [client, setClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [consultation, setConsultation] = useState(null);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current) {
      initializeMessaging();
      isInitialized.current = true;
    }

    return () => {
      if (client) {
        client.disconnectUser().catch(err => console.error('Error disconnecting:', err));
      }
    };
  }, []);

  const initializeMessaging = async () => {
    try {
      if (!user || !consultationId) return;

      // Fetch consultation details (includes populated user data)
      const consultRes = await api.get(`/consultations/${consultationId}`);
      const consultationData = consultRes.data.consultation;
      setConsultation(consultationData);

      // Get Stream token
      const tokenRes = await api.get('/consultations/stream-token');
      const streamToken = tokenRes.data.token;

      // Initialize Stream Chat Client
      const chatClient = StreamChat.getInstance(STREAM_API_KEY);
      
      await chatClient.connectUser(
        {
          id: user._id,
          name: user.name,
          image: user.profileImage || ''
        },
        streamToken
      );

      // Get or create channel
      const channelId = consultationData.channelId;
      const chatChannel = chatClient.channel('messaging', channelId);
      await chatChannel.watch();

      setClient(chatClient);
      setChannel(chatChannel);
      setIsConnecting(false);

      // Mark consultation as started if not already
      if (consultationData.status === 'scheduled') {
        await api.put(`/consultations/${consultationId}/start`);
      }

    } catch (error) {
      console.error('Error initializing messaging:', error);
      toast.error('Failed to join consultation');
      setIsConnecting(false);
      navigate('/professional/dashboard');
    }
  };

  const handleEndConsultation = async () => {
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

  if (!client || !channel) {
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
    <div className="h-screen bg-gray-50">
      <div className="h-full max-w-7xl mx-auto flex flex-col">
        {/* Header */}
        <div className="bg-white shadow-sm px-6 py-4 flex items-center justify-between border-b">
          <div className="flex items-center space-x-3">
            <MessageSquare className="text-blue-600 text-2xl" />
            <div>
              <h2 className="text-xl font-semibold text-gray-800">
                Messaging Consultation with {consultation?.user?.name || 'Patient'}
              </h2>
              <p className="text-gray-500 text-sm">Professional Session</p>
            </div>
          </div>
          <button
            onClick={handleEndConsultation}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            End Consultation
          </button>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-hidden">
          <Chat client={client} theme="messaging light">
            <Channel channel={channel}>
              <Window>
                <ChannelHeader />
                <MessageList />
                <MessageInput />
              </Window>
              <Thread />
            </Channel>
          </Chat>
        </div>
      </div>
    </div>
  );
};

export default MessagingConsultation;













