import type { MiddlewareHandler } from 'hono';

const DEV_TOKEN = 'metalflow-dev-token';

export const authPlaceholder: MiddlewareHandler = async (c, next) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || authHeader !== `Bearer ${DEV_TOKEN}`) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  await next();
};
