import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import aiRoutes from './routes/ai.routes.js';
import alertsRoutes from './routes/alerts.routes.js';
import authRoutes from './routes/auth.routes.js';
import healthRoutes from './routes/health.routes.js';
import plantsRoutes from './routes/plants.routes.js';
import publicRoutes from './routes/public.routes.js';
import telemetryRoutes from './routes/telemetry.routes.js';
import { ensureInitialDataSeeded } from './services/telemetry.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistPath = path.resolve(__dirname, '../client/dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');
const hasClientBundle = fs.existsSync(clientIndexPath);

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (
  process.env.CLIENT_URL ||
  'https://urjasetu.techforce4u.xyz,http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
    return true;
  }
  try {
    const { hostname, protocol } = new URL(normalized);
    if (
      protocol === 'https:' &&
      (hostname.endsWith('.vercel.app') ||
        hostname === 'techforce4u.xyz' ||
        hostname.endsWith('.techforce4u.xyz'))
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/health', healthRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/plants', plantsRoutes);
app.use('/api/sources', plantsRoutes);
app.use('/api/telemetry', telemetryRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/ai', aiRoutes);

if (hasClientBundle) {
  app.use(express.static(clientDistPath));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(clientIndexPath);
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'UrjaSetu Multi-Source Renewable Grid Monitoring API',
      docs: {
        health: '/api/health',
        auth: '/api/auth',
        plants: '/api/plants',
        telemetry: '/api/telemetry',
        alerts: '/api/alerts',
        ai: '/api/ai',
      },
    });
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

let server;

async function startServer() {
  try {
    await connectDB();
    await ensureInitialDataSeeded();
    server = app.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
