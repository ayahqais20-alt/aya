import React, { useState, useEffect } from 'react';
import { api, exportToCSV } from '../lib/api.ts';
import { Client, SKU, InventoryItem, WeeklyInventory, Delivery } from '../types.ts';
import { useLanguage } from '../lib/LanguageContext.tsx';
import { Download, Search, FileSpreadsheet, Calendar, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';

interface ReportsProps {
  refreshTrigger: number;
}

export default function Reports({ refreshTrigger }: ReportsProps) {
  const { lang, t, isRtl } = useLanguage();
  const [activeReport, setActiveReport] = useState<'delivery' | 'inventory' | 'sales' | 'expiry'>('inventory');
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [skusList, setSkusList] = useState<SKU[]>([]);
  const [deliveriesList, setDeliveriesList] = useState<Delivery[]>([]);
  const [inventoriesList, setInventoriesList] = useState<InventoryItem[]>([]);
  const [weeklyCountsList, setWeeklyCountsList] = useState<WeeklyInventory[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterClientId, setFilterClientId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, s, d, inv, counts] = await Promise.all([
        api.fetchClients(),
        api.fetchSKUs(),
        api.fetchDeliveries(),
        api.fetchInventories(),
        api.fetchWeeklyInventories(),
      ]);
      setClientsList(c);
      setSkusList(s);
      setDeliveriesList(d);
      setInventoriesList(inv);
      setWeeklyCountsList(counts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleExportCSV = () => {
    let exportData: any[] = [];
    let filename = `Al_Nadir_${activeReport}_Report`;

    if (activeReport === 'inventory') {
      exportData = getFilteredInventory().map(item => ({
        'Client Market': item.shopName,
        'SKU Code': item.skuCode,
        'Product Name': item.skuName,
        'Display Location': item.locationType.replace('_', ' ').toUpperCase(),
        'Stock Quantity': item.quantity,
        'Batch Number': item.batchNumber || 'N/A',
        'Expiry Date': item.expiryDate || 'N/A',
      }));
    } else if (activeReport === 'delivery') {
      exportData = getFilteredDeliveries().map(d => ({
        'Invoice Number': d.invoiceNumber,
        'Date': d.invoiceDate,
        'Client Market': d.shopName,
        'Driver Name': d.driverName,
        'Vehicle Plate': d.vehicleNumber,
        'Products List': d.itemsSummary,
      }));
    } else if (activeReport === 'sales') {
      exportData = getFilteredSales().map(s => ({
        'Audit Date': s.countDate,
        'Client Market': s.shopName,
        'Merchandiser': s.merchandiserId,
        'Product Name': s.skuName,
        'Location': s.locationType.replace('_', ' ').toUpperCase(),
        'Sold Quantity': s.soldQty,
        'Refilled Quantity': s.refilledQty,
      }));
    } else if (activeReport === 'expiry') {
      exportData = getFilteredExpiry().map(item => ({
        'SKU Code': item.skuCode,
        'Product Name': item.skuName,
        'Client Market': item.shopName,
        'Display Location': item.locationType.replace('_', ' ').toUpperCase(),
        'Batch Number': item.batchNumber || 'N/A',
        'Expiry Date': item.expiryDate || 'N/A',
        'Status Alert': item.status,
      }));
    }

    exportToCSV(exportData, filename);
  };

  // Helper filters
  const getFilteredInventory = () => {
    const list = inventoriesList.map(inv => {
      const client = clientsList.find(c => c.id === inv.clientId);
      const sku = skusList.find(s => s.id === inv.skuId);
      return {
        ...inv,
        shopName: client?.shopName || 'Unknown',
        skuCode: sku?.skuCode || 'Unknown',
        skuName: sku?.name || 'Unknown',
      };
    });

    return list.filter(item => {
      const matchClient = !filterClientId || item.clientId.toString() === filterClientId;
      const matchSearch = !searchQuery || item.skuName.toLowerCase().includes(searchQuery.toLowerCase()) || item.skuCode.toLowerCase().includes(searchQuery.toLowerCase());
      return matchClient && matchSearch;
    });
  };

  const getFilteredDeliveries = () => {
    const list = deliveriesList.map(d => {
      const client = clientsList.find(c => c.id === d.clientId);
      const itemsSummary = d.items?.map(item => {
        const sku = skusList.find(s => s.id === item.skuId);
        return `${sku?.name || `SKU ${item.skuId}`} (${item.quantity})`;
      }).join(', ') || '';

      return {
        ...d,
        shopName: client?.shopName || 'Unknown',
        itemsSummary,
      };
    });

    return list.filter(item => {
      const matchClient = !filterClientId || item.clientId.toString() === filterClientId;
      const matchSearch = !searchQuery || item.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) || item.driverName?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchClient && matchSearch;
    });
  };

  const getFilteredSales = () => {
    // Collect all items from all weekly audits
    const salesLines: any[] = [];
    weeklyCountsList.forEach(count => {
      const client = clientsList.find(c => c.id === count.clientId);
      count.items?.forEach(item => {
        const sku = skusList.find(s => s.id === item.skuId);
        if (item.soldQty > 0) {
          salesLines.push({
            countDate: count.countDate,
            clientId: count.clientId,
            shopName: client?.shopName || 'Unknown',
            merchandiserId: count.merchandiserId,
            skuId: item.skuId,
            skuName: sku?.name || 'Unknown',
            locationType: item.locationType,
            soldQty: item.soldQty,
            refilledQty: item.refilledQty,
          });
        }
      });
    });

    return salesLines.filter(item => {
      const matchClient = !filterClientId || item.clientId.toString() === filterClientId;
      const matchSearch = !searchQuery || item.skuName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchClient && matchSearch;
    });
  };

  const getFilteredExpiry = () => {
    // Only fetch items with expiryDates configured
    const list: any[] = [];
    inventoriesList.forEach(inv => {
      if (inv.expiryDate) {
        const client = clientsList.find(c => c.id === inv.clientId);
        const sku = skusList.find(s => s.id === inv.skuId);
        
        // Calculate days to expiry
        const expiryTime = new Date(inv.expiryDate).getTime();
        const currentTime = new Date('2026-07-19').getTime(); // active simulation date
        const daysTo = Math.round((expiryTime - currentTime) / (1000 * 60 * 60 * 24));
        
        let status = 'Fresh';
        if (daysTo < 0) status = 'Expired';
        else if (daysTo < 45) status = 'Near Expiry (Trigger Markdown)';

        list.push({
          ...inv,
          shopName: client?.shopName || 'Unknown',
          skuCode: sku?.skuCode || 'Unknown',
          skuName: sku?.name || 'Unknown',
          daysTo,
          status,
        });
      }
    });

    return list.filter(item => {
      const matchClient = !filterClientId || item.clientId.toString() === filterClientId;
      const matchSearch = !searchQuery || item.skuName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchClient && matchSearch;
    });
  };

  return (
    <div className="space-y-6 animate-fade-in" id="reports_view" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Tab Select and Export */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-2 gap-4">
        <div className="flex flex-wrap space-x-4 rtl:space-x-reverse">
          <button
            onClick={() => setActiveReport('inventory')}
            className={`pb-3 text-sm font-bold transition-all relative ${
              activeReport === 'inventory' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            id="rep_inventory"
          >
            {lang === 'ar' ? 'المخزون المكاني' : 'Spatial Inventory'}
            {activeReport === 'inventory' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></span>}
          </button>
          <button
            onClick={() => setActiveReport('delivery')}
            className={`pb-3 text-sm font-bold transition-all relative ${
              activeReport === 'delivery' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            id="rep_delivery"
          >
            {lang === 'ar' ? 'سجل فواتير التسليم' : 'Delivery Invoices Log'}
            {activeReport === 'delivery' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></span>}
          </button>
          <button
            onClick={() => setActiveReport('sales')}
            className={`pb-3 text-sm font-bold transition-all relative ${
              activeReport === 'sales' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            id="rep_sales"
          >
            {lang === 'ar' ? 'سجل المبيعات التلقائي' : 'Automatic Sales History'}
            {activeReport === 'sales' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></span>}
          </button>
          <button
            onClick={() => setActiveReport('expiry')}
            className={`pb-3 text-sm font-bold transition-all relative ${
              activeReport === 'expiry' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            id="rep_expiry"
          >
            {lang === 'ar' ? 'مخاطر الصلاحية والأسعار' : 'Expiry & Markdown Risks'}
            {activeReport === 'expiry' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></span>}
          </button>
        </div>

        <button
          onClick={handleExportCSV}
          className="text-xs bg-red-600 text-white font-bold py-2.5 px-4 rounded-lg flex items-center gap-1.5 hover:bg-red-700 shadow-xs transition-colors"
          id="btn_export_csv"
        >
          <Download className="w-4 h-4" /> Export Report to CSV
        </button>
      </div>

      {/* Filters Strip */}
      <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col sm:flex-row gap-4 text-xs items-center">
        <div className="w-full sm:w-1/3">
          <label className="block font-semibold text-gray-700 mb-1">Filter Client Market</label>
          <select
            value={filterClientId}
            onChange={(e) => setFilterClientId(e.target.value)}
            className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-semibold text-gray-800"
          >
            <option value="">-- All Client Markets --</option>
            {clientsList.map(c => (
              <option key={c.id} value={c.id}>{c.shopName}</option>
            ))}
          </select>
        </div>
        <div className="w-full sm:w-2/3">
          <label className="block font-semibold text-gray-700 mb-1">Search Keywords</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Search product name, invoice code, driver details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2.5 pl-9 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-medium"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
          </div>
        </div>
      </div>

      {/* Data Renderings */}
      {loading ? (
        <div className="text-center font-mono text-xs text-gray-500 animate-pulse py-8">Retrieving live reports data...</div>
      ) : activeReport === 'inventory' ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="p-4">Client Market</th>
                <th className="p-4">SKU / Product Name</th>
                <th className="p-4">Spatial Display Area</th>
                <th className="p-4 text-right">In Stock Qty</th>
                <th className="p-4">Batch Number</th>
                <th className="p-4">Expiry Date</th>
                <th className="p-4">Status Warning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-600 font-mono">
              {getFilteredInventory().map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50">
                  <td className="p-4 font-bold text-gray-900 font-sans">{item.shopName}</td>
                  <td className="p-4 font-sans font-semibold text-gray-800">
                    <span className="block font-bold text-[10px] text-gray-400 font-mono">{item.skuCode}</span>
                    {item.skuName}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.locationType === 'store' ? 'bg-red-100 text-red-950 border border-red-200' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {item.locationType.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-right font-extrabold text-gray-900">{item.quantity}</td>
                  <td className="p-4 text-gray-500">{item.batchNumber || 'N/A'}</td>
                  <td className="p-4 text-gray-500">{item.expiryDate || 'N/A'}</td>
                  <td className="p-4">
                    {item.quantity < 15 && item.locationType === 'store' ? (
                      <span className="text-[10px] text-red-600 font-extrabold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">LOW BACK STOCK</span>
                    ) : (
                      <span className="text-[10px] text-green-600 font-extrabold bg-green-50 px-2 py-0.5 rounded-full border border-green-100">SUFFICIENT</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeReport === 'delivery' ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="p-4">Invoice Number</th>
                <th className="p-4">Invoice Date</th>
                <th className="p-4">Target Market</th>
                <th className="p-4">Driver & Vehicle</th>
                <th className="p-4">Delivered Cargo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-600">
              {getFilteredDeliveries().map((d, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50">
                  <td className="p-4 font-bold font-mono text-gray-900">{d.invoiceNumber}</td>
                  <td className="p-4 font-mono">{d.invoiceDate}</td>
                  <td className="p-4 font-semibold text-gray-800">{d.shopName}</td>
                  <td className="p-4 font-sans">
                    <span className="block font-semibold text-gray-800">{d.driverName}</span>
                    <span className="text-[10px] text-gray-400 font-mono">{d.vehicleNumber}</span>
                  </td>
                  <td className="p-4 text-gray-600 font-mono text-[10px] leading-relaxed max-w-xs">{d.itemsSummary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeReport === 'sales' ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="p-4">Audit Date</th>
                <th className="p-4">Client Market</th>
                <th className="p-4">Merchandiser ID</th>
                <th className="p-4">Product SKU</th>
                <th className="p-4">Display Space Location</th>
                <th className="p-4 text-right">Sold Qty</th>
                <th className="p-4 text-right">Auto-Refilled Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-600 font-mono">
              {getFilteredSales().map((s, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50">
                  <td className="p-4">{s.countDate}</td>
                  <td className="p-4 font-sans font-bold text-gray-900">{s.shopName}</td>
                  <td className="p-4">{s.merchandiserId}</td>
                  <td className="p-4 font-sans font-semibold text-gray-800">{s.skuName}</td>
                  <td className="p-4 uppercase text-[10px]">{s.locationType.replace('_', ' ')}</td>
                  <td className="p-4 text-right font-extrabold text-green-700">+{s.soldQty} Units</td>
                  <td className="p-4 text-right font-bold text-red-600">-{s.refilledQty} Pcs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="p-4">SKU / Product Name</th>
                <th className="p-4">Client Market Location</th>
                <th className="p-4">Spatial Display</th>
                <th className="p-4">Batch No.</th>
                <th className="p-4">Expiry Date</th>
                <th className="p-4 text-right">Days To Expiry</th>
                <th className="p-4 text-center">Expiry Hazard warning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-600 font-mono">
              {getFilteredExpiry().map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50">
                  <td className="p-4 font-sans font-bold text-gray-900">
                    <span className="block font-mono text-[10px] text-gray-400">{item.skuCode}</span>
                    {item.skuName}
                  </td>
                  <td className="p-4 font-sans font-semibold text-gray-800">{item.shopName}</td>
                  <td className="p-4 uppercase text-[10px]">{item.locationType.replace('_', ' ')}</td>
                  <td className="p-4">{item.batchNumber}</td>
                  <td className="p-4 text-red-600 font-bold">{item.expiryDate}</td>
                  <td className="p-4 text-right font-extrabold">{item.daysTo} Days</td>
                  <td className="p-4 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      item.daysTo < 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
