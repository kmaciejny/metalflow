# MetalFlow — Production Deployment Guide

## Architecture

- **Frontend**: Vercel (Next.js)
- **Backend**: Railway / Render / Fly.io (Node.js)
- **Database**: Supabase PostgreSQL (or Neon)
- **Cache**: Upstash Redis
- **Auth**: Supabase Auth

## Environment Variables

### Frontend (Vercel)

```
NEXT_PUBLIC_API_URL=https://api.metalflow.app/api
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### Backend (Railway/Render)

```
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
PORT=4000
FRONTEND_URL=https://metalflow.app
NODE_ENV=production
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

## Deployment Steps

### 1. Database (Supabase)

1. Create a new Supabase project
2. Copy the connection string to `DATABASE_URL`
3. Enable Auth and configure email provider
4. Run schema push: `DATABASE_URL=... pnpm db:push`
5. Optionally run seed: `DATABASE_URL=... pnpm db:seed`

### 2. Redis (Upstash)

1. Create an Upstash Redis database
2. Copy the Redis URL to `REDIS_URL`

### 3. Backend (Railway)

1. Connect your GitHub repo
2. Set root directory to `metalflow/backend`
3. Set build command: `pnpm build`
4. Set start command: `node dist/index.js`
5. Add all environment variables

### 4. Frontend (Vercel)

1. Import project from GitHub
2. Set root directory to `metalflow/frontend`
3. Framework preset: Next.js
4. Add environment variables
5. Deploy

## Domain Setup

- Frontend: `metalflow.app` → Vercel
- Backend: `api.metalflow.app` → Railway/Render
