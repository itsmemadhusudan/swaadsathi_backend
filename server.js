// server.js
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import compression from 'compression';
import morgan from 'morgan';
import helmet from 'helmet';
import chatbotRoutes from './routes/chatbot.js';


dotenv.config();

const app = express();
app.set('trust proxy', 1);
app.use('/api/chat', chatbotRoutes);

// ===== Sanity checks =====
const requiredEnv = ['MONGO_URI', 'JWT_SECRET'];
for (const k of requiredEnv) {
  if (!process.env[k] || String(process.env[k]).trim() === '') {
    console.warn(`⚠️  ${k} is not set.`);
  }
}
if (process.env.KHALTI_SECRET_KEY && process.env.KHALTI_SECRET_KEY.startsWith('live_')) {
  console.warn('⚠️  Using a LIVE Khalti key in development. Ensure your RETURN_URL is publicly reachable (not localhost).');
}

// ===== Resolve paths & ensure /uploads exists =====
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// ===== CORS (allow localhost and your LAN IP) =====
const knownPorts = [3000, 4173, 5002, 5173, 5500, 8080, 4200]; // add/remove as you need
const localOrigins = [
  'http://localhost',
  'http://127.0.0.1',
  `http://${process.env.APP_URL?.replace(/^https?:\/\//, '') ?? ''}` // your LAN APP_URL
]
  .flatMap(base =>
    base
      ? knownPorts.map(p => `${base.split(':')[0]}:${base.includes(':') ? base.split(':')[2] ?? p : p}`)
      : []
  )
  .concat([
    process.env.APP_URL, // as-is, in case it already includes the port
  ])
  .filter(Boolean);

// Also allow "null" origin (Flutter Web file://, some embedded contexts)
const corsOptions = {
  origin(origin, cb) {
    if (!origin) return cb(null, true); // mobile apps / curl / Postman
    const ok = localOrigins.includes(origin) || origin.includes('192.168.') || origin.includes('localhost');
    if (ok) return cb(null, true);
    return cb(null, true); // <- loosen for now, tighten later if needed
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
};
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions)); // preflight

// ===== Core middlewares =====
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // let images load across origins
  })
);
app.use(compression());
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// ===== Static /uploads with cache/CORS headers =====
app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    next();
  },
  express.static(uploadsDir)
);

// ===== Root & health =====
app.get('/', (_req, res) => res.status(200).send('SwaadSathi API is running 🧑‍🍳'));
app.get('/api/health', (_req, res) =>
  res.status(200).json({
    ok: true,
    env: process.env.NODE_ENV || 'development',
    time: new Date().toISOString(),
    appUrl: process.env.APP_URL || null,
  })
);

// (Optional) Non-sensitive config for frontend
app.get('/api/public-config', (_req, res) =>
  res.json({
    uploadsBase: `${process.env.APP_URL || ''}/uploads`,
  })
);

// ===== Routes =====
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import productRoutes from './routes/productRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api', reviewRoutes);
app.use('/api/payments', paymentRoutes); // keep here

// ===== 404 =====
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ===== Error handler =====
app.use((err, _req, res, _next) => {
  const isProd = (process.env.NODE_ENV || 'development') === 'production';
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Payload Too Large', message: 'Uploaded file is too large.' });
  }
  console.error('💥 Unhandled error:', err);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message || 'Something went wrong',
    ...(isProd ? null : { stack: err.stack }),
  });
});

// ===== Start & graceful shutdown =====
let httpServer;

async function start() {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5002;
    const HOST = process.env.HOST || '0.0.0.0';

    httpServer = app.listen(PORT, HOST, () => {
      const appURL = process.env.APP_URL || `http://${HOST}:${PORT}`;
      console.log('========================================');
      console.log(`✅ Server running at ${appURL}`);
      console.log(`🗂  Static /uploads -> ${uploadsDir}`);
      console.log(`🔐 JWT secret set: ${!!(process.env.JWT_SECRET && process.env.JWT_SECRET.trim())}`);
      console.log(`🌱 NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
      console.log('========================================');

      // Khalti sanity hints
      if (process.env.KHALTI_SECRET_KEY && process.env.RETURN_URL?.includes('localhost')) {
        console.log('💡 Khalti RETURN_URL points to localhost. For LIVE keys, Khalti must reach it publicly (use a tunnel like ngrok).');
      }
    });

    // keep-alive tuning
    httpServer.keepAliveTimeout = 65000;
    httpServer.headersTimeout = 66000;
  } catch (e) {
    console.error('❌ Failed to start server:', e);
    process.exit(1);
  }
}

function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (!httpServer) return process.exit(0);
  httpServer.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
  setTimeout(() => {
    console.warn('Forcing shutdown...');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (r) => console.error('🔁 UnhandledRejection:', r));
process.on('uncaughtException', (e) => {
  console.error('💣 UncaughtException:', e);
  shutdown('uncaughtException');
});

start();
