import React, { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { User, GraduationCap, Phone, MapPin, Edit3, Save, X, Camera, FileText, Clock, CheckCircle, XCircle, Eye } from 'lucide-react';

import Header from '../components/Header';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { formatPhoneInput, formatPhoneNumber, formatDate, formatPrice } from '../utils/format';
import { useTheme } from '../contexts/ThemeContext';
import { authAPI, mediaUrl, UserProfile, FullProfile } from '../services/api';
import { Application } from '../types';
import { statusTone, statusLabel } from '../utils/applicationStatus';

interface ProfileData {
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  image?: string;
  bio?: string;
  phone?: string;
  birth_date?: string;
  address?: string;
  telegram?: string;
}

const ProfilePage: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  // Sahifa yuklanganda yuqoriga scroll qilish
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [fullProfile, setFullProfile] = useState<FullProfile | null>(null);
  const [editedProfile, setEditedProfile] = useState<ProfileData | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationsError, setApplicationsError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setFetchError('');

      try {
        const data = await authAPI.getProfile();
        // Format phone for display
        const hydrated = { ...data, phone: data.phone ? formatPhoneNumber(data.phone) : '' };
        setProfile(hydrated);
        setEditedProfile(hydrated);
        setImageFile(null);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
            navigate('/login');
            return;
        }
        // /me/ ishlamay qolsa ham, Telegram orqali auth'da olingan ma'lumot
        // (AuthContext.user) bo'lsa — foydalanuvchini bo'sh xato ekraniga
        // qoldirmasdan o'shani ko'rsatamiz.
        if (user) {
          const hydrated: ProfileData = {
            username: user.username || '',
            first_name: user.first_name || '',
            last_name: user.last_name || '',
            email: user.email || '',
            phone: user.phone ? formatPhoneNumber(user.phone) : '',
            image: user.image,
          };
          setProfile(hydrated);
          setEditedProfile(hydrated);
        } else {
          setFetchError('Tarmoq xatosi yoki server ishlamayapti.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
    // O'qish/to'lov ma'lumotlari — ixtiyoriy, asosiy profilni bloklamaydi
    authAPI.getMyFullProfile().then(setFullProfile).catch(() => {});
    // eslint-disable-next-line
  }, []);

  const fetchApplications = async () => {
    setApplicationsLoading(true);
    setApplicationsError('');
    
    try {
      const data = await authAPI.getApplications();
      setApplications(data as Application[]);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
          navigate('/login');
          return;
      }
      setApplicationsError('Arizalarni yuklashda xatolik.');
    } finally {
      setApplicationsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'applications') {
      fetchApplications();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    setFieldErrors({});
    
    if (!editedProfile) {
      setSaving(false);
      return;
    }
    try {
      const normalizedPhone = (editedProfile.phone || '').replace(/\s+/g, '');
      let data: UserProfile;
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        if (editedProfile.email) formData.append('email', editedProfile.email);
        formData.append('first_name', editedProfile.first_name || '');
        formData.append('last_name', editedProfile.last_name || '');
        formData.append('bio', editedProfile.bio || '');
        formData.append('phone', normalizedPhone);
        formData.append('user_phone', normalizedPhone);
        if (editedProfile.birth_date) formData.append('birth_date', editedProfile.birth_date);
        formData.append('address', editedProfile.address || '');
        formData.append('telegram', editedProfile.telegram || '');
        data = await authAPI.updateProfile(formData);
      } else {
        const updateData: Partial<UserProfile> & { user_phone?: string } = {
          email: editedProfile.email || '',
          first_name: editedProfile.first_name || '',
          last_name: editedProfile.last_name || '',
          bio: editedProfile.bio || '',
          phone: normalizedPhone,
          user_phone: normalizedPhone,
          ...(editedProfile.birth_date ? { birth_date: editedProfile.birth_date } : {}),
          address: editedProfile.address || '',
          telegram: editedProfile.telegram || '',
        };
        data = await authAPI.updateProfile(updateData);
      }

      setProfile(data);
      setEditedProfile(data);
      setImageFile(null);
      setSuccess('Profil muvaffaqiyatli yangilandi!');
      setIsEditing(false);
      updateUserProfile(data); // Update AuthContext after successful profile update
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
            navigate('/login');
            return;
        }

        if (isAxiosError(error) && error.response?.data) {
             const data = error.response.data;
             if (typeof data === 'object') {
              const fieldErrs: Record<string, string> = {};
              Object.keys(data).forEach((key) => {
                if (Array.isArray(data[key])) {
                  fieldErrs[key] = data[key][0];
                } else if (typeof data[key] === 'string') {
                  fieldErrs[key] = data[key];
                }
              });
              setFieldErrors(fieldErrs);
            }
            setError(data.detail || 'Profilni yangilashda xatolik.');
        } else {
            setError('Tarmoq xatosi yoki server ishlamayapti.');
        }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedProfile(profile);
    setImageFile(null);
    setIsEditing(false);
    setError('');
    setSuccess('');
    setFieldErrors({});
  };

  const handleInputChange = (field: keyof ProfileData, value: string) => {
    if (field === 'phone') {
      value = formatPhoneInput(value);
    }
    setEditedProfile(prev => prev ? { ...prev, [field]: value } : null);
    setFieldErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (statusTone(status)) {
      case 'pending':
        return <Clock className="w-5 h-5 text-warning-500" />;
      case 'approved':
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-success-500" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-danger-500" />;
      case 'interview':
        return <Clock className="w-5 h-5 text-brand-500" />;
      default:
        return <Clock className="w-5 h-5 text-surface-500" />;
    }
  };

  const getStatusText = statusLabel;

  const getStatusColor = (status: string) => {
    switch (statusTone(status)) {
      case 'pending':
        return theme === 'dark'
          ? 'bg-warning-900/30 text-warning-400'
          : 'bg-warning-100 text-warning-800';
      case 'approved':
      case 'completed':
        return theme === 'dark'
          ? 'bg-success-900/30 text-success-400'
          : 'bg-success-100 text-success-800';
      case 'rejected':
        return theme === 'dark'
          ? 'bg-danger-900/30 text-danger-400'
          : 'bg-danger-100 text-danger-800';
      default:
        return theme === 'dark'
          ? 'bg-surface-700 text-surface-300'
          : 'bg-surface-100 text-surface-800';
    }
  };



  const tabs = [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'applications', label: 'Arizalar', icon: FileText }
  ];

  if (loading) {
    return (
      <div className={`min-h-screen ${theme === 'dark' ? 'bg-surface-950' : 'bg-surface-50'}`}>
        <Header />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-40 w-full rounded-2xl" count={3} />
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className={`min-h-screen ${theme === 'dark' ? 'bg-surface-950' : 'bg-surface-50'}`}>
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md mx-auto p-6">
            <div className="w-16 h-16 bg-danger-100 dark:bg-danger-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-danger-600 dark:text-danger-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
              Xatolik yuz berdi
            </h2>
            <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fetchError}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-brand-600 text-white px-4 py-2 rounded-xl hover:bg-brand-700 transition-colors duration-200"
            >
              Qaytadan urinish
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile || !editedProfile) {
    return (
      <div className={`min-h-screen ${theme === 'dark' ? 'bg-surface-950' : 'bg-surface-50'}`}>
        <Header />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-40 w-full rounded-2xl" count={3} />
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-surface-950' : 'bg-surface-50'}`}>
      <Header />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <h1 className={`text-3xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
            Profil
          </h1>
          <p className={theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}>
            Shaxsiy ma'lumotlaringizni boshqaring
          </p>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`rounded-2xl shadow-sm p-6 ${theme === 'dark' ? 'bg-surface-900' : 'bg-white'}`}
            >
              {/* Profile Picture */}
              <div className="text-center mb-6">
                <div className="relative inline-block">
                  {editedProfile.image && !imageFile ? (
                    <img loading="lazy"
                      src={editedProfile.image}
                      alt="Profile"
                      className="w-24 h-24 rounded-full object-cover border-4 border-brand-500 mx-auto"
                    />
                  ) : imageFile ? (
                    <img loading="lazy"
                      src={URL.createObjectURL(imageFile)}
                      alt="Profile preview"
                      className="w-24 h-24 rounded-full object-cover border-4 border-brand-500 mx-auto"
                    />
                  ) : (
                    <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto ${
                      theme === 'dark' ? 'bg-brand-900/30 text-brand-400' : 'bg-brand-50 text-brand-600'
                    }`}>
                      <GraduationCap className="w-11 h-11" />
                    </div>
                  )}
                  {isEditing && (
                    <motion.label
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="absolute bottom-0 right-0 w-8 h-8 bg-brand-600 text-white rounded-full flex items-center justify-center hover:bg-brand-700 transition-colors duration-200 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageChange}
                      />
                    </motion.label>
                  )}
                </div>
                <h3 className={`text-lg font-semibold mt-3 ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                  {[editedProfile.first_name, editedProfile.last_name].filter(Boolean).join(' ') || editedProfile.username}
                </h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}`}>
                  @{editedProfile.username}
                </p>
              </div>
              {/* Navigation */}
              <nav className="space-y-2">
                {tabs.map((tab) => (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      activeTab === tab.id
                        ? theme === 'dark' 
                          ? 'bg-brand-900/30 text-brand-400'
                          : 'bg-brand-50 text-brand-600'
                        : theme === 'dark'
                          ? 'text-surface-300 hover:bg-surface-700'
                          : 'text-surface-600 hover:bg-surface-100'
                    }`}
                  >
                    <tab.icon className="w-5 h-5" />
                    {tab.label}
                  </motion.button>
                ))}
              </nav>

              {/* Talaba va to'lov holati — qisqa, faqat mavjud ma'lumot ko'rsatiladi */}
              {(fullProfile?.student_info || fullProfile?.payment_summary) && (
                <div className={`mt-4 pt-4 border-t space-y-2 ${theme === 'dark' ? 'border-surface-700' : 'border-surface-200'}`}>
                  {fullProfile.student_info?.course && (
                    <div className="flex items-center justify-between text-xs">
                      <span className={theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}>Kurs</span>
                      <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                        {fullProfile.student_info.course}
                      </span>
                    </div>
                  )}
                  {fullProfile.student_info?.dormitory_name && (
                    <div className="flex items-center justify-between text-xs">
                      <span className={theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}>Yotoqxona</span>
                      <span className={`font-semibold truncate max-w-[120px] ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                        {fullProfile.student_info.dormitory_name}
                        {fullProfile.student_info.room_name ? ` · ${fullProfile.student_info.room_name}` : ''}
                      </span>
                    </div>
                  )}
                  {fullProfile.payment_summary && (
                    <div className="flex items-center justify-between text-xs">
                      <span className={theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}>To'lov</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        fullProfile.payment_summary.is_debtor
                          ? theme === 'dark' ? 'bg-danger-900/30 text-danger-400' : 'bg-danger-100 text-danger-700'
                          : theme === 'dark' ? 'bg-success-900/30 text-success-400' : 'bg-success-100 text-success-700'
                      }`}>
                        {fullProfile.payment_summary.is_debtor ? 'Qarzdor' : "Qarz yo'q"}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
          {/* Main Content */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className={`rounded-2xl shadow-sm p-8 ${theme === 'dark' ? 'bg-surface-900' : 'bg-white'}`}
            >
              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <form onSubmit={handleSave}>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-2xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                      Shaxsiy Ma'lumotlar
                    </h2>
                    {!isEditing ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsEditing(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-colors duration-200"
                        type="button"
                      >
                        <Edit3 className="w-4 h-4" />
                        Tahrirlash
                      </motion.button>
                    ) : (
                      <div className="flex gap-2">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex items-center gap-2 px-4 py-2 bg-success-600 text-white rounded-xl hover:bg-success-700 transition-colors duration-200"
                          type="submit"
                          disabled={saving}
                        >
                          <Save className="w-4 h-4" />
                          {saving ? 'Saqlanmoqda...' : 'Saqlash'}
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={handleCancel}
                          className="flex items-center gap-2 px-4 py-2 border border-surface-600 text-surface-300 rounded-xl hover:bg-surface-700 transition-colors duration-200"
                          type="button"
                          disabled={saving}
                        >
                          <X className="w-4 h-4" />
                          Bekor qilish
                        </motion.button>
                      </div>
                    )}
                  </div>
                  {success && <div className={`mb-4 p-3 rounded-xl text-sm ${
                    theme === 'dark' 
                      ? 'bg-success-900/20 border border-success-800 text-success-400' 
                      : 'bg-success-50 border border-success-200 text-success-600'
                  }`}>{success}</div>}
                  {error && <div className={`mb-4 p-3 rounded-xl text-sm ${
                    theme === 'dark' 
                      ? 'bg-danger-900/20 border border-danger-800 text-danger-400' 
                      : 'bg-danger-50 border border-danger-200 text-danger-600'
                  }`}>{error}</div>}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Ism
                      </label>
                      <div className="relative">
                        <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}`} />
                        <input
                          type="text"
                          value={editedProfile.first_name || ''}
                          onChange={(e) => handleInputChange('first_name', e.target.value)}
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.first_name ? 'border-danger-500' : ''}`}
                          placeholder="Ism"
                          disabled={!isEditing}
                        />
                        {fieldErrors.first_name && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.first_name}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Familiya
                      </label>
                      <div className="relative">
                        <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}`} />
                        <input
                          type="text"
                          value={editedProfile.last_name || ''}
                          onChange={(e) => handleInputChange('last_name', e.target.value)}
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.last_name ? 'border-danger-500' : ''}`}
                          placeholder="Familiya"
                          disabled={!isEditing}
                        />
                        {fieldErrors.last_name && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.last_name}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Telefon
                      </label>
                      <div className="relative">
                        <Phone className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}`} />
                        <input
                          type="tel"
                          value={editedProfile.phone || ''}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.phone ? 'border-danger-500' : ''}`}
                          placeholder="Telefon raqam"
                          disabled={!isEditing}
                        />
                        {fieldErrors.phone && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.phone}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Tug'ilgan sana
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={editedProfile.birth_date || ''}
                          onChange={(e) => handleInputChange('birth_date', e.target.value)}
                          className={`w-full pl-4 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.birth_date ? 'border-danger-500' : ''}`}
                          placeholder="YYYY-MM-DD"
                          disabled={!isEditing}
                        />
                        {fieldErrors.birth_date && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.birth_date}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Manzil
                      </label>
                      <div className="relative">
                        <MapPin className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}`} />
                        <input
                          type="text"
                          value={editedProfile.address || ''}
                          onChange={(e) => handleInputChange('address', e.target.value)}
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.address ? 'border-danger-500' : ''}`}
                          placeholder="Manzil"
                          disabled={!isEditing}
                        />
                        {fieldErrors.address && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.address}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Telegram
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={editedProfile.telegram || ''}
                          onChange={(e) => handleInputChange('telegram', e.target.value)}
                          className={`w-full pl-4 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.telegram ? 'border-danger-500' : ''}`}
                          placeholder="@username"
                          disabled={!isEditing}
                        />
                        {fieldErrors.telegram && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.telegram}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Bio
                      </label>
                      <div className="relative">
                        <textarea
                          value={editedProfile.bio || ''}
                          onChange={(e) => handleInputChange('bio', e.target.value)}
                          className={`w-full pl-4 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border-surface-600 text-white' 
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.bio ? 'border-danger-500' : ''}`}
                          placeholder="O'zingiz haqida qisqacha ma'lumot"
                          disabled={!isEditing}
                          rows={3}
                        />
                        {fieldErrors.bio && <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-danger-400' : 'text-danger-600'}`}>{fieldErrors.bio}</div>}
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                        Foydalanuvchi nomi
                      </label>
                      <div className="relative">
                        <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-surface-400' : 'text-surface-500'}`} />
                        <input
                          type="text"
                          value={editedProfile.username}
                          onChange={(e) => handleInputChange('username', e.target.value)}
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                            theme === 'dark'
                              ? 'bg-surface-700 border-surface-600 text-white'
                              : 'bg-white border-surface-300 text-surface-900'
                          } ${fieldErrors.username ? 'border-danger-500' : ''}`}
                          placeholder="Foydalanuvchi nomi"
                          disabled={!isEditing}
                        />
                        {fieldErrors.username && <div className="text-danger-500 text-xs mt-1">{fieldErrors.username}</div>}
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* Applications Tab */}
              {activeTab === 'applications' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-2xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                      Mening Arizalarim
                    </h2>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={fetchApplications}
                      className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-colors duration-200"
                      type="button"
                      disabled={applicationsLoading}
                    >
                      {applicationsLoading ? 'Yuklanmoqda...' : 'Yangilash'}
                    </motion.button>
                  </div>

                  {applicationsLoading && (
                    <Skeleton className="h-32 w-full rounded-2xl" count={2} />
                  )}

                  {applicationsError && (
                    <div className={`p-4 rounded-xl text-center ${
                      theme === 'dark' 
                        ? 'bg-danger-900/20 border border-danger-800 text-danger-400' 
                        : 'bg-danger-50 border border-danger-200 text-danger-600'
                    }`}>
                      {applicationsError}
                    </div>
                  )}

                  {!applicationsLoading && !applicationsError && applications.length === 0 && (
                    <EmptyState
                      icon={FileText}
                      title="Hech qanday ariza topilmadi"
                      description="Siz hali hech qanday yotoqxonaga ariza bermagansiz."
                    />
                  )}

                  {!applicationsLoading && !applicationsError && applications.length > 0 && (
                    <div className="space-y-6">
                      {applications.map((application) => (
                        <motion.div
                          key={application.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200 ${
                            theme === 'dark' 
                              ? 'bg-surface-700 border border-surface-600' 
                              : 'bg-white border border-surface-200'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <h3 className={`text-lg font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                                {(typeof application.dormitory === 'object' ? application.dormitory?.name : application.dormitory_name) || 'Yotoqxona'}
                              </h3>
                              <p className={`text-sm mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                {(typeof application.dormitory === 'object'
                                  ? `${application.dormitory?.university?.name || 'Universitet'} - ${application.dormitory?.address || ''}`
                                  : [application.province_name, application.district_name].filter(Boolean).join(', ')) || 'Manzil mavjud emas'}
                              </p>
                              <div className="flex items-center gap-2 mb-2">
                                {getStatusIcon(application.status)}
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(application.status)}`}>
                                  {getStatusText(application.status)}
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-surface-900'}`}>
                                {formatPrice((typeof application.dormitory === 'object' ? application.dormitory?.month_price : 0) || 0)}
                              </p>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>oyiga</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>F.I.O:</strong> {application.name} {application.middle_name || ''} {application.last_name}
                              </p>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Telefon:</strong> {formatPhoneNumber(String(application.phone || '').startsWith('+') ? String(application.phone) : '+' + String(application.phone || ''))}
                              </p>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Viloyat:</strong> {application.province_name || (typeof application.province === 'object' ? application.province?.name : '') || 'Noma\'lum'}
                              </p>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Tuman:</strong> {application.district_name || (typeof application.district === 'object' ? application.district?.name : '') || 'Noma\'lum'}
                              </p>
                            </div>
                            <div>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Fakultet:</strong> {application.faculty || 'Noma\'lum'}
                              </p>
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Kurs:</strong> {application.course || 'Noma\'lum'}
                              </p>
                              {application.direction && (
                                <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                  <strong>Yo'nalish:</strong> {application.direction}
                                </p>
                              )}
                              <p className={`text-sm ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Ariza sanasi:</strong> {formatDate(application.created_at)}
                              </p>
                            </div>
                          </div>

                          {application.comment && (
                            <div className="mb-4">
                              <p className={`text-sm mb-1 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Sizning izohingiz:</strong>
                              </p>
                              <p className={`text-sm p-3 rounded-xl ${
                                theme === 'dark' 
                                  ? 'text-surface-200 bg-surface-600' 
                                  : 'text-surface-700 bg-surface-100'
                              }`}>
                                {application.comment}
                              </p>
                            </div>
                          )}

                          {application.admin_comment && (
                            <div className="mb-4">
                              <p className={`text-sm mb-1 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                                <strong>Admin izohi:</strong>
                              </p>
                              <p className={`text-sm p-3 rounded-xl ${
                                theme === 'dark' 
                                  ? 'text-brand-200 bg-brand-900/30 border border-brand-800' 
                                  : 'text-brand-700 bg-brand-50 border border-brand-200'
                              }`}>
                                {application.admin_comment}
                              </p>
                            </div>
                          )}

                          {/* Hujjatlar bo'limi */}
                          <div className="mb-4">
                            <p className={`text-sm mb-3 font-medium ${theme === 'dark' ? 'text-surface-300' : 'text-surface-600'}`}>
                              <strong>Yuklangan hujjatlar:</strong>
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {application.document && (
                                <a
                                  href={mediaUrl(application.document)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-2 p-3 rounded-xl border transition-colors duration-200 ${
                                    theme === 'dark' 
                                      ? 'bg-surface-600 border-surface-500 hover:bg-surface-500 text-brand-400' 
                                      : 'bg-surface-50 border-surface-200 hover:bg-surface-100 text-brand-600'
                                  }`}
                                >
                                  <FileText className="w-4 h-4" />
                                  <span className="text-sm">Asosiy hujjat</span>
                                </a>
                              )}
                              
                              {application.passport_image_first && (
                                <a
                                  href={mediaUrl(application.passport_image_first)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-2 p-3 rounded-xl border transition-colors duration-200 ${
                                    theme === 'dark' 
                                      ? 'bg-surface-600 border-surface-500 hover:bg-surface-500 text-success-400' 
                                      : 'bg-surface-50 border-surface-200 hover:bg-surface-100 text-success-600'
                                  }`}
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="text-sm">Pasport (1-bet)</span>
                                </a>
                              )}
                              
                              {application.passport_image_second && (
                                <a
                                  href={mediaUrl(application.passport_image_second)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-2 p-3 rounded-xl border transition-colors duration-200 ${
                                    theme === 'dark' 
                                      ? 'bg-surface-600 border-surface-500 hover:bg-surface-500 text-success-400' 
                                      : 'bg-surface-50 border-surface-200 hover:bg-surface-100 text-success-600'
                                  }`}
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="text-sm">Pasport (2-bet)</span>
                                </a>
                              )}
                              
                              {application.user_image && (
                                <a
                                  href={mediaUrl(application.user_image)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-2 p-3 rounded-xl border transition-colors duration-200 ${
                                    theme === 'dark' 
                                      ? 'bg-surface-600 border-surface-500 hover:bg-surface-500 text-brand-400' 
                                      : 'bg-surface-50 border-surface-200 hover:bg-surface-100 text-brand-600'
                                  }`}
                                >
                                  <User className="w-4 h-4" />
                                  <span className="text-sm">Foydalanuvchi rasmi</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
