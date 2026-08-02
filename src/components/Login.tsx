import React, { useState } from 'react';
import { UserProfile } from '../types.ts';
import { api, setSimulatedProfile, showToast } from '../lib/api.ts';
import { useLanguage } from '../lib/LanguageContext.tsx';
import { Shield, Truck, DollarSign, Compass, FileSpreadsheet, Layers, Lock, User, Mail, ArrowRight, Fingerprint, HelpCircle, Globe } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: () => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const { lang, setLang, t, isRtl } = useLanguage();
  const [activeTab, setActiveTab] = useState<'quick' | 'custom'>('quick');
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [customRole, setCustomRole] = useState<UserProfile['role']>('merchandiser');
  const [selectedRolePreview, setSelectedRolePreview] = useState<UserProfile['role']>('admin');
  const [loading, setLoading] = useState(false);

  const predefinedUsers: Array<{
    name: string;
    arabicName: string;
    email: string;
    role: UserProfile['role'];
    roleLabel: string;
    color: string;
    initials: string;
  }> = [
    {
      name: 'Ahmed Al Balushi',
      arabicName: 'أحمد البلوشي',
      email: 'ahmed.admin@al-nadir.com',
      role: 'admin',
      roleLabel: 'System Administrator',
      color: 'bg-red-600 text-white border-red-200',
      initials: 'AB',
    },
    {
      name: 'Salem Nasser',
      arabicName: 'سالم ناصر',
      email: 'salem.warehouse@al-nadir.com',
      role: 'warehouse',
      roleLabel: 'Warehouse Manager',
      color: 'bg-blue-600 text-white border-blue-200',
      initials: 'SN',
    },
    {
      name: 'Fatima Al Lawati',
      arabicName: 'فاطمة اللواتي',
      email: 'fatima.finance@al-nadir.com',
      role: 'finance',
      roleLabel: 'Finance Manager',
      color: 'bg-amber-600 text-white border-amber-200',
      initials: 'FL',
    },
    {
      name: 'Mazen Al-Wahaibi',
      arabicName: 'مازن الوهيبي',
      email: 'mazen.sales@al-nadir.com',
      role: 'sales',
      roleLabel: 'Sales Manager',
      color: 'bg-emerald-600 text-white border-emerald-200',
      initials: 'MW',
    },
    {
      name: 'Hamid Al-Hinai',
      arabicName: 'حامد الهنائي',
      email: 'hamid.field@al-nadir.com',
      role: 'merchandiser',
      roleLabel: 'Field Merchandiser',
      color: 'bg-indigo-600 text-white border-indigo-200',
      initials: 'HH',
    },
    {
      name: 'Said Al Shidi',
      arabicName: 'سعيد الشيدي',
      email: 'said.board@al-nadir.com',
      role: 'management',
      roleLabel: 'Management Executive',
      color: 'bg-purple-600 text-white border-purple-200',
      initials: 'SS',
    },
  ];

  const rolePermissions: Record<UserProfile['role'], {
    title: string;
    description: string;
    allowed: string[];
    restricted: string[];
  }> = {
    admin: {
      title: 'System Administrator',
      description: 'Unrestricted enterprise level capabilities. Overrides safety metrics and controls all settings.',
      allowed: [
        'Complete Master SKU Catalog & Client directory creation/deletion',
        'Direct delivery invoice issuance & stock adjustments',
        'Physical shelf auditing & instant display replenishments',
        'Display rent ledger modifications & discount configurations',
        'Dynamic gross margins, overhead distributions, & total company ROI'
      ],
      restricted: [],
    },
    warehouse: {
      title: 'Warehouse Manager',
      description: 'Focuses on incoming factory shipments, primary storage hubs, and issuing stock invoices.',
      allowed: [
        'Issuing primary warehouse delivery invoices & batch tracking',
        'Monitoring total product units currently in stock',
        'Viewing active SKU catalogue list'
      ],
      restricted: [
        'Configuring display renting costs or pricing margins',
        'Modifying regional client list coordinates',
        'Entering field shelf inventory counts'
      ],
    },
    finance: {
      title: 'Finance Manager',
      description: 'Audits display overhead costs and promotional discounts to calculate dynamic realized SKU margins.',
      allowed: [
        'Accessing the Finance & ROI Space ledger logs',
        'Recording rental overheads (shelf space, refrigerator space)',
        'Issuing promotional client percentage/fixed discounts',
        'Analyzing SKU-specific base margins vs. dynamic realized profitability'
      ],
      restricted: [
        'Modifying products SKU list definitions',
        'Issuing warehouse distribution trucks',
        'Entering weekly physical merchandiser shelf audits'
      ],
    },
    sales: {
      title: 'Sales Manager',
      description: 'Builds distribution network routes, defines client stores, and updates product parameters.',
      allowed: [
        'Editing & creating product SKUs in catalog',
        'Adding new Client markets with GPS and region tags',
        'Inspecting active distribution metrics'
      ],
      restricted: [
        'Modifying overhead rental expenses and discount ledgers',
        'Confirming delivery warehouse receipt lines',
        'Running field replenishment transfers'
      ],
    },
    merchandiser: {
      title: 'Field Merchandiser',
      description: 'Performs physical audits in client stores. Replenishes display shelves using back-room backup stocks.',
      allowed: [
        'Selecting assigned client shops from regional route',
        'Logging weekly physical counts for display shelf, refrigerator, and stands',
        'Triggering store-to-shelf backup replenishment transfers',
        'Recording audit remarks and attaching display photo links'
      ],
      restricted: [
        'Adding or deleting SKUs or Clients in Master catalog',
        'Altering global wholesale pricing or base costs',
        'Issuing corporate overheads or promotional credits'
      ],
    },
    management: {
      title: 'Executive Board',
      description: 'Focuses purely on strategic indicators, general financial performance, and audit reports.',
      allowed: [
        'Viewing company-wide total sales and dynamic ROI charts',
        'Analyzing fast and slow-moving product trends',
        'Exporting system ledger details and audits to CSV',
        'Inspecting historical route audit logs'
      ],
      restricted: [
        'Editing any raw Master files or master catalogs',
        'Performing field inventory counts or transferring stocks',
        'Creating transactions or issuing invoices'
      ],
    },
  };

  const handleQuickLogin = async (user: typeof predefinedUsers[0]) => {
    setLoading(true);
    try {
      const profile: UserProfile = {
        uid: user.role === 'merchandiser' ? 'demo-merchandiser' : `demo-${user.role}`,
        email: user.email,
        name: user.name,
        role: user.role,
      };
      setSimulatedProfile(profile);
      localStorage.setItem('al_nadir_logged_in', 'true');
      
      // Sync user profile in backend database
      await api.syncUser();
      
      showToast(`Authenticated as ${user.name} (${user.roleLabel})`, 'success');
      onLoginSuccess();
    } catch (err: any) {
      console.error(err);
      showToast('Error syncing user session state.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customEmail.trim()) {
      showToast('Please fill in your name and corporate email.', 'warning');
      return;
    }
    
    setLoading(true);
    try {
      const formattedEmail = customEmail.includes('@') ? customEmail : `${customEmail}@al-nadir.com`;
      const generatedUid = 'custom-' + Math.random().toString(36).substring(2, 9);
      
      const profile: UserProfile = {
        uid: generatedUid,
        email: formattedEmail,
        name: customName.trim(),
        role: customRole,
      };
      
      setSimulatedProfile(profile);
      localStorage.setItem('al_nadir_logged_in', 'true');
      
      // Sync with database
      await api.syncUser();
      
      showToast(`Authenticated as ${profile.name} [Custom ${customRole.toUpperCase()}]`, 'success');
      onLoginSuccess();
    } catch (err: any) {
      console.error(err);
      showToast('Error registering custom user.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 selection:bg-red-500 selection:text-white relative" id="login_container">
      {/* Absolute top language toggler */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
          className="px-3 py-1.5 text-xs font-black tracking-wide font-sans rounded-xl bg-white hover:bg-red-50 hover:text-red-600 border border-gray-200 hover:border-red-200 shadow-xs transition-all flex items-center gap-1.5 cursor-pointer uppercase text-gray-700"
          id="login_language_toggle"
        >
          <Globe className="w-4 h-4 text-red-600" />
          <span>{lang === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </div>

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-4xl text-center mb-10">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-red-600 rounded-2xl text-white font-black text-lg shadow-sm mb-4">
          N
        </div>
        <h2 className="text-3xl font-black text-gray-950 tracking-tight uppercase">
          {t('loginTitle')}
        </h2>
        <p className="text-xs text-gray-500 uppercase tracking-widest font-sans font-bold mt-1 bg-white inline-block px-3 py-1 rounded-full border border-gray-100 shadow-2xs">
          {t('loginSubtitle')}
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-5xl">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          
          {/* Left Column: Educational Permission Explorer */}
          <div className="md:col-span-5 bg-gray-950 p-6 sm:p-8 text-white flex flex-col justify-between border-r border-gray-800">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <Fingerprint className="w-5 h-5 text-red-500" />
                <span className="text-[10px] font-mono font-extrabold text-gray-400 uppercase tracking-wider">Role Permission Explorer</span>
              </div>

              {/* Dynamic Selector Buttons for Preview */}
              <div className="grid grid-cols-3 gap-1.5 mb-6">
                {(Object.keys(rolePermissions) as Array<UserProfile['role']>).map(roleKey => (
                  <button
                    key={roleKey}
                    onClick={() => setSelectedRolePreview(roleKey)}
                    className={`text-[9px] font-extrabold uppercase py-1.5 px-1 rounded border transition-all text-center ${
                      selectedRolePreview === roleKey
                        ? 'bg-red-600 text-white border-red-500'
                        : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-white'
                    }`}
                  >
                    {roleKey}
                  </button>
                ))}
              </div>

              {/* Active Role Permissions Highlight */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-black text-white uppercase tracking-tight">
                    {rolePermissions[selectedRolePreview].title}
                  </h4>
                  <p className="text-[11px] text-gray-400 mt-1 leading-normal">
                    {rolePermissions[selectedRolePreview].description}
                  </p>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-gray-900">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                    ✓ Allowed Capabilities
                  </div>
                  <ul className="space-y-1.5">
                    {rolePermissions[selectedRolePreview].allowed.map((item, i) => (
                      <li key={i} className="text-[11px] text-gray-300 flex items-start gap-1.5 leading-tight">
                        <span className="text-red-500 font-extrabold mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {rolePermissions[selectedRolePreview].restricted.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-gray-900">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                      ✕ System Restrictions
                    </div>
                    <ul className="space-y-1">
                      {rolePermissions[selectedRolePreview].restricted.map((item, i) => (
                        <li key={i} className="text-[10px] text-gray-500 flex items-start gap-1.5 leading-tight">
                          <span>•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-gray-900 pt-6 mt-8 flex items-center justify-between text-[10px] font-mono text-gray-500">
              <span>{lang === 'ar' ? 'حالة قاعدة البيانات:' : 'Database Sync Status:'}</span>
              <span className="text-emerald-500 font-bold uppercase flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {lang === 'ar' ? 'سحابة SQL نشطة ومباشرة' : 'Live Cloud SQL'}
              </span>
            </div>
          </div>

          {/* Right Column: Active Interactive Login */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Tab Selector */}
              <div className="flex border-b border-gray-100 pb-4 mb-6">
                <button
                  onClick={() => setActiveTab('quick')}
                  className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider text-center relative transition-colors ${
                    activeTab === 'quick' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  {lang === 'ar' ? 'دخول سريع (الملفات المحددة)' : 'Quick Sign-In (Predefined Profiles)'}
                  {activeTab === 'quick' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full" />}
                </button>
                <button
                  onClick={() => setActiveTab('custom')}
                  className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider text-center relative transition-colors ${
                    activeTab === 'custom' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  {lang === 'ar' ? 'تسجيل دور مخصص جديد' : 'Register Custom Profile'}
                  {activeTab === 'custom' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full" />}
                </button>
              </div>

              {loading ? (
                <div className="py-20 text-center space-y-3">
                  <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs font-bold text-gray-500 animate-pulse font-mono uppercase">{lang === 'ar' ? 'جاري التحقق من الهوية والأدوار...' : 'Syncing Security Credentials...'}</p>
                </div>
              ) : activeTab === 'quick' ? (
                <div>
                  <div className="mb-4">
                    <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">{lang === 'ar' ? 'اختر الهوية المؤسسية للوصول للمساحة' : 'Select Corporate Identity'}</h3>
                    <p className="text-[11px] text-gray-500 mt-0.5">{lang === 'ar' ? 'اضغط على أي بطاقة موظف لبدء مساحة العمل بنظام مزامنة قاعدة البيانات والصلاحيات الصارمة لكل دور.' : 'Click any standard employee profile card to launch the workspace with synchronized database state and strict role-based view permissions.'}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {predefinedUsers.map((user, idx) => {
                      const roleLabelsAr: Record<string, string> = {
                        admin: 'مسؤول النظام الموحد',
                        warehouse: 'أمين المستودع اللوجستي',
                        finance: 'المدير المالي التنفيذي',
                        sales: 'مدير قطاع المبيعات',
                        merchandiser: 'منسق العرض الميداني',
                        management: 'عضو مجلس الإدارة التنفيذي'
                      };
                      return (
                        <button
                          key={idx}
                          onClick={() => handleQuickLogin(user)}
                          onMouseEnter={() => setSelectedRolePreview(user.role)}
                          className="text-left rtl:text-right p-3.5 rounded-xl border border-gray-100 bg-white hover:border-red-300 hover:shadow-xs transition-all flex items-center gap-3 relative group"
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase ${user.color}`}>
                            {user.initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-gray-900 group-hover:text-red-600 transition-colors block truncate">{lang === 'ar' ? user.arabicName : user.name}</span>
                              <span className="text-[9px] text-gray-400 font-mono text-right">{lang === 'ar' ? user.name : user.arabicName}</span>
                            </div>
                            <span className="text-[9px] text-gray-400 block truncate font-mono">{user.email}</span>
                            <span className="text-[9px] font-extrabold tracking-tight uppercase font-mono text-red-600 mt-0.5 block">{lang === 'ar' ? roleLabelsAr[user.role] : user.roleLabel}</span>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-red-500 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCustomLogin} className="space-y-4">
                  <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200/60 mb-2">
                    <h4 className="font-bold text-xs text-gray-800">{lang === 'ar' ? 'توليد مستخدم مخصص تفاعلي' : 'Dynamic User Generation'}</h4>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-normal">{lang === 'ar' ? 'سجل هويتك المخصصة وسيتم حفظها مباشرة في قاعدة البيانات.' : 'Generate custom credentials dynamically. The system will record your profile into the Cloud SQL database and register your corporate role.'}</p>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400" /> {lang === 'ar' ? 'الاسم بالكامل للموظف' : 'Full Corporate Name'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={lang === 'ar' ? 'مثال: عبدالله الغافري' : 'e.g. Abdullah Al Ghafri'}
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-gray-400" /> {lang === 'ar' ? 'البريد الإلكتروني للعمل بمؤسسة النادر' : 'Al Nadir Work Email'}
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. abdullah@al-nadir.com"
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 focus:outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-gray-400" /> {lang === 'ar' ? 'الدور الأمني والوظيفي المعين' : 'Assigned Security Role'}
                      </label>
                      <select
                        value={customRole}
                        onChange={(e) => {
                          const val = e.target.value as UserProfile['role'];
                          setCustomRole(val);
                          setSelectedRolePreview(val);
                        }}
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 focus:outline-none font-semibold text-gray-700"
                      >
                        <option value="admin">{lang === 'ar' ? 'مسؤول النظام الموحد (صلاحيات كاملة)' : 'System Administrator (Full Settings)'}</option>
                        <option value="warehouse">{lang === 'ar' ? 'أمين المستودع اللوجستي (تسليمات الشاحنات)' : 'Warehouse Manager (Truck Deliveries)'}</option>
                        <option value="finance">{lang === 'ar' ? 'المدير المالي (توزيع الإيجارات وهامش الربح)' : 'Finance Manager (Overheads & Dynamic Margin)'}</option>
                        <option value="sales">{lang === 'ar' ? 'مدير المبيعات (كتالوج المنتجات والعملاء)' : 'Sales Manager (SKU & Client catalog)'}</option>
                        <option value="merchandiser">{lang === 'ar' ? 'منسق العرض الميداني (جرد أرفف المتجر)' : 'Field Merchandiser (Display shelf counts)'}</option>
                        <option value="management">{lang === 'ar' ? 'أعضاء مجلس الإدارة (المؤشرات والتقارير)' : 'Management Board (Executive KPIs)'}</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-red-600 text-white font-extrabold uppercase py-3 rounded-xl hover:bg-red-700 transition-colors shadow-sm flex items-center justify-center gap-2 mt-4 cursor-pointer"
                    >
                      <span>{lang === 'ar' ? 'إنشاء ملف التعريف وتسجيل الدخول' : 'Create Profile & Log In'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-8 border-t border-gray-100 pt-4 flex items-center justify-between text-[10px] text-gray-400 font-mono">
              <span>{lang === 'ar' ? 'مركز الحماية والأمان الموحد: إصدار ٤.١.٢' : 'Security Hub: V4.1.2'}</span>
              <span>{lang === 'ar' ? '© سالم النادر للتوزيع' : '© Salem Al Nadir'}</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
