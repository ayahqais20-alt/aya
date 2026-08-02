import { SKU, Client, Delivery, InventoryItem, ReplenishmentLog, WeeklyInventory, Expense, Discount, NotificationItem, ROIReport, UserProfile } from '../types.ts';

// Get current simulated profile from localStorage, defaulting to admin
const LOCAL_PROFILE_KEY = 'al_nadir_simulated_profile';

const DEFAULT_PROFILE: UserProfile = {
  uid: 'demo-merchandiser',
  email: 'merchandiser@al-nadir.com',
  name: 'Salem Al Nadir',
  role: 'admin', // Start as Admin for full access, user can switch instantly
};

export function getSimulatedProfile(): UserProfile {
  const saved = localStorage.getItem(LOCAL_PROFILE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return DEFAULT_PROFILE;
    }
  }
  localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(DEFAULT_PROFILE));
  return DEFAULT_PROFILE;
}

export function setSimulatedProfile(profile: UserProfile) {
  localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new Event('storage_profile_changed'));
}

// Prepare fetch headers including demo simulation headers
function getHeaders(): HeadersInit {
  const profile = getSimulatedProfile();
  return {
    'Content-Type': 'application/json',
    'x-demo-uid': profile.uid,
    'x-demo-email': profile.email,
    'x-demo-role': profile.role,
    'x-demo-name': profile.name || '',
  };
}

export const api = {
  async syncUser(): Promise<UserProfile> {
    const res = await fetch('/api/users/sync', {
      method: 'POST',
      headers: getHeaders(),
    });
    return res.json();
  },

  async fetchUsers(): Promise<UserProfile[]> {
    const res = await fetch('/api/users', { headers: getHeaders() });
    return res.json();
  },

  async updateUserRole(targetUid: string, role: string): Promise<any> {
    const res = await fetch('/api/users/update-role', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ targetUid, role }),
    });
    return res.json();
  },

  async fetchSKUs(): Promise<SKU[]> {
    const res = await fetch('/api/skus', { headers: getHeaders() });
    return res.json();
  },

  async saveSKU(sku: Partial<SKU>): Promise<SKU> {
    const res = await fetch('/api/skus', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(sku),
    });
    return res.json();
  },

  async fetchClients(): Promise<Client[]> {
    const res = await fetch('/api/clients', { headers: getHeaders() });
    return res.json();
  },

  async saveClient(client: Partial<Client>): Promise<Client> {
    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(client),
    });
    return res.json();
  },

  async fetchInventories(): Promise<InventoryItem[]> {
    const res = await fetch('/api/inventories', { headers: getHeaders() });
    return res.json();
  },

  async fetchClientInventory(clientId: number): Promise<InventoryItem[]> {
    const res = await fetch(`/api/clients/${clientId}/inventory`, { headers: getHeaders() });
    return res.json();
  },

  async fetchDeliveries(): Promise<Delivery[]> {
    const res = await fetch('/api/deliveries', { headers: getHeaders() });
    return res.json();
  },

  async createDelivery(delivery: Partial<Delivery> & { items: any[] }): Promise<Delivery> {
    const res = await fetch('/api/deliveries', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(delivery),
    });
    return res.json();
  },

  async fetchReplenishmentLogs(): Promise<ReplenishmentLog[]> {
    const res = await fetch('/api/replenish/logs', { headers: getHeaders() });
    return res.json();
  },

  async replenish(transfer: {
    clientId: number;
    skuId: number;
    quantity: number;
    sourceLocation: string;
    destLocation: string;
  }): Promise<ReplenishmentLog> {
    const res = await fetch('/api/replenish', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(transfer),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to transfer inventory');
    }
    return res.json();
  },

  async fetchWeeklyInventories(): Promise<WeeklyInventory[]> {
    const res = await fetch('/api/weekly-inventory', { headers: getHeaders() });
    return res.json();
  },

  async submitWeeklyInventory(count: {
    clientId: number;
    countDate: string;
    comments?: string;
    photoUrl?: string;
    items: Array<{
      skuId: number;
      locationType: string;
      physicalQty: number;
    }>;
  }): Promise<{ success: boolean; weeklyInventoryId: number; warnings: string[] }> {
    const res = await fetch('/api/weekly-inventory', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(count),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to submit count');
    }
    return res.json();
  },

  async fetchExpenses(): Promise<Expense[]> {
    const res = await fetch('/api/expenses', { headers: getHeaders() });
    return res.json();
  },

  async createExpense(expense: Partial<Expense>): Promise<Expense> {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(expense),
    });
    return res.json();
  },

  async deleteExpense(id: number): Promise<{ success: boolean }> {
    const res = await fetch(`/api/expenses/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.json();
  },

  async fetchDiscounts(): Promise<Discount[]> {
    const res = await fetch('/api/discounts', { headers: getHeaders() });
    return res.json();
  },

  async createDiscount(discount: Partial<Discount>): Promise<Discount> {
    const res = await fetch('/api/discounts', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(discount),
    });
    return res.json();
  },

  async deleteDiscount(id: number): Promise<{ success: boolean }> {
    const res = await fetch(`/api/discounts/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.json();
  },

  async fetchROI(): Promise<ROIReport> {
    const res = await fetch('/api/roi', { headers: getHeaders() });
    return res.json();
  },

  async fetchDashboardStats(): Promise<any> {
    const res = await fetch('/api/dashboard-stats', { headers: getHeaders() });
    return res.json();
  },

  async fetchNotifications(): Promise<NotificationItem[]> {
    const res = await fetch('/api/notifications', { headers: getHeaders() });
    return res.json();
  },

  async clearNotifications(): Promise<any> {
    const res = await fetch('/api/notifications/clear', { method: 'POST', headers: getHeaders() });
    return res.json();
  },

  async fetchAuditLogs(): Promise<any[]> {
    const res = await fetch('/api/audit-logs', { headers: getHeaders() });
    return res.json();
  },
};

// Utilities to export table to CSV
export function exportToCSV(data: any[], filename: string) {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(row => 
    Object.values(row).map(val => {
      const text = String(val).replace(/"/g, '""');
      return text.includes(',') ? `"${text}"` : text;
    }).join(',')
  );
  const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function showToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
  window.dispatchEvent(new CustomEvent('app_toast', { detail: { message, type } }));
}

