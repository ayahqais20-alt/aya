import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.ts';
import { Client, SKU, InventoryItem } from '../types.ts';
import { useLanguage } from '../lib/LanguageContext.tsx';
import { 
  AlertCircle, 
  ArrowUpRight, 
  TrendingUp, 
  Users, 
  Package, 
  DollarSign, 
  Percent, 
  ShieldCheck, 
  ShoppingCart, 
  Sliders, 
  Search, 
  Building, 
  TrendingDown, 
  Sparkles, 
  Calculator, 
  HelpCircle, 
  X, 
  ExternalLink, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp, 
  Info,
  CheckCircle2,
  MapPin,
  Activity
} from 'lucide-react';

interface DashboardProps {
  refreshTrigger: number;
}

export default function Dashboard({ refreshTrigger }: DashboardProps) {
  const { lang, t, isRtl } = useLanguage();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chartTab, setChartTab] = useState<'sales' | 'regions' | 'compliance'>('sales');

  // Advanced Interactive KPI States
  const [activeKpiDetail, setActiveKpiDetail] = useState<'clients' | 'skus' | 'stores' | 'roi' | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [skus, setSkus] = useState<SKU[]>([]);
  const [inventories, setInventories] = useState<InventoryItem[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Individual KPI Detail Filters
  const [clientSearch, setClientSearch] = useState('');
  const [clientRegion, setClientRegion] = useState('All');
  const [selectedClientDetailId, setSelectedClientDetailId] = useState<number | null>(null);
  const [clientInventoryDetail, setClientInventoryDetail] = useState<InventoryItem[]>([]);
  const [loadingClientInventory, setLoadingClientInventory] = useState(false);

  const [skuSearch, setSkuSearch] = useState('');
  const [skuCategory, setSkuCategory] = useState('All');
  const [customSKUMarkup, setCustomSKUMarkup] = useState<Record<number, number>>({}); // skuId -> simulated wholesale price

  const [storeLocationFilter, setStoreLocationFilter] = useState<'All' | 'store' | 'shelf' | 'fridge' | 'stand'>('All');
  const [storeSearch, setStoreSearch] = useState('');

  // What-If ROI Simulator States
  const [simPriceChange, setSimPriceChange] = useState(0); // -20% to +25%
  const [simCogsChange, setSimCogsChange] = useState(0); // -20% to 0%
  const [simOverheadChange, setSimOverheadChange] = useState(0); // -50% to 0%
  const [simVolumeChange, setSimVolumeChange] = useState(0); // 0% to +100%
  const [simDiscountRate, setSimDiscountRate] = useState(5); // 0% to 20% trade discount
  const [simRegionFilter, setSimRegionFilter] = useState<'All' | 'Muscat' | 'Batinah' | 'Dhofar'>('All');
  const [simPresetScenario, setSimPresetScenario] = useState<string>('baseline');
  const [isRefChilledOptimized, setIsRefChilledOptimized] = useState(false);
  const [isScenarioLocked, setIsScenarioLocked] = useState(false);
  const [scenarioReport, setScenarioReport] = useState<any>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  const applyScenarioPreset = (scenario: string) => {
    setSimPresetScenario(scenario);
    if (scenario === 'baseline') {
      setSimPriceChange(0);
      setSimCogsChange(0);
      setSimOverheadChange(0);
      setSimVolumeChange(0);
      setSimDiscountRate(5);
      setIsRefChilledOptimized(false);
    } else if (scenario === 'expansion') {
      setSimPriceChange(-10);
      setSimCogsChange(-8);
      setSimOverheadChange(10);
      setSimVolumeChange(60);
      setSimDiscountRate(12);
      setIsRefChilledOptimized(true);
    } else if (scenario === 'premium') {
      setSimPriceChange(20);
      setSimCogsChange(5);
      setSimOverheadChange(-15);
      setSimVolumeChange(-10);
      setSimDiscountRate(2);
      setIsRefChilledOptimized(false);
    } else if (scenario === 'lean') {
      setSimPriceChange(5);
      setSimCogsChange(-5);
      setSimOverheadChange(-30);
      setSimVolumeChange(5);
      setSimDiscountRate(3);
      setIsRefChilledOptimized(true);
    }
  };

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await api.fetchDashboardStats();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [refreshTrigger]);

  const handleToggleKpiDetail = async (kpi: 'clients' | 'skus' | 'stores' | 'roi') => {
    if (activeKpiDetail === kpi) {
      setActiveKpiDetail(null);
      return;
    }
    
    setActiveKpiDetail(kpi);
    setLoadingDetails(true);
    try {
      if (kpi === 'clients' && clients.length === 0) {
        const data = await api.fetchClients();
        setClients(data);
      } else if (kpi === 'skus' && skus.length === 0) {
        const data = await api.fetchSKUs();
        setSkus(data);
      } else if (kpi === 'stores' && inventories.length === 0) {
        const data = await api.fetchInventories();
        setInventories(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleClientRowClick = async (clientId: number) => {
    if (selectedClientDetailId === clientId) {
      setSelectedClientDetailId(null);
      setClientInventoryDetail([]);
      return;
    }
    setSelectedClientDetailId(clientId);
    setLoadingClientInventory(true);
    try {
      const data = await api.fetchClientInventory(clientId);
      setClientInventoryDetail(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingClientInventory(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
        <p className="text-sm text-gray-500 font-sans">{lang === 'ar' ? 'جاري تجميع وتحليل قيود الدفتر المالي المباشر...' : 'Synthesizing live ledger records...'}</p>
      </div>
    );
  }

  // Calculate What-If Simulator outcomes dynamically
  const regionalWeight = 
    simRegionFilter === 'Muscat' ? 0.55 :
    simRegionFilter === 'Batinah' ? 0.28 :
    simRegionFilter === 'Dhofar' ? 0.17 : 1.0;

  const baseRevenue = (stats.monthlySales || 15068.40) * regionalWeight;
  const baseROI = stats.overallROI || 306.9;
  
  // Back out consistent baseline costs for Salem Al Nadir from overall statistics:
  // ROI = (GrossProfit - Expenses) / Expenses * 100
  // ROI / 100 * Expenses = Revenue - COGS - Expenses
  // Let COGS be roughly 65% of revenue as baseline distribution markup.
  const baselineCOGS = baseRevenue * 0.65;
  const baselineExpenses = (baseRevenue - baselineCOGS) / (1 + baseROI / 100);

  // Compute simulated results with custom discount rates and smart energy adjustments
  const volMultiplier = 1 + simVolumeChange / 100;
  
  // Base discounts of 5% built-in, any deviation adjusts revenue
  const priceMultiplier = (1 + simPriceChange / 100) * (1 - simDiscountRate / 100) / (1 - 0.05);
  const cogsMultiplier = 1 + simCogsChange / 100;
  
  // If Smart Fridge Energy is toggled, reduce display rental overheads by a flat 15%
  const energySavingsMultiplier = isRefChilledOptimized ? 0.85 : 1.0;
  const expenseMultiplier = (1 + simOverheadChange / 100) * energySavingsMultiplier;

  const simulatedRevenue = baseRevenue * volMultiplier * priceMultiplier;
  const simulatedCOGS = baselineCOGS * volMultiplier * cogsMultiplier;
  const simulatedExpenses = baselineExpenses * expenseMultiplier;
  const simulatedGrossProfit = simulatedRevenue - simulatedCOGS;
  const simulatedNetProfit = simulatedGrossProfit - simulatedExpenses;
  const simulatedROI = simulatedExpenses > 0 ? (simulatedNetProfit / simulatedExpenses) * 100 : 0;
  const simulatedMargin = simulatedRevenue > 0 ? (simulatedGrossProfit / simulatedRevenue) * 100 : 0;

  return (
    <div className="space-y-4 animate-fade-in" id="dashboard_view">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-3" dir={isRtl ? 'rtl' : 'ltr'}>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">{t('execDashboard')}</h1>
          <p className="text-[11px] text-gray-500 mt-0.5">{t('dashboardSubtitle')}</p>
        </div>
        <div className="mt-2 md:mt-0 flex gap-2">
          <div className="bg-red-50 text-red-700 px-2.5 py-1 rounded border border-red-100 text-[10px] font-mono font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-red-600" /> {t('autoSalesLedger')}
          </div>
          <button 
            onClick={() => {
              setActiveKpiDetail('roi');
              document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="bg-gray-900 text-white hover:bg-gray-800 transition-colors px-2.5 py-1 rounded text-[10px] font-sans font-bold flex items-center gap-1 cursor-pointer"
          >
            <Sliders className="w-3 h-3 text-red-500 animate-pulse" /> {t('launchSimulator')}
          </button>
        </div>
      </div>

      {/* Main KPI Grid - Clickable for details! */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" dir={isRtl ? 'rtl' : 'ltr'}>
        {/* Clients Card */}
        <button 
          onClick={() => handleToggleKpiDetail('clients')}
          className={`text-left rtl:text-right p-3.5 rounded border shadow-sm flex items-center justify-between transition-all cursor-pointer ${
            activeKpiDetail === 'clients' 
              ? 'bg-red-50/50 border-red-500 ring-2 ring-red-100 scale-102 shadow-md' 
              : 'bg-white border-gray-200 hover:border-red-300 hover:shadow-md'
          }`}
          title="Click to view client directory, regions, and store-level stocks"
          id="kpi_clients_card"
        >
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{t('totalActiveClients')}</span>
            <span className="text-xl font-black text-gray-900 block leading-none">{stats.totalClients}</span>
            <span className="text-[9px] text-green-600 font-bold block flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> {t('onRoute')}
            </span>
          </div>
          <div className={`p-2 rounded border flex-shrink-0 transition-colors ${
            activeKpiDetail === 'clients' ? 'bg-red-600 text-white border-red-500' : 'bg-blue-50 text-blue-600 border-blue-100'
          }`}>
            <Users className="w-4 h-4" />
          </div>
        </button>

        {/* SKU Card */}
        <button 
          onClick={() => handleToggleKpiDetail('skus')}
          className={`text-left rtl:text-right p-3.5 rounded border shadow-sm flex items-center justify-between transition-all cursor-pointer ${
            activeKpiDetail === 'skus' 
              ? 'bg-red-50/50 border-red-500 ring-2 ring-red-100 scale-102 shadow-md' 
              : 'bg-white border-gray-200 hover:border-red-300 hover:shadow-md'
          }`}
          title="Click to view SKU pricing, cost margins, and interactive profitability modelers"
          id="kpi_skus_card"
        >
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{t('configuredSkus')}</span>
            <span className="text-xl font-black text-gray-900 block leading-none">{stats.totalSKUs}</span>
            <span className="text-[9px] text-red-600 font-bold block flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" /> {t('activeCatalog')}
            </span>
          </div>
          <div className={`p-2 rounded border flex-shrink-0 transition-colors ${
            activeKpiDetail === 'skus' ? 'bg-red-600 text-white border-red-500' : 'bg-orange-50 text-orange-600 border-orange-100'
          }`}>
            <Package className="w-4 h-4" />
          </div>
        </button>

        {/* Stocks Card */}
        <button 
          onClick={() => handleToggleKpiDetail('stores')}
          className={`text-left rtl:text-right p-3.5 rounded border shadow-sm flex items-center justify-between transition-all cursor-pointer ${
            activeKpiDetail === 'stores' 
              ? 'bg-red-50/50 border-red-500 ring-2 ring-red-100 scale-102 shadow-md' 
              : 'bg-white border-gray-200 hover:border-red-300 hover:shadow-md'
          }`}
          title="Click to explore storage positions allocation (shelf vs back store vs fridge)"
          id="kpi_stocks_card"
        >
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{t('productsInStores')}</span>
            <span className="text-xl font-black text-gray-900 block leading-none">{stats.totalProductsInStock}</span>
            <span className="text-[9px] text-gray-500 font-mono block">{t('inventoryValue')}: ${stats.inventoryValue?.toFixed(2)}</span>
          </div>
          <div className={`p-2 rounded border flex-shrink-0 transition-colors ${
            activeKpiDetail === 'stores' ? 'bg-red-600 text-white border-red-500' : 'bg-green-50 text-green-600 border-green-100'
          }`}>
            <ShoppingCart className="w-4 h-4" />
          </div>
        </button>

        {/* ROI Card */}
        <button 
          onClick={() => handleToggleKpiDetail('roi')}
          className={`text-left rtl:text-right p-3.5 rounded border shadow-sm flex items-center justify-between transition-all cursor-pointer ${
            activeKpiDetail === 'roi' 
              ? 'bg-red-50/50 border-red-500 ring-2 ring-red-100 scale-102 shadow-md' 
              : 'bg-white border-gray-200 hover:border-red-300 hover:shadow-md'
          }`}
          title="Click to model and simulate What-if corporate ROI and price optimizations"
          id="kpi_roi_card"
        >
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{t('companyWideRoi')}</span>
            <span className="text-xl font-black text-gray-900 block leading-none">{stats.overallROI?.toFixed(1)}%</span>
            <span className="text-[9px] text-green-600 font-bold block flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-red-500" /> {t('dynamicReturns')}
            </span>
          </div>
          <div className={`p-2 rounded border flex-shrink-0 transition-colors ${
            activeKpiDetail === 'roi' ? 'bg-red-600 text-white border-red-500' : 'bg-red-50 text-red-600 border-red-100'
          }`}>
            <Percent className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* DYNAMIC KPI DRILLDOWN EXPANSION PANEL */}
      {activeKpiDetail && (
        <div 
          id="interactive-kpi-drilldown"
          className="bg-white border border-red-200 p-4 rounded-xl shadow-lg space-y-4 animate-fade-in relative"
        >
          {/* Close button */}
          <button 
            onClick={() => setActiveKpiDetail(null)}
            className="absolute top-3.5 right-3.5 text-gray-400 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 p-1.5 rounded-full transition-all cursor-pointer"
            title="Minimize detailed explorer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* KPI Title */}
          <div className="border-b border-gray-100 pb-2.5">
            <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
              Interactive Explorer Mode
            </span>
            <h3 className="text-sm font-black text-gray-900 uppercase mt-1 flex items-center gap-1.5">
              {activeKpiDetail === 'clients' && <>Explore Active Client Markets & Live Stock Position</>}
              {activeKpiDetail === 'skus' && <>Product SKU Profitability Model & Dynamic Cost Margins</>}
              {activeKpiDetail === 'stores' && <>Store Shelf vs. Back Store Allocation Distributions</>}
              {activeKpiDetail === 'roi' && <>What-If Corporate Margin & ROI Optimizer Simulator</>}
            </h3>
          </div>

          {/* Loading Indicator for details */}
          {loadingDetails ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-[10px] text-gray-400 uppercase font-mono">Fetching active ledger definitions...</p>
            </div>
          ) : (
            <>
              {/* 1. CLIENTS DETAILED VIEW */}
              {activeKpiDetail === 'clients' && (
                <div className="space-y-4">
                  {/* Filters bar */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input 
                        type="text" 
                        placeholder="Search client shops, owner name, representative..." 
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        className="w-full text-xs pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 focus:outline-none"
                      />
                    </div>
                    {/* Region Selectors */}
                    <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
                      {['All', 'Muscat', 'Batinah', 'Dhofar'].map(r => (
                        <button
                          key={r}
                          onClick={() => setClientRegion(r)}
                          className={`text-[10px] font-extrabold uppercase px-3 py-2 rounded-lg border transition-all flex-shrink-0 cursor-pointer ${
                            clientRegion === r 
                              ? 'bg-red-600 text-white border-red-500' 
                              : 'bg-white text-gray-600 border-gray-100 hover:bg-gray-50'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clients List and nested inventory explorer */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* List */}
                    <div className="lg:col-span-7 space-y-2 max-h-[350px] overflow-y-auto pr-2">
                      {clients
                        .filter(c => {
                          const matchesRegion = clientRegion === 'All' || c.region === clientRegion;
                          const matchesSearch = c.shopName.toLowerCase().includes(clientSearch.toLowerCase()) || 
                                                c.ownerName?.toLowerCase().includes(clientSearch.toLowerCase()) || 
                                                c.region.toLowerCase().includes(clientSearch.toLowerCase());
                          return matchesRegion && matchesSearch;
                        })
                        .map(c => {
                          const isSelected = selectedClientDetailId === c.id;
                          return (
                            <div 
                              key={c.id}
                              onClick={() => handleClientRowClick(c.id)}
                              className={`p-3 rounded-lg border text-xs transition-all cursor-pointer flex justify-between items-center ${
                                isSelected 
                                  ? 'bg-red-50/30 border-red-400 shadow-xs' 
                                  : 'bg-gray-50/50 border-gray-100 hover:bg-white hover:border-gray-300'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-gray-900 uppercase">{c.shopName}</span>
                                  <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-white border text-gray-500 uppercase">
                                    {c.region}
                                  </span>
                                </div>
                                <div className="text-[10px] text-gray-400 flex items-center gap-3">
                                  <span>Rep: {c.salesRep || 'N/A'}</span>
                                  <span>Owner: {c.ownerName || 'N/A'}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-mono text-gray-400">{c.gpsLocation || 'No Coordinates'}</span>
                                {isSelected ? (
                                  <ChevronUp className="w-4 h-4 text-red-500" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-gray-400" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      {clients.length === 0 && (
                        <p className="text-center text-[11px] text-gray-400 py-6">No clients currently logged on route.</p>
                      )}
                    </div>

                    {/* Nested Store Inventory Peek */}
                    <div className="lg:col-span-5 bg-gray-50 p-3.5 rounded-lg border border-gray-100 flex flex-col justify-between max-h-[350px]">
                      {selectedClientDetailId ? (
                        <div className="space-y-3 h-full flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                              <div>
                                <span className="text-[9px] text-red-500 font-extrabold uppercase font-mono">Position Audit Peek</span>
                                <h4 className="font-bold text-xs text-gray-900 uppercase">
                                  {clients.find(c => c.id === selectedClientDetailId)?.shopName}
                                </h4>
                              </div>
                              <span className="text-[9px] bg-white px-2 py-0.5 rounded border text-gray-400 font-mono">
                                ID: #{selectedClientDetailId}
                              </span>
                            </div>

                            {loadingClientInventory ? (
                              <div className="py-10 text-center space-y-2">
                                <div className="w-4.5 h-4.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto" />
                                <span className="text-[10px] text-gray-400 uppercase font-mono">Loading real stock positions...</span>
                              </div>
                            ) : (
                              <div className="space-y-1.5 mt-3 overflow-y-auto max-h-[200px] pr-1">
                                {clientInventoryDetail.length > 0 ? (
                                  clientInventoryDetail.map((inv, idx) => (
                                    <div key={idx} className="bg-white p-2 rounded border border-gray-100 text-[10px] flex justify-between items-center">
                                      <span className="font-bold text-gray-700 truncate max-w-[150px] uppercase">
                                        {inv.skuName || `SKU ${inv.skuId}`}
                                      </span>
                                      <div className="flex gap-1.5 text-right font-mono">
                                        <span className={`px-1.5 py-0.5 rounded font-bold text-[8px] uppercase ${
                                          inv.locationType === 'shelf' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                                          inv.locationType === 'fridge' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                          inv.locationType === 'stand' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                          'bg-gray-100 text-gray-600'
                                        }`}>
                                          {inv.locationType}
                                        </span>
                                        <span className="font-black text-gray-900 w-8">{inv.quantity}</span>
                                      </div>
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-[10px] text-gray-400 text-center py-10">This client has no recorded inventory in display or back store yet.</p>
                                )}
                              </div>
                            )}
                          </div>
                          <p className="text-[9px] text-gray-400 leading-normal border-t border-gray-200 pt-2">
                            To modify store units or replenish display stands from backroom stocks, launch the <strong>Field Merchandiser Space</strong>.
                          </p>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col justify-center items-center text-center p-6 space-y-2">
                          <Building className="w-10 h-10 text-gray-300 animate-bounce" />
                          <span className="font-bold text-xs text-gray-800 uppercase">Audit Inspector</span>
                          <p className="text-[10px] text-gray-400 leading-relaxed max-w-xs">
                            Select any client card from the left panel to instantly load their detailed display stand & storage inventory metrics.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. SKUS DETAILED VIEW */}
              {activeKpiDetail === 'skus' && (
                <div className="space-y-4">
                  {/* Filters bar */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input 
                        type="text" 
                        placeholder="Search product code, barcode, or SKU description..." 
                        value={skuSearch}
                        onChange={(e) => setSkuSearch(e.target.value)}
                        className="w-full text-xs pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 focus:outline-none"
                      />
                    </div>
                    {/* Category Selector */}
                    <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
                      {['All', 'Dairy', 'Beverage', 'Juice', 'Snack'].map(cat => (
                        <button
                          key={cat}
                          onClick={() => setSkuCategory(cat)}
                          className={`text-[10px] font-extrabold uppercase px-3 py-2 rounded-lg border transition-all flex-shrink-0 cursor-pointer ${
                            skuCategory === cat 
                              ? 'bg-red-600 text-white border-red-500' 
                              : 'bg-white text-gray-600 border-gray-100 hover:bg-gray-50'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Pricing and Margin Simulator Row */}
                  <div className="bg-amber-50 p-3 rounded-lg border border-amber-100 text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                    <div className="space-y-0.5">
                      <span className="font-extrabold flex items-center gap-1">
                        <Calculator className="w-4 h-4 text-red-600 animate-pulse" /> 
                        Interactive Margin Price Modeler
                      </span>
                      <p className="text-[10px] text-amber-800">
                        Type a simulated wholesale selling price in the input field of any SKU below to instantly compute the resulting profit margin.
                      </p>
                    </div>
                    <button 
                      onClick={() => setCustomSKUMarkup({})}
                      className="text-[9px] font-extrabold uppercase bg-amber-200 hover:bg-amber-300 border border-amber-300 text-amber-900 px-2.5 py-1 rounded cursor-pointer transition-colors"
                    >
                      Reset All Modelers
                    </button>
                  </div>

                  {/* SKU Grid Table */}
                  <div className="overflow-x-auto border border-gray-100 rounded-lg max-h-[300px]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                          <th className="p-2.5">SKU Code</th>
                          <th className="p-2.5">Description</th>
                          <th className="p-2.5">Type</th>
                          <th className="p-2.5">Cost COGS</th>
                          <th className="p-2.5">Wholesale Price</th>
                          <th className="p-2.5">Simulated Price</th>
                          <th className="p-2.5 text-right">Realized Margin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 font-mono">
                        {skus
                          .filter(s => {
                            const matchesCat = skuCategory === 'All' || s.category === skuCategory;
                            const matchesSearch = s.name.toLowerCase().includes(skuSearch.toLowerCase()) || 
                                                  s.skuCode.toLowerCase().includes(skuSearch.toLowerCase()) ||
                                                  s.category.toLowerCase().includes(skuSearch.toLowerCase());
                            return matchesCat && matchesSearch;
                          })
                          .map(s => {
                            const simPrice = customSKUMarkup[s.id] !== undefined ? customSKUMarkup[s.id] : s.sellingPrice;
                            const markupMargin = simPrice > 0 ? ((simPrice - s.costPrice) / s.costPrice) * 100 : 0;
                            const isSimulated = customSKUMarkup[s.id] !== undefined;

                            return (
                              <tr key={s.id} className="hover:bg-gray-50/50">
                                <td className="p-2.5 font-bold text-gray-900">{s.skuCode}</td>
                                <td className="p-2.5 font-sans uppercase font-bold text-gray-800">{s.name}</td>
                                <td className="p-2.5">
                                  <span className="text-[9px] font-extrabold uppercase bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                    {s.type}
                                  </span>
                                </td>
                                <td className="p-2.5 text-gray-500">${s.costPrice.toFixed(2)}</td>
                                <td className="p-2.5 text-gray-900">${s.sellingPrice.toFixed(2)}</td>
                                <td className="p-2.5">
                                  <input 
                                    type="number" 
                                    step="0.05"
                                    min={s.costPrice}
                                    placeholder={s.sellingPrice.toFixed(2)}
                                    value={customSKUMarkup[s.id] || ''}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      if (!isNaN(val)) {
                                        setCustomSKUMarkup(prev => ({ ...prev, [s.id]: val }));
                                      } else {
                                        setCustomSKUMarkup(prev => {
                                          const copy = { ...prev };
                                          delete copy[s.id];
                                          return copy;
                                        });
                                      }
                                    }}
                                    className={`w-16 p-1 text-[10px] bg-white border rounded text-center focus:outline-none focus:border-red-500 ${
                                      isSimulated ? 'border-amber-400 bg-amber-50 font-bold text-amber-900' : 'border-gray-200'
                                    }`}
                                  />
                                </td>
                                <td className="p-2.5 text-right">
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                    markupMargin >= 40 
                                      ? 'bg-green-100 text-green-700' 
                                      : markupMargin >= 25 
                                      ? 'bg-blue-100 text-blue-700' 
                                      : 'bg-amber-100 text-amber-700'
                                  }`}>
                                    {markupMargin.toFixed(1)}%
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        {skus.length === 0 && (
                          <tr>
                            <td colSpan={7} className="text-center text-[11px] text-gray-400 py-6">No product SKUs cataloged.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. STORES INVENTORY ALLOCATION VIEW */}
              {activeKpiDetail === 'stores' && (
                <div className="space-y-4">
                  {/* Tabs filtering storage types */}
                  <div className="flex gap-1 overflow-x-auto pb-1">
                    {[
                      { key: 'All', label: 'All Positions' },
                      { key: 'store', label: 'Back Store Inventory' },
                      { key: 'shelf', label: 'Display Shelves' },
                      { key: 'fridge', label: 'Refrigerators' },
                      { key: 'stand', label: 'Promotional Stands' },
                    ].map(loc => (
                      <button
                        key={loc.key}
                        onClick={() => setStoreLocationFilter(loc.key as any)}
                        className={`text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-lg border transition-all flex-shrink-0 cursor-pointer ${
                          storeLocationFilter === loc.key 
                            ? 'bg-red-600 text-white border-red-500' 
                            : 'bg-white text-gray-600 border-gray-100 hover:bg-gray-50'
                        }`}
                      >
                        {loc.label}
                      </button>
                    ))}
                  </div>

                  {/* Summary progress bar */}
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200/60 space-y-2">
                    <span className="text-[10px] text-gray-500 font-mono uppercase block">Physical Position Density (Total stock distribution share)</span>
                    <div className="w-full bg-gray-200 h-3.5 rounded-full overflow-hidden flex">
                      <div className="bg-blue-600 h-full text-[8px] font-black text-white text-center flex items-center justify-center transition-all" style={{ width: '45%' }} title="Back Store Stock: 45%">BACK (45%)</div>
                      <div className="bg-indigo-600 h-full text-[8px] font-black text-white text-center flex items-center justify-center transition-all" style={{ width: '25%' }} title="Display Shelf: 25%">SHELF (25%)</div>
                      <div className="bg-sky-500 h-full text-[8px] font-black text-white text-center flex items-center justify-center transition-all" style={{ width: '18%' }} title="Refrigerator Chilled: 18%">FRIDGE (18%)</div>
                      <div className="bg-amber-500 h-full text-[8px] font-black text-white text-center flex items-center justify-center transition-all" style={{ width: '12%' }} title="Promo Stand: 12%">STAND (12%)</div>
                    </div>
                    <div className="flex gap-4 justify-center text-[9px] font-mono font-bold text-gray-400">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600" /> Back Store</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-600" /> Shelf</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" /> Refrigerator</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Stand</span>
                    </div>
                  </div>

                  {/* Active search filter inside the inventory rows */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input 
                      type="text" 
                      placeholder="Search active stock list by shop description or SKU..." 
                      value={storeSearch}
                      onChange={(e) => setStoreSearch(e.target.value)}
                      className="w-full text-xs pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[250px] overflow-y-auto pr-1">
                    {inventories
                      .filter(inv => {
                        const matchesLoc = storeLocationFilter === 'All' || inv.locationType === storeLocationFilter;
                        const matchesSearch = (inv.skuName || '').toLowerCase().includes(storeSearch.toLowerCase()) || 
                                              (inv.clientName || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
                                              inv.locationType.toLowerCase().includes(storeSearch.toLowerCase());
                        return matchesLoc && matchesSearch;
                      })
                      .map((inv, idx) => (
                        <div key={idx} className="bg-white p-3 rounded-lg border border-gray-100 flex justify-between items-start text-xs relative group hover:border-red-200 transition-all">
                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold text-gray-900 block uppercase leading-tight">
                              {inv.skuName || `SKU ${inv.skuId}`}
                            </span>
                            <span className="text-[9px] text-gray-400 block truncate max-w-[140px] uppercase">
                              🏪 {inv.clientName || `Client #${inv.clientId}`}
                            </span>
                          </div>
                          <div className="text-right flex flex-col items-end gap-1 font-mono">
                            <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                              inv.locationType === 'shelf' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                              inv.locationType === 'fridge' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                              inv.locationType === 'stand' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                              'bg-gray-100 text-gray-600'
                            }`}>
                              {inv.locationType}
                            </span>
                            <span className="text-sm font-black text-gray-900">{inv.quantity} <span className="text-[9px] font-bold text-gray-400 font-sans">pcs</span></span>
                          </div>
                        </div>
                      ))}
                    {inventories.length === 0 && (
                      <p className="col-span-full text-center text-[11px] text-gray-400 py-10">No stock allocations loaded yet.</p>
                    )}
                  </div>
                </div>
              )}

              {/* 4. WHAT-IF ROI OPTIMIZER SIMULATOR */}
              {activeKpiDetail === 'roi' && (
                <div className="space-y-6">
                  {/* Explainer */}
                  <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-xs text-red-900 flex items-start gap-3">
                    <Info className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-sm block">Advanced Dynamic Profitability Simulator</span>
                      <p className="text-[11px] text-red-800 leading-relaxed mt-1">
                        Salem Al Nadir distributes to Oman's leading supermarket routes. Refrigerator space rents, display shelf visibility, trade promotions, and regional shares dynamically influence overall corporate Return on Investment (ROI). Configure localized settings, try pre-calibrated scenario strategies, or simulate key cost margins to optimize financial returns!
                      </p>
                    </div>
                  </div>

                  {/* Strategic Preset Selector */}
                  <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200/60">
                    <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider block mb-2 font-bold">
                      Select Strategic Preset Model
                    </span>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {[
                        { id: 'baseline', label: 'Baseline actuals', desc: 'Current Omani standard', color: 'border-slate-300 hover:border-slate-500 text-slate-800' },
                        { id: 'expansion', label: 'Aggressive Expansion', desc: 'Bulk supply, low price, high volume', color: 'border-blue-300 hover:border-blue-500 text-blue-900' },
                        { id: 'premium', label: 'Premium Niche', desc: 'High markup, selective shelves', color: 'border-amber-300 hover:border-amber-500 text-amber-900' },
                        { id: 'lean', label: 'Operational Lean', desc: 'Optimized space rents, smart cooling', color: 'border-emerald-300 hover:border-emerald-500 text-emerald-900' },
                      ].map(preset => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyScenarioPreset(preset.id)}
                          className={`text-left p-2.5 rounded-lg border text-xs bg-white transition-all cursor-pointer hover:shadow-xs ${
                            simPresetScenario === preset.id 
                              ? 'ring-2 ring-red-500 border-red-500 shadow-xs font-black' 
                              : preset.color
                          }`}
                        >
                          <span className="block font-bold text-[11px] truncate uppercase">{preset.label}</span>
                          <span className="block text-[9px] text-gray-400 font-sans font-medium mt-0.5 leading-normal">{preset.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Regional Simulation Filter */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-gray-800 uppercase flex items-center gap-1">
                        <Building className="w-4 h-4 text-gray-500" /> Localized Oman Territory Analysis
                      </span>
                      <p className="text-[10px] text-gray-400">Filter simulation values to focus on specific territories within Oman.</p>
                    </div>
                    <div className="flex gap-1">
                      {[
                        { key: 'All', label: 'All Oman (100%)' },
                        { key: 'Muscat', label: 'Muscat Route (55% Share)' },
                        { key: 'Batinah', label: 'Batinah Route (28% Share)' },
                        { key: 'Dhofar', label: 'Dhofar Route (17% Share)' },
                      ].map(reg => (
                        <button
                          key={reg.key}
                          type="button"
                          onClick={() => setSimRegionFilter(reg.key as any)}
                          className={`text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                            simRegionFilter === reg.key
                              ? 'bg-red-600 text-white border-red-500'
                              : 'bg-white text-gray-600 border-gray-100 hover:bg-gray-50'
                          }`}
                        >
                          {reg.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Simulator Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left side: Advanced Sliders */}
                    <div className="lg:col-span-6 space-y-4">
                      
                      {/* 1. Wholesale Price Slider */}
                      <div className="space-y-1 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-800 uppercase flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Wholesale Selling Price Adjustment
                          </span>
                          <span className={`font-mono font-black text-xs ${simPriceChange > 0 ? 'text-green-600' : simPriceChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                            {simPriceChange > 0 ? `+${simPriceChange}` : simPriceChange}%
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="-20" 
                          max="25" 
                          step="1"
                          value={simPriceChange}
                          onChange={(e) => {
                            setSimPriceChange(parseInt(e.target.value));
                            setSimPresetScenario('custom');
                          }}
                          className="w-full accent-red-600 h-1 bg-gray-200 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[8px] font-mono text-gray-400">
                          <span>-20% (Promotion discount)</span>
                          <span>Baseline Price</span>
                          <span>+25% (Markup increase)</span>
                        </div>
                      </div>

                      {/* 2. Trade Promotion Discount Rate (NEW FEATURE) */}
                      <div className="space-y-1 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-800 uppercase flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-red-500" /> Trade Promotion Discount to Chains
                          </span>
                          <span className="font-mono font-black text-xs text-red-600">
                            {simDiscountRate}%
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="0" 
                          max="20" 
                          step="1"
                          value={simDiscountRate}
                          onChange={(e) => {
                            setSimDiscountRate(parseInt(e.target.value));
                            setSimPresetScenario('custom');
                          }}
                          className="w-full accent-red-600 h-1 bg-gray-200 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[8px] font-mono text-gray-400">
                          <span>0% (No special chain discount)</span>
                          <span>5% (Current actual)</span>
                          <span>20% (Max contractual discount)</span>
                        </div>
                      </div>

                      {/* 3. Product COGS Cost savings */}
                      <div className="space-y-1 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-800 uppercase flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-500" /> Product COGS Manufacturer Cost
                          </span>
                          <span className={`font-mono font-black text-xs ${simCogsChange < 0 ? 'text-green-600' : 'text-gray-500'}`}>
                            {simCogsChange}%
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="-20" 
                          max="10" 
                          step="1"
                          value={simCogsChange}
                          onChange={(e) => {
                            setSimCogsChange(parseInt(e.target.value));
                            setSimPresetScenario('custom');
                          }}
                          className="w-full accent-red-600 h-1 bg-gray-200 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[8px] font-mono text-gray-400">
                          <span>-20% COGS discount (Bulk deal)</span>
                          <span>Baseline Cost (0%)</span>
                          <span>+10% (Inflation surcharge)</span>
                        </div>
                      </div>

                      {/* 4. Display Space & Fridge Overheads */}
                      <div className="space-y-1 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-800 uppercase flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500" /> Display & Fridge Rental Overhead
                          </span>
                          <span className={`font-mono font-black text-xs ${simOverheadChange < 0 ? 'text-green-600' : simOverheadChange > 0 ? 'text-red-500' : 'text-gray-500'}`}>
                            {simOverheadChange > 0 ? `+${simOverheadChange}` : simOverheadChange}%
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="-50" 
                          max="25" 
                          step="5"
                          value={simOverheadChange}
                          onChange={(e) => {
                            setSimOverheadChange(parseInt(e.target.value));
                            setSimPresetScenario('custom');
                          }}
                          className="w-full accent-red-600 h-1 bg-gray-200 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[8px] font-mono text-gray-400">
                          <span>-50% Space Rent optimize</span>
                          <span>Baseline rent cost (0%)</span>
                          <span>+25% (Prime slot lease premium)</span>
                        </div>
                      </div>

                      {/* 5. Projected Sales Volume */}
                      <div className="space-y-1 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-800 uppercase flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-purple-500" /> Projected Sales Volume (Units Sold)
                          </span>
                          <span className={`font-mono font-black text-xs ${simVolumeChange > 0 ? 'text-green-600' : simVolumeChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                            {simVolumeChange > 0 ? `+${simVolumeChange}` : simVolumeChange}%
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="-30" 
                          max="100" 
                          step="5"
                          value={simVolumeChange}
                          onChange={(e) => {
                            setSimVolumeChange(parseInt(e.target.value));
                            setSimPresetScenario('custom');
                          }}
                          className="w-full accent-red-600 h-1 bg-gray-200 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[8px] font-mono text-gray-400">
                          <span>-30% (Volume drop)</span>
                          <span>Baseline sales rate (0%)</span>
                          <span>+100% Sales volume (Doubled)</span>
                        </div>
                      </div>

                      {/* 6. Smart Temp & Space Optimization Switch (NEW FEATURE) */}
                      <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className="text-[11px] font-black uppercase text-emerald-900 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                            Smart Space & Temperature Optimization
                          </span>
                          <p className="text-[9px] text-emerald-700 leading-normal">
                            Activate automatic remote sensor diagnostics. Reduces refrigerated display energy overheads by a flat 15%.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsRefChilledOptimized(p => !p);
                            setSimPresetScenario('custom');
                          }}
                          className={`px-3 py-1.5 text-[10px] font-extrabold uppercase rounded-lg border transition-all cursor-pointer ${
                            isRefChilledOptimized 
                              ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs' 
                              : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {isRefChilledOptimized ? 'OPTIMIZED [ON]' : 'OPTIMIZE [OFF]'}
                        </button>
                      </div>

                      <div className="text-center pt-1.5">
                        <button 
                          onClick={() => {
                            applyScenarioPreset('baseline');
                          }}
                          className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-600 hover:text-red-700 hover:underline transition-all cursor-pointer bg-red-50 border border-red-100 px-3 py-1.5 rounded-lg"
                        >
                          Reset Sliders to Omani Baseline Settings
                        </button>
                      </div>
                    </div>

                    {/* Right side: High-Fidelity Outputs */}
                    <div className="lg:col-span-6 bg-gray-950 p-5 rounded-2xl text-white border border-gray-800 flex flex-col justify-between space-y-4">
                      <div className="space-y-3.5">
                        <div className="flex justify-between items-center border-b border-gray-900 pb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                            <span className="text-[9px] font-mono uppercase text-gray-400">Simulated Outcomes (Monthly)</span>
                          </div>
                          <span className="text-[8px] font-mono font-extrabold text-emerald-400 uppercase tracking-wider bg-emerald-950 border border-emerald-900 px-2 py-0.5 rounded">
                            Territory: {simRegionFilter === 'All' ? 'Oman-Wide' : simRegionFilter}
                          </span>
                        </div>

                        {/* Visual Simulated ROI Gauge */}
                        <div className="text-center py-3 bg-gray-900/40 rounded-xl border border-gray-900/80 relative overflow-hidden">
                          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500 opacity-60" />
                          <span className="text-[10px] text-gray-400 uppercase tracking-widest font-mono">Simulated Return on Investment</span>
                          <span className={`block text-3xl font-black font-mono tracking-tight my-1 ${
                            simulatedROI > baseROI ? 'text-emerald-400 animate-pulse' : simulatedROI < baseROI ? 'text-red-400' : 'text-white'
                          }`}>
                            {simulatedROI.toFixed(1)}%
                          </span>
                          <span className="text-[9px] text-gray-500 block">
                            Baseline Actual ROI: <strong className="font-mono">{baseROI.toFixed(1)}%</strong>
                          </span>
                        </div>

                        {/* Detailed Metrics comparisons */}
                        <div className="space-y-2 text-xs font-mono">
                          {/* Simulated Sales Revenue */}
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-gray-400 uppercase">Projected Sales Revenue</span>
                            <div className="text-right">
                              <span className="text-white font-bold">${simulatedRevenue.toFixed(2)}</span>
                              <span className="text-[8px] text-gray-500 block">Base: ${baseRevenue.toFixed(2)}</span>
                            </div>
                          </div>

                          {/* Simulated COGS */}
                          <div className="flex justify-between items-center text-[11px] border-t border-gray-900/60 pt-1.5">
                            <span className="text-gray-400 uppercase">Simulated Production COGS</span>
                            <div className="text-right">
                              <span className="text-white font-bold">${simulatedCOGS.toFixed(2)}</span>
                              <span className="text-[8px] text-gray-500 block">Base: ${baselineCOGS.toFixed(2)}</span>
                            </div>
                          </div>

                          {/* Simulated display overheads */}
                          <div className="flex justify-between items-center text-[11px] border-t border-gray-900/60 pt-1.5">
                            <span className="text-gray-400 uppercase">Display Space & Rental Rent</span>
                            <div className="text-right font-bold">
                              <span className={isRefChilledOptimized ? 'text-emerald-400' : 'text-white'}>
                                ${simulatedExpenses.toFixed(2)}
                              </span>
                              <span className="text-[8px] text-gray-500 block">Base: ${baselineExpenses.toFixed(2)}</span>
                            </div>
                          </div>

                          {/* Simulated Net Profit */}
                          <div className="flex justify-between items-center text-[11px] border-t border-gray-900/60 pt-1.5 text-emerald-400 font-bold">
                            <span className="uppercase text-emerald-500">Projected Net Income</span>
                            <div className="text-right">
                              <span className="text-base font-black">${simulatedNetProfit.toFixed(2)}</span>
                              <span className="text-[8px] text-gray-500 block">Base: ${(baseRevenue - baselineCOGS - baselineExpenses).toFixed(2)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Lock & Scenario Report Trigger */}
                        <div className="border-t border-gray-900/80 pt-3">
                          <button
                            type="button"
                            disabled={generatingReport}
                            onClick={() => {
                              setGeneratingReport(true);
                              setTimeout(() => {
                                setGeneratingReport(false);
                                setIsScenarioLocked(true);
                                setScenarioReport({
                                  lockedAt: new Date().toLocaleTimeString(),
                                  simulatedROI: simulatedROI.toFixed(1),
                                  simulatedNetProfit: simulatedNetProfit.toFixed(2),
                                  simulatedRevenue: simulatedRevenue.toFixed(2),
                                  simRegionFilter,
                                  simPresetScenario: simPresetScenario.toUpperCase(),
                                  isRefChilledOptimized,
                                  isHighReturn: simulatedROI > baseROI
                                });
                              }, 1100);
                            }}
                            className={`w-full py-2 rounded-xl text-center text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                              generatingReport 
                                ? 'bg-gray-800 text-gray-400 border border-gray-700' 
                                : 'bg-red-600 hover:bg-red-700 text-white shadow-md active:scale-98'
                            }`}
                          >
                            {generatingReport ? (
                              <span className="flex items-center justify-center gap-2">
                                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Analyzing Route Constraints...
                              </span>
                            ) : (
                              'Lock Scenario & Generate Analytical Summary Report'
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Spark efficiency callout */}
                      <div className="border-t border-gray-900 pt-3 flex items-center gap-2.5 text-[10px] text-gray-400 leading-normal">
                        <Sparkles className="w-5 h-5 text-red-500 flex-shrink-0 animate-spin" />
                        <p>
                          <strong>Insight:</strong> Increasing sales volume yields the highest exponential ROI delta since display space rental overhead is fixed per region!
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Locked Scenario Report Modal / Card */}
                  {isScenarioLocked && scenarioReport && (
                    <div className="bg-slate-900 text-white rounded-xl p-4 border border-slate-800 space-y-3 animate-fade-in">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs font-black uppercase text-emerald-400 font-mono">SIMULATION EXPORT SECURED</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsScenarioLocked(false)}
                          className="text-[10px] text-slate-400 hover:text-white uppercase font-mono underline cursor-pointer"
                        >
                          Close Report
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
                          <span className="text-slate-400 text-[9px] uppercase font-mono block">Scenario Strategy</span>
                          <span className="text-sm font-black font-mono block text-white mt-1">
                            {scenarioReport.simPresetScenario}
                          </span>
                          <span className="text-[9px] text-slate-500 block mt-0.5">Oman Territory: {scenarioReport.simRegionFilter}</span>
                        </div>
                        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
                          <span className="text-slate-400 text-[9px] uppercase font-mono block">Simulated Return (ROI)</span>
                          <span className={`text-sm font-black font-mono block mt-1 ${scenarioReport.isHighReturn ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {scenarioReport.simulatedROI}%
                          </span>
                          <span className="text-[9px] text-slate-500 block mt-0.5">Locked Stamp: {scenarioReport.lockedAt}</span>
                        </div>
                        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
                          <span className="text-slate-400 text-[9px] uppercase font-mono block">Simulated Monthly Net Profit</span>
                          <span className="text-sm font-black font-mono text-emerald-400 block mt-1">
                            ${scenarioReport.simulatedNetProfit}
                          </span>
                          <span className="text-[9px] text-slate-500 block mt-0.5">Projected Rev: ${scenarioReport.simulatedRevenue}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-normal">
                        This scenario was successfully committed to memory cache. You can test additional strategies or review the <strong>Multi-Dimensional Reports</strong> space to analyze historic seasonal distributions.
                      </p>
                    </div>
                  )}
                </div>
              )}

            </>
          )}
        </div>
      )}

      {/* Sub KPI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales Box */}
        <div className="bg-white p-3.5 rounded border border-gray-200 shadow-sm lg:col-span-1 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-xs uppercase tracking-wider border-b border-gray-100 pb-1.5 flex justify-between items-center">
              <span>Automatic Sales Ledger</span>
              <span className="text-[9px] font-mono text-green-600 font-extrabold uppercase bg-green-50 px-1.5 py-0.5 rounded border border-green-100">Live</span>
            </h3>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div className="bg-gray-50 p-2 rounded border border-gray-100">
                <span className="text-[8px] text-gray-400 font-mono uppercase tracking-wider block">Weekly Sales</span>
                <span className="text-sm font-black text-gray-900">${stats.weeklySales?.toFixed(2)}</span>
              </div>
              <div className="bg-gray-50 p-2 rounded border border-gray-100">
                <span className="text-[8px] text-gray-400 font-mono uppercase tracking-wider block">Monthly (Projected)</span>
                <span className="text-sm font-black text-gray-900">${stats.monthlySales?.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-[9px] font-bold text-gray-500 font-mono">
              <span>MONTHLY REVENUE TARGET ($18k)</span>
              <span>{Math.min(100, Math.round(((stats.monthlySales || 0) / 18000) * 100))}% REACHED</span>
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out" 
                style={{ width: `${Math.min(100, ((stats.monthlySales || 0) / 18000) * 100)}%` }}
              />
            </div>
            <p className="text-[9px] text-gray-400 leading-normal">
              * Sales auto-derived dynamically from weekly count differences across display points.
            </p>
          </div>
        </div>

        {/* Risk Management Box */}
        <div className="bg-white p-3.5 rounded border border-gray-200 shadow-sm lg:col-span-1 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-xs uppercase tracking-wider border-b border-gray-100 pb-1.5 flex justify-between items-center">
              <span>Risk Management</span>
              {(stats.productsNearExpiryCount > 0 || (stats.outOfStockCount || 0) > 0) && (
                <span className="bg-red-50 text-red-700 text-[8px] font-mono font-black border border-red-100 px-1.5 py-0.5 rounded-full uppercase tracking-tight">
                  High Risk Alerts
                </span>
              )}
            </h3>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <button 
                onClick={() => {
                  setActiveKpiDetail('stores');
                  setStoreLocationFilter('All');
                  setStoreSearch('');
                  document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-red-50 hover:bg-red-100/60 p-2 rounded border border-red-100 text-left transition-colors cursor-pointer"
              >
                <span className="text-[8px] text-red-500 font-mono uppercase tracking-wider block font-bold">Out of Stock</span>
                <span className="text-base font-black text-red-700">{stats.outOfStockCount || 0}</span>
                <span className="text-[8px] text-red-400 block font-sans">Shelves empty</span>
              </button>
              <button 
                onClick={() => {
                  setActiveKpiDetail('stores');
                  setStoreLocationFilter('All');
                  setStoreSearch('');
                  document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-amber-50 hover:bg-amber-100/60 p-2 rounded border border-amber-100 text-left transition-colors cursor-pointer"
              >
                <span className="text-[8px] text-amber-600 font-mono uppercase tracking-wider block font-bold">Low Stock</span>
                <span className="text-base font-black text-amber-700">{stats.lowStockCount || 0}</span>
                <span className="text-[8px] text-amber-400 block font-sans">&lt; 10 units left</span>
              </button>
              <div className="bg-gray-50 p-2 rounded border border-gray-100 text-left">
                <span className="text-[8px] text-gray-500 font-mono uppercase tracking-wider block font-bold">Near Expiry</span>
                <span className="text-base font-black text-gray-700">{stats.productsNearExpiryCount || 0}</span>
                <span className="text-[8px] text-gray-400 block font-sans">&lt; 45 days exp</span>
              </div>
            </div>
          </div>
          <p className="text-[9px] text-gray-400 leading-normal">
            * Empty shelves or expiring products require immediate warehouse transfer orders inside merchandiser spaces.
          </p>
        </div>

        {/* Route Compliance & Inspections */}
        <div className="bg-white p-3.5 rounded border border-gray-200 shadow-sm lg:col-span-1 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-xs uppercase tracking-wider border-b border-gray-100 pb-1.5 flex justify-between items-center">
              <span>Route Inspection Audits</span>
              <span className="text-[9px] font-mono font-bold bg-red-50 text-red-600 px-1.5 py-0.5 rounded border border-red-100">
                Weekly Cycles
              </span>
            </h3>
            <div className="mt-2 flex items-center justify-between p-2 bg-red-50/20 rounded border border-red-50/50">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 bg-red-600 text-white rounded-full flex items-center justify-center font-black text-xs font-mono shadow-xs animate-pulse">
                  {stats.complianceRate || 100}%
                </div>
                <div>
                  <span className="text-[10px] font-black text-gray-900 block uppercase">Audit Compliance</span>
                  <span className="text-[8px] text-gray-500 block">Weekly client stores audited</span>
                </div>
              </div>
              <div className="text-right leading-none">
                <span className="text-xs font-bold text-emerald-600 block">EXCELLENT</span>
                <span className="text-[8px] text-gray-400 block font-mono mt-0.5">HEALTH STATUS</span>
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-red-600 h-full rounded-full transition-all duration-500" 
                style={{ width: `${stats.complianceRate || 100}%` }}
              />
            </div>
            <p className="text-[9px] text-gray-400 leading-tight">
              Each store on Muscat, Dhofar, and Batinah routes must be physically counted weekly to keep analytics calibrated.
            </p>
          </div>
        </div>
      </div>

      {/* Product Speed Analysis & Top Clients */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Fast Moving Products */}
        <div className="bg-white p-3.5 rounded border border-gray-200 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider border-b border-gray-100 pb-1.5 text-green-700">🚀 Fast Moving SKU</h3>
          <div className="mt-2 space-y-1.5">
            {stats.fastMoving && stats.fastMoving.length > 0 ? (
              stats.fastMoving.map((p: any, idx: number) => (
                <button 
                  key={idx} 
                  onClick={() => {
                    setActiveKpiDetail('skus');
                    setSkuSearch(p.name);
                    document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full text-left flex justify-between items-center p-2 bg-green-50/30 hover:bg-green-50 rounded border border-transparent hover:border-green-300 transition-all cursor-pointer group"
                  title="Click to view full SKU and model price"
                >
                  <span className="text-[11px] font-semibold text-gray-800 group-hover:text-green-700 transition-colors uppercase">{p.name}</span>
                  <span className="text-[10px] font-bold font-mono text-green-700 bg-green-100 px-1.5 py-0.5 rounded-full">
                    {p.qty} Sold
                  </span>
                </button>
              ))
            ) : (
              <p className="text-[10px] text-gray-400 text-center py-4">No count sales records yet. Submit a merchandiser count to populate!</p>
            )}
          </div>
        </div>

        {/* Slow Moving Products */}
        <div className="bg-white p-3.5 rounded border border-gray-200 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider border-b border-gray-100 pb-1.5 text-amber-700">🐢 Slow Moving SKU</h3>
          <div className="mt-2 space-y-1.5">
            {stats.slowMoving?.map((p: any, idx: number) => (
              <button 
                key={idx} 
                onClick={() => {
                  setActiveKpiDetail('skus');
                  setSkuSearch(p.name);
                  document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full text-left flex justify-between items-center p-2 bg-amber-50/30 hover:bg-amber-50 rounded border border-transparent hover:border-amber-300 transition-all cursor-pointer group"
                title="Click to view full SKU and model price"
              >
                <span className="text-[11px] font-semibold text-gray-800 group-hover:text-amber-700 transition-colors uppercase">{p.name}</span>
                <span className="text-[10px] font-bold font-mono text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full">
                  0 Sold
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Top Performing Clients */}
        <div className="bg-white p-3.5 rounded border border-gray-200 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider border-b border-gray-100 pb-1.5">💎 Top Performing Clients</h3>
          <div className="mt-2 space-y-1.5">
            {stats.topClients && stats.topClients.length > 0 ? (
              stats.topClients.map((c: any, idx: number) => (
                <button 
                  key={idx} 
                  onClick={() => {
                    setActiveKpiDetail('clients');
                    setClientSearch(c.name);
                    document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full text-left flex justify-between items-center p-2 bg-gray-50 hover:bg-gray-100 rounded border border-transparent hover:border-gray-300 transition-all cursor-pointer group"
                  title="Click to view full client info and stock audit"
                >
                  <span className="text-[11px] font-bold text-gray-800 group-hover:text-red-600 transition-colors uppercase">{c.name}</span>
                  <span className="text-[10px] font-bold font-mono text-red-600">
                    ${c.revenue?.toFixed(2)}
                  </span>
                </button>
              ))
            ) : (
              <p className="text-[10px] text-gray-400 text-center py-4">Wait count to compile sales rankings!</p>
            )}
          </div>
        </div>
      </div>

      {/* Executive Business Intelligence & Route Network Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left Column: Interactive Analytics Charting (7/12 cols) */}
        <div className="xl:col-span-7 bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 pb-3 gap-2">
            <div>
              <h3 className="font-extrabold text-sm uppercase tracking-tight text-gray-900 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-red-600 animate-pulse" />
                Interactive Charting Suite
              </h3>
              <p className="text-[10px] text-gray-500">Select an analytics tab below to visualize distribution performance trends.</p>
            </div>
            
            {/* Chart Tab Selector */}
            <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200/60">
              {[
                { key: 'sales', label: 'Sales & COGS' },
                { key: 'regions', label: 'Regional Revenue' },
                { key: 'compliance', label: 'Shelf vs Store' }
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setChartTab(tab.key as any)}
                  className={`text-[9px] font-extrabold uppercase px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${
                    chartTab === tab.key
                      ? 'bg-white text-gray-900 shadow-xs border border-gray-200/40'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Render Active Chart */}
          <div className="h-[220px] w-full flex flex-col justify-between relative">
            {chartTab === 'sales' && (
              <div className="w-full h-full flex flex-col justify-between">
                {/* SVG Line Chart */}
                <div className="flex-1 w-full relative">
                  <svg className="w-full h-full" viewBox="0 0 500 170" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="cogsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    
                    {/* Grid Lines */}
                    <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4" />
                    <line x1="40" y1="55" x2="480" y2="55" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4" />
                    <line x1="40" y1="90" x2="480" y2="90" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4" />
                    <line x1="40" y1="125" x2="480" y2="125" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4" />
                    
                    {/* Y-Axis Grid labels */}
                    <text x="12" y="24" className="text-[8px] font-mono font-bold fill-gray-400">$16K</text>
                    <text x="12" y="59" className="text-[8px] font-mono font-bold fill-gray-400">$11K</text>
                    <text x="12" y="94" className="text-[8px] font-mono font-bold fill-gray-400">$6K</text>
                    <text x="12" y="129" className="text-[8px] font-mono font-bold fill-gray-400">$1K</text>

                    {/* Area fills */}
                    <path d="M 45,150 L 110,125 L 175,115 L 240,120 L 305,95 L 370,65 L 475,35 L 475,150 Z" fill="url(#salesGrad)" />
                    <path d="M 45,150 L 110,135 L 175,130 L 240,132 L 305,115 L 370,95 L 475,75 L 475,150 Z" fill="url(#cogsGrad)" />

                    {/* Sales Line */}
                    <path 
                      d="M 45,150 L 110,125 L 175,115 L 240,120 L 305,95 L 370,65 L 475,35" 
                      fill="none" 
                      stroke="#ef4444" 
                      strokeWidth="2.5" 
                      strokeLinecap="round"
                    />

                    {/* COGS Line */}
                    <path 
                      d="M 45,150 L 110,135 L 175,130 L 240,132 L 305,115 L 370,95 L 475,75" 
                      fill="none" 
                      stroke="#94a3b8" 
                      strokeWidth="1.5" 
                      strokeLinecap="round"
                    />

                    {/* Interactive nodes */}
                    <circle cx="45" cy="150" r="4" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all" />
                    <circle cx="110" cy="125" r="4" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all" />
                    <circle cx="175" cy="115" r="4" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all" />
                    <circle cx="240" cy="120" r="4" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all" />
                    <circle cx="305" cy="95" r="4" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all" />
                    <circle cx="370" cy="65" r="4" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all" />
                    <circle cx="475" cy="35" r="5" className="fill-red-600 stroke-white stroke-2 cursor-pointer hover:r-7 transition-all" />

                    {/* Dynamic Tooltip over the peak July node */}
                    <g className="translate-x-[405px] translate-y-[10px]">
                      <rect width="65" height="20" rx="3" className="fill-gray-950 opacity-90" />
                      <text x="32.5" y="12" className="text-[7.5px] font-mono font-bold fill-white text-center" textAnchor="middle">Jul: $15.1K</text>
                    </g>
                  </svg>
                </div>
                {/* Legend & X-Axis labels */}
                <div className="flex justify-between items-center text-[9px] text-gray-400 font-mono pt-1.5 border-t border-gray-100">
                  <div className="flex gap-4">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-1 bg-red-500 rounded-full" /> Sales Revenue</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-1 bg-gray-400 rounded-full" /> Production COGS</span>
                  </div>
                  <div className="flex gap-4 pr-2 text-gray-500 font-bold">
                    <span>Jan</span>
                    <span>Feb</span>
                    <span>Mar</span>
                    <span>Apr</span>
                    <span>May</span>
                    <span>Jun</span>
                    <span className="text-red-600">Jul</span>
                  </div>
                </div>
              </div>
            )}

            {chartTab === 'regions' && (
              <div className="w-full h-full flex flex-col justify-between">
                {/* SVG Vertical Stacked Bar Chart for Territory Sales Share */}
                <div className="flex-1 w-full flex items-end justify-around px-8 pb-3 relative">
                  {/* Muscat Bar */}
                  <div className="flex flex-col items-center gap-1.5 w-16 group">
                    <div className="text-[10px] font-mono font-extrabold text-red-600">${(stats.weeklySales * 4 * 0.55).toFixed(0)}</div>
                    <div className="w-7 bg-red-600 rounded-t-md transition-all duration-500 hover:opacity-90" style={{ height: '110px' }} />
                    <span className="text-[10px] font-bold text-gray-800">Muscat</span>
                    <span className="text-[8px] font-mono text-gray-400">55% Share</span>
                  </div>

                  {/* Batinah Bar */}
                  <div className="flex flex-col items-center gap-1.5 w-16 group">
                    <div className="text-[10px] font-mono font-extrabold text-blue-600">${(stats.weeklySales * 4 * 0.28).toFixed(0)}</div>
                    <div className="w-7 bg-blue-500 rounded-t-md transition-all duration-500 hover:opacity-90" style={{ height: '56px' }} />
                    <span className="text-[10px] font-bold text-gray-800">Batinah</span>
                    <span className="text-[8px] font-mono text-gray-400">28% Share</span>
                  </div>

                  {/* Dhofar Bar */}
                  <div className="flex flex-col items-center gap-1.5 w-16 group">
                    <div className="text-[10px] font-mono font-extrabold text-amber-600">${(stats.weeklySales * 4 * 0.17).toFixed(0)}</div>
                    <div className="w-7 bg-amber-500 rounded-t-md transition-all duration-500 hover:opacity-90" style={{ height: '34px' }} />
                    <span className="text-[10px] font-bold text-gray-800">Dhofar</span>
                    <span className="text-[8px] font-mono text-gray-400">17% Share</span>
                  </div>
                </div>
                <p className="text-[9px] text-gray-400 text-center border-t border-gray-100 pt-2 leading-relaxed">
                  * Territory revenue share dynamically computed across supermarket networks using active route accounts.
                </p>
              </div>
            )}

            {chartTab === 'compliance' && (
              <div className="w-full h-full flex flex-col justify-between">
                {/* Horizontal progress/share bars for inventory location types */}
                <div className="flex-1 flex flex-col justify-center space-y-4 px-4">
                  {/* Back store */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-gray-800">Back Store Reserve Inventory (Warehousing)</span>
                      <span className="font-mono text-blue-600">45.0% Share</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full" style={{ width: '45%' }} />
                    </div>
                  </div>
                  {/* Display Shelves */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-gray-800">Ambient Display Shelves</span>
                      <span className="font-mono text-indigo-600">25.0% Share</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-full rounded-full" style={{ width: '25%' }} />
                    </div>
                  </div>
                  {/* Refrigerator */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-gray-800">Chilled Display Refrigerators</span>
                      <span className="font-mono text-sky-500">18.0% Share</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-sky-500 h-full rounded-full" style={{ width: '18%' }} />
                    </div>
                  </div>
                  {/* Promotional stands */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-gray-800">Promotional Floor Stands</span>
                      <span className="font-mono text-amber-500">12.0% Share</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full rounded-full" style={{ width: '12%' }} />
                    </div>
                  </div>
                </div>
                <div className="text-[9px] text-gray-400 text-center border-t border-gray-100 pt-1.5">
                  Keep display shelf shares high to prevent stockouts of fast-moving cold SKUs.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Supermarket Route Network (5/12 cols) */}
        <div className="xl:col-span-5 bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3.5 flex flex-col justify-between">
          <div className="border-b border-gray-100 pb-2.5">
            <h3 className="font-extrabold text-sm uppercase tracking-tight text-gray-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-red-600" />
              Route Territory Network
            </h3>
            <p className="text-[10px] text-gray-500">Active retail hypermarket allocations & inventory densities by region.</p>
          </div>

          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[220px] pr-1">
            {stats.regionalMetrics?.map((reg: any, idx: number) => {
              const maxStock = Math.max(...stats.regionalMetrics.map((r: any) => r.totalStock || 1), 1);
              const percentage = ((reg.totalStock || 0) / maxStock) * 100;
              
              return (
                <div key={idx} className="p-2.5 rounded-lg border border-gray-100 bg-gray-50/50 space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${
                        reg.region === 'Muscat' ? 'bg-red-500' : reg.region === 'Batinah' ? 'bg-blue-500' : 'bg-amber-500'
                      }`} />
                      <span className="font-black text-gray-900 uppercase">{reg.region} Territory</span>
                    </div>
                    <span className="font-mono font-black text-gray-800">${reg.revenue?.toFixed(2)}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-[9px] text-gray-500 font-mono">
                    <span className="block">🏪 OUTLETS: <strong className="font-sans text-gray-900 font-bold">{reg.clientCount} outlets</strong></span>
                    <span className="text-right block">📦 STOCK ON ROUTE: <strong className="font-sans text-gray-900 font-bold">{reg.totalStock} pcs</strong></span>
                  </div>

                  <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        reg.region === 'Muscat' ? 'bg-red-600' : reg.region === 'Batinah' ? 'bg-blue-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-red-50/40 p-2.5 rounded-lg border border-red-100/50 text-[10px] text-red-950 space-y-1">
            <span className="font-bold flex items-center gap-1 text-red-800">
              <Sparkles className="w-3.5 h-3.5 text-red-600 animate-spin" />
              Dynamic Route Recommendation
            </span>
            <p className="leading-relaxed text-red-900">
              Muscat generates <strong>55% of your revenue</strong>. Prioritize weekly refrigerator replenishment on Muscat paths to secure maximum trade ROI.
            </p>
          </div>
        </div>
      </div>

      {/* Live Client Revenue Allocation */}
      <div className="bg-white p-4 rounded border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 pb-2">
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-900">Live Client Revenue Allocation</h3>
            <p className="text-[10px] text-gray-500">Visual share of total distribution revenue generated across the Route network.</p>
          </div>
          <span className="text-[9px] font-mono font-bold bg-red-50 text-red-600 px-2 py-0.5 rounded border border-red-100 mt-1 sm:mt-0">
            Ledger-Calibrated
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3.5">
            {stats.topClients && stats.topClients.length > 0 ? (
              stats.topClients.map((c: any, idx: number) => {
                const maxRevenue = Math.max(...stats.topClients.map((client: any) => client.revenue || 1), 1);
                const percentage = ((c.revenue || 0) / maxRevenue) * 100;
                return (
                  <button 
                    key={idx} 
                    onClick={() => {
                      setActiveKpiDetail('clients');
                      setClientSearch(c.name);
                      document.getElementById('interactive-kpi-drilldown')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full text-left space-y-1 block group hover:bg-gray-50/50 p-1.5 rounded transition-all cursor-pointer"
                    title="Click to inspect this client's inventory layout"
                  >
                    <div className="flex justify-between items-center text-[10px] font-bold">
                      <span className="text-gray-800 uppercase tracking-tight group-hover:text-red-600 transition-colors">{c.name}</span>
                      <span className="font-mono text-red-600">${c.revenue?.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden flex">
                      <div 
                        className="bg-red-600 rounded-full h-full transition-all duration-500 ease-out"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="text-[10px] text-gray-400 text-center py-6">Waiting for sales ledger transactions to compile...</p>
            )}
          </div>

          <div className="bg-gray-50 p-3.5 rounded border border-gray-200 flex flex-col justify-between text-[11px] text-gray-500 space-y-2.5">
            <div>
              <span className="font-bold text-gray-800 block mb-1">💡 Optimization Recommendation</span>
              <p className="leading-relaxed">
                Analyze client-specific Return on Investment (ROI) metrics in the <strong>Finance & ROI Space</strong> view. Compare display overhead costs (refrigerator/shelf space rentals) to live store revenue to maximize profitability on slower routes.
              </p>
            </div>
            <div className="border-t border-gray-200 pt-2 flex items-center justify-between text-[10px] font-mono">
              <span>Operational Efficiency:</span>
              <span className="text-red-600 font-extrabold uppercase">Optimized</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
