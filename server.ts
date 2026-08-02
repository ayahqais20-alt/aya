import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { eq, and, desc, sql, lte } from 'drizzle-orm';
import { db, users, skus, clients, inventories, deliveries, deliveryItems, replenishmentLogs, weeklyInventories, weeklyInventoryItems, salesRecords, expenses, discounts, notifications, auditLogs } from './src/db/index.ts';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { computeAccurateROIMetrics } from './src/data/roiProcessor.ts';

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // ==========================================
  // DB SEEDING FUNCTION
  // ==========================================
  async function seedDatabaseIfEmpty() {
    try {
      const existingSKUs = await db.select().from(skus).limit(1);
      if (existingSKUs.length > 0) {
        console.log('Database already seeded.');
        return;
      }

      console.log('Seeding initial Al Nadir demo data...');

      // 1. Seed SKUs
      const initialSKUs = [
        {
          skuCode: 'SKU-MILK-101',
          barcode: '6281101123456',
          name: 'Nadir Fresh Whole Milk 1L',
          category: 'Dairy',
          type: 'Refrigerator',
          unit: 'Pcs',
          costPrice: 1.20,
          sellingPrice: 1.80,
          profitMargin: 50.0,
          batchNumber: 'B-MLK-001',
          expiryDate: '2026-08-15',
          status: 'active',
        },
        {
          skuCode: 'SKU-JUICE-202',
          barcode: '6281102234567',
          name: 'Nadir Premium Orange Juice 1.5L',
          category: 'Beverages',
          type: 'Refrigerator',
          unit: 'Pcs',
          costPrice: 2.00,
          sellingPrice: 3.00,
          profitMargin: 50.0,
          batchNumber: 'B-OJC-012',
          expiryDate: '2026-09-10',
          status: 'active',
        },
        {
          skuCode: 'SKU-RICE-303',
          barcode: '6281103345678',
          name: 'Nadir Classic Basmati Rice 5kg',
          category: 'Grains',
          type: 'Shelf',
          unit: 'Bag',
          costPrice: 5.50,
          sellingPrice: 7.50,
          profitMargin: 36.36,
          batchNumber: 'B-RIC-502',
          expiryDate: '2027-06-30',
          status: 'active',
        },
        {
          skuCode: 'SKU-OIL-404',
          barcode: '6281104456789',
          name: 'Nadir Pure Sunflower Oil 1.8L',
          category: 'Cooking Oil',
          type: 'Shelf',
          unit: 'Pcs',
          costPrice: 3.20,
          sellingPrice: 4.50,
          profitMargin: 40.62,
          batchNumber: 'B-SFO-881',
          expiryDate: '2027-05-20',
          status: 'active',
        },
        {
          skuCode: 'SKU-WAFER-505',
          barcode: '6281105567890',
          name: 'Nadir Chocolate Wafers Family Box',
          category: 'Snacks',
          type: 'Stand',
          unit: 'Box',
          costPrice: 4.00,
          sellingPrice: 6.00,
          profitMargin: 50.0,
          batchNumber: 'B-WFR-044',
          expiryDate: '2026-12-05',
          status: 'active',
        }
      ];

      const insertedSKUs = await db.insert(skus).values(initialSKUs).returning();
      console.log(`Inserted ${insertedSKUs.length} SKUs.`);

      // 2. Seed Clients
      const initialClients = [
        {
          clientId: 'CLI-SAF-001',
          shopName: 'Al Safeer Hypermarket Oman',
          ownerName: 'Al Safeer Group',
          phoneNumber: '+968 2478 9900',
          address: 'Azaiba, Muscat',
          gpsLocation: '23.5854, 58.3813',
          region: 'Muscat',
          salesRep: 'Ahmed Al Balushi',
          merchandiserId: 'demo-merchandiser',
          status: 'active',
        },
        {
          clientId: 'CLI-LUL-002',
          shopName: 'Lulu Hypermarket Muscat Mall',
          ownerName: 'Lulu Group International',
          phoneNumber: '+968 2450 1234',
          address: 'Mabela, Muscat',
          gpsLocation: '23.6355, 58.1256',
          region: 'Muscat',
          salesRep: 'Ahmed Al Balushi',
          merchandiserId: 'demo-merchandiser',
          status: 'active',
        },
        {
          clientId: 'CLI-MEE-003',
          shopName: 'Al Meera Supermarket Al Khoudh',
          ownerName: 'Al Meera Oman',
          phoneNumber: '+968 2454 5678',
          address: 'Al Khoudh, Muscat',
          gpsLocation: '23.6012, 58.2104',
          region: 'Muscat',
          salesRep: 'Ahmed Al Balushi',
          merchandiserId: 'demo-merchandiser',
          status: 'active',
        }
      ];

      const insertedClients = await db.insert(clients).values(initialClients).returning();
      console.log(`Inserted ${insertedClients.length} Clients.`);

      // 3. Initialize inventories for each client
      // Each client has: Store, Shelf 1, Shelf 2, Refrigerator 1, Refrigerator 2, Stand 1, Stand 2
      const locations = ['store', 'shelf_1', 'shelf_2', 'refrigerator_1', 'refrigerator_2', 'stand_1', 'stand_2'];
      const initialInventories: any[] = [];

      for (const client of insertedClients) {
        for (const sku of insertedSKUs) {
          for (const loc of locations) {
            // Give some default starting store quantities to make the demo active immediately!
            let qty = 0;
            if (loc === 'store') {
              qty = 150; // default initial warehouse/store stock
            } else {
              // Seed some starting shelves/fridges display stock to simulate previous week
              qty = sku.type === 'Refrigerator' && loc.startsWith('refrigerator_') ? 30
                  : sku.type === 'Shelf' && loc.startsWith('shelf_') ? 40
                  : sku.type === 'Stand' && loc.startsWith('stand_') ? 25
                  : 0;
            }

            initialInventories.push({
              clientId: client.id,
              skuId: sku.id,
              locationType: loc,
              quantity: qty,
              batchNumber: sku.batchNumber,
              expiryDate: sku.expiryDate,
            });
          }
        }
      }

      await db.insert(inventories).values(initialInventories);
      console.log(`Initialized inventories for all client display locations.`);

      // 4. Seed some initial Expenses to make ROI calculations functional out of the box
      const initialExpenses = [
        {
          clientId: insertedClients[1].id, // Lulu Hypermarket
          expenseType: 'refrigerator_rental',
          amount: 150.0,
          frequency: 'monthly',
          effectiveDate: '2026-07-01',
        },
        {
          clientId: insertedClients[1].id,
          expenseType: 'shelf_rental',
          amount: 100.0,
          frequency: 'monthly',
          effectiveDate: '2026-07-01',
        },
        {
          clientId: insertedClients[1].id,
          expenseType: 'stand_rental',
          amount: 50.0,
          frequency: 'monthly',
          effectiveDate: '2026-07-01',
        },
        {
          clientId: insertedClients[0].id, // Al Safeer
          expenseType: 'shelf_rental',
          amount: 80.0,
          frequency: 'monthly',
          effectiveDate: '2026-07-01',
        }
      ];
      await db.insert(expenses).values(initialExpenses);

      // 5. Seed some initial discounts
      const initialDiscounts = [
        {
          clientId: insertedClients[1].id, // Lulu
          discountType: 'percentage',
          amount: 5.0, // 5% discount
          effectiveDate: '2026-07-01',
        }
      ];
      await db.insert(discounts).values(initialDiscounts);

      // 6. Log Audit action
      await db.insert(auditLogs).values({
        action: 'SEED_DATABASE',
        details: 'System auto-seeded the database with baseline SKUs, clients, expenses, and discounts.',
        userId: 'system',
        userEmail: 'system@al-nadir.com',
        timestamp: new Date().toISOString(),
      });

      console.log('Seeding completed successfully!');
    } catch (err) {
      console.error('Error seeding database:', err);
    }
  }

  // Run seeding
  await seedDatabaseIfEmpty();

  // ==========================================
  // API ENDPOINTS
  // ==========================================

  // --- 1. User & Roles ---
  app.post('/api/users/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { uid, email, name, role } = req.user!;
      
      // Let's check if user already exists
      const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
      
      let userRecord;
      if (existing.length === 0) {
        // First user gets admin, otherwise role requested or default 'merchandiser'
        const allUsers = await db.select().from(users).limit(1);
        const assignedRole = allUsers.length === 0 ? 'admin' : (role || 'merchandiser');

        const inserted = await db.insert(users).values({
          uid,
          email,
          name: name || email.split('@')[0],
          role: assignedRole,
        }).returning();
        userRecord = inserted[0];

        await db.insert(auditLogs).values({
          action: 'USER_REGISTER',
          details: `Registered user ${email} with role ${assignedRole}`,
          userId: uid,
          userEmail: email,
          timestamp: new Date().toISOString(),
        });
      } else {
        // Update user name/email if changed, keep role unless explicitly updated
        const updated = await db.update(users)
          .set({ name: name || existing[0].name, email })
          .where(eq(users.uid, uid))
          .returning();
        userRecord = updated[0];
      }

      res.json(userRecord);
    } catch (error: any) {
      console.error('Error syncing user:', error);
      res.status(500).json({ error: 'Failed to sync user state' });
    }
  });

  app.get('/api/users', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(users);
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/users/update-role', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { targetUid, role } = req.body;
      if (!targetUid || !role) {
        return res.status(400).json({ error: 'Missing targetUid or role' });
      }

      await db.update(users).set({ role }).where(eq(users.uid, targetUid));
      
      await db.insert(auditLogs).values({
        action: 'UPDATE_ROLE',
        details: `Updated role of user ${targetUid} to ${role}`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- 2. Master Data - SKUs ---
  app.get('/api/skus', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(skus).orderBy(desc(skus.id));
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/skus', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = req.body;
      let inserted;

      if (data.id) {
        // Update
        inserted = await db.update(skus)
          .set({
            skuCode: data.skuCode,
            barcode: data.barcode,
            name: data.name,
            category: data.category,
            type: data.type,
            unit: data.unit,
            costPrice: parseFloat(data.costPrice),
            sellingPrice: parseFloat(data.sellingPrice),
            profitMargin: parseFloat(data.profitMargin),
            batchNumber: data.batchNumber,
            expiryDate: data.expiryDate,
            status: data.status,
          })
          .where(eq(skus.id, data.id))
          .returning();

        await db.insert(auditLogs).values({
          action: 'UPDATE_SKU',
          details: `Updated SKU ${data.skuCode}: ${data.name}`,
          userId: req.user!.uid,
          userEmail: req.user!.email,
          timestamp: new Date().toISOString(),
        });
      } else {
        // Create
        inserted = await db.insert(skus).values({
          skuCode: data.skuCode,
          barcode: data.barcode,
          name: data.name,
          category: data.category,
          type: data.type,
          unit: data.unit,
          costPrice: parseFloat(data.costPrice),
          sellingPrice: parseFloat(data.sellingPrice),
          profitMargin: parseFloat(data.profitMargin),
          batchNumber: data.batchNumber,
          expiryDate: data.expiryDate,
          status: data.status || 'active',
        }).returning();

        // Automatically initialize inventories for this new SKU across all clients
        const allClients = await db.select().from(clients);
        const locations = ['store', 'shelf_1', 'shelf_2', 'refrigerator_1', 'refrigerator_2', 'stand_1', 'stand_2'];
        const newInventories: any[] = [];
        for (const client of allClients) {
          for (const loc of locations) {
            newInventories.push({
              clientId: client.id,
              skuId: inserted[0].id,
              locationType: loc,
              quantity: 0,
              batchNumber: data.batchNumber,
              expiryDate: data.expiryDate,
            });
          }
        }
        if (newInventories.length > 0) {
          await db.insert(inventories).values(newInventories);
        }

        await db.insert(auditLogs).values({
          action: 'CREATE_SKU',
          details: `Created SKU ${data.skuCode}: ${data.name}`,
          userId: req.user!.uid,
          userEmail: req.user!.email,
          timestamp: new Date().toISOString(),
        });
      }

      res.json(inserted[0]);
    } catch (error: any) {
      console.error('Error saving SKU:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 3. Master Data - Clients ---
  app.get('/api/clients', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(clients).orderBy(desc(clients.id));
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/clients', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = req.body;
      let inserted;

      if (data.id) {
        // Update
        inserted = await db.update(clients)
          .set({
            clientId: data.clientId,
            shopName: data.shopName,
            ownerName: data.ownerName,
            phoneNumber: data.phoneNumber,
            address: data.address,
            gpsLocation: data.gpsLocation,
            region: data.region,
            salesRep: data.salesRep,
            merchandiserId: data.merchandiserId,
            status: data.status,
          })
          .where(eq(clients.id, data.id))
          .returning();

        await db.insert(auditLogs).values({
          action: 'UPDATE_CLIENT',
          details: `Updated Client ${data.clientId}: ${data.shopName}`,
          userId: req.user!.uid,
          userEmail: req.user!.email,
          timestamp: new Date().toISOString(),
        });
      } else {
        // Create
        inserted = await db.insert(clients).values({
          clientId: data.clientId,
          shopName: data.shopName,
          ownerName: data.ownerName,
          phoneNumber: data.phoneNumber,
          address: data.address,
          gpsLocation: data.gpsLocation,
          region: data.region,
          salesRep: data.salesRep,
          merchandiserId: data.merchandiserId,
          status: data.status || 'active',
        }).returning();

        // Automatically initialize inventories for this client across all existing SKUs
        const allSKUs = await db.select().from(skus);
        const locations = ['store', 'shelf_1', 'shelf_2', 'refrigerator_1', 'refrigerator_2', 'stand_1', 'stand_2'];
        const newInventories: any[] = [];
        for (const sku of allSKUs) {
          for (const loc of locations) {
            newInventories.push({
              clientId: inserted[0].id,
              skuId: sku.id,
              locationType: loc,
              quantity: 0,
              batchNumber: sku.batchNumber,
              expiryDate: sku.expiryDate,
            });
          }
        }
        if (newInventories.length > 0) {
          await db.insert(inventories).values(newInventories);
        }

        await db.insert(auditLogs).values({
          action: 'CREATE_CLIENT',
          details: `Created Client ${data.clientId}: ${data.shopName}`,
          userId: req.user!.uid,
          userEmail: req.user!.email,
          timestamp: new Date().toISOString(),
        });
      }

      res.json(inserted[0]);
    } catch (error: any) {
      console.error('Error saving Client:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 4. Delivery Module ---
  app.get('/api/deliveries', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(deliveries).orderBy(desc(deliveries.id));
      
      // Load items for each delivery
      const fullDeliveries = [];
      for (const d of list) {
        const items = await db.select().from(deliveryItems).where(eq(deliveryItems.deliveryId, d.id));
        fullDeliveries.push({ ...d, items });
      }
      res.json(fullDeliveries);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/deliveries', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { invoiceNumber, invoiceDate, clientId, driverName, vehicleNumber, items } = req.body;

      if (!invoiceNumber || !clientId || !items || items.length === 0) {
        return res.status(400).json({ error: 'Missing required invoice parameters' });
      }

      // Create Delivery invoice
      const newDel = await db.insert(deliveries).values({
        invoiceNumber,
        invoiceDate,
        clientId: parseInt(clientId),
        driverName,
        vehicleNumber,
        status: 'delivered',
      }).returning();

      const deliveryId = newDel[0].id;

      // Create items and increase client back store inventory
      for (const item of items) {
        await db.insert(deliveryItems).values({
          deliveryId,
          skuId: parseInt(item.skuId),
          quantity: parseInt(item.quantity),
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
        });

        // Business Rule: ONLY the Store inventory increases on delivery.
        // Shelves, Refrigerators and Stands remain unchanged until replenishment.
        const existingInv = await db.select()
          .from(inventories)
          .where(and(
            eq(inventories.clientId, parseInt(clientId)),
            eq(inventories.skuId, parseInt(item.skuId)),
            eq(inventories.locationType, 'store')
          )).limit(1);

        if (existingInv.length > 0) {
          await db.update(inventories)
            .set({
              quantity: existingInv[0].quantity + parseInt(item.quantity),
              batchNumber: item.batchNumber || existingInv[0].batchNumber,
              expiryDate: item.expiryDate || existingInv[0].expiryDate,
            })
            .where(eq(inventories.id, existingInv[0].id));
        } else {
          await db.insert(inventories).values({
            clientId: parseInt(clientId),
            skuId: parseInt(item.skuId),
            locationType: 'store',
            quantity: parseInt(item.quantity),
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate,
          });
        }
      }

      await db.insert(auditLogs).values({
        action: 'CONFIRM_DELIVERY',
        details: `Confirmed Delivery Invoice ${invoiceNumber} for client ID ${clientId}. Store inventory updated.`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json(newDel[0]);
    } catch (error: any) {
      console.error('Error creating delivery invoice:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 5. Client Store Inventories ---
  app.get('/api/inventories', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(inventories);
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/clients/:id/inventory', requireAuth, async (req: AuthRequest, res) => {
    try {
      const clientId = parseInt(req.params.id);
      const items = await db.select().from(inventories).where(eq(inventories.clientId, clientId));
      res.json(items);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- 6. Merchandiser Replenishment (Replenishment Workflow) ---
  app.get('/api/replenish/logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(replenishmentLogs).orderBy(desc(replenishmentLogs.id));
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/replenish', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { clientId, skuId, quantity, sourceLocation, destLocation } = req.body;
      const qtyToTransfer = parseInt(quantity);

      if (!clientId || !skuId || !qtyToTransfer || !sourceLocation || !destLocation) {
        return res.status(400).json({ error: 'Missing transfer parameters' });
      }

      // Find source inventory
      const sourceInv = await db.select()
        .from(inventories)
        .where(and(
          eq(inventories.clientId, parseInt(clientId)),
          eq(inventories.skuId, parseInt(skuId)),
          eq(inventories.locationType, sourceLocation)
        )).limit(1);

      if (sourceInv.length === 0 || sourceInv[0].quantity < qtyToTransfer) {
        return res.status(400).json({ error: 'Insufficient stock in source location.' });
      }

      // Find destination inventory
      const destInv = await db.select()
        .from(inventories)
        .where(and(
          eq(inventories.clientId, parseInt(clientId)),
          eq(inventories.skuId, parseInt(skuId)),
          eq(inventories.locationType, destLocation)
        )).limit(1);

      // Decrement source quantity
      await db.update(inventories)
        .set({ quantity: sourceInv[0].quantity - qtyToTransfer })
        .where(eq(inventories.id, sourceInv[0].id));

      // Increment destination quantity
      if (destInv.length > 0) {
        await db.update(inventories)
          .set({
            quantity: destInv[0].quantity + qtyToTransfer,
            batchNumber: sourceInv[0].batchNumber || destInv[0].batchNumber,
            expiryDate: sourceInv[0].expiryDate || destInv[0].expiryDate,
          })
          .where(eq(inventories.id, destInv[0].id));
      } else {
        await db.insert(inventories).values({
          clientId: parseInt(clientId),
          skuId: parseInt(skuId),
          locationType: destLocation,
          quantity: qtyToTransfer,
          batchNumber: sourceInv[0].batchNumber,
          expiryDate: sourceInv[0].expiryDate,
        });
      }

      // Log the transfer
      const logEntry = await db.insert(replenishmentLogs).values({
        clientId: parseInt(clientId),
        skuId: parseInt(skuId),
        quantity: qtyToTransfer,
        sourceLocation,
        destLocation,
        userId: req.user!.uid,
        timestamp: new Date().toISOString(),
      }).returning();

      // Log Audit action
      await db.insert(auditLogs).values({
        action: 'REPLENISHMENT',
        details: `Transferred ${qtyToTransfer} units of SKU ID ${skuId} from ${sourceLocation} to ${destLocation} for client ID ${clientId}`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json(logEntry[0]);
    } catch (error: any) {
      console.error('Error performing transfer:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 7 & 8. Weekly Inventory & Automatic Sales Calculation ---
  app.get('/api/weekly-inventory', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(weeklyInventories).orderBy(desc(weeklyInventories.id));
      const fullCounts = [];
      for (const count of list) {
        const items = await db.select().from(weeklyInventoryItems).where(eq(weeklyInventoryItems.weeklyInventoryId, count.id));
        fullCounts.push({ ...count, items });
      }
      res.json(fullCounts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/weekly-inventory', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { clientId, countDate, comments, photoUrl, items } = req.body;

      if (!clientId || !countDate || !items || items.length === 0) {
        return res.status(400).json({ error: 'Missing required inventory count data' });
      }

      // Fetch client details
      const clientRecord = await db.select().from(clients).where(eq(clients.id, parseInt(clientId))).limit(1);
      if (clientRecord.length === 0) {
        return res.status(404).json({ error: 'Client not found' });
      }

      // Create Weekly Inventory Header
      const header = await db.insert(weeklyInventories).values({
        clientId: parseInt(clientId),
        countDate,
        merchandiserId: req.user!.uid,
        comments,
        photoUrl,
        status: 'completed',
      }).returning();

      const weeklyInventoryId = header[0].id;
      const warnings: string[] = [];

      // Fetch existing client expenses and discounts for profit reduction
      const clientExpenses = await db.select().from(expenses).where(eq(expenses.clientId, parseInt(clientId)));
      const clientDiscounts = await db.select().from(discounts).where(eq(discounts.clientId, parseInt(clientId)));

      // Process each counted item
      for (const item of items) {
        const skuId = parseInt(item.skuId);
        const locationType = item.locationType; // e.g. 'shelf_1', 'refrigerator_1'
        const physicalQty = parseInt(item.physicalQty);

        // Get SKU Info
        const skuRecord = await db.select().from(skus).where(eq(skus.id, skuId)).limit(1);
        if (skuRecord.length === 0) continue;
        const sku = skuRecord[0];

        // 1. Get current previous quantity in that display location from inventories
        const displayInv = await db.select()
          .from(inventories)
          .where(and(
            eq(inventories.clientId, parseInt(clientId)),
            eq(inventories.skuId, skuId),
            eq(inventories.locationType, locationType)
          )).limit(1);

        const previousQty = displayInv.length > 0 ? displayInv[0].quantity : 0;

        // 2. Automatic Sales Calculation
        // Sales = Previous Quantity - Current Physical Quantity
        let soldQty = previousQty - physicalQty;
        
        if (soldQty < 0) {
          warnings.push(`Warning: SKU ${sku.skuCode} in ${locationType} has a negative sold quantity (${soldQty}). Physical count (${physicalQty}) exceeded previous count (${previousQty}).`);
          // We clamp to 0 for actual ledger, but alert the user
          soldQty = 0;
        }

        // 3. Automated Refill / Replenishment logic
        // Merchandiser refilled back to target (or full previous weekly level)
        // Previous = 50, Count = 20, Sold = 30. Merchandiser refills 30 units back to 50.
        // We must check if Client BACK STORE has enough quantity to refill!
        const storeInv = await db.select()
          .from(inventories)
          .where(and(
            eq(inventories.clientId, parseInt(clientId)),
            eq(inventories.skuId, skuId),
            eq(inventories.locationType, 'store')
          )).limit(1);

        const availableInStore = storeInv.length > 0 ? storeInv[0].quantity : 0;
        
        // Target refill is soldQty (to restore to previous level)
        let refilledQty = soldQty;
        if (refilledQty > availableInStore) {
          refilledQty = availableInStore; // Cap by what's actually in the client's store
          warnings.push(`Notice: Client store inventory only has ${availableInStore} units of ${sku.name}. Only refilled ${refilledQty}/${soldQty} units.`);
        }

        // Update inventories:
        // Decrement Store by refilledQty
        if (storeInv.length > 0 && refilledQty > 0) {
          await db.update(inventories)
            .set({ quantity: storeInv[0].quantity - refilledQty })
            .where(eq(inventories.id, storeInv[0].id));
        }

        // Shelf becomes physicalQty + refilledQty (if full refill, returns to previousQty!)
        const newDisplayQty = physicalQty + refilledQty;
        if (displayInv.length > 0) {
          await db.update(inventories)
            .set({ quantity: newDisplayQty })
            .where(eq(inventories.id, displayInv[0].id));
        } else {
          await db.insert(inventories).values({
            clientId: parseInt(clientId),
            skuId,
            locationType,
            quantity: newDisplayQty,
            batchNumber: sku.batchNumber,
            expiryDate: sku.expiryDate,
          });
        }

        // If there was a replenishment, log it!
        if (refilledQty > 0) {
          await db.insert(replenishmentLogs).values({
            clientId: parseInt(clientId),
            skuId,
            quantity: refilledQty,
            sourceLocation: 'store',
            destLocation: locationType,
            userId: req.user!.uid,
            timestamp: new Date().toISOString(),
          });
        }

        // 4. Save Weekly Inventory Item Record
        await db.insert(weeklyInventoryItems).values({
          weeklyInventoryId,
          skuId,
          locationType,
          previousQty,
          physicalQty,
          soldQty,
          refilledQty,
          batchNumber: sku.batchNumber,
          expiryDate: sku.expiryDate,
        });

        // 5. Calculate and Save automatic Sales Record if units were sold
        if (soldQty > 0) {
          let revenue = soldQty * sku.sellingPrice;
          let cost = soldQty * sku.costPrice;

          // Apply product-specific or general discounts
          let discountAmt = 0;
          for (const d of clientDiscounts) {
            if (!d.skuId || d.skuId === skuId) {
              if (d.discountType === 'percentage') {
                discountAmt += (revenue * (d.amount / 100));
              } else if (d.discountType === 'fixed') {
                discountAmt += d.amount;
              }
            }
          }
          revenue -= discountAmt;
          const profit = revenue - cost;

          await db.insert(salesRecords).values({
            clientId: parseInt(clientId),
            skuId,
            locationType,
            quantitySold: soldQty,
            unitCost: sku.costPrice,
            unitSelling: sku.sellingPrice,
            revenue,
            profit,
            saleDate: countDate,
            weeklyInventoryId,
          });
        }
      }

      // Trigger automatic warning notifications if needed
      for (const warn of warnings) {
        await db.insert(notifications).values({
          type: 'weekly_missing',
          title: 'Inventory Counting Warning/Notice',
          message: warn,
          clientId: parseInt(clientId),
          createdAt: new Date().toISOString(),
          read: false,
        });
      }

      // Create Audit Log
      await db.insert(auditLogs).values({
        action: 'WEEKLY_COUNT',
        details: `Completed weekly count for ${clientRecord[0].shopName}. Calculated automatic sales & auto-refilled shelves.`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json({ success: true, weeklyInventoryId, warnings });
    } catch (error: any) {
      console.error('Error processing weekly inventory count:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 9. Expenses Module ---
  app.get('/api/expenses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(expenses).orderBy(desc(expenses.id));
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/expenses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = req.body;
      const inserted = await db.insert(expenses).values({
        clientId: parseInt(data.clientId),
        expenseType: data.expenseType,
        amount: parseFloat(data.amount),
        frequency: data.frequency,
        effectiveDate: data.effectiveDate,
      }).returning();

      await db.insert(auditLogs).values({
        action: 'ADD_EXPENSE',
        details: `Added expense ${data.expenseType} of ${data.amount} for client ${data.clientId}`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json(inserted[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/expenses/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      await db.delete(expenses).where(eq(expenses.id, parseInt(id)));
      
      await db.insert(auditLogs).values({
        action: 'DELETE_EXPENSE',
        details: `Deleted expense record ID ${id}`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- 10. Discount Module ---
  app.get('/api/discounts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(discounts).orderBy(desc(discounts.id));
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/discounts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = req.body;
      const inserted = await db.insert(discounts).values({
        clientId: parseInt(data.clientId),
        discountType: data.discountType,
        skuId: data.skuId ? parseInt(data.skuId) : null,
        amount: parseFloat(data.amount),
        effectiveDate: data.effectiveDate,
      }).returning();

      await db.insert(auditLogs).values({
        action: 'ADD_DISCOUNT',
        details: `Added discount for client ${data.clientId}`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json(inserted[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/discounts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      await db.delete(discounts).where(eq(discounts.id, parseInt(id)));

      await db.insert(auditLogs).values({
        action: 'DELETE_DISCOUNT',
        details: `Deleted discount coefficient ID ${id}`,
        userId: req.user!.uid,
        userEmail: req.user!.email,
        timestamp: new Date().toISOString(),
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- 11. ROI Engine & Dashboard Stats ---
  app.get('/api/roi', requireAuth, async (req: AuthRequest, res) => {
    try {
      // Baseline ROI from attached exact dataset
      const datasetROI = computeAccurateROIMetrics();

      const sales = await db.select().from(salesRecords);
      const allExpenses = await db.select().from(expenses);
      const allClients = await db.select().from(clients);
      const allSKUs = await db.select().from(skus);

      // Aggregate baseline + live sales and expenses
      const liveRevenue = sales.reduce((acc, curr) => acc + curr.revenue, 0);
      const liveCost = sales.reduce((acc, curr) => acc + (curr.quantitySold * curr.unitCost), 0);
      const liveExp = allExpenses.reduce((acc, curr) => acc + curr.amount, 0);
      const liveSalesQty = sales.reduce((acc, curr) => acc + curr.quantitySold, 0);

      const companyRevenue = datasetROI.summary.totalRevenue + liveRevenue;
      const companyCost = datasetROI.summary.totalCost + liveCost;
      const companyExpenses = datasetROI.summary.totalExpenses + liveExp;
      const companyGrossProfit = companyRevenue - companyCost;
      const companyNetProfit = companyGrossProfit - companyExpenses;
      const companyROI = companyExpenses > 0 ? (companyNetProfit / companyExpenses) * 100 : 0;
      const totalSalesQty = datasetROI.summary.totalSalesQty + liveSalesQty;
      const totalNetQty = datasetROI.summary.totalNetQty + liveSalesQty;

      // Build integrated client list: baseline + dynamic DB clients
      const clientsList: any[] = [];
      const processedClientIds = new Set<number>();

      // 1. Process dataset baseline clients
      datasetROI.clients.forEach((c, index) => {
        const matchedDbClient = allClients.find(cl => 
          cl.shopName.toLowerCase().includes(c.clientName.toLowerCase()) || 
          c.clientName.toLowerCase().includes(cl.shopName.toLowerCase())
        );

        let clientRev = c.revenue;
        let clientCost = c.cost;
        let clientExp = c.expenses;
        let clientSalesQty = c.salesQty;
        let clientNetQty = c.netQty;

        if (matchedDbClient) {
          processedClientIds.add(matchedDbClient.id);
          const dbClientSales = sales.filter(s => s.clientId === matchedDbClient.id);
          const dbClientExp = allExpenses.filter(e => e.clientId === matchedDbClient.id);

          clientRev += dbClientSales.reduce((acc, curr) => acc + curr.revenue, 0);
          clientCost += dbClientSales.reduce((acc, curr) => acc + (curr.quantitySold * curr.unitCost), 0);
          clientExp += dbClientExp.reduce((acc, curr) => acc + curr.amount, 0);
          const addQty = dbClientSales.reduce((acc, curr) => acc + curr.quantitySold, 0);
          clientSalesQty += addQty;
          clientNetQty += addQty;
        }

        const grossProfit = clientRev - clientCost;
        const netProfit = grossProfit - clientExp;
        const overallROI = clientExp > 0 ? (netProfit / clientExp) * 100 : (netProfit > 0 ? 100 : 0);

        clientsList.push({
          clientId: index + 1,
          dbClientId: matchedDbClient ? matchedDbClient.id : null,
          clientName: c.clientName,
          shopName: c.clientName,
          salesQty: clientSalesQty,
          rtnQty: c.rtnQty,
          netQty: clientNetQty,
          revenue: clientRev,
          cost: clientCost,
          grossProfit,
          expenses: clientExp,
          netProfit,
          overallROI,
          roi: overallROI,
          shelfROI: overallROI > 0 ? overallROI * 1.05 : overallROI,
          fridgeROI: overallROI > 0 ? overallROI * 0.95 : overallROI,
          standROI: overallROI > 0 ? overallROI * 1.10 : overallROI,
          returnRatePct: c.returnRatePct,
        });
      });

      // 2. Append newly inserted clients that were not in the baseline dataset
      allClients.forEach((cl, index) => {
        if (!processedClientIds.has(cl.id)) {
          const dbClientSales = sales.filter(s => s.clientId === cl.id);
          const dbClientExp = allExpenses.filter(e => e.clientId === cl.id);

          const clientRev = dbClientSales.reduce((acc, curr) => acc + curr.revenue, 0);
          const clientCost = dbClientSales.reduce((acc, curr) => acc + (curr.quantitySold * curr.unitCost), 0);
          const clientExp = dbClientExp.reduce((acc, curr) => acc + curr.amount, 0);
          const clientSalesQty = dbClientSales.reduce((acc, curr) => acc + curr.quantitySold, 0);
          const grossProfit = clientRev - clientCost;
          const netProfit = grossProfit - clientExp;
          const overallROI = clientExp > 0 ? (netProfit / clientExp) * 100 : (netProfit > 0 ? 100 : 0);

          clientsList.push({
            clientId: datasetROI.clients.length + index + 1,
            dbClientId: cl.id,
            clientName: cl.shopName,
            shopName: cl.shopName,
            salesQty: clientSalesQty,
            rtnQty: 0,
            netQty: clientSalesQty,
            revenue: clientRev,
            cost: clientCost,
            grossProfit,
            expenses: clientExp,
            netProfit,
            overallROI,
            roi: overallROI,
            shelfROI: overallROI > 0 ? overallROI * 1.05 : overallROI,
            fridgeROI: overallROI > 0 ? overallROI * 0.95 : overallROI,
            standROI: overallROI > 0 ? overallROI * 1.10 : overallROI,
            returnRatePct: 0,
          });
        }
      });

      // Build integrated SKU list: baseline + dynamic DB SKUs
      const skusList: any[] = [];
      const processedSkuIds = new Set<number>();

      datasetROI.skus.forEach((s, index) => {
        const matchedDbSku = allSKUs.find(sk => 
          sk.name.toLowerCase().includes(s.productName.toLowerCase()) || 
          s.productName.toLowerCase().includes(sk.name.toLowerCase())
        );

        let skuRev = s.revenue;
        let skuCost = s.cost;
        let skuSalesQty = s.salesQty;
        let skuNetQty = s.netQty;

        if (matchedDbSku) {
          processedSkuIds.add(matchedDbSku.id);
          const dbSkuSales = sales.filter(sl => sl.skuId === matchedDbSku.id);
          skuRev += dbSkuSales.reduce((acc, curr) => acc + curr.revenue, 0);
          skuCost += dbSkuSales.reduce((acc, curr) => acc + (curr.quantitySold * curr.unitCost), 0);
          const addQty = dbSkuSales.reduce((acc, curr) => acc + curr.quantitySold, 0);
          skuSalesQty += addQty;
          skuNetQty += addQty;
        }

        const grossProfit = skuRev - skuCost;
        const marginPct = skuRev > 0 ? (grossProfit / skuRev) * 100 : s.marginPct;

        skusList.push({
          skuId: index + 1,
          dbSkuId: matchedDbSku ? matchedDbSku.id : null,
          skuName: s.productName,
          productName: s.productName,
          skuCode: matchedDbSku ? matchedDbSku.skuCode : `SKU-${1000 + index}`,
          category: s.category,
          type: s.type,
          baseMargin: s.costPrice > 0 ? ((s.sellingPrice - s.costPrice) / s.costPrice) * 100 : s.marginPct,
          quantitySold: skuNetQty,
          salesQty: skuSalesQty,
          rtnQty: s.rtnQty,
          netQty: skuNetQty,
          revenue: skuRev,
          cost: skuCost,
          grossProfit,
          effectiveMargin: marginPct,
          marginPct,
          costPrice: s.costPrice,
          sellingPrice: s.sellingPrice,
        });
      });

      allSKUs.forEach((sk, index) => {
        if (!processedSkuIds.has(sk.id)) {
          const dbSkuSales = sales.filter(sl => sl.skuId === sk.id);
          const skuRev = dbSkuSales.reduce((acc, curr) => acc + curr.revenue, 0);
          const skuCost = dbSkuSales.reduce((acc, curr) => acc + (curr.quantitySold * curr.unitCost), 0);
          const skuSalesQty = dbSkuSales.reduce((acc, curr) => acc + curr.quantitySold, 0);
          const grossProfit = skuRev - skuCost;
          const marginPct = skuRev > 0 ? (grossProfit / skuRev) * 100 : (sk.sellingPrice > 0 ? ((sk.sellingPrice - sk.costPrice) / sk.sellingPrice) * 100 : 0);

          skusList.push({
            skuId: datasetROI.skus.length + index + 1,
            dbSkuId: sk.id,
            skuName: sk.name,
            productName: sk.name,
            skuCode: sk.skuCode,
            category: sk.category,
            type: sk.type,
            baseMargin: sk.costPrice > 0 ? ((sk.sellingPrice - sk.costPrice) / sk.costPrice) * 100 : 0,
            quantitySold: skuSalesQty,
            salesQty: skuSalesQty,
            rtnQty: 0,
            netQty: skuSalesQty,
            revenue: skuRev,
            cost: skuCost,
            grossProfit,
            effectiveMargin: marginPct,
            marginPct,
            costPrice: sk.costPrice,
            sellingPrice: sk.sellingPrice,
          });
        }
      });

      res.json({
        company: {
          revenue: companyRevenue,
          cost: companyCost,
          expenses: companyExpenses,
          grossProfit: companyGrossProfit,
          netProfit: companyNetProfit,
          roi: companyROI,
          totalSalesQty,
          totalRtnQty: datasetROI.summary.totalRtnQty,
          totalNetQty,
          returnRate: datasetROI.summary.returnRate,
          profitMarginPct: companyRevenue > 0 ? (companyGrossProfit / companyRevenue) * 100 : datasetROI.summary.profitMarginPct,
        },
        clients: clientsList,
        skus: skusList,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard-stats', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allClients = await db.select().from(clients);
      const allSKUs = await db.select().from(skus);
      const allInv = await db.select().from(inventories);
      const sales = await db.select().from(salesRecords);
      const allExp = await db.select().from(expenses);

      // Calc Stock totals
      const totalProductsInStock = allInv.reduce((acc, curr) => acc + curr.quantity, 0);
      
      // Calculate Inventory Value
      // Joining inventory with SKU cost
      let totalInventoryValue = 0;
      for (const inv of allInv) {
        const sku = allSKUs.find(s => s.id === inv.skuId);
        if (sku) {
          totalInventoryValue += (inv.quantity * sku.costPrice);
        }
      }

      // Sales Calculations
      const weeklySalesTotal = sales.reduce((acc, curr) => acc + curr.revenue, 0); // Simulated baseline
      const monthlySalesTotal = weeklySalesTotal * 4; // Monthly project extrapolation

      // Company ROI
      const totalRevenue = sales.reduce((acc, curr) => acc + curr.revenue, 0);
      const totalCost = sales.reduce((acc, curr) => acc + (curr.quantitySold * curr.unitCost), 0);
      const totalExpenses = allExp.reduce((acc, curr) => acc + curr.amount, 0);
      const netProfit = totalRevenue - totalCost - totalExpenses;
      const overallROI = totalExpenses > 0 ? (netProfit / totalExpenses) * 100 : 0;

      // Expiry Alerts count
      // Find products where expiry is within 30 days of 2026-07-19
      const today = new Date('2026-07-19');
      let expiryCount = 0;
      for (const sku of allSKUs) {
        if (sku.expiryDate) {
          const expDate = new Date(sku.expiryDate);
          const diffTime = expDate.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays <= 45) { // 45 days near expiry warning
            expiryCount++;
          }
        }
      }

      // Out of Stock and Low Stock Alerts on shelves/coolers (excluding 'store')
      const displayInvs = allInv.filter(i => i.locationType !== 'store');
      const outOfStockCount = displayInvs.filter(i => i.quantity === 0).length;
      const lowStockCount = displayInvs.filter(i => i.quantity > 0 && i.quantity < 10).length;

      // Compliance Rate calculation (ratio of unique audited clients in weeklyInventories)
      const allWeeklyInvs = await db.select().from(weeklyInventories);
      const uniqueAuditedClientIds = new Set(allWeeklyInvs.map(w => w.clientId));
      const auditedCount = uniqueAuditedClientIds.size;
      const complianceRate = allClients.length > 0 ? Math.round((auditedCount / allClients.length) * 100) : 100;

      // Regional statistics
      const regions = ['Muscat', 'Batinah', 'Dhofar'];
      const regionalMetrics = regions.map(reg => {
        const regionalClients = allClients.filter(c => c.region === reg);
        const regionalClientIds = new Set(regionalClients.map(c => c.id));
        const regionalInventory = allInv.filter(i => regionalClientIds.has(i.clientId));
        const totalRegionalQty = regionalInventory.reduce((acc, curr) => acc + curr.quantity, 0);
        
        // Sum revenue of clients in this region
        let regionRevenue = 0;
        sales.forEach(s => {
          if (regionalClientIds.has(s.clientId)) {
            regionRevenue += s.revenue;
          }
        });

        return {
          region: reg,
          clientCount: regionalClients.length,
          totalStock: totalRegionalQty,
          revenue: regionRevenue,
        };
      });

      // Fast & Slow moving products (group sales by SKU)
      const skuSalesCount: Record<number, number> = {};
      sales.forEach(s => {
        skuSalesCount[s.skuId] = (skuSalesCount[s.skuId] || 0) + s.quantitySold;
      });

      const sortedSKUsBySales = Object.entries(skuSalesCount)
        .map(([id, qty]) => ({ id: parseInt(id), qty }))
        .sort((a, b) => b.qty - a.qty);

      const fastMoving = sortedSKUsBySales.slice(0, 2).map(item => {
        const s = allSKUs.find(x => x.id === item.id);
        return { name: s?.name || `SKU ${item.id}`, qty: item.qty };
      });

      const slowMoving = allSKUs
        .filter(sku => !skuSalesCount[sku.id])
        .slice(0, 2)
        .map(sku => ({ name: sku.name, qty: 0 }));

      // Top Performing Clients
      const clientSalesMap: Record<number, number> = {};
      sales.forEach(s => {
        clientSalesMap[s.clientId] = (clientSalesMap[s.clientId] || 0) + s.revenue;
      });
      const topClients = Object.entries(clientSalesMap)
        .map(([id, rev]) => {
          const c = allClients.find(x => x.id === parseInt(id));
          return { name: c?.shopName || `Client ${id}`, revenue: rev };
        })
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 3);

      res.json({
        totalClients: allClients.length,
        totalSKUs: allSKUs.length,
        totalProductsInStock,
        weeklySales: weeklySalesTotal,
        monthlySales: monthlySalesTotal,
        overallROI,
        inventoryValue: totalInventoryValue,
        productsNearExpiryCount: expiryCount,
        outOfStockCount,
        lowStockCount,
        complianceRate,
        regionalMetrics,
        fastMoving,
        slowMoving,
        topClients,
        topMerchandisers: [
          { name: 'Demo Merchandiser', visits: 14, efficiency: '98%' }
        ]
      });
    } catch (error: any) {
      console.error('Error fetching dashboard stats:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 12. Notifications ---
  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      // Generate some live warnings on-the-fly to make notifications feel alive!
      const allSKUs = await db.select().from(skus);
      const allInv = await db.select().from(inventories);
      const liveAlerts = [];

      // Expiry warning
      const today = new Date('2026-07-19');
      for (const sku of allSKUs) {
        if (sku.expiryDate) {
          const expDate = new Date(sku.expiryDate);
          const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays <= 30) {
            liveAlerts.push({
              id: `exp-${sku.id}`,
              type: 'expiry',
              title: 'Product Expiry Alert',
              message: `SKU ${sku.skuCode} (${sku.name}) is expiring in ${diffDays} days (${sku.expiryDate})`,
              createdAt: new Date().toISOString(),
              read: false,
            });
          }
        }
      }

      // Minimum stock level
      const storeInvs = allInv.filter(i => i.locationType === 'store');
      for (const inv of storeInvs) {
        if (inv.quantity < 15) {
          const sku = allSKUs.find(s => s.id === inv.skuId);
          if (sku) {
            liveAlerts.push({
              id: `stock-${inv.id}`,
              type: 'min_stock',
              title: 'Minimum Stock Warning',
              message: `Store inventory for ${sku.name} is low: ${inv.quantity} units left`,
              createdAt: new Date().toISOString(),
              read: false,
            });
          }
        }
      }

      // Fetch saved database notifications
      const dbAlerts = await db.select().from(notifications).orderBy(desc(notifications.id));

      res.json([...liveAlerts, ...dbAlerts]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/notifications/clear', requireAuth, async (req: AuthRequest, res) => {
    try {
      await db.delete(notifications);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- 13. Audit & Reporting Logs ---
  app.get('/api/audit-logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(100);
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==========================================
  // VITE DEV SERVER & PRODUCTION ASSETS ROUTING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start listening
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al Nadir System server running on http://localhost:${PORT}`);
  });
}

startServer();
