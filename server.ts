import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { ensureSeeded } from './server/db/init';
import { closeDbForTests } from './server/db/schema';
import { attachAuthContext, requireCsrfOnMutation } from './server/middleware/auth';
import { apiRouter } from './server/routes/api';
import { adminRouter } from './server/routes/adminApi';

function buildCorsOriginSet(): Set<string> {
  const raw = process.env.CORS_ALLOWED_ORIGINS || '';
  const origins = raw
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return new Set(origins);
}

async function startServer() {
  ensureSeeded();

  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', true);

  const allowedOrigins = buildCorsOriginSet();
  app.use((req, res, next) => {
    const origin = req.headers.origin?.replace(/\/+$/, '');
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type,Authorization,X-Requested-With,x-admin-token'
      );
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '4mb' }));
  app.use(attachAuthContext);

  app.get(['/api/health', '/api/v1/health'], (_req, res) => {
    res.json({ status: 'ok', service: 'darticle', timestamp: new Date().toISOString() });
  });

  const avatarDir = path.resolve(process.cwd(), 'data', 'uploads', 'avatars');
  if (!fs.existsSync(avatarDir)) {
    fs.mkdirSync(avatarDir, { recursive: true });
  }
  app.get('/api/v1/uploads/avatars/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) {
      res.status(400).json({ error: 'نام فایل نامعتبر است.' });
      return;
    }
    const fullPath = path.join(avatarDir, safeName);
    if (!fullPath.startsWith(avatarDir) || !fs.existsSync(fullPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(fullPath);
  });

  app.use('/api/v1', requireCsrfOnMutation, apiRouter);
  app.use('/api/v1/admin', requireCsrfOnMutation, adminRouter);
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'مسیر API یافت نشد.' });
  });

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use('/Darticle_site', express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        ...(process.env.DISABLE_HMR === 'true'
          ? { hmr: false }
          : { hmr: { server: httpServer } }),
      },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  }

  const PORT = Number(process.env.PORT || 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Darticle server listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    httpServer.close();
    if (viteServer) {
      try {
        await viteServer.close();
      } catch {
        // ignore
      }
    }
    closeDbForTests();
    process.exit(0);
  };

  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
}

startServer().catch((err) => {
  console.error('Failed to start Darticle server:', err);
  process.exit(1);
});
