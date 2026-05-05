import { Router } from 'express';
import { getTeacherDashboard, getStudents, getStudentProgress } from '../controllers/teacherController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireRole('teacher'));

router.get('/dashboard', getTeacherDashboard);
router.get('/students', getStudents);
router.get('/students/:studentId/progress', getStudentProgress);

export default router;
