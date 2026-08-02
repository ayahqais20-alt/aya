import React, { useState, useEffect } from 'react';
import { api, getSimulatedProfile, setSimulatedProfile, showToast } from '../lib/api.ts';
import { UserProfile, NotificationItem } from '../types.ts';
import { useLanguage } from '../lib/LanguageContext.tsx';
import { getRolePermissions, ROLE_PERMISSIONS } from '../lib/permissions.ts';
import { Shield, Bell, Check, RefreshCw, LogOut, Globe, ChevronDown, User, Lock, CheckCircle2 } from 'lucide-react';

interface NavbarProps {
  onRoleChanged: () => void;
  refreshTrigger: number;
  onLogout?: () => void;
}

export default function Navbar({ onRoleChanged, refreshTrigger, onLogout }: NavbarProps) {
  const { lang, setLang, t, isRtl } = useLanguage();
  const [profile, setProfile] = useState<UserProfile>(getSimulatedProfile());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const rolePerms = getRolePermissions(profile.role);

  const predefinedProfiles: Array<{
    name: string;
    email: string;
    role: UserProfile['role'];
    roleTitle: string;
    color: string;
  }> = [
    { name: 'Ahmed Al Balushi', email: 'ahmed.admin@al-nadir.com', role: 'admin', roleTitle: 'System Administrator', color: 'bg-red-600 text-white' },
    { name: 'Salem Nasser', email: 'salem.warehouse@al-nadir.com', role: 'warehouse', roleTitle: 'Warehouse Manager', color: 'bg-blue-600 text-white' },
    { name: 'Fatima Al Lawati', email: 'fatima.finance@al-nadir.com', role: 'finance', roleTitle: 'Finance Manager', color: 'bg-amber-600 text-white' },
    { name: 'Mazen Al-Wahaibi', email: 'mazen.sales@al-nadir.com', role: 'sales', roleTitle: 'Sales Manager', color: 'bg-emerald-600 text-white' },
    { name: 'Hamid Al-Hinai', email: 'hamid.field@al-nadir.com', role: 'merchandiser', roleTitle: 'Field Merchandiser', color: 'bg-indigo-600 text-white' },
    { name: 'Said Al Shidi', email: 'said.board@al-nadir.com', role: 'management', roleTitle: 'Executive Board', color: 'bg-purple-600 text-white' },
  ];

  const loadNotifications = async () => {
    try {
      const data = await api.fetchNotifications();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadNotifications();
    
    const handleStorageChange = () => {
      setProfile(getSimulatedProfile());
    };
    
    window.addEventListener('storage_profile_changed', handleStorageChange);
    return () => {
      window.removeEventListener('storage_profile_changed', handleStorageChange);
    };
  }, [refreshTrigger]);

  const handleRoleSwitch = async (item: typeof predefinedProfiles[0]) => {
    try {
      setIsSyncing(true);
      const newProfile: UserProfile = {
        uid: item.role === 'merchandiser' ? 'demo-merchandiser' : `demo-${item.role}`,
        email: item.email,
        name: item.name,
        role: item.role,
      };
      setSimulatedProfile(newProfile);
      setProfile(newProfile);
      await api.syncUser();
      onRoleChanged();
      setShowProfileMenu(false);
      showToast(`Switched role to ${item.roleTitle} (${item.name})`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Error switching user role', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearNotifications = async () => {
    try {
      await api.clearNotifications();
      loadNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-xs" id="main_navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-12 items-center">
          {/* Brand Logo and Name */}
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-red-600 rounded flex-shrink-0 flex items-center justify-center text-white font-black text-[10px]">
              N
            </div>
            <div>
              <span className="text-xs font-black text-gray-900 tracking-tight block uppercase">{t('brand')}</span>
              <span className="text-[9px] text-gray-400 font-mono block -mt-1">{t('subtitle')}</span>
            </div>
          </div>

          {/* User Status / Notification Tray */}
          <div className="flex items-center gap-3">
            {/* Syncing State */}
            {isSyncing && (
              <span className="flex items-center gap-1.5 text-xs text-gray-500 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-500" />
                {t('syncing')}
              </span>
            )}

            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="px-2.5 py-1 text-[10px] font-black tracking-wide font-sans rounded bg-gray-50 hover:bg-red-50 hover:text-red-600 border border-gray-200 hover:border-red-200 transition-all flex items-center gap-1 cursor-pointer uppercase text-gray-700"
              id="language_toggle"
              title={lang === 'en' ? 'Switch to Arabic' : 'تغيير إلى الإنجليزية'}
            >
              <Globe className="w-3.5 h-3.5 text-red-600" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                }}
                className="p-1.5 text-gray-600 hover:text-red-600 rounded bg-gray-50 border border-gray-200 hover:border-red-200 hover:bg-red-50 transition-colors relative"
                id="btn_notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[8px] w-3.5 h-3.5 font-bold flex items-center justify-center rounded-full ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 z-50">
                  <div className="px-3 py-1.5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <span className="font-bold text-[11px] text-gray-700">{t('notifications')} ({unreadCount})</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleClearNotifications}
                        className="text-[9px] text-red-600 hover:underline font-bold"
                        id="clear_notifications"
                      >
                        {t('clearAll')}
                      </button>
                    )}
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-3 text-center text-[10px] text-gray-400 font-medium">
                        {t('noAlerts')}
                      </div>
                    ) : (
                      notifications.map((n, index) => (
                        <div
                          key={index}
                          className={`p-2 border-b border-gray-100 text-[11px] transition-colors hover:bg-gray-50 ${
                            !n.read ? 'bg-red-50/40' : ''
                          }`}
                        >
                          <div className="flex justify-between font-bold text-gray-900 mb-0.5">
                            <span className="flex items-center gap-1">
                              <span className={`w-1 h-1 rounded-full ${
                                n.type === 'expiry' ? 'bg-amber-500' : 'bg-red-500'
                              }`} />
                              {n.title}
                            </span>
                          </div>
                          <p className="text-gray-500 leading-tight">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile & Role Switcher Popover Button */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 border-l border-gray-200 rtl:border-l-0 rtl:border-r rtl:pl-0 rtl:pr-3 pl-3 hover:opacity-90 transition-opacity cursor-pointer text-left rtl:text-right"
                id="btn_user_profile"
              >
                <div className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold text-[10px] font-mono uppercase shadow-xs">
                  {profile.role.slice(0, 2)}
                </div>
                <div className="hidden sm:block leading-none">
                  <p className="text-[11px] font-bold text-gray-900 leading-tight">{profile.name || 'User'}</p>
                  <p className="text-[9px] text-red-600 font-extrabold tracking-tight uppercase font-mono mt-0.5 flex items-center gap-1">
                    {rolePerms.title}
                    <ChevronDown className="w-2.5 h-2.5 text-gray-400" />
                  </p>
                </div>
              </button>

              {/* Role & Permissions Menu Popover */}
              {showProfileMenu && (
                <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 p-3.5 z-50 text-xs space-y-3 font-sans">
                  <div className="p-2.5 bg-slate-900 text-white rounded-xl flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold font-mono text-xs">
                      {profile.role.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-extrabold text-xs block leading-tight">{profile.name}</span>
                      <span className="text-[10px] text-red-400 font-mono font-bold block">{profile.email}</span>
                      <span className="text-[9px] bg-red-950 text-red-300 px-1.5 py-0.2 rounded border border-red-800 uppercase font-mono mt-1 inline-block">
                        {rolePerms.title}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-mono font-extrabold uppercase tracking-wider block mb-1.5">
                      {lang === 'ar' ? 'تبديل الدور للاختبار' : 'Switch Role Permission'}
                    </span>
                    <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-1 scrollbar-none">
                      {predefinedProfiles.map(item => {
                        const isCurrent = profile.role === item.role;
                        return (
                          <button
                            key={item.role}
                            onClick={() => handleRoleSwitch(item)}
                            className={`w-full text-left rtl:text-right p-2 rounded-lg flex items-center justify-between transition-all border ${
                              isCurrent
                                ? 'bg-red-50 text-red-950 border-red-200 font-bold'
                                : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-100'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <div className={`w-5 h-5 rounded flex items-center justify-center text-[9px] font-mono font-bold ${item.color}`}>
                                {item.role.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-[11px] block text-gray-900">{item.roleTitle}</span>
                                <span className="text-[9px] text-gray-500 block">{item.name}</span>
                              </div>
                            </div>
                            {isCurrent && <CheckCircle2 className="w-4 h-4 text-red-600 flex-shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {onLogout && (
                    <div className="pt-2 border-t border-gray-100 flex justify-end">
                      <button
                        onClick={onLogout}
                        className="w-full py-2 bg-gray-100 hover:bg-red-50 hover:text-red-600 text-gray-700 font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors text-xs"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t('signOut')}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
