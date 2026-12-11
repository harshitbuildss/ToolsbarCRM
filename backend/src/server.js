import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { clerkMiddleware } from '@clerk/express';

import { connectDB, getDbStatus } from './config/db.js';
import { isClerkConfigured } from './middleware/auth.middleware.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import clientRoutes from './routes/client.routes.js';
import v1Routes from './routes/v1.routes.js';
import cloudRoutes from './routes/cloud.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

const allowedOrigins = new Set([
  'https://toolsbar.in',
  'https://www.toolsbar.in',
  'https://toolsbarcrm.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  ...(process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
    : [])
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || origin.startsWith('chrome-extension://') || allowedOrigins.has(origin) || process.env.CORS_ORIGIN === '*') {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Raw body for Clerk webhook verification
app.use('/api/auth/webhook/clerk', express.raw({ type: 'application/json' }));

// Standard JSON parsing
app.use(express.json({ limit: '5mb' }));

// Attach Clerk middleware if keys are configured
if (isClerkConfigured()) {
  app.use(clerkMiddleware());
  console.log('🔐 Clerk Authentication Middleware: ENABLED');
} else {
  console.log('⚠️  Clerk Authentication: Keys not configured yet (running in Preview Auth fallback mode)');
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    clerkConfigured: isClerkConfigured(),
    db: getDbStatus(),
    timestamp: new Date().toISOString()
  });
});

// Guard API routes & ensure MongoDB connection in serverless environments
app.use('/api', async (req, res, next) => {
  if (!getDbStatus().connected) {
    await connectDB();
  }
  if (req.path === '/auth/status') return next();
  if (!getDbStatus().connected) {
    const hasUri = Boolean(process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('<username>'));
    return res.status(503).json({
      error: hasUri
        ? 'Database connection temporarily unavailable. Please refresh and try again.'
        : 'MongoDB is not connected. Please set your MONGODB_URI in environment variables.'
    });
  }
  next();
});

// Mount Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/client', clientRoutes);
app.use('/api/v1', v1Routes);
app.use('/api/cloud', cloudRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// Start Server locally (skip listen on Vercel Serverless)
if (!process.env.VERCEL) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`===============================================`);
      console.log(`🚀 Toolsbar CMS (MongoDB + Clerk) running on port ${PORT}`);
      console.log(`👉 Health check: http://localhost:${PORT}/health`);
      console.log(`===============================================`);
    });
  });
}

export default app;
