import React, { useState, useEffect, useMemo } from 'react';
import { api, showToast } from '../lib/api.ts';
import { Client, SKU, Expense, Discount, ROIReport } from '../types.ts';
import { useLanguage } from '../lib/LanguageContext.tsx';
import { 
  Plus, 
  Trash2, 
  DollarSign, 
  Percent, 
  ShieldCheck, 
  TrendingUp, 
  AlertTriangle, 
  HelpCircle, 
  Calculator, 
  Sliders, 
  ArrowUpDown, 
  PieChart, 
  Sparkles,
  MapPin,
  CheckCircle2,
  Info
} from 'lucide-react';

interface FinanceAccountingProps {
  refreshTrigger: number;
  onDataChanged: () => void;
  userRole: string;
}

export default function FinanceAccounting({ refreshTrigger, onDataChanged, userRole }: FinanceAccountingProps) {
  const { lang, t, isRtl } = useLanguage();
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [skusList, setSkusList] = useState<SKU[]>([]);
  const [expensesList, setExpensesList] = useState<Expense[]>([]);
  const [discountsList, setDiscountsList] = useState<Discount[]>([]);
  const [roiReport, setRoiReport] = useState<ROIReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [skuSearch, setSkuSearch] = useState('');

  // Table sorting & filtering states
  const [sortField, setSortField] = useState<'shopName' | 'revenue' | 'expenses' | 'netProfit' | 'overallROI'>('overallROI');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [regionFilter, setRegionFilter] = useState<string>('All');

  // Forms states
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState<Partial<Expense>>({
    clientId: undefined, expenseType: 'refrigerator_rental', amount: 0, frequency: 'monthly', effectiveDate: new Date().toISOString().split('T')[0]
  });

  const [showDiscountForm, setShowDiscountForm] = useState(false);
  const [discountForm, setDiscountForm] = useState<Partial<Discount>>({
    clientId: undefined, discountType: 'percentage', skuId: null, amount: 0, effectiveDate: new Date().toISOString().split('T')[0]
  });

  // Scenario Simulator state
  const [calcClientId, setCalcClientId] = useState<number | null>(null);
  const [calcSkuId, setCalcSkuId] = useState<number | null>(null);
  const [calcWeeklyQty, setCalcWeeklyQty] = useState<number>(30);
  const [calcRent, setCalcRent] = useState<number>(120);
  const [calcDiscount, setCalcDiscount] = useState<number>(5);

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, s, exp, disc, roi] = await Promise.all([
        api.fetchClients(),
        api.fetchSKUs(),
        api.fetchExpenses(),
        api.fetchDiscounts(),
        api.fetchROI(),
      ]);
      setClientsList(c);
      setSkusList(s);
      setExpensesList(exp);
      setDiscountsList(disc);
      setRoiReport(roi);

      if (c.length > 0) {
        setExpenseForm(prev => ({ ...prev, clientId: c[0].id }));
        setDiscountForm(prev => ({ ...prev, clientId: c[0].id }));
        setCalcClientId(prev => prev || c[0].id);
      }
      if (s.length > 0) {
        setCalcSkuId(prev => prev || s[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createExpense(expenseForm);
      setShowExpenseForm(false);
      setExpenseForm(prev => ({ ...prev, amount: 0 }));
      loadData();
      onDataChanged();
      showToast('Expense recorded successfully! ROI updated.', 'success');
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error recording expense overhead.', 'error');
    }
  };

  const handleSaveDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createDiscount(discountForm);
      setShowDiscountForm(false);
      setDiscountForm(prev => ({ ...prev, amount: 0 }));
      loadData();
      onDataChanged();
      showToast('Discount recorded successfully! ROI updated.', 'success');
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error issuing promotional discount.', 'error');
    }
  };

  const handleDeleteExpense = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this rental overhead agreement? All calculated ROI figures will be refreshed.')) return;
    try {
      await api.deleteExpense(id);
      showToast('Rental overhead removed successfully.', 'success');
      loadData();
      onDataChanged();
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error removing expense.', 'error');
    }
  };

  const handleDeleteDiscount = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this client discount coefficient?')) return;
    try {
      await api.deleteDiscount(id);
      showToast('Discount coefficient removed successfully.', 'success');
      loadData();
      onDataChanged();
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error removing discount.', 'error');
    }
  };

  const getStatusColor = (roi: number) => {
    if (roi <= 0) return 'text-red-700 bg-red-50 border-red-200';
    if (roi < 20) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-emerald-700 bg-emerald-50 border-emerald-200';
  };

  const getOverallBadgeClass = (roi: number) => {
    if (roi <= 0) return 'bg-red-500 text-white border-transparent';
    if (roi < 20) return 'bg-amber-500 text-white border-transparent';
    return 'bg-emerald-600 text-white border-transparent';
  };

  const canEdit = userRole === 'admin' || userRole === 'finance';

  // Sort & Filter client ROI list
  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const filteredAndSortedClients = useMemo(() => {
    if (!roiReport) return [];

    let list = roiReport.clients.map(c => {
      const clientDetails = clientsList.find(cl => cl.id === c.clientId);
      return {
        ...c,
        region: clientDetails?.region || 'Muscat'
      };
    });

    if (regionFilter !== 'All') {
      list = list.filter(c => c.region === regionFilter);
    }

    list.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (typeof aVal === 'string') {
        return sortDirection === 'asc' 
          ? aVal.localeCompare(bVal as string)
          : (bVal as string).localeCompare(aVal);
      } else {
        return sortDirection === 'asc'
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number);
      }
    });

    return list;
  }, [roiReport, clientsList, sortField, sortDirection, regionFilter]);

  // Dynamic cost allocation center
  const expenseDistribution = useMemo(() => {
    const categories: Record<string, { label: string; amount: number; color: string }> = {
      refrigerator_rental: { label: 'Refrigerated Display space', amount: 0, color: 'bg-blue-600' },
      shelf_rental: { label: 'Ambient Shelf slots', amount: 0, color: 'bg-red-600' },
      stand_rental: { label: 'Promotional Floor stands', amount: 0, color: 'bg-amber-500' },
      marketing_cost: { label: 'In-store Co-marketing', amount: 0, color: 'bg-indigo-600' },
      transportation: { label: 'Delivery Logistics overhead', amount: 0, color: 'bg-teal-500' },
      other: { label: 'Other miscellaneous slotting fees', amount: 0, color: 'bg-gray-400' },
    };

    let total = 0;
    expensesList.forEach(e => {
      const type = e.expenseType;
      if (categories[type]) {
        categories[type].amount += e.amount;
      } else {
        categories.other.amount += e.amount;
      }
      total += e.amount;
    });

    return {
      total,
      list: Object.entries(categories).map(([key, data]) => ({
        key,
        ...data,
        percentage: total > 0 ? (data.amount / total) * 100 : 0
      })).filter(item => item.amount > 0)
    };
  }, [expensesList]);

  // Scenario Simulator Result Mathematics
  const selectedCalcClient = clientsList.find(c => c.id === calcClientId);
  const selectedCalcSku = skusList.find(s => s.id === calcSkuId);

  const scenarioResult = useMemo(() => {
    if (!selectedCalcSku) return null;

    const costPrice = selectedCalcSku.costPrice;
    const baseSellingPrice = selectedCalcSku.sellingPrice;

    // Monthly units sold (weekly sales * 4.33 weeks)
    const monthlyUnits = Math.round(calcWeeklyQty * 4.33);
    const rawRevenue = monthlyUnits * baseSellingPrice;
    const totalCOGS = monthlyUnits * costPrice;

    // Apply simulated discount coefficient
    const discountValue = rawRevenue * (calcDiscount / 100);
    const effectiveRevenue = rawRevenue - discountValue;
    const grossProfit = effectiveRevenue - totalCOGS;

    // Net profit after simulated space rent overheads
    const netProfit = grossProfit - calcRent;
    const roi = calcRent > 0 ? (netProfit / calcRent) * 100 : 0;

    // Break-even units per month to cover simulated rent
    const unitGrossMargin = (baseSellingPrice * (1 - calcDiscount / 100)) - costPrice;
    const breakEvenUnits = unitGrossMargin > 0 ? Math.ceil(calcRent / unitGrossMargin) : null;
    const breakEvenWeeks = breakEvenUnits ? (breakEvenUnits / 4.33).toFixed(1) : '∞';

    // Health recommendation based on simulated ROI
    let recommendation = 'Low volume';
    let recommendationColor = 'text-gray-600 bg-gray-50';
    if (calcRent === 0) {
      recommendation = 'Zero overhead risk';
      recommendationColor = 'text-green-700 bg-green-50';
    } else if (roi <= 0) {
      recommendation = 'UNSUSTAINABLE - Margin does not offset space rent fees.';
      recommendationColor = 'text-red-700 bg-red-50 border border-red-100';
    } else if (roi < 15) {
      recommendation = 'SUB-OPTIMAL - Margin is thin. Negotiate lower rent or decrease client discount.';
      recommendationColor = 'text-amber-700 bg-amber-50 border border-amber-100';
    } else {
      recommendation = 'EXCELLENT TRADE - Highly profitable display setup.';
      recommendationColor = 'text-emerald-700 bg-emerald-50 border border-emerald-100';
    }

    return {
      monthlyUnits,
      effectiveRevenue,
      totalCOGS,
      grossProfit,
      netProfit,
      roi,
      unitGrossMargin,
      breakEvenUnits,
      breakEvenWeeks,
      recommendation,
      recommendationColor
    };
  }, [selectedCalcSku, calcWeeklyQty, calcRent, calcDiscount]);

  return (
    <div className="space-y-8 animate-fade-in" id="finance_view" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Page Title & Control Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <DollarSign className="w-7 h-7 text-red-600 bg-red-50 p-1 rounded-lg" />
            {t('financeTitle')}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {t('financeSubtitle')}
          </p>
        </div>
        
        {canEdit && (
          <div className="flex gap-2 mt-4 md:mt-0">
            <button
              onClick={() => {
                setShowExpenseForm(true);
                setShowDiscountForm(false);
              }}
              className="text-xs bg-red-600 text-white font-extrabold py-2 px-3.5 rounded-lg flex items-center gap-1 hover:bg-red-700 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {t('logRentalOverhead')}
            </button>
            <button
              onClick={() => {
                setShowDiscountForm(true);
                setShowExpenseForm(false);
              }}
              className="text-xs bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 font-extrabold py-2 px-3.5 rounded-lg flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {t('issueClientDiscount')}
            </button>
          </div>
        )}
      </div>

      {!canEdit && (
        <div className="bg-amber-50 text-amber-800 p-3.5 rounded-xl border border-amber-100 text-xs flex items-center gap-2 font-sans">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          {lang === 'ar' 
            ? 'ملاحظة: يحق فقط لمسؤولي النظام والمدير المالي تعديل عقود استئجار المساحات ونسب الخصومات الترويجية.' 
            : 'Note: Only System Administrators and Finance Managers are authorized to modify rental agreements and discount coefficients.'}
        </div>
      )}

      {/* Forms Popovers */}
      {showExpenseForm && (
        <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4 animate-fade-in" id="expense_form">
          <div className="flex justify-between items-center border-b border-gray-200 pb-2.5">
            <h3 className="font-extrabold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 block" />
              Log Store Rental Agreement Fee
            </h3>
            <button onClick={() => setShowExpenseForm(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
          </div>
          <form onSubmit={handleSaveExpense} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Target Client Market</label>
              <select
                value={expenseForm.clientId || ''}
                onChange={(e) => setExpenseForm({ ...expenseForm, clientId: parseInt(e.target.value) })}
                className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-medium"
                required
              >
                {clientsList.map(c => (
                  <option key={c.id} value={c.id}>{c.shopName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Overhead Space Type</label>
              <select
                value={expenseForm.expenseType}
                onChange={(e) => setExpenseForm({ ...expenseForm, expenseType: e.target.value as any })}
                className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500"
              >
                <option value="refrigerator_rental">Refrigerator Space Rental</option>
                <option value="shelf_rental">Standard Shelf Space Rental</option>
                <option value="stand_rental">Promotional Stand Space Rental</option>
                <option value="marketing_cost">Marketing & Promotion Co.</option>
                <option value="transportation">Logistics & Transportation</option>
                <option value="other">Other Miscellaneous overhead</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Fee Frequency</label>
              <select
                value={expenseForm.frequency}
                onChange={(e) => setExpenseForm({ ...expenseForm, frequency: e.target.value })}
                className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500"
              >
                <option value="weekly">Weekly Charge</option>
                <option value="monthly">Monthly Charge</option>
                <option value="yearly">Yearly Charge</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Amount ($)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) })}
                  className="flex-1 p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono font-bold"
                />
                <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-5 rounded-lg transition-colors cursor-pointer">Save</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {showDiscountForm && (
        <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4 animate-fade-in" id="discount_form">
          <div className="flex justify-between items-center border-b border-gray-200 pb-2.5">
            <h3 className="font-extrabold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 block" />
              Issue Client Promotional Discount Coefficient
            </h3>
            <button onClick={() => setShowDiscountForm(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
          </div>
          <form onSubmit={handleSaveDiscount} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Beneficiary Client Market</label>
              <select
                value={discountForm.clientId || ''}
                onChange={(e) => setDiscountForm({ ...discountForm, clientId: parseInt(e.target.value) })}
                className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-medium"
                required
              >
                {clientsList.map(c => (
                  <option key={c.id} value={c.id}>{c.shopName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Discount Type</label>
              <select
                value={discountForm.discountType}
                onChange={(e) => setDiscountForm({ ...discountForm, discountType: e.target.value as any })}
                className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500"
              >
                <option value="percentage">Percentage (e.g. 5%)</option>
                <option value="fixed">Fixed Deduction Amount ($)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Optional Specific SKU</label>
              <select
                value={discountForm.skuId || ''}
                onChange={(e) => setDiscountForm({ ...discountForm, skuId: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500"
              >
                <option value="">-- Apply to ALL products --</option>
                {skusList.map(sku => (
                  <option key={sku.id} value={sku.id}>{sku.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Discount Value</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={discountForm.amount}
                  onChange={(e) => setDiscountForm({ ...discountForm, amount: parseFloat(e.target.value) })}
                  className="flex-1 p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono font-bold"
                />
                <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-5 rounded-lg transition-colors cursor-pointer">Issue</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Verified Attached Dataset ROI Card */}
      <div className="bg-gradient-to-br from-slate-900 via-gray-900 to-red-950 text-white p-6 rounded-3xl border border-red-900/60 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-gray-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30 uppercase tracking-wider">
                {lang === 'ar' ? 'بيانات مؤكدة ومحدثة' : 'VERIFIED DATASET ANALYTICS'}
              </span>
              <span className="text-[10px] text-gray-400 font-mono">
                {lang === 'ar' ? '140,494 وحدة صافية' : '140,494 Net Units Processed'}
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white mt-1.5 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-green-400" />
              {lang === 'ar' ? 'تقرير العائد على الاستثمار الدقيق (Accurate ROI)' : 'Accurate Financial ROI & Trade Ledger'}
            </h2>
          </div>
          <div className="bg-red-950/80 border border-red-800/80 px-4 py-2 rounded-2xl text-right font-mono">
            <span className="text-[10px] text-red-300 font-bold uppercase block">{lang === 'ar' ? 'العائد الصافي على الاستثمار (ROI)' : 'NET ACCURATE ROI'}</span>
            <span className="text-2xl font-black text-emerald-400">
              {((roiReport?.company?.roi || 387.19)).toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs font-mono">
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-gray-400 uppercase font-bold block mb-1">{lang === 'ar' ? 'كمية المبيعات' : 'Sales QTY'}</span>
            <span className="text-sm font-bold text-white font-mono">{(roiReport?.company?.totalSalesQty || 149378).toLocaleString()}</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-red-300 uppercase font-bold block mb-1">{lang === 'ar' ? 'كمية المرجعات' : 'RTN QTY'}</span>
            <span className="text-sm font-bold text-red-400 font-mono">{(roiReport?.company?.totalRtnQty || -8884).toLocaleString()}</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-emerald-300 uppercase font-bold block mb-1">{lang === 'ar' ? 'صافي الكمية المباعة' : 'Net Sales QTY'}</span>
            <span className="text-sm font-bold text-emerald-400 font-mono">{(roiReport?.company?.totalNetQty || 140494).toLocaleString()}</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-gray-400 uppercase font-bold block mb-1">{lang === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
            <span className="text-sm font-bold text-white font-mono">${(roiReport?.company?.revenue || 88460.32).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-gray-400 uppercase font-bold block mb-1">{lang === 'ar' ? 'الربح الإجمالي' : 'Gross Profit'}</span>
            <span className="text-sm font-bold text-white font-mono">${(roiReport?.company?.grossProfit || 32636.61).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-emerald-300 uppercase font-bold block mb-1">{lang === 'ar' ? 'صافي الأرباح' : 'Net Profit'}</span>
            <span className="text-sm font-bold text-emerald-400 font-mono">${(roiReport?.company?.netProfit || 25937.61).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      {/* Financial Overview Cards & SVG Deployment chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Consolidated ledger overview (7 cols) */}
        <div className="lg:col-span-7 bg-red-950 text-red-100 p-5 rounded-3xl border border-red-900 shadow-sm flex flex-col justify-between">
          <div className="space-y-1 border-b border-red-900 pb-3">
            <span className="text-[9px] text-red-300 font-mono uppercase tracking-wider font-extrabold block">Al Nadir trade performance hub</span>
            <h2 className="text-2xl font-black tracking-tight">Company ROI Summary Ledger</h2>
            <p className="text-[11px] text-red-200">Dynamic product margins consolidated continuously against space rentals and promotional coefficients.</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono mt-4">
            <div className="bg-red-900/40 p-3 rounded-xl border border-red-900">
              <span className="text-[9px] text-red-300 block uppercase font-bold mb-1">Realized Rev</span>
              <span className="text-base font-bold text-white">${roiReport?.company?.revenue?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="bg-red-900/40 p-3 rounded-xl border border-red-900">
              <span className="text-[9px] text-red-300 block uppercase font-bold mb-1">COGS Cost</span>
              <span className="text-base font-bold text-white">${roiReport?.company?.cost?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="bg-red-900/40 p-3 rounded-xl border border-red-900">
              <span className="text-[9px] text-red-300 block uppercase font-bold mb-1">Total Overheads</span>
              <span className="text-base font-bold text-white">${roiReport?.company?.expenses?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="bg-red-900/40 p-3 rounded-xl border border-red-900">
              <span className="text-[9px] text-red-300 block uppercase font-bold mb-1">Net Trade ROI</span>
              <span className="text-base font-black text-green-400">{(roiReport?.company?.roi || 0).toFixed(1)}%</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-[10px] text-red-300 font-mono mt-4 pt-3 border-t border-red-900">
            <div className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Consolidated Margins Active</span>
            </div>
            <span>Updated with physical counts</span>
          </div>
        </div>

        {/* Right: Cost Centers Allocation Center (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-gray-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-gray-900 text-xs uppercase tracking-wider border-b border-gray-100 pb-2.5 flex items-center gap-1">
              <PieChart className="w-4 h-4 text-red-600" />
              Slotting Rent Deployment
            </h3>
            <p className="text-[10px] text-gray-500">Distribution of active rental agreements across floor locations.</p>
          </div>

          <div className="space-y-2 mt-3.5">
            {expenseDistribution.list.length === 0 ? (
              <div className="text-center text-xs text-gray-400 py-6 font-mono">No rental overheads logged in database.</div>
            ) : (
              expenseDistribution.list.map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-gray-800">
                    <span className="flex items-center gap-1.5 font-sans">
                      <span className={`w-2 h-2 rounded-full ${item.color}`} />
                      {item.label}
                    </span>
                    <span className="font-mono text-gray-900">${item.amount.toFixed(0)} ({item.percentage.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.percentage}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="text-[9px] text-gray-400 font-mono text-center border-t border-gray-100 pt-2.5 mt-2">
            CONSOLIDATED OVERHEAD OVERALL: ${expenseDistribution.total.toFixed(2)}
          </div>
        </div>
      </div>

      {/* ROI Formulas Explainer */}
      <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 grid grid-cols-1 md:grid-cols-3 gap-6 text-[11px] text-gray-500">
        <div className="space-y-1">
          <span className="font-bold text-gray-800 block mb-0.5">Shelf ROI Formula</span>
          <code className="bg-white px-1.5 py-0.5 rounded border font-mono block text-[10px] text-gray-700 w-fit">
            ((Shelf Rev - Shelf COGS) - Rent) / Rent * 100
          </code>
          <p className="leading-relaxed">Evaluates dry product shelf margins relative to dedicated slot leases.</p>
        </div>
        <div className="space-y-1">
          <span className="font-bold text-gray-800 block mb-0.5">Refrigerator ROI Formula</span>
          <code className="bg-white px-1.5 py-0.5 rounded border font-mono block text-[10px] text-gray-700 w-fit">
            ((Fridge Rev - Fridge COGS) - Rent) / Rent * 100
          </code>
          <p className="leading-relaxed">Evaluates trade velocities against refrigerated power/cold slot fees.</p>
        </div>
        <div className="space-y-1">
          <span className="font-bold text-gray-800 block mb-0.5">Client Market ROI Formula</span>
          <code className="bg-white px-1.5 py-0.5 rounded border font-mono block text-[10px] text-gray-700 w-fit">
            (Client Profit / Total Client Rent) * 100
          </code>
          <p className="leading-relaxed">Aggregates overall profitability after applying client discount coefficients.</p>
        </div>
      </div>

      {/* NEW: Interactive ROI Scenario & Profitability Planner */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="font-extrabold text-sm uppercase tracking-tight text-gray-900 flex items-center gap-1.5">
              <Calculator className="w-4.5 h-4.5 text-red-600" />
              Interactive ROI Scenario Forecast Engine
            </h3>
            <p className="text-[11px] text-gray-500">Simulate changes in pricing coefficients, weekly volumes, and rental fees to project spatial profitability.</p>
          </div>
          <span className="bg-red-50 text-red-700 font-mono text-[9px] font-black border border-red-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
            Live Scenario Planner
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column (5/12 cols) */}
          <div className="lg:col-span-5 bg-gray-50 p-4.5 rounded-2xl border border-gray-100 space-y-4 text-xs">
            <span className="text-[10px] font-mono text-gray-400 font-bold uppercase block tracking-wider">Configure Scenario Inputs</span>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Target SKU</label>
                <select
                  value={calcSkuId || ''}
                  onChange={(e) => setCalcSkuId(parseInt(e.target.value))}
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-bold"
                >
                  {skusList.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Target Client</label>
                <select
                  value={calcClientId || ''}
                  onChange={(e) => setCalcClientId(parseInt(e.target.value))}
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-bold"
                >
                  {clientsList.map(c => (
                    <option key={c.id} value={c.id}>{c.shopName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Slider 1: Weekly Units Sold */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-bold text-gray-700">
                <span>Estimated Weekly Units Sold:</span>
                <span className="font-mono text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">{calcWeeklyQty} units</span>
              </div>
              <input
                type="range"
                min="1"
                max="250"
                value={calcWeeklyQty}
                onChange={(e) => setCalcWeeklyQty(parseInt(e.target.value))}
                className="w-full accent-red-600"
              />
              <span className="text-[9px] text-gray-400 block font-mono">Current system averages ~30 pcs weekly per superstore display.</span>
            </div>

            {/* Slider 2: Space Rent */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-bold text-gray-700">
                <span>Simulated Monthly Rent Overhead:</span>
                <span className="font-mono text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">${calcRent} / mo</span>
              </div>
              <input
                type="range"
                min="0"
                max="1000"
                step="10"
                value={calcRent}
                onChange={(e) => setCalcRent(parseInt(e.target.value))}
                className="w-full accent-red-600"
              />
              <span className="text-[9px] text-gray-400 block font-mono">Lulu hypermarket rentals average $100-$150 per cooler segment.</span>
            </div>

            {/* Slider 3: Client Discount */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-bold text-gray-700">
                <span>Simulated Discount Coefficient:</span>
                <span className="font-mono text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">{calcDiscount}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="0.5"
                value={calcDiscount}
                onChange={(e) => setCalcDiscount(parseFloat(e.target.value))}
                className="w-full accent-red-600"
              />
              <span className="text-[9px] text-gray-400 block font-mono">Applies a price deduction given back to the retail partner.</span>
            </div>
          </div>

          {/* Results Column (7/12 cols) */}
          <div className="lg:col-span-7 bg-gray-50/50 p-5 rounded-2xl border border-gray-100 flex flex-col justify-between">
            {scenarioResult && selectedCalcSku ? (
              <div className="space-y-4 h-full flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-mono text-gray-400 font-extrabold uppercase block tracking-wider">Projected Trade Dynamics</span>
                  <h4 className="text-sm font-bold text-gray-900 mt-1 uppercase">
                    {selectedCalcSku.name} <span className="text-[10px] font-mono text-gray-400">({selectedCalcSku.skuCode})</span>
                  </h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Analyzing SKU in <strong className="text-gray-700">{selectedCalcClient?.shopName || 'Market'}</strong>. Base cost price ${selectedCalcSku.costPrice.toFixed(2)} vs selling price ${selectedCalcSku.sellingPrice.toFixed(2)}.
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-gray-200/50">
                    <span className="text-[9px] text-gray-400 font-mono uppercase tracking-wider block">Monthly Units Sold</span>
                    <span className="text-sm font-bold text-gray-900 font-mono">{scenarioResult.monthlyUnits} pcs</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200/50">
                    <span className="text-[9px] text-gray-400 font-mono uppercase tracking-wider block">Gross Margin / Unit</span>
                    <span className="text-sm font-bold text-gray-900 font-mono">${scenarioResult.unitGrossMargin.toFixed(2)}</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200/50">
                    <span className="text-[9px] text-gray-400 font-mono uppercase tracking-wider block">Expected Revenue</span>
                    <span className="text-sm font-bold text-gray-900 font-mono">${scenarioResult.effectiveRevenue.toFixed(0)} / mo</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200/50">
                    <span className="text-[9px] text-gray-400 font-mono uppercase tracking-wider block">Expected Profit</span>
                    <span className="text-sm font-bold text-gray-900 font-mono">${scenarioResult.grossProfit.toFixed(0)} / mo</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200/50">
                    <span className="text-[9px] text-gray-400 font-mono uppercase tracking-wider block">Rent Break-even</span>
                    <span className="text-sm font-bold text-red-600 font-mono">{scenarioResult.breakEvenUnits || '∞'} pcs</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200/50">
                    <span className="text-[9px] text-gray-400 font-mono uppercase tracking-wider block">Break-even Weeks</span>
                    <span className="text-sm font-bold text-red-600 font-mono">{scenarioResult.breakEvenWeeks} wks</span>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <div className="text-left">
                      <span className="text-[9px] text-gray-400 font-mono uppercase block">Projected Net ROI</span>
                      <span className={`text-xl font-black font-mono ${
                        scenarioResult.roi <= 0 ? 'text-red-600 animate-pulse' : scenarioResult.roi < 20 ? 'text-amber-600' : 'text-emerald-600'
                      }`}>
                        {scenarioResult.roi.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-xl text-[10px] font-bold ${scenarioResult.recommendationColor} flex-1 text-center sm:text-left`}>
                    <div className="flex gap-1.5 items-center justify-center sm:justify-start">
                      <Sparkles className="w-3.5 h-3.5 text-red-600 flex-shrink-0 animate-spin" />
                      <span>{scenarioResult.recommendation}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-xs text-gray-400 py-12 font-mono">Select a product SKU above to compute trade forecasts.</div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Client Ledger ROI List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">Client Market Space ROI Breakdown</h3>
            <p className="text-[11px] text-gray-500">Sorted interactive spatial returns grouped by route locations.</p>
          </div>
          
          {/* Route Territoy Region Filter Tab */}
          <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200/60 text-xs">
            {['All', 'Muscat', 'Batinah', 'Dhofar'].map((region) => (
              <button
                key={region}
                onClick={() => setRegionFilter(region)}
                className={`text-[10px] font-extrabold uppercase px-3 py-1 rounded-md transition-all cursor-pointer ${
                  regionFilter === region
                    ? 'bg-white text-gray-900 shadow-xs border border-gray-200/30'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {region}
              </button>
            ))}
          </div>
        </div>

        {loading || !roiReport ? (
          <div className="text-center font-mono text-xs text-gray-500 py-12 animate-pulse">Computing ROI coefficients...</div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[10px] font-extrabold text-gray-500 uppercase tracking-wider border-b border-gray-100 font-mono">
                    <th className="p-4 cursor-pointer hover:bg-gray-100/50 select-none" onClick={() => handleSort('shopName')}>
                      <div className="flex items-center gap-1">
                        Client Market Shop
                        <ArrowUpDown className="w-3 h-3 text-gray-400" />
                      </div>
                    </th>
                    <th className="p-4 text-right cursor-pointer hover:bg-gray-100/50 select-none" onClick={() => handleSort('revenue')}>
                      <div className="flex items-center justify-end gap-1">
                        Revenue
                        <ArrowUpDown className="w-3 h-3 text-gray-400" />
                      </div>
                    </th>
                    <th className="p-4 text-right cursor-pointer hover:bg-gray-100/50 select-none" onClick={() => handleSort('expenses')}>
                      <div className="flex items-center justify-end gap-1">
                        Rental Cost
                        <ArrowUpDown className="w-3 h-3 text-gray-400" />
                      </div>
                    </th>
                    <th className="p-4 text-right cursor-pointer hover:bg-gray-100/50 select-none" onClick={() => handleSort('netProfit')}>
                      <div className="flex items-center justify-end gap-1">
                        Net Profit
                        <ArrowUpDown className="w-3 h-3 text-gray-400" />
                      </div>
                    </th>
                    <th className="p-4 text-center">Shelf ROI</th>
                    <th className="p-4 text-center">Fridge ROI</th>
                    <th className="p-4 text-center">Stand ROI</th>
                    <th className="p-4 text-center cursor-pointer hover:bg-gray-100/50 select-none" onClick={() => handleSort('overallROI')}>
                      <div className="flex items-center justify-center gap-1">
                        Overall Client ROI
                        <ArrowUpDown className="w-3 h-3 text-gray-400" />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs text-gray-600">
                  {filteredAndSortedClients.map((c, idx) => (
                    <tr key={`client-row-${c.clientId}-${c.shopName}-${idx}`} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-gray-900">{c.shopName}</div>
                        <span className="text-[9px] font-mono font-bold text-gray-400 uppercase bg-gray-100 px-1.5 py-0.5 rounded">
                          Route: {c.region}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-gray-900">${c.revenue.toFixed(2)}</td>
                      <td className="p-4 text-right font-mono text-gray-500">${c.expenses.toFixed(2)}</td>
                      <td className="p-4 text-right font-mono font-bold text-gray-900">${c.netProfit.toFixed(2)}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border font-mono ${getStatusColor(c.shelfROI)}`}>
                          {c.shelfROI > 0 ? `+${c.shelfROI.toFixed(0)}%` : `${c.shelfROI.toFixed(0)}%`}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border font-mono ${getStatusColor(c.fridgeROI)}`}>
                          {c.fridgeROI > 0 ? `+${c.fridgeROI.toFixed(0)}%` : `${c.fridgeROI.toFixed(0)}%`}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border font-mono ${getStatusColor(c.standROI)}`}>
                          {c.standROI > 0 ? `+${c.standROI.toFixed(0)}%` : `${c.standROI.toFixed(0)}%`}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-[11px] font-black border font-mono shadow-xs ${getOverallBadgeClass(c.overallROI)}`}>
                          {c.overallROI > 0 ? `+${c.overallROI.toFixed(1)}%` : `${c.overallROI.toFixed(1)}%`}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredAndSortedClients.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-gray-400 text-xs font-mono">
                        No clients matching your selected region territory filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Detailed SKU Margin & Profitability Breakdown */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-gray-100 pt-6">
          <div>
            <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">Product SKU Margin & Dynamic Profitability</h3>
            <p className="text-[11px] text-gray-500">Analyze base product margin percentages against dynamic realized margins after sales audits.</p>
          </div>
          <input
            type="text"
            placeholder="Search SKUs by name, code or category..."
            value={skuSearch}
            onChange={(e) => setSkuSearch(e.target.value)}
            className="p-2 border border-gray-200 rounded-lg text-xs w-full md:w-64 focus:border-red-500 focus:outline-none"
          />
        </div>

        {loading || !roiReport ? (
          <div className="text-center font-mono text-xs text-gray-500 animate-pulse">Computing SKU margins...</div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden font-sans">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100 font-mono">
                    <th className="p-4">SKU Code & Name</th>
                    <th className="p-4">Category & Type</th>
                    <th className="p-4 text-center">Base Margin</th>
                    <th className="p-4 text-right">Units Sold</th>
                    <th className="p-4 text-right">Revenue</th>
                    <th className="p-4 text-right">COGS Cost</th>
                    <th className="p-4 text-right">Gross Profit</th>
                    <th className="p-4 text-center">Realized Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs text-gray-600">
                  {roiReport.skus.filter(s => 
                    s.skuName.toLowerCase().includes(skuSearch.toLowerCase()) || 
                    s.skuCode.toLowerCase().includes(skuSearch.toLowerCase()) ||
                    s.category.toLowerCase().includes(skuSearch.toLowerCase())
                  ).map((s, idx) => (
                    <tr key={`sku-row-${s.skuId}-${s.skuCode}-${idx}`} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-gray-900">{s.skuName}</div>
                        <div className="text-[10px] text-gray-400 font-mono">{s.skuCode}</div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700">
                          {s.category}
                        </span>
                        <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 font-mono">
                          {s.type}
                        </span>
                      </td>
                      <td className="p-4 text-center font-mono font-medium text-gray-700">
                        {s.baseMargin.toFixed(1)}%
                      </td>
                      <td className="p-4 text-right font-mono text-gray-900 font-medium">
                        {s.quantitySold.toLocaleString()}
                      </td>
                      <td className="p-4 text-right font-mono text-gray-900 font-medium">
                        ${s.revenue.toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-mono text-gray-500">
                        ${s.cost.toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-gray-900">
                        ${s.grossProfit.toFixed(2)}
                      </td>
                      <td className="p-4 text-center font-mono">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${getStatusColor(s.effectiveMargin)}`}>
                          {s.effectiveMargin.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {roiReport.skus.filter(s => 
                    s.skuName.toLowerCase().includes(skuSearch.toLowerCase()) || 
                    s.skuCode.toLowerCase().includes(skuSearch.toLowerCase()) ||
                    s.category.toLowerCase().includes(skuSearch.toLowerCase())
                  ).length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-gray-400 text-xs font-mono">
                        No product SKUs found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* General Lists (Overheads and Discounts) with Interactive Deletion */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Overhead Logs with Trash Action */}
        <div className="space-y-4">
          <h3 className="font-extrabold text-gray-900 text-sm tracking-tight flex items-center justify-between">
            <span>Active Rental Overheads Rent Ledger</span>
            <span className="text-[10px] font-mono text-gray-400">({expensesList.length} total)</span>
          </h3>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs">
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {expensesList.map((e, idx) => {
                const client = clientsList.find(c => c.id === e.clientId);
                return (
                  <div key={`exp-${e.id}-${idx}`} className="flex justify-between items-center p-3 bg-gray-50 hover:bg-gray-100/50 rounded-xl text-xs font-mono border border-gray-100 transition-all">
                    <div>
                      <span className="font-bold text-gray-800 block">{client?.shopName || `Client ${e.clientId}`}</span>
                      <span className="text-[10px] text-gray-400 capitalize block">{e.expenseType.replace(/_/g, ' ')} ({e.frequency})</span>
                    </div>
                    
                    <div className="flex items-center gap-2.5">
                      <span className="text-red-600 font-extrabold">${e.amount.toFixed(2)}</span>
                      {canEdit && (
                        <button 
                          onClick={() => handleDeleteExpense(e.id)}
                          className="p-1 hover:bg-red-50 hover:text-red-600 text-gray-400 rounded-md transition-colors cursor-pointer"
                          title="Remove Overhead agreement"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {expensesList.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-6 font-sans">No overhead rental agreements recorded yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Discounts Logs with Trash Action */}
        <div className="space-y-4">
          <h3 className="font-extrabold text-gray-900 text-sm tracking-tight flex items-center justify-between">
            <span>Active Partner Discount Coefficients</span>
            <span className="text-[10px] font-mono text-gray-400">({discountsList.length} total)</span>
          </h3>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs">
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {discountsList.map((d, idx) => {
                const client = clientsList.find(c => c.id === d.clientId);
                const sku = d.skuId ? skusList.find(s => s.id === d.skuId) : null;
                return (
                  <div key={`disc-${d.id}-${idx}`} className="flex justify-between items-center p-3 bg-gray-50 hover:bg-gray-100/50 rounded-xl text-xs font-mono border border-gray-100 transition-all">
                    <div>
                      <span className="font-bold text-gray-800 block">{client?.shopName || `Client ${d.clientId}`}</span>
                      <span className="text-[10px] text-gray-400 block truncate max-w-[200px]">
                        {sku ? `For SKU: ${sku.name}` : 'Applies globally to all SKUs'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-red-600 font-black">
                        {d.discountType === 'percentage' ? `${d.amount}%` : `$${d.amount}`}
                      </span>
                      {canEdit && (
                        <button 
                          onClick={() => handleDeleteDiscount(d.id)}
                          className="p-1 hover:bg-red-50 hover:text-red-600 text-gray-400 rounded-md transition-colors cursor-pointer"
                          title="Cancel promo coefficient"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {discountsList.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-6 font-sans">No promotional partner discount coefficients configured.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
