import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getLeaderboard, getMyGamification } from '../controllers/leaderboardController';

const router = Router();

// GET /api/leaderboard?scope=school&schoolId=xxx
router.get('/', authenticate, getLeaderboard);
router.get('/me/gamification', authenticate, getMyGamification);

export default router;
