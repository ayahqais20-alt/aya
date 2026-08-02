import { UserProfile } from '../types.ts';

export type NavTabId = 'dashboard' | 'master' | 'deliveries' | 'merchandiser' | 'finance' | 'reports';

export interface RolePermissions {
  role: UserProfile['role'];
  title: string;
  arabicTitle: string;
  description: string;
  arabicDescription: string;
  allowedTabs: NavTabId[];
  defaultTab: NavTabId;
  canEditMaster: boolean;      // Create/Edit/Delete SKUs & Clients
  canCreateDelivery: boolean;  // Create/Issue delivery invoices
  canAuditMerchandiser: boolean; // Submit weekly shelf counts & replenishments
  canEditFinance: boolean;     // Add/Delete Expenses & Discounts
  canExportReports: boolean;   // Export data to CSV
  isReadOnly: boolean;         // Global read-only mode for Management
}

export const ROLE_PERMISSIONS: Record<UserProfile['role'], RolePermissions> = {
  admin: {
    role: 'admin',
    title: 'System Administrator',
    arabicTitle: 'مدير النظام',
    description: 'Unrestricted enterprise control across all system modules.',
    arabicDescription: 'صلاحيات كاملة وغير مقيدة على كافة أقسام النظام.',
    allowedTabs: ['dashboard', 'master', 'deliveries', 'merchandiser', 'finance', 'reports'],
    defaultTab: 'dashboard',
    canEditMaster: true,
    canCreateDelivery: true,
    canAuditMerchandiser: true,
    canEditFinance: true,
    canExportReports: true,
    isReadOnly: false,
  },
  warehouse: {
    role: 'warehouse',
    title: 'Warehouse Manager',
    arabicTitle: 'مدير المستودع',
    description: 'Focuses on factory shipments, stock inventory, and issuing delivery invoices.',
    arabicDescription: 'إدارة الشحنات الواردة والمخزون وإصدار فواتير التوصيل.',
    allowedTabs: ['dashboard', 'deliveries', 'master', 'reports'],
    defaultTab: 'deliveries',
    canEditMaster: false,
    canCreateDelivery: true,
    canAuditMerchandiser: false,
    canEditFinance: false,
    canExportReports: true,
    isReadOnly: false,
  },
  finance: {
    role: 'finance',
    title: 'Finance Manager',
    arabicTitle: 'المدير المالي',
    description: 'Audits display rental overhead expenses, promotional discounts, and ROI analysis.',
    arabicDescription: 'التحكم بنفقات الإيجار والخصومات وتحليل العائد على الاستثمار.',
    allowedTabs: ['dashboard', 'finance', 'master', 'reports'],
    defaultTab: 'finance',
    canEditMaster: false,
    canCreateDelivery: false,
    canAuditMerchandiser: false,
    canEditFinance: true,
    canExportReports: true,
    isReadOnly: false,
  },
  sales: {
    role: 'sales',
    title: 'Sales Manager',
    arabicTitle: 'مدير المبيعات',
    description: 'Expands client market network, manages SKU catalogs, and regional routes.',
    arabicDescription: 'توسيع شبكة العملاء، إدارة قائمة المنتجات، والمناطق الجغرافية.',
    allowedTabs: ['dashboard', 'master', 'deliveries', 'reports'],
    defaultTab: 'master',
    canEditMaster: true,
    canCreateDelivery: false,
    canAuditMerchandiser: false,
    canEditFinance: false,
    canExportReports: true,
    isReadOnly: false,
  },
  merchandiser: {
    role: 'merchandiser',
    title: 'Field Merchandiser',
    arabicTitle: 'مندوب الترويج الميداني',
    description: 'Performs physical audits in client stores and store-to-shelf backup replenishments.',
    arabicDescription: 'إجراء جولات الجرد الفعلي للمنتجات وتغذية الرفوف من المخزن الاحتياطي.',
    allowedTabs: ['dashboard', 'merchandiser', 'reports'],
    defaultTab: 'merchandiser',
    canEditMaster: false,
    canCreateDelivery: false,
    canAuditMerchandiser: true,
    canEditFinance: false,
    canExportReports: false,
    isReadOnly: false,
  },
  management: {
    role: 'management',
    title: 'Executive Board',
    arabicTitle: 'مجلس الإدارة التنفيذي',
    description: 'Strategic executive view with read-only access across all operational data.',
    arabicDescription: 'رؤية استراتيجية مع وصول للعرض فقط للتقارير والعائد على الاستثمار.',
    allowedTabs: ['dashboard', 'finance', 'master', 'deliveries', 'merchandiser', 'reports'],
    defaultTab: 'dashboard',
    canEditMaster: false,
    canCreateDelivery: false,
    canAuditMerchandiser: false,
    canEditFinance: false,
    canExportReports: true,
    isReadOnly: true,
  },
};

export function getRolePermissions(role: UserProfile['role'] | string): RolePermissions {
  const normalized = (role || 'merchandiser') as UserProfile['role'];
  return ROLE_PERMISSIONS[normalized] || ROLE_PERMISSIONS.merchandiser;
}

export function isTabAllowed(role: UserProfile['role'] | string, tab: NavTabId): boolean {
  const perms = getRolePermissions(role);
  return perms.allowedTabs.includes(tab);
}
