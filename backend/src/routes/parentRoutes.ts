import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { generateParentLink, getParentReport } from '../controllers/parentController';

const router = Router();

// GET  /api/students/:studentId/parent-report?token=<shareToken>
router.get('/:studentId/parent-report', getParentReport);

// POST /api/students/:studentId/generate-parent-link  (student or teacher auth)
router.post('/:studentId/generate-parent-link', authenticate, generateParentLink);

export default router;
