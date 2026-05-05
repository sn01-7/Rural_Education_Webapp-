import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { cloudinary } from '../config/cloudinary';
import { hasRealCloudinaryConfig } from '../config/env';

const uploadsRoot = path.resolve(process.cwd(), 'uploads');
const uploadsVideosDir = path.join(uploadsRoot, 'videos');
const uploadsThumbnailsDir = path.join(uploadsRoot, 'thumbnails');
const uploadsAudioDir = path.join(uploadsRoot, 'audio');

for (const dir of [uploadsRoot, uploadsVideosDir, uploadsThumbnailsDir, uploadsAudioDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}


const cloudinaryEnabled = hasRealCloudinaryConfig();

const videoStorage = cloudinaryEnabled
  ? new CloudinaryStorage({
      cloudinary,
      params: {
        folder: 'rural-education/videos',
        resource_type: 'video',
        allowed_formats: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v', '3gp', 'flv', 'wmv'],
        transformation: [{ quality: 'auto' }],
      } as Record<string, unknown>,
    })
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadsVideosDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || '.mp4';
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext.toLowerCase()}`);
      },
    });

const thumbnailStorage = cloudinaryEnabled
  ? new CloudinaryStorage({
      cloudinary,
      params: {
        folder: 'rural-education/thumbnails',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 640, height: 360, crop: 'fill', quality: 'auto' }],
      } as Record<string, unknown>,
    })
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadsThumbnailsDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || '.jpg';
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext.toLowerCase()}`);
      },
    });

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedVideoTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/webm', 'video/x-flv', 'video/x-ms-wmv'];
  const allowedVideoExt = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.3gp', '.flv', '.wmv'];
  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  const isVideo = file.mimetype.startsWith('video/') || allowedVideoTypes.includes(file.mimetype) || allowedVideoExt.includes(ext);
  const isImage = allowedImageTypes.includes(file.mimetype);

  if (isVideo || isImage) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`));
  }
};

// 1 GB limit for videos
export const uploadVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 1024 * 1024 * 1024 },
  fileFilter,
}).single('video');

// 5 MB limit for thumbnails
export const uploadThumbnail = multer({
  storage: thumbnailStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).single('thumbnail');

// Combined: video + optional thumbnail
export const uploadVideoWithThumbnail = multer({
  storage: videoStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter,
}).fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]);

// Multer error handler
export const handleUploadError = (err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ success: false, message: 'File too large. Maximum size is 1 GB.' });
      return;
    }
    res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
    return;
  }
  if (err.message?.includes('Unsupported file type')) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }
  next(err);
};

// Audio upload for voice feedback (Priority 4)
const audioStorage = cloudinaryEnabled
  ? new CloudinaryStorage({
      cloudinary,
      params: {
        folder: 'rural-education/audio',
        resource_type: 'video', // Cloudinary uses 'video' resource_type for audio
        allowed_formats: ['webm', 'ogg', 'mp4', 'm4a'],
      } as Record<string, unknown>,
    })
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadsAudioDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || '.webm';
        cb(null, `audio-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext.toLowerCase()}`);
      },
    });

const audioFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'video/webm'];
  if (allowed.includes(file.mimetype) || file.fieldname === 'audio') {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported audio type: ${file.mimetype}`));
  }
};

// 10 MB limit for audio recordings
export const uploadAudio = multer({
  storage: audioStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: audioFilter,
}).single('audio');

