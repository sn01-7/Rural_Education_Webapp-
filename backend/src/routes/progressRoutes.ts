import { Router } from 'express';
import { updateProgress, getMyProgress, getProgressBySubject, getSubjects, createSubject } from '../controllers/progressController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// Subjects
router.get('/subjects', authenticate, getSubjects);
router.post('/subjects', authenticate, requireRole('teacher'), createSubject);

// Progress
router.post('/progress/update', authenticate, requireRole('student'), updateProgress);
router.get('/progress/my', authenticate, requireRole('student'), getMyProgress);
router.get('/progress/subject/:subjectId', authenticate, requireRole('student'), getProgressBySubject);

export default router;
