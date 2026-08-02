import { db, skus, clients, inventories, weeklyInventories, weeklyInventoryItems, salesRecords } from './index.ts';
import { eq, and } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';

// Helper to determine region of Iraqi clients based on keywords
function getRegionByName(name: string): string {
  if (name.includes('الرمادي') || name.includes('رمادي') || name.includes('جويبة') || name.includes('الملعب') || name.includes('السجارية') || name.includes('حصيبة')) return 'Anbar (Ramadi)';
  if (name.includes('فلوجة') || name.includes('الفلوجة') || name.includes('الجغيفي') || name.includes('النساف') || name.includes('الفلاحات')) return 'Anbar (Fallujah)';
  if (name.includes('ديالى')) return 'Diyala';
  if (name.includes('الكوت')) return 'Wasit (Kut)';
  return 'Baghdad';
}

// Helper to determine SKU category, type, unit, and prices
interface SKUConfig {
  category: string;
  type: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
}

function getSKUConfig(name: string): SKUConfig {
  const n = name.toLowerCase();
  
  if (n.includes('sunquick orange 1 liter') || n.includes('sunquick red fruit 1 liter') || n.includes('sunquick kocktail 1 liter') || n.includes('sunquick limon 1 liter') || n.includes('sunquick peach 1 liter') || n.includes('sunquick pineapple 1 liter')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Bottle', costPrice: 3.00, sellingPrice: 5.00 };
  }
  if (n.includes('sunquick') && n.includes('840 ml')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Bottle', costPrice: 2.40, sellingPrice: 4.00 };
  }
  if (n.includes('sunquick orange 330 ml')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Bottle', costPrice: 1.20, sellingPrice: 2.00 };
  }
  if (n.includes('sunquick') && n.includes('tp 200 ml')) {
    return { category: 'Beverages', type: 'Refrigerator', unit: 'Pcs', costPrice: 0.30, sellingPrice: 0.50 };
  }
  if (n.includes('sunquick csd')) {
    return { category: 'Beverages', type: 'Refrigerator', unit: 'Pcs', costPrice: 0.40, sellingPrice: 0.75 };
  }
  if (n.includes('nadir concentrated')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Bottle', costPrice: 2.00, sellingPrice: 3.50 };
  }
  if (n.includes('nadir cordial')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Bottle', costPrice: 1.80, sellingPrice: 3.00 };
  }
  if (n.includes('glass bottle juice')) {
    return { category: 'Beverages', type: 'Refrigerator', unit: 'Bottle', costPrice: 0.60, sellingPrice: 1.00 };
  }
  if (n.includes('moody glass')) {
    return { category: 'Beverages', type: 'Refrigerator', unit: 'Bottle', costPrice: 0.60, sellingPrice: 1.00 };
  }
  if (n.includes('nadir milk') && n.includes('125ml')) {
    return { category: 'Dairy', type: 'Refrigerator', unit: 'Pcs', costPrice: 0.25, sellingPrice: 0.40 };
  }
  if (n.includes('nadir milk powder')) {
    return { category: 'Dairy', type: 'Shelf', unit: 'Pcs', costPrice: 1.50, sellingPrice: 2.50 };
  }
  if (n.includes('my mix ice coffee')) {
    return { category: 'Beverages', type: 'Refrigerator', unit: 'Pcs', costPrice: 0.60, sellingPrice: 1.00 };
  }
  if (n.includes('bonny iced coffee')) {
    return { category: 'Beverages', type: 'Refrigerator', unit: 'Pcs', costPrice: 0.80, sellingPrice: 1.50 };
  }
  if (n.includes('potato chips') || n.includes('potato sticks')) {
    return { category: 'Snacks', type: 'Stand', unit: 'Pcs', costPrice: 0.60, sellingPrice: 1.00 };
  }
  if (n.includes('nuts deluxe') || n.includes('nuts regular') || n.includes('nuts special')) {
    return { category: 'Snacks', type: 'Stand', unit: 'Pcs', costPrice: 2.50, sellingPrice: 4.00 };
  }
  if (n.includes('underpad') || n.includes('wet wipes')) {
    return { category: 'Hygiene', type: 'Shelf', unit: 'Pcs', costPrice: 1.20, sellingPrice: 2.00 };
  }
  if (n.includes('ishtar rice')) {
    return { category: 'Grains', type: 'Shelf', unit: 'Bag', costPrice: 15.00, sellingPrice: 22.00 };
  }
  if (n.includes('karak tea')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Box', costPrice: 2.00, sellingPrice: 3.50 };
  }
  if (n.includes('nadir black tea') || n.includes('nadir tea')) {
    return { category: 'Beverages', type: 'Shelf', unit: 'Box', costPrice: 1.20, sellingPrice: 2.00 };
  }
  if (n.includes('condensed milk')) {
    return { category: 'Dairy', type: 'Shelf', unit: 'Pcs', costPrice: 0.90, sellingPrice: 1.50 };
  }

  return { category: 'General', type: 'Shelf', unit: 'Pcs', costPrice: 1.00, sellingPrice: 1.50 };
}

async function main() {
  try {
    console.log('Starting parsed Iraqi data import...');
    
    // Read all divided data files that we created
    let combinedRawData = '';
    for (let i = 1; i <= 4; i++) {
      const filePath = path.join(process.cwd(), `src/db/raw_data_${i}.txt`);
      if (fs.existsSync(filePath)) {
        console.log(`Reading raw_data_${i}.txt...`);
        combinedRawData += fs.readFileSync(filePath, 'utf-8') + '\n';
      }
    }

    if (!combinedRawData.trim()) {
      console.error('No combined raw data found! Make sure at least raw_data_1.txt exists.');
      process.exit(1);
    }

    const lines = combinedRawData.split('\n');
    console.log(`Found ${lines.length} lines of raw data.`);

    // Fetch existing Clients & SKUs maps to avoid duplication
    const existingSKUList = await db.select().from(skus);
    const skuMap = new Map<string, typeof skus.$inferSelect>();
    existingSKUList.forEach(s => skuMap.set(s.name, s));

    const existingClientList = await db.select().from(clients);
    const clientMap = new Map<string, typeof clients.$inferSelect>();
    existingClientList.forEach(c => clientMap.set(c.shopName, c));

    let skuCounter = existingSKUList.length + 1;
    let clientCounter = existingClientList.length + 1;

    let processedCount = 0;
    let salesImported = 0;

    // Helper map of Client ID -> Weekly Inventory ID (so we only create 1 weekly audit per client for this date)
    const weeklyAuditMap = new Map<number, number>();

    // Process rows
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex].trim();
      if (!line || line.startsWith('Client Name') || line.startsWith('Total')) continue;

      const parts = line.split('\t');
      if (parts.length < 2) continue;

      const clientName = parts[0].trim();
      const productName = parts[1].trim();
      const salesQtyVal = parts[2] ? parseInt(parts[2].trim()) || 0 : 0;
      const rtnQtyVal = parts[3] ? parseInt(parts[3].trim()) || 0 : 0;
      const qtyVal = parts[4] ? parseInt(parts[4].trim()) || 0 : (salesQtyVal + rtnQtyVal);

      if (!clientName || !productName) continue;

      // 1. Get or Create Client
      let client = clientMap.get(clientName);
      if (!client) {
        const clientId = `CLI-IRQ-${String(clientCounter++).padStart(3, '0')}`;
        const region = getRegionByName(clientName);
        const inserted = await db.insert(clients).values({
          clientId,
          shopName: clientName,
          region,
          ownerName: 'Independent Retailer',
          phoneNumber: '+964 770 ' + Math.floor(1000000 + Math.random() * 9000000),
          address: `${region}, Iraq`,
          status: 'active',
        }).returning();
        client = inserted[0];
        clientMap.set(clientName, client);
        console.log(`Created new Iraqi client: ${clientName} (${clientId})`);
      }

      // 2. Get or Create SKU
      let sku = skuMap.get(productName);
      if (!sku) {
        const skuCode = `SKU-IRQ-${String(skuCounter++).padStart(3, '0')}`;
        const config = getSKUConfig(productName);
        const barcode = '628110' + String(Math.floor(1000000 + Math.random() * 9000000));
        
        const inserted = await db.insert(skus).values({
          skuCode,
          barcode,
          name: productName,
          category: config.category,
          type: config.type,
          unit: config.unit,
          costPrice: config.costPrice,
          sellingPrice: config.sellingPrice,
          profitMargin: parseFloat((((config.sellingPrice - config.costPrice) / config.costPrice) * 100).toFixed(2)),
          batchNumber: 'B-IRQ-' + Math.floor(100 + Math.random() * 900),
          expiryDate: '2027-02-15',
          status: 'active',
        }).returning();
        sku = inserted[0];
        skuMap.set(productName, sku);
        console.log(`Created new SKU: ${productName} (${skuCode})`);
      }

      // Ensure inventories exist for this client and SKU
      const locations = ['store', 'shelf_1', 'shelf_2', 'refrigerator_1', 'refrigerator_2', 'stand_1', 'stand_2'];
      const locationType = sku.type === 'Refrigerator' ? 'refrigerator_1' : sku.type === 'Stand' ? 'stand_1' : 'shelf_1';

      for (const loc of locations) {
        const existingInv = await db.select()
          .from(inventories)
          .where(and(
            eq(inventories.clientId, client.id),
            eq(inventories.skuId, sku.id),
            eq(inventories.locationType, loc)
          )).limit(1);

        if (existingInv.length === 0) {
          // Back store gets 500 units, displays get 50 units
          const qty = loc === 'store' ? 500 : 50;
          await db.insert(inventories).values({
            clientId: client.id,
            skuId: sku.id,
            locationType: loc,
            quantity: qty,
            batchNumber: sku.batchNumber,
            expiryDate: sku.expiryDate,
          });
        }
      }

      // 3. Get or Create Weekly Inventory Audit Header for this client
      let weeklyInventoryId = weeklyAuditMap.get(client.id);
      if (!weeklyInventoryId) {
        const header = await db.insert(weeklyInventories).values({
          clientId: client.id,
          countDate: '2026-07-19',
          merchandiserId: 'demo-merchandiser',
          comments: 'Imported Iraqi sales & returns audit ledger.',
          status: 'completed',
        }).returning();
        weeklyInventoryId = header[0].id;
        weeklyAuditMap.set(client.id, weeklyInventoryId);
      }

      // 4. Save Weekly Inventory Item
      const previousQty = 60; // display target
      const physicalQty = Math.max(0, previousQty - qtyVal);
      const soldQty = Math.max(0, qtyVal);
      const refilledQty = soldQty;

      await db.insert(weeklyInventoryItems).values({
        weeklyInventoryId,
        skuId: sku.id,
        locationType,
        previousQty,
        physicalQty,
        soldQty,
        refilledQty,
        batchNumber: sku.batchNumber,
        expiryDate: sku.expiryDate,
      });

      // 5. If net sold quantity is positive, record a sale!
      if (qtyVal > 0) {
        const revenue = qtyVal * sku.sellingPrice;
        const cost = qtyVal * sku.costPrice;
        const profit = revenue - cost;

        await db.insert(salesRecords).values({
          clientId: client.id,
          skuId: sku.id,
          locationType,
          quantitySold: qtyVal,
          unitCost: sku.costPrice,
          unitSelling: sku.sellingPrice,
          revenue,
          profit,
          saleDate: '2026-07-19',
          weeklyInventoryId,
        });
        salesImported++;
      }

      processedCount++;
    }

    console.log(`================================================`);
    console.log(`IMPORT COMPLETED SUCCESSFULLY!`);
    console.log(`Total Rows Processed: ${processedCount}`);
    console.log(`Total Sales Records Created: ${salesImported}`);
    console.log(`================================================`);
    process.exit(0);
  } catch (err) {
    console.error('Error importing data:', err);
    process.exit(1);
  }
}

main();
