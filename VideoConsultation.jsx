import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { JitsiMeeting } from '@jitsi/react-sdk';
import api from '../../utils/api';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

const VideoConsultation = () => {
    const { consultationId: id } = useParams(); // Booking ID
    const navigate = useNavigate();
    const { user } = useAuth();
    
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [meetingConfig, setMeetingConfig] = useState(null);

    useEffect(() => {
        const fetchVideoAccess = async () => {
            try {
                const res = await api.get(`/bookings/${id}/video-access`);
                if (res.data.success) {
                    setMeetingConfig({
                        roomName: res.data.meetingRoom,
                        jwt: res.data.token,
                        appId: res.data.appId
                    });
                } else {
                    setError(res.data.message || 'Failed to get video access.');
                }
            } catch (err) {
                console.error(err);
                setError(err.response?.data?.message || 'Error accessing consultation. It may be too early to join or the consultation is over.');
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchVideoAccess();
        }
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-bg flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-gold animate-spin" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-bg">
                <Navbar />
                <div className="pt-24 px-6 max-w-2xl mx-auto text-center">
                    <div className="card p-8 border border-red-500/20 bg-red-500/5">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
                        <p className="text-muted mb-6">{error}</p>
                        <button onClick={() => navigate('/professional/bookings')} className="btn-primary inline-flex items-center gap-2">
                            <ArrowLeft size={18} />
                            Back to My Bookings
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen w-screen overflow-hidden bg-[#0A0B0C] relative">
            <Navbar />
            <div className="absolute top-16 bottom-0 left-0 right-0">
                {meetingConfig && (
                    <JitsiMeeting
                          style={{ width: '100%', height: '100%' }}
                        domain="8x8.vc"
                        roomName={`${meetingConfig.appId}/${meetingConfig.roomName}`}
                        jwt={meetingConfig.jwt}
                        configOverwrite={{
                            startWithAudioMuted: false,
                            startWithVideoMuted: false,
                            disableModeratorIndicator: false,
                            enableEmailInStats: false,
                            prejoinPageEnabled: true,
                            disableSimulcast: false
                        }}
                        interfaceConfigOverwrite={{
                            DISABLE_JOIN_LEAVE_NOTIFICATIONS: true
                        }}
                        userInfo={{
                            displayName: user?.name || 'Professional',
                            email: user?.email
                        }}
                        onApiReady={(externalApi) => {
                            externalApi.addListener('readyToClose', () => {
                                navigate('/professional/bookings');
                            });
                        }}
                        getIFrameRef={(iframeRef) => {
                            iframeRef.style.height = '100%'; iframeRef.style.minHeight = '100%'; iframeRef.style.minHeight = '100%';
                            iframeRef.style.width = '100%';
                        }}
                    />
                )}
            </div>
        </div>
    );
};

export default VideoConsultation;