import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.ts';
import { SKU, Client } from '../types.ts';
import { Plus, Edit3, Trash, Check, X, ShieldAlert, Barcode, Compass } from 'lucide-react';
import { useLanguage } from '../lib/LanguageContext.tsx';

interface MasterDataProps {
  refreshTrigger: number;
  onDataChanged: () => void;
  userRole: string;
}

export default function MasterData({ refreshTrigger, onDataChanged, userRole }: MasterDataProps) {
  const { lang, t, isRtl } = useLanguage();
  const [activeTab, setActiveTab] = useState<'sku' | 'clients'>('sku');
  const [skusList, setSkusList] = useState<SKU[]>([]);
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  // Forms states
  const [showSKUForm, setShowSKUForm] = useState(false);
  const [skuForm, setSkuForm] = useState<Partial<SKU>>({
    skuCode: '', barcode: '', name: '', category: 'Dairy', type: 'Refrigerator', unit: 'Pcs',
    costPrice: 0, sellingPrice: 0, profitMargin: 0, batchNumber: '', expiryDate: '', status: 'active'
  });

  const [showClientForm, setShowClientForm] = useState(false);
  const [clientForm, setClientForm] = useState<Partial<Client>>({
    clientId: '', shopName: '', ownerName: '', phoneNumber: '', address: '',
    gpsLocation: '', region: 'Muscat', salesRep: '', merchandiserId: 'demo-merchandiser', status: 'active'
  });

  const loadData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'sku') {
        const data = await api.fetchSKUs();
        setSkusList(data);
      } else {
        const data = await api.fetchClients();
        setClientsList(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, refreshTrigger]);

  // Handle SKU form changes and compute margins/selling prices automatically
  const handleSKUFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSkuForm(prev => {
      const updated = { ...prev, [name]: value };
      
      const cost = parseFloat(updated.costPrice as any) || 0;
      const selling = parseFloat(updated.sellingPrice as any) || 0;
      const margin = parseFloat(updated.profitMargin as any) || 0;

      if (name === 'costPrice') {
        // Recalculate selling price from cost and current margin
        updated.sellingPrice = Math.round(cost * (1 + margin / 100) * 100) / 100;
      } else if (name === 'profitMargin') {
        // Recalculate selling price from cost and new margin
        updated.sellingPrice = Math.round(cost * (1 + margin / 100) * 100) / 100;
      } else if (name === 'sellingPrice') {
        // Recalculate margin from cost and new selling price
        if (cost > 0) {
          updated.profitMargin = Math.round(((selling - cost) / cost) * 100 * 100) / 100;
        }
      }
      return updated;
    });
  };

  const handleSaveSKU = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.saveSKU(skuForm);
      setShowSKUForm(false);
      setSkuForm({
        skuCode: '', barcode: '', name: '', category: 'Dairy', type: 'Refrigerator', unit: 'Pcs',
        costPrice: 0, sellingPrice: 0, profitMargin: 0, batchNumber: '', expiryDate: '', status: 'active'
      });
      loadData();
      onDataChanged();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.saveClient(clientForm);
      setShowClientForm(false);
      setClientForm({
        clientId: '', shopName: '', ownerName: '', phoneNumber: '', address: '',
        gpsLocation: '', region: 'Muscat', salesRep: '', merchandiserId: 'demo-merchandiser', status: 'active'
      });
      loadData();
      onDataChanged();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditSKU = (sku: SKU) => {
    setSkuForm(sku);
    setShowSKUForm(true);
  };

  const handleEditClient = (c: Client) => {
    setClientForm(c);
    setShowClientForm(true);
  };

  const canEdit = userRole === 'admin' || userRole === 'sales';

  return (
    <div className="space-y-6" id="master_data_view" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Tab Switcher */}
      <div className="flex justify-between items-center border-b border-gray-200">
        <div className="flex space-x-6 rtl:space-x-reverse">
          <button
            onClick={() => setActiveTab('sku')}
            className={`pb-3 text-sm font-bold tracking-tight transition-all relative ${
              activeTab === 'sku' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            id="tab_sku"
          >
            {t('productCatalog')}
            {activeTab === 'sku' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></span>}
          </button>
          <button
            onClick={() => setActiveTab('clients')}
            className={`pb-3 text-sm font-bold tracking-tight transition-all relative ${
              activeTab === 'clients' ? 'text-red-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            id="tab_clients"
          >
            {t('clientsDirectory')}
            {activeTab === 'clients' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></span>}
          </button>
        </div>

        {canEdit && (
          <button
            onClick={() => activeTab === 'sku' ? setShowSKUForm(true) : setShowClientForm(true)}
            className="mb-2 text-xs bg-red-600 text-white font-bold py-2 px-3 rounded-lg flex items-center gap-1 hover:bg-red-700 shadow-xs transition-colors"
            id="btn_add_master"
          >
            <Plus className="w-4 h-4" /> {activeTab === 'sku' ? t('addNewSku') : t('registerNewClient')}
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="bg-amber-50 text-amber-800 p-3.5 rounded-xl border border-amber-100 text-xs flex items-center gap-2 font-sans">
          <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
          {lang === 'ar' 
            ? 'ملاحظة: يمكن فقط لمسؤولي النظام ومسؤولي المبيعات إضافة أو تعديل المنتجات والعملاء.' 
            : 'Note: Only Administrators and Sales Managers can add or modify SKU and Client configurations.'}
        </div>
      )}

      {/* Forms Modals */}
      {showSKUForm && (
        <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 animate-fade-in" id="sku_form_container">
          <div className="flex justify-between items-center border-b border-gray-200 pb-3">
            <h3 className="font-extrabold text-gray-900 text-base">{skuForm.id ? 'Edit Product SKU' : 'Create Product SKU'}</h3>
            <button onClick={() => setShowSKUForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleSaveSKU} className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">SKU Code</label>
              <input type="text" name="skuCode" required value={skuForm.skuCode} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Barcode</label>
              <input type="text" name="barcode" required value={skuForm.barcode} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Product Name</label>
              <input type="text" name="name" required value={skuForm.name} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Product Category</label>
              <select name="category" value={skuForm.category} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500">
                <option value="Dairy">Dairy</option>
                <option value="Beverages">Beverages</option>
                <option value="Grains">Grains</option>
                <option value="Cooking Oil">Cooking Oil</option>
                <option value="Snacks">Snacks</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Product Type (Display)</label>
              <select name="type" value={skuForm.type} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500">
                <option value="Refrigerator">Refrigerator</option>
                <option value="Shelf">Shelf</option>
                <option value="Stand">Stand</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Unit</label>
              <input type="text" name="unit" required placeholder="Pcs, Bag, Box" value={skuForm.unit} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Cost Price ($)</label>
              <input type="number" step="0.01" name="costPrice" required value={skuForm.costPrice} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Selling Price ($)</label>
              <input type="number" step="0.01" name="sellingPrice" required value={skuForm.sellingPrice} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Profit Margin (%)</label>
              <input type="number" step="0.01" name="profitMargin" required value={skuForm.profitMargin} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Batch Number</label>
              <input type="text" name="batchNumber" value={skuForm.batchNumber || ''} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Expiry Date</label>
              <input type="date" name="expiryDate" value={skuForm.expiryDate || ''} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Status</label>
              <select name="status" value={skuForm.status} onChange={handleSKUFormChange} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="md:col-span-3 flex justify-end space-x-2 pt-3 border-t border-gray-100">
              <button type="button" onClick={() => setShowSKUForm(false)} className="px-4 py-2 bg-white border border-gray-200 rounded-lg font-bold hover:bg-gray-100">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-red-600 text-white border border-transparent rounded-lg font-bold hover:bg-red-700">Save Product</button>
            </div>
          </form>
        </div>
      )}

      {showClientForm && (
        <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 animate-fade-in" id="client_form_container">
          <div className="flex justify-between items-center border-b border-gray-200 pb-3">
            <h3 className="font-extrabold text-gray-900 text-base">{clientForm.id ? 'Edit Client Market' : 'Create Client Market'}</h3>
            <button onClick={() => setShowClientForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleSaveClient} className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Client ID</label>
              <input type="text" name="clientId" required placeholder="CLI-XXX" value={clientForm.clientId} onChange={(e) => setClientForm({ ...clientForm, clientId: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Shop / Market Name</label>
              <input type="text" name="shopName" required value={clientForm.shopName} onChange={(e) => setClientForm({ ...clientForm, shopName: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Owner Name</label>
              <input type="text" name="ownerName" value={clientForm.ownerName || ''} onChange={(e) => setClientForm({ ...clientForm, ownerName: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Phone Number</label>
              <input type="text" name="phoneNumber" value={clientForm.phoneNumber || ''} onChange={(e) => setClientForm({ ...clientForm, phoneNumber: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Address</label>
              <input type="text" name="address" value={clientForm.address || ''} onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">GPS Location (Coordinates)</label>
              <input type="text" name="gpsLocation" placeholder="23.5854, 58.3813" value={clientForm.gpsLocation || ''} onChange={(e) => setClientForm({ ...clientForm, gpsLocation: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Region</label>
              <select name="region" value={clientForm.region} onChange={(e) => setClientForm({ ...clientForm, region: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500">
                <option value="Muscat">Muscat</option>
                <option value="Dhofar">Dhofar</option>
                <option value="Al Batinah">Al Batinah</option>
                <option value="Ad Dakhiliyah">Ad Dakhiliyah</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Sales Representative</label>
              <input type="text" name="salesRep" value={clientForm.salesRep || ''} onChange={(e) => setClientForm({ ...clientForm, salesRep: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Status</label>
              <select name="status" value={clientForm.status} onChange={(e) => setClientForm({ ...clientForm, status: e.target.value })} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg focus:border-red-500">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="md:col-span-3 flex justify-end space-x-2 pt-3 border-t border-gray-100">
              <button type="button" onClick={() => setShowClientForm(false)} className="px-4 py-2 bg-white border border-gray-200 rounded-lg font-bold hover:bg-gray-100">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-red-600 text-white border border-transparent rounded-lg font-bold hover:bg-red-700">Save Client</button>
            </div>
          </form>
        </div>
      )}

      {/* Lists Rendering */}
      {loading ? (
        <div className="text-center py-8 font-mono text-xs text-gray-500 animate-pulse">Retrieving catalog records...</div>
      ) : activeTab === 'sku' ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="p-4">SKU / Barcode</th>
                <th className="p-4">Product Name</th>
                <th className="p-4">Category / Type</th>
                <th className="p-4 text-right">Cost Price</th>
                <th className="p-4 text-right">Selling Price</th>
                <th className="p-4 text-right">Profit Margin</th>
                <th className="p-4">Batch / Expiry</th>
                <th className="p-4">Status</th>
                {canEdit && <th className="p-4 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-600">
              {skusList.map(sku => (
                <tr key={sku.id} className="hover:bg-gray-50/50">
                  <td className="p-4">
                    <span className="font-bold text-gray-900 block font-mono">{sku.skuCode}</span>
                    <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
                      <Barcode className="w-3 h-3 text-gray-400" /> {sku.barcode}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-gray-800">{sku.name}</td>
                  <td className="p-4">
                    <span className="block font-medium">{sku.category}</span>
                    <span className="text-[10px] text-gray-400 font-mono tracking-wide uppercase">{sku.type} ({sku.unit})</span>
                  </td>
                  <td className="p-4 text-right font-mono font-medium text-gray-900">${sku.costPrice.toFixed(2)}</td>
                  <td className="p-4 text-right font-mono font-bold text-gray-900">${sku.sellingPrice.toFixed(2)}</td>
                  <td className="p-4 text-right font-mono font-extrabold text-red-600">
                    {sku.profitMargin.toFixed(1)}%
                  </td>
                  <td className="p-4 font-mono">
                    <span className="block text-gray-700">{sku.batchNumber || 'N/A'}</span>
                    <span className="text-[10px] text-amber-600">{sku.expiryDate || 'N/A'}</span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      sku.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {sku.status}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="p-4 text-center">
                      <button onClick={() => handleEditSKU(sku)} className="text-gray-500 hover:text-red-600 p-1 bg-gray-50 hover:bg-red-50 border border-gray-200 hover:border-red-200 rounded-md transition-all">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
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
                <th className="p-4">Client ID / Name</th>
                <th className="p-4">Owner / Contact</th>
                <th className="p-4">Address / Coordinates</th>
                <th className="p-4">Region</th>
                <th className="p-4">Route Crew</th>
                <th className="p-4">Status</th>
                {canEdit && <th className="p-4 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-600">
              {clientsList.map(c => (
                <tr key={c.id} className="hover:bg-gray-50/50">
                  <td className="p-4">
                    <span className="font-bold text-gray-900 block font-mono">{c.clientId}</span>
                    <span className="font-semibold text-gray-800 text-[13px]">{c.shopName}</span>
                  </td>
                  <td className="p-4">
                    <span className="block font-medium text-gray-700">{c.ownerName || 'N/A'}</span>
                    <span className="text-[10px] text-gray-400 font-mono block">{c.phoneNumber || 'N/A'}</span>
                  </td>
                  <td className="p-4">
                    <span className="block">{c.address || 'N/A'}</span>
                    <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
                      <Compass className="w-3 h-3 text-gray-400" /> {c.gpsLocation || 'N/A'}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-gray-900">{c.region}</td>
                  <td className="p-4">
                    <span className="block text-gray-700 font-medium">Rep: {c.salesRep || 'N/A'}</span>
                    <span className="text-[10px] text-red-600 block font-semibold">Merch: Salem Al Nadir</span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      c.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="p-4 text-center">
                      <button onClick={() => handleEditClient(c)} className="text-gray-500 hover:text-red-600 p-1 bg-gray-50 hover:bg-red-50 border border-gray-200 hover:border-red-200 rounded-md transition-all">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
