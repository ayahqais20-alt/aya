import React, { useState, useEffect } from 'react';
import { api, showToast } from '../lib/api.ts';
import { SKU, Client, InventoryItem, ReplenishmentLog } from '../types.ts';
import { ShieldCheck, Truck, ShoppingCart, RefreshCw, Camera, AlertTriangle, FileText, Check, ArrowRight, Clipboard } from 'lucide-react';
import { useLanguage } from '../lib/LanguageContext.tsx';

interface MerchandiserPanelProps {
  refreshTrigger: number;
  onDataChanged: () => void;
  userRole: string;
}

export default function MerchandiserPanel({ refreshTrigger, onDataChanged, userRole }: MerchandiserPanelProps) {
  const { lang, t, isRtl } = useLanguage();
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [skusList, setSkusList] = useState<SKU[]>([]);
  const [replenishmentLogsList, setReplenishmentLogsList] = useState<ReplenishmentLog[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [inventoriesList, setInventoriesList] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Transfer state
  const [transferSkuId, setTransferSkuId] = useState('');
  const [transferQty, setTransferQty] = useState('10');
  const [transferSource, setTransferSource] = useState('store');
  const [transferDest, setTransferDest] = useState('shelf_1');

  // Weekly Count state
  const [countDate, setCountDate] = useState(new Date().toISOString().split('T')[0]);
  const [comments, setComments] = useState('');
  const [photoUrl, setPhotoUrl] = useState('https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&auto=format&fit=crop&q=60'); // mock image
  const [countItems, setCountItems] = useState<Record<string, number>>({}); // key: "skuId_locationType", value: physical count

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, s, logs] = await Promise.all([
        api.fetchClients(),
        api.fetchSKUs(),
        api.fetchReplenishmentLogs()
      ]);
      setClientsList(c);
      setSkusList(s);
      setReplenishmentLogsList(logs);

      if (c.length > 0 && !selectedClient) {
        handleClientSelect(c[0]);
      } else if (selectedClient) {
        // Refresh active client's stock
        const activeIdx = c.find(item => item.id === selectedClient.id);
        if (activeIdx) handleClientSelect(activeIdx);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClientSelect = async (client: Client) => {
    setSelectedClient(client);
    try {
      const invs = await api.fetchClientInventory(client.id);
      setInventoriesList(invs);
      
      // Seed count items with current physical display inventory as placeholder default
      const initialCounts: Record<string, number> = {};
      invs.forEach(inv => {
        if (inv.locationType !== 'store') {
          initialCounts[`${inv.skuId}_${inv.locationType}`] = inv.quantity;
        }
      });
      setCountItems(initialCounts);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    try {
      await api.replenish({
        clientId: selectedClient.id,
        skuId: parseInt(transferSkuId),
        quantity: parseInt(transferQty),
        sourceLocation: transferSource,
        destLocation: transferDest
      });
      showToast('Replenishment transfer completed successfully!', 'success');
      handleClientSelect(selectedClient);
      onDataChanged();
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error processing transfer', 'error');
    }
  };

  const handleCountItemChange = (skuId: number, locationType: string, val: string) => {
    const numVal = parseInt(val);
    setCountItems(prev => ({
      ...prev,
      [`${skuId}_${locationType}`]: isNaN(numVal) ? 0 : numVal
    }));
  };

  const handleSubmitCount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    // Build count payload
    const itemsPayload = Object.entries(countItems).map(([key, value]) => {
      const [skuId, locationType] = key.split('_');
      return {
        skuId: parseInt(skuId),
        locationType,
        physicalQty: value as number
      };
    });

    try {
      const response = await api.submitWeeklyInventory({
        clientId: selectedClient.id,
        countDate,
        comments,
        photoUrl,
        items: itemsPayload
      });

      let alertMsg = 'Weekly count submitted successfully!\nSales registered, and shelves auto-refilled!';
      if (response.warnings && response.warnings.length > 0) {
        alertMsg += '\n\nNotices:\n' + response.warnings.join('\n');
      }

      showToast(alertMsg, 'success');
      setComments('');
      handleClientSelect(selectedClient);
      onDataChanged();
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error submitting count', 'error');
    }
  };

  const getExpectedQty = (skuId: number, locationType: string) => {
    const found = inventoriesList.find(i => i.skuId === skuId && i.locationType === locationType);
    return found ? found.quantity : 0;
  };

  const getStoreQty = (skuId: number) => {
    const found = inventoriesList.find(i => i.skuId === skuId && i.locationType === 'store');
    return found ? found.quantity : 0;
  };

  const merchandiserAssigned = userRole === 'admin' || userRole === 'merchandiser';

  return (
    <div className="space-y-8 animate-fade-in" id="merchandiser_view" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{t('merchandiserTitle')}</h1>
        <p className="text-xs text-gray-500 mt-1">
          {t('merchandiserSubtitle')}
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Assigned Clients list */}
        <div className="lg:col-span-1 space-y-4">
          <span className="font-extrabold text-xs text-gray-400 uppercase tracking-wider block">{lang === 'ar' ? 'مسار المتاجر المعينة' : 'Assigned Stores Route'}</span>
          <div className="bg-white rounded-2xl border border-gray-100 p-2.5 shadow-xs space-y-1.5">
            {clientsList.map(c => (
              <button
                key={c.id}
                onClick={() => handleClientSelect(c)}
                className={`w-full text-left rtl:text-right p-3.5 rounded-xl transition-all border flex flex-col ${
                  selectedClient?.id === c.id
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : 'bg-white border-transparent text-gray-700 hover:bg-gray-50'
                }`}
                id={`client_btn_${c.id}`}
              >
                <span className="text-xs font-bold leading-tight block">{c.shopName}</span>
                <span className="text-[10px] text-gray-500 font-mono mt-0.5">{c.address}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Store Work Space */}
        {selectedClient && (
          <div className="lg:col-span-3 space-y-8">
            {/* Header info */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <span className="text-[10px] text-red-600 font-mono font-bold uppercase tracking-wider block">{lang === 'ar' ? 'منفذ البيع النشط للتدقيق' : 'Active Audit Market'}</span>
                <h2 className="text-xl font-extrabold text-gray-900">{selectedClient.shopName}</h2>
                <span className="text-xs text-gray-500 font-medium">{lang === 'ar' ? `المالك: ${selectedClient.ownerName} | مندوب المسار: ${selectedClient.salesRep}` : `Owner: ${selectedClient.ownerName} | Route Rep: ${selectedClient.salesRep}`}</span>
              </div>
              <div className="bg-green-50 text-green-700 px-3 py-1.5 rounded-lg border border-green-100 text-[11px] font-mono font-bold flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-green-600" /> {lang === 'ar' ? 'تم جرد المخزون بالكامل' : 'Stock Audits Complete'}
              </div>
            </div>

            {/* Current Stock Inventory Matrix (The Display Areas) */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
              <h3 className="font-bold text-gray-900 text-sm tracking-tight border-b border-gray-50 pb-2">
                {lang === 'ar' ? 'مصفوفة مخزون المتجر النشط' : 'Active Store Inventory Matrix'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {/* Back Store Card */}
                <div className="bg-red-950 text-red-100 p-4 rounded-xl shadow-xs border border-red-900">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider block text-red-300">Back Store Stock</span>
                  <div className="mt-2 space-y-1.5 text-xs font-mono">
                    {skusList.map(sku => {
                      const qty = getStoreQty(sku.id);
                      return (
                        <div key={sku.id} className="flex justify-between border-b border-red-900/40 pb-1">
                          <span>{sku.skuCode}</span>
                          <span className="font-bold text-white">{qty} Units</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Shelf Cards */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs">
                  <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider font-bold block mb-2">Display Shelves</span>
                  <div className="space-y-2 font-mono text-[11px]">
                    {skusList.filter(s => s.type === 'Shelf').map(sku => (
                      <div key={sku.id} className="space-y-0.5 border-b border-gray-100 pb-1.5">
                        <span className="font-semibold text-gray-800 block">{sku.name}</span>
                        <div className="flex justify-between text-gray-500">
                          <span>Shelf 1: {getExpectedQty(sku.id, 'shelf_1')}</span>
                          <span>Shelf 2: {getExpectedQty(sku.id, 'shelf_2')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Refrigerator Card */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs">
                  <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider font-bold block mb-2">Refrigerators</span>
                  <div className="space-y-2 font-mono text-[11px]">
                    {skusList.filter(s => s.type === 'Refrigerator').map(sku => (
                      <div key={sku.id} className="space-y-0.5 border-b border-gray-100 pb-1.5">
                        <span className="font-semibold text-gray-800 block">{sku.name}</span>
                        <div className="flex justify-between text-gray-500">
                          <span>Fridge 1: {getExpectedQty(sku.id, 'refrigerator_1')}</span>
                          <span>Fridge 2: {getExpectedQty(sku.id, 'refrigerator_2')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stand Card */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs">
                  <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider font-bold block mb-2">Promo Stands</span>
                  <div className="space-y-2 font-mono text-[11px]">
                    {skusList.filter(s => s.type === 'Stand').map(sku => (
                      <div key={sku.id} className="space-y-0.5 border-b border-gray-100 pb-1.5">
                        <span className="font-semibold text-gray-800 block">{sku.name}</span>
                        <div className="flex justify-between text-gray-500">
                          <span>Stand 1: {getExpectedQty(sku.id, 'stand_1')}</span>
                          <span>Stand 2: {getExpectedQty(sku.id, 'stand_2')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Replenishment Workflow (Transfers from Store to Displays) */}
            {merchandiserAssigned && (
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
                <h3 className="font-bold text-gray-900 text-sm tracking-tight border-b border-gray-50 pb-2">
                  Replenishment workflow (Transfer back store stock to shelves)
                </h3>
                <form onSubmit={handleTransfer} className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs items-end">
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-gray-700 mb-1">Select Product</label>
                    <select
                      value={transferSkuId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTransferSkuId(val);
                        // Auto-set matching display locations
                        const matchedSku = skusList.find(s => s.id.toString() === val);
                        if (matchedSku) {
                          setTransferDest(
                            matchedSku.type === 'Refrigerator' ? 'refrigerator_1'
                            : matchedSku.type === 'Shelf' ? 'shelf_1'
                            : 'stand_1'
                          );
                        }
                      }}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-medium"
                      required
                    >
                      <option value="">-- Choose Product --</option>
                      {skusList.map(s => (
                        <option key={s.id} value={s.id}>{s.name} (Back Store: {getStoreQty(s.id)})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Source</label>
                    <input type="text" disabled value="Back Store" className="w-full p-2.5 bg-gray-100 border border-gray-200 rounded-lg text-gray-500" />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Destination Shelf</label>
                    <select
                      value={transferDest}
                      onChange={(e) => setTransferDest(e.target.value)}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500"
                    >
                      <option value="shelf_1">Shelf 1</option>
                      <option value="shelf_2">Shelf 2</option>
                      <option value="refrigerator_1">Refrigerator 1</option>
                      <option value="refrigerator_2">Refrigerator 2</option>
                      <option value="stand_1">Stand 1</option>
                      <option value="stand_2">Stand 2</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Transfer Quantity</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        required
                        value={transferQty}
                        onChange={(e) => setTransferQty(e.target.value)}
                        className="w-16 p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-mono text-center font-bold"
                      />
                      <button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold p-2.5 rounded-lg text-xs flex items-center justify-center gap-1">
                        Transfer <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* Weekly Count Form (Step-by-step audit count) */}
            {merchandiserAssigned && (
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-6">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-extrabold text-gray-900 text-sm tracking-tight flex items-center gap-1.5">
                    <Clipboard className="w-4 h-4 text-red-600" /> Perform Weekly Physical Stock Count Audit
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Enter actual physical counts below. The system automatically computes weekly sales deltas and triggers display refills.
                  </p>
                </div>

                <form onSubmit={handleSubmitCount} className="space-y-6 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Weekly Audit Date</label>
                      <input type="date" required value={countDate} onChange={(e) => setCountDate(e.target.value)} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Audit proof photo (Mock Upload URL)</label>
                      <div className="flex items-center space-x-2">
                        <input type="text" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} className="flex-1 p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-mono text-[10px]" />
                        <div className="p-2.5 bg-gray-100 rounded-lg border border-gray-200 hover:text-red-600 cursor-pointer"><Camera className="w-4 h-4" /></div>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Items Counter */}
                  <div className="space-y-3">
                    <span className="font-extrabold text-[11px] text-gray-400 uppercase tracking-wider block">Weekly Stock Counters</span>
                    <div className="space-y-2">
                      {skusList.map(sku => {
                        // Display matching locations
                        const locations = sku.type === 'Refrigerator' ? ['refrigerator_1', 'refrigerator_2']
                                        : sku.type === 'Shelf' ? ['shelf_1', 'shelf_2']
                                        : ['stand_1', 'stand_2'];

                        return (
                          <div key={sku.id} className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 space-y-3">
                            <span className="font-bold text-gray-900 text-xs block">{sku.name} ({sku.type})</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {locations.map(loc => {
                                const expected = getExpectedQty(sku.id, loc);
                                const entered = countItems[`${sku.id}_${loc}`] !== undefined ? countItems[`${sku.id}_${loc}`] : expected;
                                const calculatedSale = expected - entered;

                                return (
                                  <div key={loc} className="bg-white p-3.5 rounded-lg border border-gray-200 flex items-center justify-between gap-4">
                                    <div>
                                      <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block font-bold">
                                        {loc.replace('_', ' ')}
                                      </span>
                                      <span className="text-gray-500 text-[10px] font-mono block">Previous Week: <strong className="text-gray-900">{expected}</strong></span>
                                      {calculatedSale > 0 && (
                                        <span className="text-[10px] text-green-600 font-bold font-mono block">
                                          Calculated Sold: +{calculatedSale} units
                                        </span>
                                      )}
                                      {calculatedSale === 0 && (
                                        <span className="text-[10px] text-gray-400 block font-mono">No Sale</span>
                                      )}
                                      {calculatedSale < 0 && (
                                        <span className="text-[10px] text-amber-600 font-bold font-mono flex items-center gap-0.5">
                                          <AlertTriangle className="w-3 h-3 text-amber-500" /> Negative sale Warning!
                                        </span>
                                      )}
                                    </div>
                                    <div className="w-20">
                                      <label className="text-[9px] text-gray-400 font-mono uppercase font-semibold block mb-0.5">Physical Count</label>
                                      <input
                                        type="number"
                                        min="0"
                                        required
                                        value={entered}
                                        onChange={(e) => handleCountItemChange(sku.id, loc, e.target.value)}
                                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 text-center font-bold font-mono"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Audit Comments / Shelf Observations</label>
                    <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={2} placeholder="Type shelf status observations (e.g. competitors display clean, missing refrigerator light, etc.)" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500" />
                  </div>

                  <div className="flex justify-end pt-3 border-t border-gray-100">
                    <button type="submit" className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-sm flex items-center gap-1 transition-all">
                      <Check className="w-4.5 h-4.5" /> Submit Audit Count & Refill Displays
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Replenishment/Transfer Logs List */}
            <div className="space-y-4">
              <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">Recent Route Transfers Log</h3>
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs">
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {replenishmentLogsList.filter(l => l.clientId === selectedClient.id).map((l, index) => {
                    const sku = skusList.find(s => s.id === l.skuId);
                    return (
                      <div key={index} className="flex justify-between items-center p-2.5 bg-gray-50 rounded-lg text-xs font-mono">
                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-gray-400">{l.timestamp.split('T')[1].slice(0, 5)}</span>
                          <span className="font-bold text-gray-800">{sku?.name || `SKU ${l.skuId}`}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-red-600 font-bold">Transfer {l.quantity} Pcs</span>
                          <span className="text-[9px] text-gray-400 block font-semibold uppercase">{l.sourceLocation} → {l.destLocation}</span>
                        </div>
                      </div>
                    );
                  })}
                  {replenishmentLogsList.filter(l => l.clientId === selectedClient.id).length === 0 && (
                    <p className="text-center text-xs text-gray-400 font-medium py-4">No replenishment transfers recorded for this client yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
