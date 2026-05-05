import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { Video } from '../models/Video';
import { cloudinary } from '../config/cloudinary';
import { hasRealCloudinaryConfig } from '../config/env';
import { probeMediaStreams, transcodeToBrowserSafeMp4, transcodeLowQuality } from '../services/videoTranscodeService';

const cloudinaryEnabled = hasRealCloudinaryConfig();

// GET /api/videos/stream/:id
export const streamVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video || !video.isPublished) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    // For cloud-hosted assets, redirect to the canonical URL.
    if (cloudinaryEnabled && /^https?:\/\//i.test(video.videoUrl)) {
      res.redirect(302, video.videoUrl);
      return;
    }

    const wantLowQuality = req.query.quality === 'low';
    const baseFilename = video.publicId;

    // Try to serve low-quality variant first if requested (Priority 2)
    let filename = baseFilename;
    if (wantLowQuality) {
      const ext = path.extname(baseFilename);
      const base = path.basename(baseFilename, ext);
      const lowFilename = `${base}-low${ext}`;
      const lowPath = path.resolve(process.cwd(), 'uploads', 'videos', lowFilename);
      if (fs.existsSync(lowPath)) {
        filename = lowFilename;
      }
    }

    const filePath = path.resolve(process.cwd(), 'uploads', 'videos', filename);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ success: false, message: 'Video file not found on server' });
      return;
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (!range) {
      res.setHeader('Content-Length', fileSize);
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    const parts = range.replace(/bytes=/, '').split('-');
    const start = Number(parts[0]);
    const end = parts[1] ? Number(parts[1]) : fileSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }

    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);

    fs.createReadStream(filePath, { start, end }).pipe(res);
  } catch (error) {
    next(error);
  }
};

// GET /api/videos
export const getVideos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subject, search, page = 1, limit = 20, board, class: classNum, subject: curriculumSubject } = req.query;
    const query: Record<string, unknown> = { isPublished: true };

    if (subject) query.subjectId = subject;
    if (search) query.$text = { $search: search as string };

    // Curriculum tag filters (Priority 8)
    if (board) query['curriculumTags.board'] = board;
    if (classNum) query['curriculumTags.class'] = Number(classNum);
    if (curriculumSubject) query['curriculumTags.subject'] = { $regex: curriculumSubject as string, $options: 'i' };

    const skip = (Number(page) - 1) * Number(limit);
    const [videos, total] = await Promise.all([
      Video.find(query)
        .populate('subjectId', 'name icon color')
        .populate('uploadedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Video.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        videos,
        pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/videos/:id
export const getVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('subjectId', 'name icon color')
      .populate('uploadedBy', 'name');

    if (!video || !video.isPublished) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    // Increment view count
    await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json({ success: true, data: { video } });
  } catch (error) {
    next(error);
  }
};

// POST /api/videos/upload  (teacher only)
export const uploadVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, subjectId, tags, curriculumTags } = req.body;

    if (!title || !description || !subjectId) {
      res.status(400).json({ success: false, message: 'Title, description, and subject are required' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ success: false, message: 'Video file is required' });
      return;
    }

    const uploadedFile = req.file as Express.Multer.File & { path?: string; filename?: string };

    let storedFilename = uploadedFile.filename || `${Date.now()}-${uploadedFile.originalname}`;
    let videoUrl = cloudinaryEnabled
      ? uploadedFile.path || ''
      : `${req.protocol}://${req.get('host')}/api/videos/stream/${storedFilename}`;

    let duration = 0;
    let fileSize = req.file.size;

    if (!cloudinaryEnabled && uploadedFile.path) {
      try {
        const inputProbe = await probeMediaStreams(uploadedFile.path);
        if (!inputProbe.hasVideo) {
          res.status(400).json({ success: false, message: 'Uploaded file has no video stream' });
          return;
        }
        if (!inputProbe.hasAudio) {
          res.status(400).json({ success: false, message: 'Uploaded video has no audio track' });
          return;
        }

        const transcodedPath = await transcodeToBrowserSafeMp4(uploadedFile.path);
        const transcodedFilename = path.basename(transcodedPath);

        if (transcodedPath !== uploadedFile.path && fs.existsSync(uploadedFile.path)) {
          fs.unlinkSync(uploadedFile.path);
        }

        storedFilename = transcodedFilename;
        videoUrl = `${req.protocol}://${req.get('host')}/api/videos/stream/${storedFilename}`;
        fileSize = fs.statSync(transcodedPath).size;

        // Background low-quality transcode (Priority 2) — non-blocking
        const ext = path.extname(transcodedFilename);
        const base = path.basename(transcodedFilename, ext);
        const lowOutputPath = path.resolve(process.cwd(), 'uploads', 'videos', `${base}-low${ext}`);
        transcodeLowQuality(transcodedPath, lowOutputPath).catch((e) =>
          console.warn('[VideoUpload] Low-quality transcode failed (non-critical):', e.message)
        );
      } catch (error) {
        const localFile = uploadedFile.path;
        if (localFile && fs.existsSync(localFile)) {
          fs.unlinkSync(localFile);
        }
        res.status(400).json({
          success: false,
          message: 'Video encoding failed. Please upload MP4 with H.264 video and AAC audio.',
          error: error instanceof Error ? error.message : 'Unknown encoding error',
        });
        return;
      }
    }

    if (cloudinaryEnabled) {
      try {
        const result = await cloudinary.api.resource(storedFilename, { resource_type: 'video' });
        duration = Math.round(result.duration || 0);
        fileSize = result.bytes || fileSize;
      } catch {
        // Continue without metadata on error
      }
    }

    const thumbnailUrl = cloudinaryEnabled
      ? videoUrl.replace('/upload/', '/upload/so_0,w_640,h_360,c_fill/').replace('.mp4', '.jpg')
      : '';

    // Guard against accidental double-submit
    const duplicateWindowStart = new Date(Date.now() - 30 * 1000);
    const existingRecent = await Video.findOne({
      uploadedBy: req.user?.id,
      title,
      subjectId,
      fileSize,
      createdAt: { $gte: duplicateWindowStart },
    })
      .populate('subjectId', 'name icon color')
      .sort({ createdAt: -1 });

    if (existingRecent) {
      res.status(200).json({
        success: true,
        message: 'Duplicate upload ignored. Returning existing video.',
        data: { video: existingRecent },
      });
      return;
    }

    // Parse curriculumTags
    let parsedCurriculumTags = [];
    try {
      parsedCurriculumTags = curriculumTags ? JSON.parse(curriculumTags) : [];
    } catch {
      parsedCurriculumTags = [];
    }

    const video = await Video.create({
      title,
      description,
      subjectId,
      videoUrl,
      thumbnailUrl,
      publicId: storedFilename,
      duration,
      fileSize,
      uploadedBy: req.user?.id,
      tags: tags ? JSON.parse(tags) : [],
      curriculumTags: parsedCurriculumTags,
    });

    const populatedVideo = await video.populate('subjectId', 'name icon color');

    if (!cloudinaryEnabled) {
      populatedVideo.videoUrl = `${req.protocol}://${req.get('host')}/api/videos/stream/${video._id}`;
      await populatedVideo.save();
    }

    res.status(201).json({ success: true, message: 'Video uploaded successfully', data: { video: populatedVideo } });
  } catch (error) {
    next(error);
  }
};

// PUT /api/videos/:id  (teacher only, own videos)
export const updateVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, uploadedBy: req.user?.id });
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found or unauthorized' });
      return;
    }

    const { title, description, subjectId, isPublished, tags, curriculumTags } = req.body;
    if (title) video.title = title;
    if (description) video.description = description;
    if (subjectId) video.subjectId = subjectId;
    if (isPublished !== undefined) video.isPublished = isPublished;
    if (tags) video.tags = tags;
    if (curriculumTags) video.curriculumTags = curriculumTags;

    await video.save();
    res.json({ success: true, message: 'Video updated', data: { video } });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/videos/:id  (teacher only, own videos)
export const deleteVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, uploadedBy: req.user?.id });
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found or unauthorized' });
      return;
    }

    try {
      if (cloudinaryEnabled) {
        await cloudinary.uploader.destroy(video.publicId, { resource_type: 'video' });
      } else {
        const localPath = path.resolve(process.cwd(), 'uploads', 'videos', video.publicId);
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }
        // Also remove low-quality variant
        const ext = path.extname(video.publicId);
        const base = path.basename(video.publicId, ext);
        const lowPath = path.resolve(process.cwd(), 'uploads', 'videos', `${base}-low${ext}`);
        if (fs.existsSync(lowPath)) fs.unlinkSync(lowPath);
      }
    } catch {
      console.warn('Could not delete uploaded file:', video.publicId);
    }

    await video.deleteOne();
    res.json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// GET /api/videos/teacher/mine  (teacher only)
export const getMyVideos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const videos = await Video.find({ uploadedBy: req.user?.id })
      .populate('subjectId', 'name icon color')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { videos } });
  } catch (error) {
    next(error);
  }
};
