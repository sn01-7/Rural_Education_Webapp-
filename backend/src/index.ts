import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { connectDB } from './config/database';
import { config } from './config/env';
import { errorHandler, notFound } from './middleware/errorHandler';
import { acceptLanguage } from './middleware/acceptLanguage';

import authRoutes from './routes/authRoutes';
import videoRoutes from './routes/videoRoutes';
import assignmentRoutes from './routes/assignmentRoutes';
import progressRoutes from './routes/progressRoutes';
import teacherRoutes from './routes/teacherRoutes';
import aiRoutes from './routes/aiRoutes';
import parentRoutes from './routes/parentRoutes';
import leaderboardRoutes from './routes/leaderboardRoutes';

const app = express();

// ─── Trust proxy (for rate limiter behind reverse proxies) ───
app.set('trust proxy', 1);

// ─── CORS ────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      if (config.nodeEnv === 'development') {
        callback(null, true);
        return;
      }

      if (!origin) {
        callback(null, true);
        return;
      }

      if (config.frontendUrls.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
  })
);

// ─── Body parsers ─────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// ─── Accept-Language middleware ───────────────────────────────
app.use(acceptLanguage);

// ─── Global rate limiter ──────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', globalLimiter);

// ─── Health check ─────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'EduLearn API is running 🚀', timestamp: new Date().toISOString() });
});

// ─── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api', progressRoutes); // mounts /api/subjects, /api/progress/*
app.use('/api/teacher', teacherRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/students', parentRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// ─── Serve built frontend from backend (single-server mode) ─────────
const frontendDistDir = process.env.FRONTEND_DIST_DIR || path.resolve(process.cwd(), '../dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
const frontendBuildExists = fs.existsSync(frontendIndexHtml);

if (frontendBuildExists) {
  app.use(express.static(frontendDistDir));
  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
    res.sendFile(frontendIndexHtml);
  });
}

// ─── Error handling ───────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────
const start = async () => {
  await connectDB();
  app.listen(config.port, () => {
    console.log(`\n🚀 EduLearn API running on http://localhost:${config.port}`);
    console.log(`📋 Environment: ${config.nodeEnv}`);
    console.log(`🌐 Frontend URL: ${config.frontendUrl}\n`);
  });
};

start();

export default app;
