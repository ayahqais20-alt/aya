import React, { useState, useEffect } from 'react';
import { api, showToast } from '../lib/api.ts';
import { SKU, Client, Delivery } from '../types.ts';
import { Plus, Trash, Check, FileText, Calendar, Truck, User, Search, Play } from 'lucide-react';
import { useLanguage } from '../lib/LanguageContext.tsx';

interface DeliveriesProps {
  refreshTrigger: number;
  onDataChanged: () => void;
  userRole: string;
}

export default function Deliveries({ refreshTrigger, onDataChanged, userRole }: DeliveriesProps) {
  const { lang, t, isRtl } = useLanguage();
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [skusList, setSkusList] = useState<SKU[]>([]);
  const [deliveriesList, setDeliveriesList] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);

  // New Invoice form
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${Math.floor(100000 + Math.random() * 900000)}`);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [driverName, setDriverName] = useState('Kamal Al Harthy');
  const [vehicleNumber, setVehicleNumber] = useState('OM 7712-B');

  // Items currently being added
  const [invoiceItems, setInvoiceItems] = useState<Array<{ skuId: string; quantity: string; batchNumber: string; expiryDate: string }>>([]);

  // Barcode search simulator
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [scanMessage, setScanMessage] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, s, d] = await Promise.all([
        api.fetchClients(),
        api.fetchSKUs(),
        api.fetchDeliveries(),
      ]);
      setClientsList(c);
      setSkusList(s);
      setDeliveriesList(d);
      
      if (c.length > 0) {
        setSelectedClientId(c[0].id.toString());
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

  const handleAddRow = () => {
    if (skusList.length === 0) return;
    setInvoiceItems([...invoiceItems, {
      skuId: skusList[0].id.toString(),
      quantity: '100',
      batchNumber: skusList[0].batchNumber || 'B-NEW-01',
      expiryDate: skusList[0].expiryDate || '2026-12-31'
    }]);
  };

  const handleRemoveRow = (index: number) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: string) => {
    setInvoiceItems(invoiceItems.map((item, i) => {
      if (i === index) {
        const updated = { ...item, [field]: value };
        if (field === 'skuId') {
          const selectedSku = skusList.find(s => s.id.toString() === value);
          if (selectedSku) {
            updated.batchNumber = selectedSku.batchNumber || '';
            updated.expiryDate = selectedSku.expiryDate || '';
          }
        }
        return updated;
      }
      return item;
    }));
  };

  const handleBarcodeScan = (e: React.FormEvent) => {
    e.preventDefault();
    const found = skusList.find(s => s.barcode === barcodeQuery || s.skuCode === barcodeQuery);
    if (found) {
      // Check if already in rows, otherwise add
      const existingIdx = invoiceItems.findIndex(i => i.skuId === found.id.toString());
      if (existingIdx > -1) {
        const updated = [...invoiceItems];
        updated[existingIdx].quantity = (parseInt(updated[existingIdx].quantity) + 50).toString();
        setInvoiceItems(updated);
      } else {
        setInvoiceItems([...invoiceItems, {
          skuId: found.id.toString(),
          quantity: '50',
          batchNumber: found.batchNumber || 'B-SCAN-01',
          expiryDate: found.expiryDate || '2026-12-31'
        }]);
      }
      setScanMessage(`Success: Scanned and added ${found.name}!`);
      setBarcodeQuery('');
      setTimeout(() => setScanMessage(''), 3000);
    } else {
      setScanMessage('Error: SKU Barcode/Code not found.');
      setTimeout(() => setScanMessage(''), 3000);
    }
  };

  const handleSubmitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (invoiceItems.length === 0) {
      showToast('Please add at least one product SKU to the delivery invoice.', 'warning');
      return;
    }

    try {
      await api.createDelivery({
        invoiceNumber,
        invoiceDate,
        clientId: parseInt(selectedClientId),
        driverName,
        vehicleNumber,
        items: invoiceItems,
      });

      // Reset Form
      setInvoiceNumber(`INV-${Math.floor(100000 + Math.random() * 900000)}`);
      setInvoiceItems([]);
      loadData();
      onDataChanged();
      showToast('Delivery invoice confirmed! Products successfully added to client Back Store inventory.', 'success');
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error confirming delivery invoice.', 'error');
    }
  };

  const canDeliver = userRole === 'admin' || userRole === 'warehouse';

  return (
    <div className="space-y-8" id="deliveries_view" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{t('deliveriesTitle')}</h1>
        <p className="text-xs text-gray-500 mt-1">
          {t('deliveriesSubtitle')}
        </p>
      </div>

      {canDeliver ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Creator */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs lg:col-span-2 space-y-6">
            <h3 className="font-extrabold text-gray-900 text-sm tracking-tight border-b border-gray-100 pb-3">
              {t('recordNewInvoice')}
            </h3>

            <form onSubmit={handleSubmitInvoice} className="space-y-6 text-xs">
              {/* Header Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-gray-400" /> Invoice Number
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" /> Invoice Date
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Client Market</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-semibold text-gray-800"
                  >
                    {clientsList.map(c => (
                      <option key={c.id} value={c.id}>{c.shopName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-gray-400" /> Delivery Driver
                  </label>
                  <input
                    type="text"
                    required
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-gray-400" /> Vehicle Plate Number
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:border-red-500 font-mono"
                  />
                </div>
              </div>

              {/* Barcode Scanner Simulator */}
              <div className="bg-red-50/50 p-4 rounded-xl border border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="font-bold text-red-900 block flex items-center gap-1">
                    📟 Barcode Scanner Simulator
                  </span>
                  <span className="text-gray-500 text-[10px] block">
                    Type a SKU Code (e.g., <code className="bg-red-100 px-1 rounded text-red-700 font-mono">SKU-MILK-101</code>) or barcode.
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Scan barcode..."
                    value={barcodeQuery}
                    onChange={(e) => setBarcodeQuery(e.target.value)}
                    className="p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono text-xs w-44"
                  />
                  <button
                    type="button"
                    onClick={handleBarcodeScan}
                    className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold flex items-center gap-1"
                  >
                    Scan
                  </button>
                </div>
              </div>
              {scanMessage && (
                <div className={`p-2.5 rounded-lg text-center font-semibold ${
                  scanMessage.startsWith('Success') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {scanMessage}
                </div>
              )}

              {/* Items Block */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                  <span className="font-extrabold text-gray-900 text-xs uppercase tracking-wide">Invoice Items Line</span>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="text-[11px] text-red-600 hover:underline font-bold flex items-center gap-0.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add SKU Row
                  </button>
                </div>

                {invoiceItems.length === 0 ? (
                  <div className="text-center py-6 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 font-medium">
                    No item rows added yet. Use the scan simulator above or add rows manually.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {invoiceItems.map((item, idx) => (
                      <div key={idx} className="flex flex-wrap md:flex-nowrap gap-3 items-end bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="w-full md:w-1/3">
                          <label className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider mb-0.5">Product SKU</label>
                          <select
                            value={item.skuId}
                            onChange={(e) => handleItemChange(idx, 'skuId', e.target.value)}
                            className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-medium"
                          >
                            {skusList.map(s => (
                              <option key={s.id} value={s.id}>{s.skuCode} - {s.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="w-24">
                          <label className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider mb-0.5">Qty (Units)</label>
                          <input
                            type="number"
                            required
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono text-center font-bold"
                          />
                        </div>
                        <div className="w-32">
                          <label className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider mb-0.5">Batch No.</label>
                          <input
                            type="text"
                            required
                            value={item.batchNumber}
                            onChange={(e) => handleItemChange(idx, 'batchNumber', e.target.value)}
                            className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono"
                          />
                        </div>
                        <div className="w-36">
                          <label className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider mb-0.5">Expiry Date</label>
                          <input
                            type="date"
                            required
                            value={item.expiryDate}
                            onChange={(e) => handleItemChange(idx, 'expiryDate', e.target.value)}
                            className="w-full p-2 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="p-2 bg-white text-gray-400 hover:text-red-600 border border-gray-200 hover:border-red-200 rounded-lg transition-colors"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Row */}
              <div className="flex justify-end pt-4 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={invoiceItems.length === 0}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-sm transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Check className="w-4.5 h-4.5" /> Confirm Delivery Invoice
                </button>
              </div>
            </form>
          </div>

          {/* Business Logic Rule Explainer Card */}
          <div className="bg-red-900 text-red-100 p-6 rounded-2xl flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-xl font-extrabold block">Al Nadir Delivery Flow Rule</span>
              <p className="text-xs leading-relaxed text-red-200">
                When you post a delivery invoice, the products are loaded directly into the client's <span className="text-white font-bold">Back Store (Store)</span> inventory.
              </p>
              <p className="text-xs leading-relaxed text-red-200">
                The product display areas — such as shelves, refrigerators, and stands — <span className="text-white font-bold">remain completely unchanged</span> until the field merchandiser performs a replenishment transfer.
              </p>
            </div>
            <div className="border-t border-red-800 pt-4 bg-red-950/40 p-4 rounded-xl">
              <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold block mb-1 text-red-300">SYSTEM IMPACT</span>
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span>Store Quantity:</span>
                  <span className="text-green-400 font-bold">▲ Increased</span>
                </div>
                <div className="flex justify-between">
                  <span>Shelves/Fridges:</span>
                  <span className="text-gray-400 font-bold">● No Change</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 text-amber-800 p-4 rounded-xl border border-amber-100 text-xs flex items-center gap-2 font-mono">
          Note: Your current simulated role cannot issue delivery invoices. Please toggle to "Warehouse Manager" or "System Administrator" in the navigation mode switcher above.
        </div>
      )}

      {/* Invoice Logs */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">Delivery Logs</h3>
        {loading ? (
          <div className="text-center text-xs py-4 text-gray-500 font-mono animate-pulse">Loading delivery archives...</div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                  <th className="p-4">Invoice No</th>
                  <th className="p-4">Delivery Date</th>
                  <th className="p-4">Client Market</th>
                  <th className="p-4">Crew Details</th>
                  <th className="p-4">Products Delivered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-600">
                {deliveriesList.map(d => {
                  const client = clientsList.find(c => c.id === d.clientId);
                  return (
                    <tr key={d.id} className="hover:bg-gray-50/50">
                      <td className="p-4 font-bold font-mono text-gray-900">{d.invoiceNumber}</td>
                      <td className="p-4 font-mono">{d.invoiceDate}</td>
                      <td className="p-4 font-semibold text-gray-800">{client?.shopName || `Client ${d.clientId}`}</td>
                      <td className="p-4">
                        <span className="block">{d.driverName}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{d.vehicleNumber}</span>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {d.items?.map((item, idx) => {
                            const sku = skusList.find(s => s.id === item.skuId);
                            return (
                              <div key={idx} className="flex justify-between gap-4 font-mono text-[10px] text-gray-600 bg-gray-50 p-1.5 rounded border border-gray-100">
                                <span>{sku?.name || `SKU ${item.skuId}`}</span>
                                <span className="font-extrabold text-red-600">{item.quantity} units</span>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
