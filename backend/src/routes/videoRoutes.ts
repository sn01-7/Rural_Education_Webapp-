import { Router } from 'express';
import {
  getVideos,
  getVideo,
  streamVideo,
  uploadVideo,
  updateVideo,
  deleteVideo,
  getMyVideos,
} from '../controllers/videoController';
import { authenticate, requireRole } from '../middleware/auth';
import { uploadVideo as uploadVideoMiddleware, handleUploadError } from '../middleware/upload';

const router = Router();

// Public + student routes
router.get('/', authenticate, getVideos);
router.get('/teacher/mine', authenticate, requireRole('teacher'), getMyVideos);
router.get('/stream/:id', streamVideo);
router.get('/:id', authenticate, getVideo);

// Teacher-only routes
router.post(
  '/upload',
  authenticate,
  requireRole('teacher'),
  uploadVideoMiddleware,
  handleUploadError,
  uploadVideo
);
router.put('/:id', authenticate, requireRole('teacher'), updateVideo);
router.delete('/:id', authenticate, requireRole('teacher'), deleteVideo);

export default router;
