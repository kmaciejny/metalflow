import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { sql, eq } from 'drizzle-orm';
import {
  users,
  warehouses,
  counterparties,
  inventoryItems,
  trades,
  shipments,
  counterpartyReviews,
} from './schema/index.js';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const client = postgres(DATABASE_URL);
const db = drizzle(client);

async function seed() {
  console.log('Seeding database...');

  // Truncate all tables in reverse FK order
  await db.execute(sql`TRUNCATE counterparty_reviews, shipments, trades, inventory_items, counterparties, warehouses, users, agent_tasks, uploads, discrepancies, market_reports, match_suggestions, billing_plans, subscriptions CASCADE`);

  // ─── Operator 1: Cumberland River Aggregates ───
  const [user1] = await db
    .insert(users)
    .values({
      email: 'operator@cumberland-agg.com',
      name: 'Jake Cumberland',
      role: 'operator',
    })
    .returning();

  const [wh1] = await db
    .insert(warehouses)
    .values({
      name: 'Cumberland River Aggregates',
      addressLine1: '1200 River Road',
      city: 'New Johnsonville',
      state: 'TN',
      zip: '37134',
      lat: '36.0212',
      lng: '-87.9667',
      capacityTons: '50000.00',
      ownerId: user1.id,
    })
    .returning();

  console.log(`[1] ${user1.name} — ${wh1.name}`);

  // ─── Operator 2: Chattanooga Stone & Gravel ───
  const [user2] = await db
    .insert(users)
    .values({
      email: 'ops@chattstone.com',
      name: 'Maria Chen',
      role: 'operator',
    })
    .returning();

  const [wh2] = await db
    .insert(warehouses)
    .values({
      name: 'Chattanooga Stone & Gravel',
      addressLine1: '450 Quarry Blvd',
      city: 'Chattanooga',
      state: 'TN',
      zip: '37402',
      lat: '35.0456',
      lng: '-85.3097',
      capacityTons: '35000.00',
      ownerId: user2.id,
    })
    .returning();

  console.log(`[2] ${user2.name} — ${wh2.name}`);

  // ─── Operator 3: Mississippi River Materials ───
  const [user3] = await db
    .insert(users)
    .values({
      email: 'admin@msrivermaterials.com',
      name: 'Darnell Washington',
      role: 'admin',
    })
    .returning();

  const [wh3] = await db
    .insert(warehouses)
    .values({
      name: 'Mississippi River Materials',
      addressLine1: '88 Barge Landing',
      city: 'Memphis',
      state: 'TN',
      zip: '38103',
      lat: '35.1495',
      lng: '-90.0490',
      capacityTons: '75000.00',
      ownerId: user3.id,
    })
    .returning();

  console.log(`[3] ${user3.name} — ${wh3.name}`);

  // ─── Operator 4: Blue Ridge Aggregates ───
  const [user4] = await db
    .insert(users)
    .values({
      email: 'warehouse@blueridgeagg.com',
      name: 'Sarah Mitchell',
      role: 'operator',
    })
    .returning();

  const [wh4] = await db
    .insert(warehouses)
    .values({
      name: 'Blue Ridge Aggregates',
      addressLine1: '220 Mountain Pass Rd',
      city: 'Knoxville',
      state: 'TN',
      zip: '37902',
      lat: '35.9606',
      lng: '-83.9207',
      capacityTons: '28000.00',
      ownerId: user4.id,
    })
    .returning();

  console.log(`[4] ${user4.name} — ${wh4.name}`);

  // ─── Operator 5: Gulf Coast Steel Depot ───
  const [user5] = await db
    .insert(users)
    .values({
      email: 'ops@gulfcoaststeel.com',
      name: 'Carlos Reyes',
      role: 'operator',
    })
    .returning();

  const [wh5] = await db
    .insert(warehouses)
    .values({
      name: 'Gulf Coast Steel Depot',
      addressLine1: '5800 Ship Channel Blvd',
      city: 'Houston',
      state: 'TX',
      zip: '77011',
      lat: '29.7604',
      lng: '-95.3698',
      capacityTons: '60000.00',
      ownerId: user5.id,
    })
    .returning();

  console.log(`[5] ${user5.name} — ${wh5.name}`);

  // ─── Operator 6: Pittsburgh Metals Exchange ───
  const [user6] = await db
    .insert(users)
    .values({
      email: 'admin@pghmetals.com',
      name: 'Emily Kowalski',
      role: 'admin',
    })
    .returning();

  const [wh6] = await db
    .insert(warehouses)
    .values({
      name: 'Pittsburgh Metals Exchange',
      addressLine1: '120 Steel Plaza Way',
      city: 'Pittsburgh',
      state: 'PA',
      zip: '15222',
      lat: '40.4406',
      lng: '-79.9959',
      capacityTons: '45000.00',
      ownerId: user6.id,
    })
    .returning();

  console.log(`[6] ${user6.name} — ${wh6.name}`);

  // ─── Counterparties ───
  const [buyer1] = await db
    .insert(counterparties)
    .values({
      name: 'Nashville Ready Mix Co.',
      type: 'buyer',
      contactEmail: 'purchasing@nashvillereadymix.com',
      contactPhone: '615-555-0142',
      addressCity: 'Nashville',
      addressState: 'TN',
    })
    .returning();

  const [buyer2] = await db
    .insert(counterparties)
    .values({
      name: 'Memphis Concrete Works',
      type: 'buyer',
      contactEmail: 'orders@memphisconcrete.com',
      contactPhone: '901-555-0233',
      addressCity: 'Memphis',
      addressState: 'TN',
    })
    .returning();

  const [buyer3] = await db
    .insert(counterparties)
    .values({
      name: 'ATL Construction Supply',
      type: 'buyer',
      contactEmail: 'procurement@atlconstruction.com',
      contactPhone: '404-555-0377',
      addressCity: 'Atlanta',
      addressState: 'GA',
    })
    .returning();

  const [seller1] = await db
    .insert(counterparties)
    .values({
      name: 'River Valley Dredging LLC',
      type: 'seller',
      contactEmail: 'ops@rivervalleydredging.com',
      contactPhone: '931-555-0198',
      addressCity: 'Camden',
      addressState: 'TN',
    })
    .returning();

  const [bothParty] = await db
    .insert(counterparties)
    .values({
      name: 'Southeastern Materials Exchange',
      type: 'both',
      contactEmail: 'trade@semexchange.com',
      contactPhone: '615-555-0500',
      addressCity: 'Nashville',
      addressState: 'TN',
    })
    .returning();

  const [metalBuyer1] = await db
    .insert(counterparties)
    .values({
      name: 'Texas Steel Fabricators',
      type: 'buyer',
      contactEmail: 'purchasing@txsteelfab.com',
      contactPhone: '713-555-0488',
      addressCity: 'Houston',
      addressState: 'TX',
    })
    .returning();

  const [metalBuyer2] = await db
    .insert(counterparties)
    .values({
      name: 'Midwest Manufacturing Corp',
      type: 'buyer',
      contactEmail: 'orders@midwestmfg.com',
      contactPhone: '312-555-0622',
      addressCity: 'Chicago',
      addressState: 'IL',
    })
    .returning();

  console.log(`Created ${7} counterparties`);

  // ─── Inventory: Warehouse 1 — Cumberland River ───
  const inv1Data = [
    { materialName: 'Concrete Sand (ASTM C33)', materialCode: 'CS-33', quantity: '4500.0000', pricePerUnit: '12.50', locationInYard: 'Pile North' },
    { materialName: 'Mason Sand', materialCode: 'MS-01', quantity: '1200.0000', pricePerUnit: '18.00', locationInYard: 'Pile East' },
    { materialName: '#57 Limestone', materialCode: 'LS-57', quantity: '3200.0000', pricePerUnit: '16.75', locationInYard: 'Bin A1' },
    { materialName: '#67 Limestone', materialCode: 'LS-67', quantity: '2800.0000', pricePerUnit: '15.50', locationInYard: 'Bin A2' },
    { materialName: 'Pea Gravel', materialCode: 'PG-01', quantity: '800.0000', pricePerUnit: '22.00', locationInYard: 'Bin B1' },
    { materialName: 'Rip Rap (Class B)', materialCode: 'RR-B', quantity: '1500.0000', pricePerUnit: '28.00', locationInYard: 'Pile South' },
    { materialName: 'Fill Sand', materialCode: 'FS-01', quantity: '6000.0000', pricePerUnit: '8.50', locationInYard: 'Pile West' },
    { materialName: '#4 Limestone', materialCode: 'LS-04', quantity: '900.0000', pricePerUnit: '17.25', locationInYard: 'Bin A3' },
  ];

  const items1 = await db
    .insert(inventoryItems)
    .values(inv1Data.map((item) => ({ ...item, warehouseId: wh1.id, unit: 'ton' as const, status: 'available' as const, lastCountedAt: new Date() })))
    .returning();

  // ─── Inventory: Warehouse 2 — Chattanooga Stone ───
  const inv2Data = [
    { materialName: '#57 Limestone', materialCode: 'LS-57', quantity: '5600.0000', pricePerUnit: '15.25', locationInYard: 'Bay 1' },
    { materialName: '#67 Limestone', materialCode: 'LS-67', quantity: '4100.0000', pricePerUnit: '14.00', locationInYard: 'Bay 2' },
    { materialName: 'Crusher Run', materialCode: 'CR-01', quantity: '7200.0000', pricePerUnit: '11.50', locationInYard: 'Bay 3' },
    { materialName: 'Rip Rap (Class A)', materialCode: 'RR-A', quantity: '2400.0000', pricePerUnit: '32.00', locationInYard: 'Pile A' },
    { materialName: '#4 Limestone', materialCode: 'LS-04', quantity: '1800.0000', pricePerUnit: '16.00', locationInYard: 'Bay 4' },
    { materialName: 'Screenings', materialCode: 'SC-01', quantity: '3300.0000', pricePerUnit: '9.75', locationInYard: 'Pile B' },
  ];

  const items2 = await db
    .insert(inventoryItems)
    .values(inv2Data.map((item) => ({ ...item, warehouseId: wh2.id, unit: 'ton' as const, status: 'available' as const, lastCountedAt: new Date() })))
    .returning();

  // ─── Inventory: Warehouse 3 — Mississippi River Materials ───
  const inv3Data = [
    { materialName: 'Concrete Sand (ASTM C33)', materialCode: 'CS-33', quantity: '12000.0000', pricePerUnit: '11.00', locationInYard: 'Barge Dock North' },
    { materialName: 'Fill Sand', materialCode: 'FS-01', quantity: '18000.0000', pricePerUnit: '7.25', locationInYard: 'Stockpile A' },
    { materialName: 'Pea Gravel', materialCode: 'PG-01', quantity: '3500.0000', pricePerUnit: '20.50', locationInYard: 'Bin 1' },
    { materialName: 'River Rock (3-5")', materialCode: 'RR-35', quantity: '8500.0000', pricePerUnit: '25.00', locationInYard: 'Stockpile B' },
    { materialName: '#57 Limestone', materialCode: 'LS-57', quantity: '6000.0000', pricePerUnit: '14.50', locationInYard: 'Bin 2' },
    { materialName: 'Base Gravel', materialCode: 'BG-01', quantity: '9200.0000', pricePerUnit: '10.00', locationInYard: 'Stockpile C' },
    { materialName: 'Washed Gravel', materialCode: 'WG-01', quantity: '4800.0000', pricePerUnit: '19.00', locationInYard: 'Bin 3' },
  ];

  const items3 = await db
    .insert(inventoryItems)
    .values(inv3Data.map((item) => ({ ...item, warehouseId: wh3.id, unit: 'ton' as const, status: 'available' as const, lastCountedAt: new Date() })))
    .returning();

  // ─── Inventory: Warehouse 4 — Blue Ridge ───
  const inv4Data = [
    { materialName: '#57 Limestone', materialCode: 'LS-57', quantity: '2800.0000', pricePerUnit: '17.50', locationInYard: 'Quarry Face East' },
    { materialName: 'Crusher Run', materialCode: 'CR-01', quantity: '4500.0000', pricePerUnit: '12.00', locationInYard: 'Stockpile 1' },
    { materialName: 'Rip Rap (Class B)', materialCode: 'RR-B', quantity: '1900.0000', pricePerUnit: '30.00', locationInYard: 'Pile East' },
    { materialName: '#4 Limestone', materialCode: 'LS-04', quantity: '3100.0000', pricePerUnit: '18.50', locationInYard: 'Bin Alpha' },
    { materialName: 'Concrete Sand (ASTM C33)', materialCode: 'CS-33', quantity: '2200.0000', pricePerUnit: '13.75', locationInYard: 'Stockpile 2' },
  ];

  const items4 = await db
    .insert(inventoryItems)
    .values(inv4Data.map((item) => ({ ...item, warehouseId: wh4.id, unit: 'ton' as const, status: 'available' as const, lastCountedAt: new Date() })))
    .returning();

  // ─── Inventory: Warehouse 5 — Gulf Coast Steel Depot ───
  const inv5Data = [
    { materialName: 'Hot-Rolled Steel Coil', materialCode: 'HRC-01', quantity: '2500.0000', pricePerUnit: '680.00', locationInYard: 'Bay A1', materialCategory: 'steel' as const },
    { materialName: 'Cold-Rolled Steel Sheet', materialCode: 'CRS-01', quantity: '1200.0000', pricePerUnit: '780.00', locationInYard: 'Bay A2', materialCategory: 'steel' as const },
    { materialName: 'Aluminum Sheet 6061', materialCode: 'AL-6061', quantity: '800.0000', pricePerUnit: '2400.00', locationInYard: 'Bay B1', materialCategory: 'aluminum' as const },
    { materialName: 'Aluminum Extrusion', materialCode: 'AL-EXT', quantity: '400.0000', pricePerUnit: '2800.00', locationInYard: 'Bay B2', materialCategory: 'aluminum' as const },
    { materialName: 'Copper Cathode', materialCode: 'CU-CAT', quantity: '300.0000', pricePerUnit: '8500.00', locationInYard: 'Secure Vault 1', materialCategory: 'copper' as const },
    { materialName: 'Rebar #4', materialCode: 'RB-04', quantity: '3500.0000', pricePerUnit: '620.00', locationInYard: 'Yard South', materialCategory: 'steel' as const },
  ];

  const items5 = await db
    .insert(inventoryItems)
    .values(inv5Data.map((item) => ({ ...item, warehouseId: wh5.id, unit: 'ton' as const, status: 'available' as const, lastCountedAt: new Date() })))
    .returning();

  // ─── Inventory: Warehouse 6 — Pittsburgh Metals Exchange ───
  const inv6Data = [
    { materialName: 'Structural Steel I-Beam', materialCode: 'SS-IB', quantity: '1800.0000', pricePerUnit: '750.00', locationInYard: 'Rack A', materialCategory: 'steel' as const },
    { materialName: 'Steel Plate', materialCode: 'SP-01', quantity: '2200.0000', pricePerUnit: '700.00', locationInYard: 'Rack B', materialCategory: 'steel' as const },
    { materialName: 'Galvanized Steel Coil', materialCode: 'GSC-01', quantity: '900.0000', pricePerUnit: '850.00', locationInYard: 'Rack C', materialCategory: 'steel' as const },
    { materialName: 'Aluminum Billet', materialCode: 'AL-BIL', quantity: '600.0000', pricePerUnit: '2600.00', locationInYard: 'Bay 1', materialCategory: 'aluminum' as const },
    { materialName: 'Stainless Steel 304', materialCode: 'SS-304', quantity: '450.0000', pricePerUnit: '3200.00', locationInYard: 'Rack D', materialCategory: 'steel' as const },
  ];

  const items6 = await db
    .insert(inventoryItems)
    .values(inv6Data.map((item) => ({ ...item, warehouseId: wh6.id, unit: 'ton' as const, status: 'available' as const, lastCountedAt: new Date() })))
    .returning();

  console.log(`Created inventory: WH1=${items1.length}, WH2=${items2.length}, WH3=${items3.length}, WH4=${items4.length}, WH5=${items5.length}, WH6=${items6.length}`);

  // ─── Trades ───
  const allTrades = await db
    .insert(trades)
    .values([
      {
        inventoryItemId: items1[0].id, // Cumberland — Concrete Sand
        counterpartyId: buyer1.id,
        quantity: '500.0000',
        unit: 'ton',
        pricePerUnit: '12.50',
        totalPrice: '6250.00',
        status: 'confirmed',
        tradedAt: new Date(),
      },
      {
        inventoryItemId: items1[2].id, // Cumberland — #57 Limestone
        counterpartyId: buyer1.id,
        quantity: '200.0000',
        unit: 'ton',
        pricePerUnit: '16.75',
        totalPrice: '3350.00',
        status: 'draft',
      },
      {
        inventoryItemId: items3[0].id, // Mississippi — Concrete Sand
        counterpartyId: buyer2.id,
        quantity: '2000.0000',
        unit: 'ton',
        pricePerUnit: '11.00',
        totalPrice: '22000.00',
        status: 'confirmed',
        tradedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        inventoryItemId: items3[3].id, // Mississippi — River Rock
        counterpartyId: buyer2.id,
        quantity: '1500.0000',
        unit: 'ton',
        pricePerUnit: '25.00',
        totalPrice: '37500.00',
        status: 'pending',
      },
      {
        inventoryItemId: items2[0].id, // Chattanooga — #57 Limestone
        counterpartyId: buyer3.id,
        quantity: '800.0000',
        unit: 'ton',
        pricePerUnit: '15.25',
        totalPrice: '12200.00',
        status: 'confirmed',
        tradedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        inventoryItemId: items2[2].id, // Chattanooga — Crusher Run
        counterpartyId: bothParty.id,
        quantity: '1200.0000',
        unit: 'ton',
        pricePerUnit: '11.50',
        totalPrice: '13800.00',
        status: 'fulfilled',
        tradedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        inventoryItemId: items4[0].id, // Blue Ridge — #57 Limestone
        counterpartyId: buyer3.id,
        quantity: '400.0000',
        unit: 'ton',
        pricePerUnit: '17.50',
        totalPrice: '7000.00',
        status: 'pending',
      },
    ])
    .returning();

  // Metal trades
  const metalTrades = await db
    .insert(trades)
    .values([
      {
        inventoryItemId: items5[0].id, // Gulf Coast — HRC
        counterpartyId: metalBuyer1.id,
        quantity: '500.0000',
        unit: 'ton',
        pricePerUnit: '680.00',
        totalPrice: '340000.00',
        status: 'confirmed',
        tradedAt: new Date(),
      },
      {
        inventoryItemId: items5[4].id, // Gulf Coast — Copper Cathode
        counterpartyId: metalBuyer1.id,
        quantity: '50.0000',
        unit: 'ton',
        pricePerUnit: '8500.00',
        totalPrice: '425000.00',
        status: 'pending',
      },
      {
        inventoryItemId: items6[0].id, // Pittsburgh — I-Beam
        counterpartyId: metalBuyer2.id,
        quantity: '300.0000',
        unit: 'ton',
        pricePerUnit: '750.00',
        totalPrice: '225000.00',
        status: 'confirmed',
        tradedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        inventoryItemId: items6[1].id, // Pittsburgh — Steel Plate
        counterpartyId: metalBuyer2.id,
        quantity: '400.0000',
        unit: 'ton',
        pricePerUnit: '700.00',
        totalPrice: '280000.00',
        status: 'fulfilled',
        tradedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      },
    ])
    .returning();

  console.log(`Created ${allTrades.length + metalTrades.length} trades`);

  // ─── Shipments ───
  const allShipments = await db
    .insert(shipments)
    .values([
      {
        tradeId: allTrades[0].id,
        warehouseId: wh1.id,
        counterpartyId: buyer1.id,
        materialName: 'Concrete Sand (ASTM C33)',
        quantity: '500.0000',
        unit: 'ton',
        status: 'pending',
        carrierName: 'Tennessee Freight Lines',
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      },
      {
        tradeId: allTrades[2].id,
        warehouseId: wh3.id,
        counterpartyId: buyer2.id,
        materialName: 'Concrete Sand (ASTM C33)',
        quantity: '2000.0000',
        unit: 'ton',
        status: 'in_transit',
        carrierName: 'Delta Barge Services',
        scheduledAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        loadedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        tradeId: allTrades[5].id,
        warehouseId: wh2.id,
        counterpartyId: bothParty.id,
        materialName: 'Crusher Run',
        quantity: '1200.0000',
        unit: 'ton',
        status: 'delivered',
        carrierName: 'Appalachian Haulers',
        scheduledAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
        loadedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000),
        deliveredAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        tradeId: allTrades[4].id,
        warehouseId: wh2.id,
        counterpartyId: buyer3.id,
        materialName: '#57 Limestone',
        quantity: '800.0000',
        unit: 'ton',
        status: 'loading',
        carrierName: 'Southeastern Logistics',
        scheduledAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      },
    ])
    .returning();

  // Metal shipments
  const metalShipments = await db
    .insert(shipments)
    .values([
      {
        tradeId: metalTrades[0].id,
        warehouseId: wh5.id,
        counterpartyId: metalBuyer1.id,
        materialName: 'Hot-Rolled Steel Coil',
        quantity: '500.0000',
        unit: 'ton',
        status: 'pending',
        carrierName: 'Gulf Coast Flatbed Express',
        scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        tradeId: metalTrades[2].id,
        warehouseId: wh6.id,
        counterpartyId: metalBuyer2.id,
        materialName: 'Structural Steel I-Beam',
        quantity: '300.0000',
        unit: 'ton',
        status: 'in_transit',
        carrierName: 'Steel Belt Haulers',
        scheduledAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        loadedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        tradeId: metalTrades[3].id,
        warehouseId: wh6.id,
        counterpartyId: metalBuyer2.id,
        materialName: 'Steel Plate',
        quantity: '400.0000',
        unit: 'ton',
        status: 'delivered',
        carrierName: 'Steel Belt Haulers',
        scheduledAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        loadedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        deliveredAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      },
    ])
    .returning();

  console.log(`Created ${allShipments.length + metalShipments.length} shipments`);
  // ─── Counterparty Reviews ───
  await db.insert(counterpartyReviews).values([
    { counterpartyId: buyer1.id, tradeId: allTrades[0].id, reviewerUserId: user1.id, rating: 5, onTimeDelivery: true, qualityAccurate: true, communicationRating: 5, notes: 'Excellent partner, always reliable' },
    { counterpartyId: buyer1.id, tradeId: allTrades[1].id, reviewerUserId: user1.id, rating: 4, onTimeDelivery: true, qualityAccurate: true, communicationRating: 4, notes: 'Good communication on orders' },
    { counterpartyId: buyer2.id, tradeId: allTrades[2].id, reviewerUserId: user3.id, rating: 4, onTimeDelivery: true, qualityAccurate: true, communicationRating: 3, notes: 'Reliable but slow to respond' },
    { counterpartyId: buyer3.id, tradeId: allTrades[4].id, reviewerUserId: user2.id, rating: 5, onTimeDelivery: true, qualityAccurate: true, communicationRating: 5, notes: 'Top-tier buyer, fast payment' },
    { counterpartyId: buyer3.id, tradeId: allTrades[6].id, reviewerUserId: user4.id, rating: 4, onTimeDelivery: false, qualityAccurate: true, communicationRating: 4, notes: 'Good but delivery was delayed' },
    { counterpartyId: bothParty.id, tradeId: allTrades[5].id, reviewerUserId: user2.id, rating: 3, onTimeDelivery: true, qualityAccurate: false, communicationRating: 3, notes: 'Quality slightly below expectations' },
    { counterpartyId: seller1.id, reviewerUserId: user1.id, rating: 4, onTimeDelivery: true, qualityAccurate: true, communicationRating: 4, notes: 'Good supplier for river materials' },
    { counterpartyId: metalBuyer1.id, tradeId: metalTrades[0].id, reviewerUserId: user5.id, rating: 5, onTimeDelivery: true, qualityAccurate: true, communicationRating: 5, notes: 'Excellent steel buyer, prompt payment' },
    { counterpartyId: metalBuyer2.id, tradeId: metalTrades[2].id, reviewerUserId: user6.id, rating: 4, onTimeDelivery: true, qualityAccurate: true, communicationRating: 4, notes: 'Reliable Midwest manufacturer' },
    { counterpartyId: metalBuyer2.id, tradeId: metalTrades[3].id, reviewerUserId: user6.id, rating: 5, onTimeDelivery: true, qualityAccurate: true, communicationRating: 5, notes: 'Great repeat customer' },
  ]);

  // Update trust scores for all counterparties
  for (const cp of [buyer1, buyer2, buyer3, bothParty, seller1, metalBuyer1, metalBuyer2]) {
    const [stats] = await db
      .select({
        avgRating: sql<string>`AVG(${counterpartyReviews.rating})`,
        reviewCount: sql<number>`COUNT(*)::int`,
      })
      .from(counterpartyReviews)
      .where(eq(counterpartyReviews.counterpartyId, cp.id));

    if (stats.reviewCount > 0) {
      await db
        .update(counterparties)
        .set({
          trustScore: Number(stats.avgRating).toFixed(2),
          totalReviews: stats.reviewCount,
        })
        .where(eq(counterparties.id, cp.id));
    }
  }

  console.log('Created 10 counterparty reviews with trust scores');
  console.log('Seed complete!');
  await client.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
