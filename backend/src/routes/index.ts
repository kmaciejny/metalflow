import { Hono } from 'hono';
import { health } from './health.js';
import { inventory } from './inventory.js';
import { warehouseRoutes } from './warehouses.js';
import { auth } from './auth.js';
import { uploadRoutes } from './uploads.js';
import { discrepancyRoutes } from './discrepancies.js';
import { dashboard } from './dashboard.js';
import { market } from './market.js';
import { matches } from './matches.js';
import { billing } from './billing.js';
import { shipmentRoutes } from './shipments.js';
import { audit } from './audit.js';
import { counterpartyRoutes } from './counterparties.js';
import { orchestrator } from './orchestrator.js';
import { supabaseAuth } from '../middleware/supabase-auth.js';

const api = new Hono();

// Public routes
api.route('/health', health);
api.route('/auth', auth);

// Protected routes
api.use('/inventory/*', supabaseAuth);
api.use('/warehouses/*', supabaseAuth);
api.use('/uploads/*', supabaseAuth);
api.use('/discrepancies/*', supabaseAuth);
api.use('/dashboard/*', supabaseAuth);
api.use('/market/*', supabaseAuth);
api.use('/matches/*', supabaseAuth);
api.use('/billing/*', supabaseAuth);
api.use('/shipments/*', supabaseAuth);
api.use('/audit/*', supabaseAuth);
api.use('/counterparties/*', supabaseAuth);
api.use('/orchestrator/*', supabaseAuth);
api.route('/inventory', inventory);
api.route('/warehouses', warehouseRoutes);
api.route('/uploads', uploadRoutes);
api.route('/discrepancies', discrepancyRoutes);
api.route('/dashboard', dashboard);
api.route('/market', market);
api.route('/matches', matches);
api.route('/billing', billing);
api.route('/shipments', shipmentRoutes);
api.route('/audit', audit);
api.route('/counterparties', counterpartyRoutes);
api.route('/orchestrator', orchestrator);

export { api };
