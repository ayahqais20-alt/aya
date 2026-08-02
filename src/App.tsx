import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.tsx';
import Dashboard from './components/Dashboard.tsx';
import MasterData from './components/MasterData.tsx';
import Deliveries from './components/Deliveries.tsx';
import MerchandiserPanel from './components/MerchandiserPanel.tsx';
import FinanceAccounting from './components/FinanceAccounting.tsx';
import Reports from './components/Reports.tsx';
import Login from './components/Login.tsx';
import { getSimulatedProfile } from './lib/api.ts';
import { useLanguage } from './lib/LanguageContext.tsx';
import { getRolePermissions, isTabAllowed, NavTabId } from './lib/permissions.ts';
import { LayoutDashboard, Database, Truck, Compass, DollarSign, FileSpreadsheet, CheckCircle2, AlertCircle, XCircle, Info, X, Shield, Lock, Eye } from 'lucide-react';

export default function App() {
  const { lang, t, isRtl } = useLanguage();
  const [userProfile, setUserProfile] = useState(getSimulatedProfile());
  const rolePerms = getRolePermissions(userProfile.role);
  const [activeTab, setActiveTab] = useState<NavTabId>(rolePerms.defaultTab);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: 'success' | 'error' | 'warning' | 'info' }>>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('al_nadir_logged_in') === 'true';
  });

  const handleRoleChanged = () => {
    const freshProfile = getSimulatedProfile();
    setUserProfile(freshProfile);
    const freshPerms = getRolePermissions(freshProfile.role);
    if (!freshPerms.allowedTabs.includes(activeTab)) {
      setActiveTab(freshPerms.defaultTab);
    }
    setRefreshTrigger(prev => prev + 1);
  };

  useEffect(() => {
    const currentPerms = getRolePermissions(userProfile.role);
    if (!currentPerms.allowedTabs.includes(activeTab)) {
      setActiveTab(currentPerms.defaultTab);
    }
  }, [userProfile.role]);

  const handleLogout = () => {
    localStorage.setItem('al_nadir_logged_in', 'false');
    setIsLoggedIn(false);
  };

  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Listen to profile updates from storage events
  useEffect(() => {
    const handleStorageChange = () => {
      setUserProfile(getSimulatedProfile());
    };
    window.addEventListener('storage_profile_changed', handleStorageChange);
    return () => {
      window.removeEventListener('storage_profile_changed', handleStorageChange);
    };
  }, []);

  // Listen to custom toast events
  useEffect(() => {
    const handleToast = (e: Event) => {
      const customEvent = e as CustomEvent<{ message: string; type: 'success' | 'error' | 'warning' | 'info' }>;
      if (customEvent.detail) {
        const { message, type } = customEvent.detail;
        const id = Math.random().toString(36).substring(2, 9);
        setToasts(prev => [...prev, { id, message, type: type || 'success' }]);
        setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== id));
        }, 4500);
      }
    };
    window.addEventListener('app_toast', handleToast);
    return () => {
      window.removeEventListener('app_toast', handleToast);
    };
  }, []);


  const navigationItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'master', label: t('masterData'), icon: Database },
    { id: 'deliveries', label: t('deliveries'), icon: Truck },
    { id: 'merchandiser', label: t('merchandiserConsole'), icon: Compass },
    { id: 'finance', label: t('financeAccounting'), icon: DollarSign },
    { id: 'reports', label: t('reports'), icon: FileSpreadsheet },
  ] as const;


  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col text-gray-800 selection:bg-red-500 selection:text-white" id="main_layout">
        <Login onLoginSuccess={() => setIsLoggedIn(true)} />
        {/* Dynamic Toast Alerts Container */}
        <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0">
          {toasts.map(toast => {
            let IconComponent = Info;
            let borderTheme = 'border-slate-200 bg-white text-slate-800';
            if (toast.type === 'success') {
              IconComponent = CheckCircle2;
              borderTheme = 'border-green-200 bg-green-50 text-green-900';
            } else if (toast.type === 'error') {
              IconComponent = XCircle;
              borderTheme = 'border-red-200 bg-red-50 text-red-950';
            } else if (toast.type === 'warning') {
              IconComponent = AlertCircle;
              borderTheme = 'border-amber-200 bg-amber-50 text-amber-950';
            }

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg animate-fade-in transition-all ${borderTheme}`}
              >
                <IconComponent className="w-5 h-5 flex-shrink-0" />
                <div className="flex-1 text-[11px] font-bold leading-normal whitespace-pre-line">
                  {toast.message}
                </div>
                <button
                  onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                  className="text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col text-gray-800 selection:bg-red-500 selection:text-white" id="main_layout">
      {/* Brand Navbar */}
      <Navbar onRoleChanged={handleRoleChanged} refreshTrigger={refreshTrigger} onLogout={handleLogout} />

      <div className="flex flex-1 max-w-7xl w-full mx-auto px-4 sm:px-4 lg:px-6 py-4 gap-4">
        {/* Navigation Sidebar */}
        <aside className="w-56 flex-shrink-0 hidden lg:block" id="sidebar_nav">
          <div className="sticky top-16 bg-gray-900 p-2.5 rounded-lg border border-gray-800 shadow-sm space-y-0.5">
            <div className="px-2.5 mb-2 pb-2 border-b border-gray-800 flex justify-between items-center">
              <span className="text-[9px] text-gray-500 font-mono font-extrabold uppercase tracking-widest block">{t('systemConsole')}</span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-red-950/80 text-red-400 border border-red-800/50 uppercase font-bold">
                {userProfile.role}
              </span>
            </div>

            {navigationItems.map(item => {
              const Icon = item.icon;
              const allowed = isTabAllowed(userProfile.role, item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (allowed) {
                      setActiveTab(item.id);
                    }
                  }}
                  disabled={!allowed}
                  className={`w-full text-left rtl:text-right px-2.5 py-1.5 rounded font-bold text-[11px] uppercase tracking-wider transition-all flex items-center justify-between border ${
                    !allowed
                      ? 'bg-transparent text-gray-600 cursor-not-allowed opacity-40 border-transparent'
                      : activeTab === item.id
                      ? 'bg-gray-800 text-white border-gray-700 shadow-xs'
                      : 'bg-transparent text-gray-400 hover:bg-gray-800 hover:text-white border-transparent'
                  }`}
                  id={`nav_btn_${item.id}`}
                  title={!allowed ? `Restricted for ${rolePerms.title}` : undefined}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
                    <span>{item.label}</span>
                  </div>
                  {!allowed && <Lock className="w-3 h-3 text-gray-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Primary View Area */}
        <main className="flex-1 bg-white p-4 md:p-5 rounded-lg border border-gray-200 shadow-sm min-h-[75vh] relative" id="main_content_stage">
          {/* Active Role & Permission Banner */}
          <div className="mb-4 p-3 bg-slate-900 text-white rounded-xl border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/30 text-red-400 flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs tracking-tight text-white">
                    {lang === 'ar' ? rolePerms.arabicTitle : rolePerms.title}
                  </span>
                  {rolePerms.isReadOnly ? (
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-bold">
                      <Eye className="w-3 h-3" /> Read-Only Mode
                    </span>
                  ) : (
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      Active Role
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                  {lang === 'ar' ? rolePerms.arabicDescription : rolePerms.description}
                </p>
              </div>
            </div>
          </div>

          {/* Mobile-Only Tab Buttons at the Top */}
          <div className="lg:hidden flex border-b border-gray-100 pb-3 mb-4 overflow-x-auto gap-1.5 scrollbar-none">
            {navigationItems.map(item => {
              const Icon = item.icon;
              const allowed = isTabAllowed(userProfile.role, item.id);
              if (!allowed) return null;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-2.5 py-1.5 whitespace-nowrap rounded font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all ${
                    activeTab === item.id
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Renderers */}
          {activeTab === 'dashboard' && <Dashboard refreshTrigger={refreshTrigger} />}
          {activeTab === 'master' && (
            <MasterData
              refreshTrigger={refreshTrigger}
              onDataChanged={triggerRefresh}
              userRole={userProfile.role}
            />
          )}
          {activeTab === 'deliveries' && (
            <Deliveries
              refreshTrigger={refreshTrigger}
              onDataChanged={triggerRefresh}
              userRole={userProfile.role}
            />
          )}
          {activeTab === 'merchandiser' && (
            <MerchandiserPanel
              refreshTrigger={refreshTrigger}
              onDataChanged={triggerRefresh}
              userRole={userProfile.role}
            />
          )}
          {activeTab === 'finance' && (
            <FinanceAccounting
              refreshTrigger={refreshTrigger}
              onDataChanged={triggerRefresh}
              userRole={userProfile.role}
            />
          )}
          {activeTab === 'reports' && <Reports refreshTrigger={refreshTrigger} />}
        </main>
      </div>

      {/* Aesthetic branding footer */}
      <footer className="bg-white border-t border-gray-100 py-6 text-center text-xs text-gray-400 font-medium">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} {t('copyright')}</p>
        </div>
      </footer>

      {/* Dynamic Toast Alerts Container */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0">
        {toasts.map(toast => {
          let IconComponent = Info;
          let borderTheme = 'border-slate-200 bg-white text-slate-800';
          if (toast.type === 'success') {
            IconComponent = CheckCircle2;
            borderTheme = 'border-green-200 bg-green-50 text-green-900';
          } else if (toast.type === 'error') {
            IconComponent = XCircle;
            borderTheme = 'border-red-200 bg-red-50 text-red-950';
          } else if (toast.type === 'warning') {
            IconComponent = AlertCircle;
            borderTheme = 'border-amber-200 bg-amber-50 text-amber-950';
          }

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg animate-fade-in transition-all ${borderTheme}`}
            >
              <IconComponent className="w-5 h-5 flex-shrink-0" />
              <div className="flex-1 text-[11px] font-bold leading-normal whitespace-pre-line">
                {toast.message}
              </div>
              <button
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                className="text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
