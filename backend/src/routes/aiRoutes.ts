import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  askQuestion,
  askValidation,
  generateVideoSubtitles,
  subtitleValidation,
} from '../controllers/aiController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// 20 AI questions per hour per user
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many AI questions. Please wait before asking again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Subtitle generation: 10 requests per hour (expensive operation)
const subtitleLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many subtitle requests. Please wait before trying again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/ai/ask — students ask questions about a video
router.post(
  '/ask',
  authenticate,
  requireRole('student'),
  aiLimiter,
  askValidation,
  askQuestion,
);

// POST /api/ai/subtitles — generate subtitles for a video in any supported language
// Both students and teachers can use this
router.post(
  '/subtitles',
  authenticate,
  requireRole('student', 'teacher'),
  subtitleLimiter,
  subtitleValidation,
  generateVideoSubtitles,
);

export default router;
