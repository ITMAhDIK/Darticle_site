import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { ensureSeeded } from './server/db/init';
import { closeDbForTests } from './server/db/schema';
import { attachAuthContext, requireCsrfOnMutation } from './server/middleware/auth';
import { apiRouter } from './server/routes/api';
import { adminRouter } from './server/routes/adminApi';

async function startServer() {
  ensureSeeded();

  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));
  app.use(attachAuthContext);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'darticle', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1', requireCsrfOnMutation, apiRouter);
  app.use('/api/v1/admin', requireCsrfOnMutation, adminRouter);

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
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

  const PORT = 3000;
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
