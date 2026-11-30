// server/app.js
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { extractUser } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sanitizeInputs } from './middleware/validationMiddleware.js';

import healthRoute from './routes/healthRoute.js';
import equipmentRoute from './routes/equipmentRoute.js';
import bookingRoute from './routes/bookingRoute.js';
import requestRoute from './routes/requestRoute.js';
import optimiserRoute from './routes/optimiserRoute.js';
import userRoute from './routes/userRoute.js';
import assistantRoute from './routes/assistantRoute.js';
import conflictRoute from './routes/conflictRoute.js';
import allocationRoute from './routes/allocationRoute.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 0. Gzip & Deflate Response Compression
app.use(compression());

// 1. Security Headers with Helmet and Strict Content-Security-Policy (CSP)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  xContentTypeOptions: true,
  xFrameOptions: { action: 'deny' },
  xDnsPrefetchControl: { allow: false }
}));

// 2. Restricted CORS Configuration
const rawAllowedOrigin = process.env.ALLOWED_ORIGIN || process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const allowedOrigins = rawAllowedOrigin.split(',').map(o => o.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests without origin header (e.g. server-to-server, supertest, curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS request blocked by security policy'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-role', 'x-user-id'],
  credentials: true,
  maxAge: 86400
}));

// 3. Request Body Size Limits to prevent DoS attacks
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

// 4. Rate Limiting
// General API Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again after 15 minutes.',
      code: 'RATE_LIMIT_EXCEEDED'
    }
  }
});
app.use('/api', apiLimiter);

// Stricter Rate Limiter for AI / GenAI Endpoints
export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Stricter limit on AI endpoints
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'AI request rate limit reached. Please try again after 15 minutes.',
      code: 'AI_RATE_LIMIT_EXCEEDED'
    }
  }
});

// 5. Global Input Sanitization Middleware
app.use(sanitizeInputs);

// 6. User Extraction & Context Middleware
app.use(extractUser);

// 7. API Routes (with stricter rate limiter applied to AI endpoints)
app.use('/api', healthRoute);
app.use('/api/equipment', equipmentRoute);
app.use('/api/bookings', bookingRoute);
app.use('/api/requests', requestRoute);
app.use('/api/optimiser', optimiserRoute);
app.use('/api/users', userRoute);
app.use('/api/assistant', aiRateLimiter, assistantRoute);
app.use('/api/conflicts', conflictRoute);
app.use('/api/allocations', allocationRoute);

// 8. Serve built frontend in single-service deployment with caching headers
const distPath = path.join(__dirname, '../dist');

app.use(express.static(distPath, {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res, filePath) => {
    // Content-hashed assets inside /assets/ can be cached immutably
    if (filePath.includes(path.sep + 'assets' + path.sep)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      // Root files (index.html, manifest, favicon) should revalidate immediately
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  }
}));

// Fallback to index.html for client-side SPA routing
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.sendFile(path.join(distPath, 'index.html'), err => {
    if (err) {
      res.status(200).send(`
        <!DOCTYPE html>
        <html lang="en">
          <head><title>LabLink API</title><meta charset="UTF-8"></head>
          <body style="font-family:sans-serif;padding:2rem;line-height:1.6;">
            <h1>LabLink — Making College Laboratories More Accessible</h1>
            <p>API Server is running. Frontend build pending (run <code>npm run build</code>).</p>
            <p><a href="/api/health">Check /api/health</a> | <a href="/api/equipment">Browse /api/equipment</a></p>
          </body>
        </html>
      `);
    }
  });
});

// 9. 404 Handler for undefined API endpoints
app.use('/api', (req, res, next) => {
  return next({
    statusCode: 404,
    message: `API endpoint ${req.method} ${req.originalUrl} not found.`,
    code: 'NOT_FOUND'
  });
});

// 10. Central Error Handler (never leaks stack traces)
app.use(errorHandler);

export default app;
