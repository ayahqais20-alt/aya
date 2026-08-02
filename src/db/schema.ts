import { pgTable, serial, text, integer, doublePrecision, boolean } from 'drizzle-orm/pg-core';

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique().notNull(),
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').notNull(), // 'admin', 'warehouse', 'finance', 'sales', 'merchandiser', 'management'
});

// 2. SKUs (Products) Table
export const skus = pgTable('skus', {
  id: serial('id').primaryKey(),
  skuCode: text('sku_code').unique().notNull(),
  barcode: text('barcode').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  type: text('type').notNull(),
  unit: text('unit').notNull(),
  costPrice: doublePrecision('cost_price').notNull(),
  sellingPrice: doublePrecision('selling_price').notNull(),
  profitMargin: doublePrecision('profit_margin').notNull(), // in % configured by admin
  batchNumber: text('batch_number'),
  expiryDate: text('expiry_date'),
  status: text('status').notNull().default('active'), // 'active', 'inactive'
});

// 3. Clients Table
export const clients = pgTable('clients', {
  id: serial('id').primaryKey(),
  clientId: text('client_id').unique().notNull(),
  shopName: text('shop_name').notNull(),
  ownerName: text('owner_name'),
  phoneNumber: text('phone_number'),
  address: text('address'),
  gpsLocation: text('gps_location'),
  region: text('region'),
  salesRep: text('sales_rep'),
  merchandiserId: text('merchandiser_id'), // User uid of the assigned merchandiser
  status: text('status').notNull().default('active'), // 'active', 'inactive'
});

// 4. Inventories Table
// Every client has store (back store) and multiple display locations (shelf_1, shelf_2, refrigerator_1, refrigerator_2, stand_1, stand_2)
export const inventories = pgTable('inventories', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  skuId: integer('sku_id').references(() => skus.id, { onDelete: 'cascade' }).notNull(),
  locationType: text('location_type').notNull(), // 'store', 'shelf_1', 'shelf_2', 'refrigerator_1', 'refrigerator_2', 'stand_1', 'stand_2'
  quantity: integer('quantity').notNull().default(0),
  batchNumber: text('batch_number'),
  expiryDate: text('expiry_date'),
});

// 5. Delivery Invoices Table
export const deliveries = pgTable('deliveries', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').unique().notNull(),
  invoiceDate: text('invoice_date').notNull(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  driverName: text('driver_name'),
  vehicleNumber: text('vehicle_number'),
  status: text('status').notNull().default('delivered'), // 'delivered'
});

// 6. Delivery Items Table
export const deliveryItems = pgTable('delivery_items', {
  id: serial('id').primaryKey(),
  deliveryId: integer('delivery_id').references(() => deliveries.id, { onDelete: 'cascade' }).notNull(),
  skuId: integer('sku_id').references(() => skus.id, { onDelete: 'cascade' }).notNull(),
  quantity: integer('quantity').notNull(),
  batchNumber: text('batch_number'),
  expiryDate: text('expiry_date'),
});

// 7. Replenishment & Transfer Logs Table
export const replenishmentLogs = pgTable('replenishment_logs', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  skuId: integer('sku_id').references(() => skus.id, { onDelete: 'cascade' }).notNull(),
  quantity: integer('quantity').notNull(),
  sourceLocation: text('source_location').notNull(), // e.g. 'store'
  destLocation: text('dest_location').notNull(), // e.g. 'shelf_1', 'refrigerator_1'
  userId: text('user_id').notNull(), // user uid
  timestamp: text('timestamp').notNull(),
});

// 8. Weekly Inventories (Physical Counts) Table
export const weeklyInventories = pgTable('weekly_inventories', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  countDate: text('count_date').notNull(),
  merchandiserId: text('merchandiser_id').notNull(), // User uid
  comments: text('comments'),
  photoUrl: text('photo_url'),
  status: text('status').notNull().default('completed'),
});

// 9. Weekly Inventory Items Table (tracks physical counts and automatic sales)
export const weeklyInventoryItems = pgTable('weekly_inventory_items', {
  id: serial('id').primaryKey(),
  weeklyInventoryId: integer('weekly_inventory_id').references(() => weeklyInventories.id, { onDelete: 'cascade' }).notNull(),
  skuId: integer('sku_id').references(() => skus.id, { onDelete: 'cascade' }).notNull(),
  locationType: text('location_type').notNull(), // e.g. 'shelf_1', 'refrigerator_1'
  previousQty: integer('previous_qty').notNull(), // previous week count or last updated
  physicalQty: integer('physical_qty').notNull(), // physical count entered
  soldQty: integer('sold_qty').notNull(), // calculated automatically as previousQty - physicalQty
  refilledQty: integer('refilled_qty').notNull(), // replenished back to target
  batchNumber: text('batch_number'),
  expiryDate: text('expiry_date'),
});

// 10. Sales Records Table (populated automatically from inventory counts)
export const salesRecords = pgTable('sales_records', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  skuId: integer('sku_id').references(() => skus.id, { onDelete: 'cascade' }).notNull(),
  locationType: text('location_type').notNull(),
  quantitySold: integer('quantity_sold').notNull(),
  unitCost: doublePrecision('unit_cost').notNull(),
  unitSelling: doublePrecision('unit_selling').notNull(),
  revenue: doublePrecision('revenue').notNull(),
  profit: doublePrecision('profit').notNull(),
  saleDate: text('sale_date').notNull(),
  weeklyInventoryId: integer('weekly_inventory_id').references(() => weeklyInventories.id, { onDelete: 'cascade' }).notNull(),
});

// 11. Expenses Table
export const expenses = pgTable('expenses', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  expenseType: text('expense_type').notNull(), // 'refrigerator_rental', 'shelf_rental', 'stand_rental', 'marketing_cost', 'promotion_cost', 'transportation', 'other'
  amount: doublePrecision('amount').notNull(),
  frequency: text('frequency').notNull(), // 'weekly', 'monthly', 'yearly'
  effectiveDate: text('effective_date').notNull(),
});

// 12. Discounts Table
export const discounts = pgTable('discounts', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  discountType: text('discount_type').notNull(), // 'fixed', 'percentage'
  skuId: integer('sku_id').references(() => skus.id, { onDelete: 'cascade' }), // nullable (product specific or all)
  amount: doublePrecision('amount').notNull(), // amount or percentage value
  effectiveDate: text('effective_date').notNull(),
});

// 13. Notifications Table
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(), // 'expiry', 'min_stock', 'weekly_missing', 'roi_low', 'missing_visit'
  title: text('title').notNull(),
  message: text('message').notNull(),
  clientId: integer('client_id'),
  skuId: integer('sku_id'),
  createdAt: text('created_at').notNull(),
  read: boolean('read').notNull().default(false),
});

// 14. Audit Logs Table
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  action: text('action').notNull(),
  details: text('details').notNull(),
  userId: text('user_id').notNull(),
  userEmail: text('user_email'),
  timestamp: text('timestamp').notNull(),
});
