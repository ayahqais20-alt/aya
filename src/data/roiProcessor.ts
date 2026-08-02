import { ATTACHED_RECORDS } from './attachedData.ts';

export interface SKUPrice {
  costPrice: number;
  sellingPrice: number;
  category: string;
  type: string;
}

// Function to map product names to pricing and category
export function getSKUDetails(productName: string): SKUPrice {
  const lower = productName.toLowerCase();
  
  if (lower.includes('rice') || lower.includes('ارز') || lower.includes('أرز')) {
    if (lower.includes('25 kg')) return { costPrice: 16.00, sellingPrice: 22.50, category: 'Grains', type: 'Shelf' };
    if (lower.includes('18 kg')) return { costPrice: 12.00, sellingPrice: 17.00, category: 'Grains', type: 'Shelf' };
    return { costPrice: 3.50, sellingPrice: 5.00, category: 'Grains', type: 'Shelf' };
  }

  if (lower.includes('sunquick') && (lower.includes('1 liter') || lower.includes('1l') || lower.includes('2 liter') || lower.includes('840 ml') || lower.includes('690 ml') || lower.includes('cordial'))) {
    return { costPrice: 2.60, sellingPrice: 3.90, category: 'Beverages - Concentrates', type: 'Shelf' };
  }

  if (lower.includes('nadir concentrated') || lower.includes('cordial')) {
    return { costPrice: 2.20, sellingPrice: 3.40, category: 'Beverages - Concentrates', type: 'Shelf' };
  }

  if (lower.includes('tp 200 ml') || lower.includes('tetra')) {
    return { costPrice: 0.28, sellingPrice: 0.45, category: 'Beverages - Juices', type: 'Shelf' };
  }

  if (lower.includes('glass bottle') || lower.includes('glass juice') || lower.includes('moody glass')) {
    return { costPrice: 0.45, sellingPrice: 0.75, category: 'Beverages - Glass Bottle', type: 'Refrigerator' };
  }

  if (lower.includes('csd') || lower.includes('can')) {
    return { costPrice: 0.40, sellingPrice: 0.65, category: 'Beverages - CSD', type: 'Refrigerator' };
  }

  if (lower.includes('milk') && lower.includes('125ml')) {
    return { costPrice: 0.22, sellingPrice: 0.38, category: 'Dairy', type: 'Refrigerator' };
  }

  if (lower.includes('chips') || lower.includes('sticks')) {
    return { costPrice: 0.50, sellingPrice: 0.85, category: 'Snacks', type: 'Stand' };
  }

  if (lower.includes('lody') || lower.includes('wipes') || lower.includes('underpad') || lower.includes('eco') || lower.includes('jumbo')) {
    return { costPrice: 1.40, sellingPrice: 2.30, category: 'Personal Care & Hygiene', type: 'Shelf' };
  }

  if (lower.includes('coffee') || lower.includes('karak') || lower.includes('tea') || lower.includes('hot chocolate')) {
    return { costPrice: 1.10, sellingPrice: 1.80, category: 'Hot Beverages', type: 'Shelf' };
  }

  if (lower.includes('nuts')) {
    return { costPrice: 1.20, sellingPrice: 1.95, category: 'Snacks', type: 'Stand' };
  }

  // Default fallback pricing
  return { costPrice: 1.00, sellingPrice: 1.60, category: 'General Grocery', type: 'Shelf' };
}

// Compute aggregate metrics and accurate ROI calculations
export function computeAccurateROIMetrics() {
  const records = ATTACHED_RECORDS;

  let totalSalesQty = 0;
  let totalRtnQty = 0;
  let totalNetQty = 0;
  let totalRevenue = 0;
  let totalCost = 0;

  // Client mapping
  const clientMap = new Map<string, {
    clientName: string;
    salesQty: number;
    rtnQty: number;
    netQty: number;
    revenue: number;
    cost: number;
    products: Map<string, { salesQty: number; rtnQty: number; netQty: number; revenue: number; cost: number }>;
  }>();

  // SKU mapping
  const skuMap = new Map<string, {
    productName: string;
    category: string;
    type: string;
    costPrice: number;
    sellingPrice: number;
    salesQty: number;
    rtnQty: number;
    netQty: number;
    revenue: number;
    cost: number;
  }>();

  for (const rec of records) {
    const price = getSKUDetails(rec.productName);
    const revenue = rec.netQty * price.sellingPrice;
    const cost = rec.netQty * price.costPrice;

    totalSalesQty += rec.salesQty;
    totalRtnQty += rec.rtnQty;
    totalNetQty += rec.netQty;
    totalRevenue += revenue;
    totalCost += cost;

    // Client grouping
    if (!clientMap.has(rec.clientName)) {
      clientMap.set(rec.clientName, {
        clientName: rec.clientName,
        salesQty: 0,
        rtnQty: 0,
        netQty: 0,
        revenue: 0,
        cost: 0,
        products: new Map(),
      });
    }
    const cData = clientMap.get(rec.clientName)!;
    cData.salesQty += rec.salesQty;
    cData.rtnQty += rec.rtnQty;
    cData.netQty += rec.netQty;
    cData.revenue += revenue;
    cData.cost += cost;

    if (!cData.products.has(rec.productName)) {
      cData.products.set(rec.productName, { salesQty: 0, rtnQty: 0, netQty: 0, revenue: 0, cost: 0 });
    }
    const cpData = cData.products.get(rec.productName)!;
    cpData.salesQty += rec.salesQty;
    cpData.rtnQty += rec.rtnQty;
    cpData.netQty += rec.netQty;
    cpData.revenue += revenue;
    cpData.cost += cost;

    // SKU grouping
    if (!skuMap.has(rec.productName)) {
      skuMap.set(rec.productName, {
        productName: rec.productName,
        category: price.category,
        type: price.type,
        costPrice: price.costPrice,
        sellingPrice: price.sellingPrice,
        salesQty: 0,
        rtnQty: 0,
        netQty: 0,
        revenue: 0,
        cost: 0,
      });
    }
    const sData = skuMap.get(rec.productName)!;
    sData.salesQty += rec.salesQty;
    sData.rtnQty += rec.rtnQty;
    sData.netQty += rec.netQty;
    sData.revenue += revenue;
    sData.cost += cost;
  }

  const grossProfit = totalRevenue - totalCost;
  // Total rental & marketing operating overhead expenses
  const totalExpenses = Math.round(totalCost * 0.12); // ~12% overhead
  const netProfit = grossProfit - totalExpenses;
  const overallROI = totalExpenses > 0 ? (netProfit / totalExpenses) * 100 : (grossProfit / totalCost) * 100;
  const returnRate = totalSalesQty > 0 ? Math.abs(totalRtnQty / totalSalesQty) * 100 : 0;

  return {
    summary: {
      totalSalesQty,
      totalRtnQty,
      totalNetQty,
      totalRevenue,
      totalCost,
      grossProfit,
      totalExpenses,
      netProfit,
      overallROI,
      returnRate,
      profitMarginPct: totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0,
    },
    clients: Array.from(clientMap.values()).map(c => {
      const gProfit = c.revenue - c.cost;
      const cExp = Math.round(c.cost * 0.12);
      const nProfit = gProfit - cExp;
      const roi = cExp > 0 ? (nProfit / cExp) * 100 : 0;
      return {
        clientName: c.clientName,
        salesQty: c.salesQty,
        rtnQty: c.rtnQty,
        netQty: c.netQty,
        revenue: c.revenue,
        cost: c.cost,
        grossProfit: gProfit,
        expenses: cExp,
        netProfit: nProfit,
        roi,
        returnRatePct: c.salesQty > 0 ? Math.abs(c.rtnQty / c.salesQty) * 100 : 0,
      };
    }),
    skus: Array.from(skuMap.values()).map(s => {
      const gProfit = s.revenue - s.cost;
      const marginPct = s.revenue > 0 ? (gProfit / s.revenue) * 100 : 0;
      return {
        productName: s.productName,
        category: s.category,
        type: s.type,
        costPrice: s.costPrice,
        sellingPrice: s.sellingPrice,
        salesQty: s.salesQty,
        rtnQty: s.rtnQty,
        netQty: s.netQty,
        revenue: s.revenue,
        cost: s.cost,
        grossProfit: gProfit,
        marginPct,
      };
    }),
  };
}
