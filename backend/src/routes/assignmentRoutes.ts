import { Router } from 'express';
import {
  createAssignment,
  getAssignmentByVideo,
  submitAssignment,
  getMySubmissions,
  getSubmission,
  uploadVoiceFeedback,
} from '../controllers/assignmentController';
import { authenticate, requireRole } from '../middleware/auth';
import { uploadAudio, handleUploadError } from '../middleware/upload';

const router = Router();

router.post('/', authenticate, requireRole('teacher'), createAssignment);
router.get('/video/:videoId', authenticate, getAssignmentByVideo);
router.post('/:id/submit', authenticate, requireRole('student'), submitAssignment);
router.get('/submissions/my', authenticate, requireRole('student'), getMySubmissions);
router.get('/submission/:submissionId', authenticate, getSubmission);
router.post(
  '/:submissionId/voice-feedback',
  authenticate,
  requireRole('teacher'),
  uploadAudio,
  handleUploadError,
  uploadVoiceFeedback
);

export default router;
