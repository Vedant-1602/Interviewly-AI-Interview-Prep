import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import http from 'http';
import path from 'path';
import { env } from './config/env.ts';
import { isGeminiConfigured } from './config/gemini.ts';
import { generalApiLimiter } from './middleware/rateLimiter.ts';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.ts';
import aiRoutes from './routes/ai.routes.ts';
import interviewRoutes from './routes/interview.routes.ts';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.allowedOrigins.includes(origin) || (!env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  app.use('/api', generalApiLimiter);
  app.use('/api', aiRoutes);
  app.use('/api', interviewRoutes);
  app.use('/api/*', notFoundHandler);

  app.use(errorHandler);
  return app;
}

export async function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Share the Express HTTP server so Vite HMR/WebSocket does not bind standalone port 24678.
        ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(env.rootDir, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  return httpServer.listen(env.port, '0.0.0.0', () => {
    console.log(
      `AI Resume Builder & Interviewly server running on http://localhost:${env.port} (Gemini AI: ${
        isGeminiConfigured() ? `Configured [${env.geminiModel}]` : 'API Key Not Configured'
      })`
    );
  });
}
