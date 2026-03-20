import type { MiddlewareHandler } from 'hono';
import { createClient } from '@supabase/supabase-js';

const DEV_TOKEN = 'metalflow-dev-token';

/**
 * Authentication middleware that supports both:
 * 1. Supabase JWT tokens (production)
 * 2. Dev token for local development
 */
export const supabaseAuth: MiddlewareHandler = async (c, next) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader) {
    return c.json({ error: 'Unauthorized — missing Authorization header' }, 401);
  }

  const token = authHeader.replace('Bearer ', '');

  // Allow dev token in development
  if (token === DEV_TOKEN) {
    c.set('userId', '00000000-0000-0000-0000-000000000000');
    c.set('userEmail', 'operator@cumberland-agg.com');
    await next();
    return;
  }

  // Verify Supabase JWT
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    // Supabase not configured — fall back to dev token only
    return c.json({ error: 'Unauthorized — invalid token' }, 401);
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return c.json({ error: 'Unauthorized — invalid or expired token' }, 401);
    }

    c.set('userId', data.user.id);
    c.set('userEmail', data.user.email ?? '');
    await next();
  } catch {
    return c.json({ error: 'Unauthorized — token verification failed' }, 401);
  }
};
