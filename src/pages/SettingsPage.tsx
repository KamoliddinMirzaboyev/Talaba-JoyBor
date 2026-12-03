import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Settings, Moon, Sun, Bell, Shield, Globe, Mail, Lock, Eye, EyeOff, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import { useTheme } from '../contexts/ThemeContext';
import { authAPI } from '../services/api';

interface NotificationPrefs {
  email: boolean;
  push: boolean;
  sms: boolean;
  applications: boolean;
  messages: boolean;
  marketing: boolean;
}

interface PrivacyPrefs {
  profileVisible: boolean;
  showEmail: boolean;
  showPhone: boolean;
  allowMessages: boolean;
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  email: true,
  push: true,
  sms: false,
  applications: true,
  messages: true,
  marketing: false,
};

const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  profileVisible: true,
  showEmail: false,
  showPhone: false,
  allowMessages: true,
};

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Sahifa yuklanganda yuqoriga scroll qilish
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  const [activeTab, setActiveTab] = useState('general');
  const [notifications, setNotifications] = useState<NotificationPrefs>(() => {
    try {
      const saved = localStorage.getItem('joybor_notif_prefs');
      if (saved) return { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(saved) };
    } catch { /* ignore */ }
    return DEFAULT_NOTIFICATION_PREFS;
  });
  const [privacy, setPrivacy] = useState<PrivacyPrefs>(() => {
    try {
      const saved = localStorage.getItem('joybor_privacy_prefs');
      if (saved) return { ...DEFAULT_PRIVACY_PREFS, ...JSON.parse(saved) };
    } catch { /* ignore */ }
    return DEFAULT_PRIVACY_PREFS;
  });
  const [language, setLanguage] = useState(() => localStorage.getItem('joybor_lang') || 'uz');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    current: '',
    new: '',
    confirm: ''
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!user) {
    return (
      <div className="min-h-screen bg-surface-50 dark:bg-surface-950 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-surface-900 dark:text-white mb-4">
            Tizimga kirish talab etiladi
          </h2>
          <button
            onClick={() => navigate('/login')}
            className="bg-brand-600 text-white px-6 py-3 rounded-xl hover:bg-brand-700 transition-colors duration-200"
          >
            Tizimga kirish
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'general', label: 'Umumiy', icon: Settings },
    { id: 'notifications', label: 'Bildirishnomalar', icon: Bell },
    { id: 'privacy', label: 'Maxfiylik', icon: Shield },
    { id: 'security', label: 'Xavfsizlik', icon: Lock }
  ];

  const handleNotificationChange = (key: keyof NotificationPrefs, value: boolean) => {
    setNotifications((prev) => ({ ...prev, [key]: value }));
  };

  const handlePrivacyChange = (key: keyof PrivacyPrefs, value: boolean) => {
    setPrivacy((prev) => ({ ...prev, [key]: value }));
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveSettings = async () => {
    try {
      localStorage.setItem('joybor_notif_prefs', JSON.stringify(notifications));
      localStorage.setItem('joybor_privacy_prefs', JSON.stringify(privacy));
      localStorage.setItem('joybor_lang', language);
    } catch { /* ignore */ }
    alert("Sozlamalar muvaffaqiyatli saqlandi.");
  };

  const handleChangePassword = async () => {
    setPasswordFeedback(null);
    if (!passwordData.new || passwordData.new.length < 6) {
      setPasswordFeedback({ type: 'error', text: "Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak" });
      return;
    }
    if (passwordData.new !== passwordData.confirm) {
      setPasswordFeedback({ type: 'error', text: 'Yangi parollar mos kelmaydi' });
      return;
    }
    setChangingPassword(true);
    try {
      await authAPI.changePassword({
        old_password: passwordData.current,
        new_password: passwordData.new,
        confirm_password: passwordData.confirm,
      });
      setPasswordData({ current: '', new: '', confirm: '' });
      setPasswordFeedback({ type: 'success', text: "Parol muvaffaqiyatli o'zgartirildi!" });
      alert("Parol muvaffaqiyatli o'zgartirildi!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string }; old_password?: string[]; new_password?: string[]; detail?: string } } })
          ?.response?.data?.error?.message ||
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Parolni o'zgartirishda xatolik yuz berdi";
      setPasswordFeedback({ type: 'error', text: msg });
      alert(msg);
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-r from-surface-600 to-surface-700 rounded-xl flex items-center justify-center">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-surface-900 dark:text-white">
                Sozlamalar
              </h1>
              <p className="text-surface-600 dark:text-surface-300">
                Hisobingiz va ilovangiz sozlamalarini boshqaring
              </p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="bg-white dark:bg-surface-900 rounded-2xl shadow-sm p-6"
            >
              <nav className="space-y-2">
                {tabs.map((tab) => (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
                        : 'text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-700'
                    }`}
                  >
                    <tab.icon className="w-5 h-5" />
                    {tab.label}
                  </motion.button>
                ))}
              </nav>
            </motion.div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-white dark:bg-surface-900 rounded-2xl shadow-sm p-8"
            >
              {/* General Settings */}
              {activeTab === 'general' && (
                <div>
                  <h2 className="text-2xl font-semibold text-surface-900 dark:text-white mb-6">
                    Umumiy Sozlamalar
                  </h2>
                  
                  <div className="space-y-6">
                    {/* Theme Toggle */}
                    <div className="flex items-center justify-between p-4 border border-surface-200 dark:border-surface-700 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme === 'dark' ? 'bg-surface-800 text-warning-400' : 'bg-warning-100 text-warning-600'}`}>
                          {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                        </div>
                        <div>
                          <h3 className="font-medium text-surface-900 dark:text-white">
                            {theme === 'dark' ? "Qorong'u rejim" : "Kunduzgi rejim"}
                          </h3>
                          <p className="text-sm text-surface-600 dark:text-surface-300">
                            {theme === 'dark' ? "Ko'zlaringizni himoya qilish uchun qorong'u mavzuni yoqing" : "Yorqin va qulay kunduzgi mavzuni yoqing"}
                          </p>
                        </div>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={toggleTheme}
                        className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${theme === 'dark' ? 'bg-brand-600' : 'bg-surface-300'}`}
                      >
                        <motion.div
                          animate={{ x: theme === 'dark' ? 24 : 0 }}
                          transition={{ duration: 0.2 }}
                          className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md"
                        />
                      </motion.button>
                    </div>

                    {/* Language */}
                    <div className="p-4 border border-surface-200 dark:border-surface-700 rounded-xl">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-brand-100 dark:bg-brand-900/30 rounded-xl flex items-center justify-center">
                          <Globe className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                        </div>
                        <div>
                          <h3 className="font-medium text-surface-900 dark:text-white">
                            Til
                          </h3>
                          <p className="text-sm text-surface-600 dark:text-surface-300">
                            Ilova tilini tanlang
                          </p>
                        </div>
                      </div>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                          theme === 'dark' 
                            ? 'border-surface-600 bg-surface-700 text-white' 
                            : 'border-surface-300 bg-white text-surface-900'
                        }`}
                      >
                        <option value="uz">O'zbek tili</option>
                        <option value="ru">Русский язык</option>
                        <option value="en">English</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Notifications Settings */}
              {activeTab === 'notifications' && (
                <div>
                  <h2 className="text-2xl font-semibold text-surface-900 dark:text-white mb-6">
                    Bildirishnoma Sozlamalari
                  </h2>
                  
                  <div className="space-y-6">
                    {/* Email Notifications */}
                    <div className="p-4 border border-surface-200 dark:border-surface-700 rounded-xl">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-danger-100 dark:bg-danger-900/30 rounded-xl flex items-center justify-center">
                            <Mail className="w-5 h-5 text-danger-600 dark:text-danger-400" />
                          </div>
                          <div>
                            <h3 className="font-medium text-surface-900 dark:text-white">
                              Email bildirishnomalar
                            </h3>
                            <p className="text-sm text-surface-600 dark:text-surface-300">
                              Muhim yangiliklar haqida email orqali xabar oling
                            </p>
                          </div>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleNotificationChange('email', !notifications.email)}
                          className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                            notifications.email ? 'bg-brand-600' : 'bg-surface-300'
                          }`}
                        >
                          <motion.div
                            animate={{ x: notifications.email ? 24 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md"
                          />
                        </motion.button>
                      </div>
                    </div>

                    {/* Push Notifications */}
                    <div className="p-4 border border-surface-200 dark:border-surface-700 rounded-xl">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-brand-100 dark:bg-brand-900/30 rounded-xl flex items-center justify-center">
                            <Bell className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                          </div>
                          <div>
                            <h3 className="font-medium text-surface-900 dark:text-white">
                              Push bildirishnomalar
                            </h3>
                            <p className="text-sm text-surface-600 dark:text-surface-300">
                              Brauzer orqali tezkor bildirishnomalar oling
                            </p>
                          </div>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleNotificationChange('push', !notifications.push)}
                          className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                            notifications.push ? 'bg-brand-600' : 'bg-surface-300'
                          }`}
                        >
                          <motion.div
                            animate={{ x: notifications.push ? 24 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md"
                          />
                        </motion.button>
                      </div>
                    </div>

                    {/* Specific Notifications */}
                    <div className="space-y-4">
                      <h3 className="font-medium text-surface-900 dark:text-white">
                        Maxsus bildirishnomalar
                      </h3>
                      
                      {[
                        { key: 'applications' as const, label: 'Ariza holati', desc: 'Arizalaringiz holati haqida xabar oling' },
                        { key: 'messages' as const, label: 'Yangi xabarlar', desc: 'Yangi xabarlar kelganda bildirishnoma oling' },
                        { key: 'marketing' as const, label: 'Marketing xabarlari', desc: 'Maxsus takliflar va yangiliklar haqida' }
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between p-3 bg-surface-50 dark:bg-surface-700 rounded-xl">
                          <div>
                            <p className="font-medium text-surface-900 dark:text-white">
                              {item.label}
                            </p>
                            <p className="text-sm text-surface-600 dark:text-surface-300">
                              {item.desc}
                            </p>
                          </div>
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleNotificationChange(item.key, !notifications[item.key])}
                            className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
                              notifications[item.key] ? 'bg-brand-600' : 'bg-surface-300'
                            }`}
                          >
                            <motion.div
                              animate={{ x: notifications[item.key] ? 20 : 0 }}
                              transition={{ duration: 0.2 }}
                              className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-md"
                            />
                          </motion.button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Privacy Settings */}
              {activeTab === 'privacy' && (
                <div>
                  <h2 className="text-2xl font-semibold text-surface-900 dark:text-white mb-6">
                    Maxfiylik Sozlamalari
                  </h2>
                  
                  <div className="space-y-6">
                    {[
                      { key: 'profileVisible' as const, label: 'Profil ko\'rinishi', desc: 'Profilingiz boshqalar uchun ko\'rinadimi' },
                      { key: 'showEmail' as const, label: 'Email ko\'rsatish', desc: 'Email manzilingiz profilida ko\'rinadimi' },
                      { key: 'showPhone' as const, label: 'Telefon ko\'rsatish', desc: 'Telefon raqamingiz profilida ko\'rinadimi' },
                      { key: 'allowMessages' as const, label: 'Xabar yuborishga ruxsat', desc: 'Boshqalar sizga xabar yubora oladimi' }
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-4 border border-surface-200 dark:border-surface-700 rounded-xl">
                        <div>
                          <h3 className="font-medium text-surface-900 dark:text-white">
                            {item.label}
                          </h3>
                          <p className="text-sm text-surface-600 dark:text-surface-300">
                            {item.desc}
                          </p>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handlePrivacyChange(item.key, !privacy[item.key])}
                          className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                            privacy[item.key] ? 'bg-brand-600' : 'bg-surface-300'
                          }`}
                        >
                          <motion.div
                            animate={{ x: privacy[item.key] ? 24 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md"
                          />
                        </motion.button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Security Settings */}
              {activeTab === 'security' && (
                <div>
                  <h2 className="text-2xl font-semibold text-surface-900 dark:text-white mb-6">
                    Xavfsizlik Sozlamalari
                  </h2>
                  
                  <div className="space-y-6">
                    {/* Change Password */}
                    <div className="p-6 border border-surface-200 dark:border-surface-700 rounded-xl">
                      <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
                        Parolni O'zgartirish
                      </h3>
                      
                      <div className="space-y-4">
                        <div>
                          <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                            Joriy parol
                          </label>
                          <div className="relative">
                            <input
                              type={showCurrentPassword ? 'text' : 'password'}
                              value={passwordData.current}
                              onChange={(e) => handlePasswordChange('current', e.target.value)}
                              className={`w-full px-4 py-3 pr-12 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                                theme === 'dark' 
                                  ? 'border-surface-600 bg-surface-700 text-white' 
                                  : 'border-surface-300 bg-white text-surface-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-surface-400 hover:text-surface-600 transition-colors duration-200"
                            >
                              {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                            Yangi parol
                          </label>
                          <div className="relative">
                            <input
                              type={showNewPassword ? 'text' : 'password'}
                              value={passwordData.new}
                              onChange={(e) => handlePasswordChange('new', e.target.value)}
                              className={`w-full px-4 py-3 pr-12 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                                theme === 'dark' 
                                  ? 'border-surface-600 bg-surface-700 text-white' 
                                  : 'border-surface-300 bg-white text-surface-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-surface-400 hover:text-surface-600 transition-colors duration-200"
                            >
                              {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-surface-300' : 'text-surface-700'}`}>
                            Parolni tasdiqlang
                          </label>
                          <input
                            type="password"
                            value={passwordData.confirm}
                            onChange={(e) => handlePasswordChange('confirm', e.target.value)}
                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-brand-500/40 focus:border-transparent transition-all duration-200 ${
                              theme === 'dark' 
                                ? 'border-surface-600 bg-surface-700 text-white' 
                                : 'border-surface-300 bg-white text-surface-900'
                            }`}
                          />
                        </div>

                        {passwordFeedback && (
                          <p className={`text-sm font-medium ${passwordFeedback.type === 'success' ? 'text-success-600' : 'text-danger-600'}`}>
                            {passwordFeedback.text}
                          </p>
                        )}

                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          disabled={changingPassword}
                          onClick={handleChangePassword}
                          className="bg-brand-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-brand-700 disabled:opacity-60 transition-colors duration-200 flex items-center gap-2"
                        >
                          <Lock className="w-4 h-4" />
                          {changingPassword ? 'Saqlanmoqda...' : 'Parolni Yangilash'}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Save Button */}
              <div className="flex justify-end mt-8 pt-6 border-t border-surface-200 dark:border-surface-700">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSaveSettings}
                  className="bg-gradient-to-r from-brand-600 to-success-600 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-md transition-all duration-300 flex items-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  Sozlamalarni Saqlash
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;