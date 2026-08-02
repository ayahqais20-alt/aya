export interface SKU {
  id: number;
  skuCode: string;
  barcode: string;
  name: string;
  category: string;
  type: string; // 'Refrigerator' | 'Shelf' | 'Stand'
  unit: string;
  costPrice: number;
  sellingPrice: number;
  profitMargin: number;
  batchNumber?: string;
  expiryDate?: string;
  status: string; // 'active' | 'inactive'
}

export interface Client {
  id: number;
  clientId: string;
  shopName: string;
  ownerName?: string;
  phoneNumber?: string;
  address?: string;
  gpsLocation?: string;
  region?: string;
  salesRep?: string;
  merchandiserId?: string;
  status: string; // 'active' | 'inactive'
}

export interface InventoryItem {
  id: number;
  clientId: number;
  skuId: number;
  locationType: string; // 'store' | 'shelf_1' | 'shelf_2' | 'refrigerator_1' | 'refrigerator_2' | 'stand_1' | 'stand_2'
  quantity: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface Delivery {
  id: number;
  invoiceNumber: string;
  invoiceDate: string;
  clientId: number;
  driverName?: string;
  vehicleNumber?: string;
  status: string;
  items?: DeliveryItem[];
}

export interface DeliveryItem {
  id: number;
  deliveryId: number;
  skuId: number;
  quantity: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface ReplenishmentLog {
  id: number;
  clientId: number;
  skuId: number;
  quantity: number;
  sourceLocation: string;
  destLocation: string;
  userId: string;
  timestamp: string;
}

export interface WeeklyInventory {
  id: number;
  clientId: number;
  countDate: string;
  merchandiserId: string;
  comments?: string;
  photoUrl?: string;
  status: string;
  items?: WeeklyInventoryItem[];
}

export interface WeeklyInventoryItem {
  id: number;
  weeklyInventoryId: number;
  skuId: number;
  locationType: string;
  previousQty: number;
  physicalQty: number;
  soldQty: number;
  refilledQty: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface Expense {
  id: number;
  clientId: number;
  expenseType: string; // 'refrigerator_rental' | 'shelf_rental' | 'stand_rental' | 'marketing_cost' | 'promotion_cost' | 'transportation' | 'other'
  amount: number;
  frequency: string; // 'weekly' | 'monthly' | 'yearly'
  effectiveDate: string;
}

export interface Discount {
  id: number;
  clientId: number;
  discountType: string; // 'fixed' | 'percentage'
  skuId?: number | null;
  amount: number;
  effectiveDate: string;
}

export interface NotificationItem {
  id: string;
  type: string; // 'expiry' | 'min_stock' | 'weekly_missing' | 'roi_low' | 'missing_visit'
  title: string;
  message: string;
  clientId?: number;
  skuId?: number;
  createdAt: string;
  read: boolean;
}

export interface ROIReport {
  company: {
    revenue: number;
    cost: number;
    expenses: number;
    netProfit: number;
    roi: number;
  };
  clients: Array<{
    clientId: number;
    shopName: string;
    revenue: number;
    cost: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    overallROI: number;
    shelfROI: number;
    fridgeROI: number;
    standROI: number;
  }>;
  skus: Array<{
    skuId: number;
    skuName: string;
    skuCode: string;
    category: string;
    type: string;
    baseMargin: number;
    quantitySold: number;
    revenue: number;
    cost: number;
    grossProfit: number;
    effectiveMargin: number;
  }>;
}

export interface UserProfile {
  id?: number;
  uid: string;
  email: string;
  name?: string;
  role: 'admin' | 'warehouse' | 'finance' | 'sales' | 'merchandiser' | 'management';
}
