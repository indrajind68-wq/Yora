import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  User, Mail, Phone, Camera, Edit2, Save,
  X, LogOut, Briefcase, ArrowLeft, GraduationCap,
  Video, MessageSquare, DollarSign, ToggleRight, ToggleLeft,
  CheckCircle2, Languages, Award, MapPin, Loader2
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/BrandLogo';

const FALLBACK_IMAGE = 'https://res.cloudinary.com/dsa4zu6en/image/upload/v1765163288/no-image_qkynm8.jpg';

const ProfessionalProfile = () => {
  const navigate = useNavigate();
  const { logout, user: authUser, updateUser } = useAuth();
  const [professional, setProfessional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingServices, setIsEditingServices] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  const [additionalServices, setAdditionalServices] = useState([]);
  const [showAddServiceForm, setShowAddServiceForm] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [addServiceForm, setAddServiceForm] = useState({
    serviceName: '',
    description: '',
    price: 0,
    duration: 30,
    enabled: true
  });

  const [bankData, setBankData] = useState({
    accountNumber: '',
    ifscCode: '',
    accountHolderName: '',
    bankName: ''
  });
  const [isEditingBank, setIsEditingBank] = useState(false);
  const [savingBank, setSavingBank] = useState(false);

  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    bio: '',
    specialization: '',
    experience: 0,
    location: '',
    languages: []
  });

  const [servicesData, setServicesData] = useState({
    videoCall: {
      enabled: false,
      pricePerMinute: 10,
      duration: 30
    },
    phoneCall: {
      enabled: false,
      pricePerMinute: 0
    },
    messaging: {
      enabled: false,
      pricePerMonth: 0
    }
  });

  const [newLanguage, setNewLanguage] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/professionals/${authUser._id}`);
      const prof = response.data.professional;
      setProfessional(prof);
      
      setProfileData({
        name: prof.name || '',
        phone: prof.phone || '',
        bio: prof.bio || '',
        specialization: prof.specialization || '',
        experience: prof.experience || 0,
        location: prof.location || '',
        languages: prof.languages || []
      });

      setImagePreview(prof.profileImage || FALLBACK_IMAGE);

      setServicesData({
        videoCall: {
          enabled: prof.services?.videoCall?.enabled || false,
          pricePerMinute: prof.services?.videoCall?.pricePerMinute || 10,
          duration: prof.services?.videoCall?.duration || 30
        },
        phoneCall: {
          enabled: prof.services?.phoneCall?.enabled || false,
          pricePerMinute: prof.services?.phoneCall?.pricePerMinute || 0
        },
        messaging: {
          enabled: prof.services?.messaging?.enabled || false,
          pricePerMonth: prof.services?.messaging?.pricePerMonth || 0
        }
      });

      setAdditionalServices(prof.additionalServices || []);

      setBankData({
        accountNumber: prof.bankDetails?.accountNumber || '',
        ifscCode: prof.bankDetails?.ifscCode || '',
        accountHolderName: prof.bankDetails?.accountHolderName || '',
        bankName: prof.bankDetails?.bankName || ''
      });
    } catch (error) {
      toast.error('Failed to load profile');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleBankSubmit = async (e) => {
    e.preventDefault();
    if (!bankData.accountNumber.trim() || !bankData.ifscCode.trim() ||
        !bankData.accountHolderName.trim() || !bankData.bankName.trim()) {
      toast.error('All bank detail fields are required');
      return;
    }
    setSavingBank(true);
    try {
      const response = await api.put('/professionals/bank-details', bankData);
      setBankData(response.data.bankDetails);
      setProfessional({ ...professional, bankDetails: response.data.bankDetails });
      setIsEditingBank(false);
      toast.success('Bank details saved successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save bank details');
    } finally {
      setSavingBank(false);
    }
  };

  const handleCancelBank = () => {
    setBankData({
      accountNumber: professional.bankDetails?.accountNumber || '',
      ifscCode: professional.bankDetails?.ifscCode || '',
      accountHolderName: professional.bankDetails?.accountHolderName || '',
      bankName: professional.bankDetails?.bankName || ''
    });
    setIsEditingBank(false);
  };

  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageClick = () => {
    if (isEditingProfile) {
      fileInputRef.current?.click();
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    // Preview image
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);

    // Upload image
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post('/professionals/upload-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const imageUrl = response.data.imageUrl || FALLBACK_IMAGE;
      setImagePreview(imageUrl);
      
      // Update professional state
      const updatedProf = { ...professional, profileImage: imageUrl };
      setProfessional(updatedProf);
      updateUser(updatedProf);
      
      toast.success('Profile image updated successfully');
    } catch (error) {
      console.error('Image upload error:', error);
      toast.error('Failed to upload image, using default');
      setImagePreview(FALLBACK_IMAGE);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleServiceChange = (service, field, value) => {
    setServicesData({
      ...servicesData,
      [service]: {
        ...servicesData[service],
        [field]: field === 'enabled' ? value : Number(value)
      }
    });
  };

  const handleAddLanguage = () => {
    if (newLanguage.trim() && !profileData.languages.includes(newLanguage.trim())) {
      setProfileData({
        ...profileData,
        languages: [...profileData.languages, newLanguage.trim()]
      });
      setNewLanguage('');
    }
  };

  const handleRemoveLanguage = (lang) => {
    setProfileData({
      ...profileData,
      languages: profileData.languages.filter(l => l !== lang)
    });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    
    if (!profileData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!profileData.phone.match(/^[0-9]{10}$/)) {
      toast.error('Please provide a valid 10-digit phone number');
      return;
    }

    setSaving(true);
    try {
      const response = await api.put('/professionals/profile', profileData);
      setProfessional(response.data.professional);
      updateUser(response.data.professional);
      setIsEditingProfile(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleServicesSubmit = async (e) => {
    e.preventDefault();
    
    setSaving(true);
    try {
      const response = await api.put('/professionals/services', servicesData);
      setProfessional({ ...professional, services: response.data.services });
      setIsEditingServices(false);
      toast.success('Services updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update services');
    } finally {
      setSaving(false);
    }
  };

  const handleAddServiceSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingServiceId) {
        const response = await api.put(`/professionals/services/additional/${editingServiceId}`, addServiceForm);
        setAdditionalServices(additionalServices.map(s => s._id === editingServiceId ? response.data.service : s));
        toast.success('Service updated successfully');
      } else {
        const response = await api.post('/professionals/services/additional', addServiceForm);
        setAdditionalServices([...additionalServices, response.data.service]);
        toast.success('Service added successfully');
      }
      setShowAddServiceForm(false);
      setEditingServiceId(null);
      setAddServiceForm({ serviceName: '', description: '', price: 0, duration: 30, enabled: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await api.delete(`/professionals/services/additional/${serviceId}`);
      setAdditionalServices(additionalServices.filter(s => s._id !== serviceId));
      toast.success('Service deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete service');
    }
  };

  const openEditService = (service) => {
    setAddServiceForm({
      serviceName: service.serviceName,
      description: service.description || '',
      price: service.price,
      duration: service.duration || 30,
      enabled: service.enabled
    });
    setEditingServiceId(service._id);
    setShowAddServiceForm(true);
  };

  const handleCancelProfile = () => {
    setProfileData({
      name: professional.name || '',
      phone: professional.phone || '',
      bio: professional.bio || '',
      specialization: professional.specialization || '',
      experience: professional.experience || 0,
      location: professional.location || '',
      languages: professional.languages || []
    });
    setImagePreview(professional.profileImage || FALLBACK_IMAGE);
    setIsEditingProfile(false);
  };

  const handleCancelServices = () => {
    setServicesData({
      videoCall: {
        enabled: professional.services?.videoCall?.enabled || false,
        pricePerMinute: professional.services?.videoCall?.pricePerMinute || 10,
        duration: professional.services?.videoCall?.duration || 30
      },
      phoneCall: {
        enabled: professional.services?.phoneCall?.enabled || false,
        pricePerMinute: professional.services?.phoneCall?.pricePerMinute || 0
      },
      messaging: {
        enabled: professional.services?.messaging?.enabled || false,
        pricePerMonth: professional.services?.messaging?.pricePerMonth || 0
      }
    });
    setIsEditingServices(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <div className="card text-center">
          <div className="text-6xl mb-4">😕</div>
          <h2 className="text-2xl font-bold mb-2">Profile Not Found</h2>
          <p className="text-gray-400 mb-4">Unable to load your profile.</p>
          <button onClick={() => navigate('/professional/dashboard')} className="btn-primary">
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-bg">
      {/* Navbar */}
      <nav className="bg-dark-card border-b border-dark-border sticky top-0 z-50 backdrop-blur-sm bg-dark-card/95">
        <div className="container mx-auto px-4 py-3 md:py-4 max-w-7xl">
          <div className="flex justify-between items-center">
            <BrandLogo to="/professional/dashboard" showText={true} textSize="text-xl md:text-2xl" />
            
            <div className="flex items-center gap-3">
              <button onClick={handleLogout} className="btn-secondary flex items-center gap-2">
                <LogOut />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-7xl">
        {/* Back Button */}
        <button 
          onClick={() => navigate('/professional/dashboard')} 
          className="btn-secondary mb-6 flex items-center gap-2"
        >
          Back to Dashboard
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Profile & Services */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Card */}
            <div className="card">
              <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-3">
                <h2 className="text-xl md:text-2xl font-bold">Professional Profile</h2>
                {!isEditingProfile && (
                  <button
                    onClick={() => setIsEditingProfile(true)}
                    className="btn-primary flex items-center gap-2 w-full sm:w-auto"
                  >
                    <Edit2 /> Edit Profile
                  </button>
                )}
              </div>

              <form onSubmit={handleProfileSubmit}>
                {/* Profile Image */}
                <div className="flex flex-col items-center mb-6">
                  <div className="relative">
                    <img
                      src={imagePreview || FALLBACK_IMAGE}
                      alt={profileData.name}
                      className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-4 border-dark-border"
                      onError={(e) => {
                        e.target.src = FALLBACK_IMAGE;
                      }}
                    />
                    {isEditingProfile && (
                      <button
                        type="button"
                        onClick={handleImageClick}
                        disabled={uploadingImage}
                        className="absolute bottom-0 right-0 bg-primary-500 p-2 rounded-full cursor-pointer hover:bg-primary-600 transition-colors disabled:opacity-50"
                      >
                        {uploadingImage ? (
                          <Loader2 className="text-white text-sm animate-spin" />
                        ) : (
                          <Camera className="text-white text-sm" />
                        )}
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  {isEditingProfile && (
                    <p className="text-xs text-gray-500 mt-2">Click camera icon to upload image (max 5MB)</p>
                  )}
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <User className="inline mr-2 text-primary-400" />
                      Full Name
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        name="name"
                        value={profileData.name}
                        onChange={handleProfileChange}
                        className="input-field w-full text-sm"
                        required
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">{professional.name}</p>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <Phone className="inline mr-2 text-primary-400" />
                      Phone Number
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="tel"
                        name="phone"
                        value={profileData.phone}
                        onChange={handleProfileChange}
                        className="input-field w-full text-sm"
                        pattern="[0-9]{10}"
                        required
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">{professional.phone}</p>
                    )}
                  </div>

                  {/* Email (Read Only) */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">
                      <Mail className="inline mr-2 text-primary-400" />
                      Email Address
                    </label>
                    <p className="text-base py-2 px-4 bg-dark-hover rounded-lg text-gray-400 break-all">
                      {professional.email}
                    </p>
                  </div>

                  {/* Specialization */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <Briefcase className="inline mr-2 text-primary-400" />
                      Specialization
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        name="specialization"
                        value={profileData.specialization}
                        onChange={handleProfileChange}
                        className="input-field w-full text-sm"
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">{professional.specialization}</p>
                    )}
                  </div>

                  {/* Experience */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <GraduationCap className="inline mr-2 text-primary-400" />
                      Experience (years)
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="number"
                        name="experience"
                        value={profileData.experience}
                        onChange={handleProfileChange}
                        className="input-field w-full text-sm"
                        min="0"
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">{professional.experience} years</p>
                    )}
                  </div>

                  {/* Location */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">
                      <MapPin className="inline mr-2 text-primary-400" />
                      Location
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        name="location"
                        value={profileData.location}
                        onChange={handleProfileChange}
                        className="input-field w-full text-sm"
                        placeholder="e.g., Mumbai, Maharashtra"
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">{professional.location || 'Not specified'}</p>
                    )}
                  </div>

                  {/* Bio */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">Bio</label>
                    {isEditingProfile ? (
                      <textarea
                        name="bio"
                        value={profileData.bio}
                        onChange={handleProfileChange}
                        className="input-field w-full text-sm"
                        rows="4"
                        maxLength="500"
                        placeholder="Tell clients about yourself..."
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg min-h-[100px]">
                        {professional.bio || 'No bio added'}
                      </p>
                    )}
                  </div>

                  {/* Languages */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">
                      <Languages className="inline mr-2 text-primary-400" />
                      Languages
                    </label>
                    {isEditingProfile ? (
                      <div>
                        <div className="flex gap-2 mb-2">
                          <input
                            type="text"
                            value={newLanguage}
                            onChange={(e) => setNewLanguage(e.target.value)}
                            className="input-field flex-1 text-sm"
                            placeholder="Add a language"
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddLanguage())}
                          />
                          <button
                            type="button"
                            onClick={handleAddLanguage}
                            className="btn-secondary px-4"
                          >
                            Add
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {profileData.languages.map((lang, index) => (
                            <span
                              key={index}
                              className="bg-dark-hover px-3 py-1 rounded-full text-sm border border-dark-border flex items-center gap-2"
                            >
                              {lang}
                              <button
                                type="button"
                                onClick={() => handleRemoveLanguage(lang)}
                                className="text-red-400 hover:text-red-300"
                              >
                                <X size={12} />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {professional.languages && professional.languages.length > 0 ? (
                          professional.languages.map((lang, index) => (
                            <span key={index} className="bg-dark-hover px-3 py-1 rounded-full text-sm border border-dark-border">
                              {lang}
                            </span>
                          ))
                        ) : (
                          <p className="text-gray-400 text-sm">No languages added</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                {isEditingProfile && (
                  <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary flex items-center justify-center gap-2 flex-1"
                    >
                      {saving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save /> Save Changes
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelProfile}
                      disabled={saving}
                      className="btn-secondary flex items-center justify-center gap-2"
                    >
                      <X /> Cancel
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Services & Pricing Card */}
            <div className="card">
              <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-3">
                <h2 className="text-xl md:text-2xl font-bold">Services & Pricing</h2>
                {!isEditingServices && (
                  <button
                    onClick={() => setIsEditingServices(true)}
                    className="btn-primary flex items-center gap-2 w-full sm:w-auto"
                  >
                    <Edit2 /> Edit Services
                  </button>
                )}
              </div>

              <form onSubmit={handleServicesSubmit}>
                <div className="space-y-6">
                  {/* Video Call Service */}
                  <div className="border border-dark-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                          <Video className="text-blue-400 text-xl" />
                        </div>
                        <div>
                          <h3 className="font-bold">Video Consultation</h3>
                          <p className="text-xs text-gray-400">Face-to-face consultations</p>
                        </div>
                      </div>
                      {isEditingServices ? (
                        <button
                          type="button"
                          onClick={() => handleServiceChange('videoCall', 'enabled', !servicesData.videoCall.enabled)}
                          className="flex items-center gap-2"
                        >
                          {servicesData.videoCall.enabled ? (
                            <ToggleRight className="text-3xl text-green-400" />
                          ) : (
                            <ToggleLeft className="text-3xl text-gray-500" />
                          )}
                        </button>
                      ) : (
                        <span className={`text-sm px-3 py-1 rounded-full ${servicesData.videoCall.enabled ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                          {servicesData.videoCall.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      )}
                    </div>
                    {(isEditingServices || servicesData.videoCall.enabled) && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Price per Minute (₹)</label>
                          {isEditingServices ? (
                            <input
                              type="number"
                              value={servicesData.videoCall.pricePerMinute}
                              onChange={(e) => handleServiceChange('videoCall', 'pricePerMinute', e.target.value)}
                              className="input-field w-full text-sm"
                              min="0"
                              disabled={!servicesData.videoCall.enabled}
                            />
                          ) : (
                            <p className="text-lg font-bold text-primary-400">₹{servicesData.videoCall.pricePerMinute}/min</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
                          {isEditingServices ? (
                            <input
                              type="number"
                              value={servicesData.videoCall.duration}
                              onChange={(e) => handleServiceChange('videoCall', 'duration', e.target.value)}
                              className="input-field w-full text-sm"
                              min="15"
                              step="15"
                              disabled={!servicesData.videoCall.enabled}
                            />
                          ) : (
                            <p className="text-lg font-bold">{servicesData.videoCall.duration} min</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Phone Call Service */}
                  <div className="border border-dark-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-500/10 rounded-lg">
                          <Phone className="text-green-400 text-xl" />
                        </div>
                        <div>
                          <h3 className="font-bold">Phone Consultation</h3>
                          <p className="text-xs text-gray-400">Voice call consultations</p>
                        </div>
                      </div>
                      {isEditingServices ? (
                        <button
                          type="button"
                          onClick={() => handleServiceChange('phoneCall', 'enabled', !servicesData.phoneCall.enabled)}
                          className="flex items-center gap-2"
                        >
                          {servicesData.phoneCall.enabled ? (
                            <ToggleRight className="text-3xl text-green-400" />
                          ) : (
                            <ToggleLeft className="text-3xl text-gray-500" />
                          )}
                        </button>
                      ) : (
                        <span className={`text-sm px-3 py-1 rounded-full ${servicesData.phoneCall.enabled ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                          {servicesData.phoneCall.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      )}
                    </div>
                    {(isEditingServices || servicesData.phoneCall.enabled) && (
                      <div>
                        <label className="block text-sm font-medium mb-2">Price per Minute (₹)</label>
                        {isEditingServices ? (
                          <input
                            type="number"
                            value={servicesData.phoneCall.pricePerMinute}
                            onChange={(e) => handleServiceChange('phoneCall', 'pricePerMinute', e.target.value)}
                            className="input-field w-full text-sm"
                            min="0"
                            disabled={!servicesData.phoneCall.enabled}
                          />
                        ) : (
                          <p className="text-lg font-bold text-primary-400">₹{servicesData.phoneCall.pricePerMinute}/min</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Messaging Service */}
                  <div className="border border-dark-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                          <MessageSquare className="text-purple-400 text-xl" />
                        </div>
                        <div>
                          <h3 className="font-bold">Messaging</h3>
                          <p className="text-xs text-gray-400">Chat support</p>
                        </div>
                      </div>
                      {isEditingServices ? (
                        <button
                          type="button"
                          onClick={() => handleServiceChange('messaging', 'enabled', !servicesData.messaging.enabled)}
                          className="flex items-center gap-2"
                        >
                          {servicesData.messaging.enabled ? (
                            <ToggleRight className="text-3xl text-green-400" />
                          ) : (
                            <ToggleLeft className="text-3xl text-gray-500" />
                          )}
                        </button>
                      ) : (
                        <span className={`text-sm px-3 py-1 rounded-full ${servicesData.messaging.enabled ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                          {servicesData.messaging.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      )}
                    </div>
                    {(isEditingServices || servicesData.messaging.enabled) && (
                      <div>
                        <label className="block text-sm font-medium mb-2">Price per Month (₹)</label>
                        {isEditingServices ? (
                          <input
                            type="number"
                            value={servicesData.messaging.pricePerMonth}
                            onChange={(e) => handleServiceChange('messaging', 'pricePerMonth', e.target.value)}
                            className="input-field w-full text-sm"
                            min="0"
                            disabled={!servicesData.messaging.enabled}
                          />
                        ) : (
                          <p className="text-lg font-bold text-primary-400">₹{servicesData.messaging.pricePerMonth}/month</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                {isEditingServices && (
                  <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary flex items-center justify-center gap-2 flex-1"
                    >
                      {saving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save /> Save Services
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelServices}
                      disabled={saving}
                      className="btn-secondary flex items-center justify-center gap-2"
                    >
                      <X /> Cancel
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Custom Services Card */}
            <div className="card">
              <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-3">
                <h2 className="text-xl md:text-2xl font-bold">Custom Pricing / Services</h2>
                {!showAddServiceForm && (
                  <button
                    onClick={() => {
                      setAddServiceForm({ serviceName: '', description: '', price: 0, duration: 30, enabled: true });
                      setEditingServiceId(null);
                      setShowAddServiceForm(true);
                    }}
                    className="btn-primary flex items-center gap-2 w-full sm:w-auto"
                  >
                    + Add New Service
                  </button>
                )}
              </div>

              {showAddServiceForm && (
                <div className="mb-6 p-4 border border-dark-border rounded-lg bg-dark-hover">
                  <h3 className="font-bold mb-4">{editingServiceId ? 'Edit Service' : 'Add New Service'}</h3>
                  <form onSubmit={handleAddServiceSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Service Name *</label>
                      <input
                        type="text"
                        required
                        value={addServiceForm.serviceName}
                        onChange={e => setAddServiceForm({...addServiceForm, serviceName: e.target.value})}
                        className="input-field w-full text-sm"
                        placeholder="e.g. Legal Drafting, Priority Consultation"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Description</label>
                      <input
                        type="text"
                        value={addServiceForm.description}
                        onChange={e => setAddServiceForm({...addServiceForm, description: e.target.value})}
                        className="input-field w-full text-sm"
                        placeholder="Brief description of what this includes"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Price (₹) *</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={addServiceForm.price}
                          onChange={e => setAddServiceForm({...addServiceForm, price: Number(e.target.value)})}
                          className="input-field w-full text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Duration (min)</label>
                        <input
                          type="number"
                          min="1"
                          value={addServiceForm.duration}
                          onChange={e => setAddServiceForm({...addServiceForm, duration: Number(e.target.value)})}
                          className="input-field w-full text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <label className="text-sm font-medium">Status:</label>
                      <button
                        type="button"
                        onClick={() => setAddServiceForm({...addServiceForm, enabled: !addServiceForm.enabled})}
                        className="flex items-center"
                      >
                        {addServiceForm.enabled ? <ToggleRight className="text-green-400 text-2xl"/> : <ToggleLeft className="text-gray-500 text-2xl"/>}
                      </button>
                      <span className="text-sm text-gray-400">{addServiceForm.enabled ? 'Active' : 'Inactive'}</span>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <button type="submit" disabled={saving} className="btn-primary flex-1">
                        {saving ? 'Saving...' : (editingServiceId ? 'Update Service' : 'Save Service')}
                      </button>
                      <button type="button" onClick={() => setShowAddServiceForm(false)} className="btn-secondary">
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="space-y-4">
                {additionalServices.length === 0 && !showAddServiceForm ? (
                  <p className="text-gray-400 text-sm italic text-center py-4">No custom services added yet. Click 'Add New Service' to create one.</p>
                ) : (
                  additionalServices.map(service => (
                    <div key={service._id} className="border border-dark-border rounded-lg p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold">{service.serviceName}</h3>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${service.enabled ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                            {service.enabled ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        {service.description && <p className="text-sm text-gray-400 mt-1">{service.description}</p>}
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <span className="font-bold text-primary-400">₹{service.price}</span>
                          <span className="text-gray-400 flex items-center gap-1"><CheckCircle2 className="text-xs"/> {service.duration} mins</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button onClick={() => openEditService(service)} className="btn-secondary py-1 px-3 text-sm flex-1 sm:flex-none">Edit</button>
                        <button onClick={() => handleDeleteService(service._id)} className="bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors py-1 px-3 rounded-lg text-sm flex-1 sm:flex-none border border-red-500/20">Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ── Manage Payment / Bank Details ─────────────────────── */}
            <div className="card">
              <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-3">
                <div>
                  <h2 className="text-xl md:text-2xl font-bold">Manage Payment</h2>
                  <p className="text-xs text-gray-400 mt-1">Bank account for receiving payouts</p>
                </div>
                {!isEditingBank && (
                  <button
                    onClick={() => setIsEditingBank(true)}
                    className="btn-primary flex items-center gap-2 w-full sm:w-auto"
                  >
                    <Edit2 /> {professional.bankDetails?.accountNumber ? 'Edit Bank Details' : 'Add Bank Details'}
                  </button>
                )}
              </div>

              {/* Status indicator */}
              {!isEditingBank && (
                <div className={`mb-4 flex items-center gap-2 px-4 py-3 rounded-lg text-sm ${
                  professional.bankDetails?.accountNumber
                    ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                    : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'
                }`}>
                  {professional.bankDetails?.accountNumber ? (
                    <><CheckCircle2 /> Bank account saved — you can receive payouts</>
                  ) : (
                    <><Loader2 className="opacity-60" /> No bank details added yet — add them to receive payouts</>
                  )}
                </div>
              )}

              <form onSubmit={handleBankSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Account Holder Name */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">Account Holder Name</label>
                    {isEditingBank ? (
                      <input
                        type="text"
                        value={bankData.accountHolderName}
                        onChange={e => setBankData({ ...bankData, accountHolderName: e.target.value })}
                        className="input-field w-full text-sm"
                        placeholder="As printed on bank account"
                        required
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">
                        {professional.bankDetails?.accountHolderName || <span className="text-gray-500 italic">Not provided</span>}
                      </p>
                    )}
                  </div>

                  {/* Account Number */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Account Number</label>
                    {isEditingBank ? (
                      <input
                        type="text"
                        value={bankData.accountNumber}
                        onChange={e => setBankData({ ...bankData, accountNumber: e.target.value.replace(/\D/g, '') })}
                        className="input-field w-full text-sm"
                        placeholder="e.g. 001234567890"
                        required
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">
                        {professional.bankDetails?.accountNumber
                          ? `XXXX XXXX ${professional.bankDetails.accountNumber.slice(-4)}`
                          : <span className="text-gray-500 italic">Not provided</span>}
                      </p>
                    )}
                  </div>

                  {/* IFSC Code */}
                  <div>
                    <label className="block text-sm font-medium mb-2">IFSC Code</label>
                    {isEditingBank ? (
                      <input
                        type="text"
                        value={bankData.ifscCode}
                        onChange={e => setBankData({ ...bankData, ifscCode: e.target.value.toUpperCase() })}
                        className="input-field w-full text-sm"
                        placeholder="e.g. SBIN0001234"
                        maxLength={11}
                        required
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">
                        {professional.bankDetails?.ifscCode || <span className="text-gray-500 italic">Not provided</span>}
                      </p>
                    )}
                  </div>

                  {/* Bank Name */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">Bank Name</label>
                    {isEditingBank ? (
                      <input
                        type="text"
                        value={bankData.bankName}
                        onChange={e => setBankData({ ...bankData, bankName: e.target.value })}
                        className="input-field w-full text-sm"
                        placeholder="e.g. State Bank of India"
                        required
                      />
                    ) : (
                      <p className="text-base py-2 px-4 bg-dark-hover rounded-lg">
                        {professional.bankDetails?.bankName || <span className="text-gray-500 italic">Not provided</span>}
                      </p>
                    )}
                  </div>
                </div>

                {isEditingBank && (
                  <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    <button
                      type="submit"
                      disabled={savingBank}
                      className="btn-primary flex items-center justify-center gap-2 flex-1"
                    >
                      {savingBank ? (
                        <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</>
                      ) : (
                        <><Save /> Save Bank Details</>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelBank}
                      disabled={savingBank}
                      className="btn-secondary flex items-center justify-center gap-2"
                    >
                      <X /> Cancel
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Right Column - Quick Stats */}
          <div className="lg:col-span-1">
            <div className="space-y-6">
              {/* Account Status */}
              <div className="card">
                <h3 className="font-bold mb-4 text-base md:text-lg">Account Status</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Status</span>
                    <span className="text-green-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 /> Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Member Since</span>
                    <span className="font-semibold">
                      {new Date(professional.createdAt).toLocaleDateString('en-US', { 
                        month: 'short', 
                        year: 'numeric' 
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Profession</span>
                    <span className="font-semibold capitalize">{professional.profession}</span>
                  </div>
                </div>
              </div>

              {/* Earnings Summary */}
              <div className="card">
                <h3 className="font-bold mb-4 text-base md:text-lg">Earnings</h3>
                <div className="space-y-3">
                  <div className="bg-green-500/10 p-4 rounded-lg border border-green-500/20">
                    <p className="text-xs text-gray-400 mb-1">Total Earnings</p>
                    <p className="text-2xl font-bold text-green-400">₹{professional.earnings?.total || 0}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-400">Pending</p>
                      <p className="font-bold text-yellow-400">₹{professional.earnings?.pending || 0}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Withdrawn</p>
                      <p className="font-bold">₹{professional.earnings?.withdrawn || 0}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="card">
                <h3 className="font-bold mb-4 text-base md:text-lg">Quick Links</h3>
                <div className="space-y-2">
                  <Link to="/professional/bookings" className="btn-secondary w-full flex items-center justify-center gap-2 text-sm">
                    <Briefcase /> My Bookings
                  </Link>
                  <Link to="/professional/earnings" className="btn-secondary w-full flex items-center justify-center gap-2 text-sm">
                    <DollarSign /> Earnings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalProfile;













