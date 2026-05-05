import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Progress } from '../models/Progress';
import { Video } from '../models/Video';
import { Subject } from '../models/Subject';
import { User } from '../models/User';

const defaultSubjects = [
  { name: 'Mathematics', icon: '📐', color: 'from-blue-500 to-blue-600', description: 'Core math concepts and problem-solving.' },
  { name: 'Science', icon: '🔬', color: 'from-green-500 to-green-600', description: 'Physics, chemistry, and biology basics.' },
  { name: 'English', icon: '📘', color: 'from-purple-500 to-purple-600', description: 'Grammar, comprehension, and communication.' },
  { name: 'Social Studies', icon: '🌍', color: 'from-amber-500 to-orange-600', description: 'History, civics, and geography lessons.' },
];

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function isYesterday(date: Date, referenceNow: Date): boolean {
  const yesterday = new Date(referenceNow);
  yesterday.setDate(yesterday.getDate() - 1);
  return isSameDay(date, yesterday);
}

// POST /api/progress/update  (student)
export const updateProgress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, watchTimeSeconds, completed } = req.body;

    const video = await Video.findById(videoId).select('subjectId');
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    const progress = await Progress.findOneAndUpdate(
      { studentId: req.user?.id, videoId },
      {
        $max: { watchTimeSeconds: watchTimeSeconds || 0 },
        $set: {
          subjectId: video.subjectId,
          lastWatchedAt: new Date(),
          ...(completed && { completed: true, completedAt: new Date() }),
        },
      },
      { upsert: true, new: true }
    );

    // ── Streak logic (Priority 6) ──────────────────────────────
    try {
      const user = await User.findById(req.user?.id).select('streak');
      if (user) {
        const now = new Date();
        const lastActive = user.streak?.lastActiveDate;

        if (!lastActive || !isSameDay(lastActive, now)) {
          // Only update streak if we haven't already today
          let newCurrent = 1;
          if (lastActive && isYesterday(lastActive, now)) {
            newCurrent = (user.streak?.current || 0) + 1;
          }
          const newLongest = Math.max(user.streak?.longest || 0, newCurrent);

          await User.findByIdAndUpdate(req.user?.id, {
            'streak.current': newCurrent,
            'streak.longest': newLongest,
            'streak.lastActiveDate': now,
          });
        }
      }
    } catch {
      // Streak update is non-critical, don't fail the progress update
    }

    res.json({ success: true, data: { progress } });
  } catch (error) {
    next(error);
  }
};

// GET /api/progress/my  (student)
export const getMyProgress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const studentId = new mongoose.Types.ObjectId(req.user?.id);

    // Aggregate progress grouped by subject
    const subjectProgress = await Progress.aggregate([
      { $match: { studentId } },
      {
        $group: {
          _id: '$subjectId',
          totalVideos: { $sum: 1 },
          completedVideos: { $sum: { $cond: ['$completed', 1, 0] } },
          totalWatchTimeSeconds: { $sum: '$watchTimeSeconds' },
        },
      },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id',
          foreignField: '_id',
          as: 'subject',
        },
      },
      { $unwind: '$subject' },
      {
        $lookup: {
          from: 'videos',
          localField: '_id',
          foreignField: 'subjectId',
          as: 'allVideos',
        },
      },
      {
        $project: {
          subject: { name: 1, icon: 1, color: 1 },
          totalVideos: { $size: '$allVideos' },
          watchedVideos: '$totalVideos',
          completedVideos: 1,
          totalWatchTimeSeconds: 1,
          progress: {
            $round: [
              {
                $multiply: [
                  { $divide: ['$completedVideos', { $max: [{ $size: '$allVideos' }, 1] }] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
    ]);

    // Overall stats
    const overallStats = await Progress.aggregate([
      { $match: { studentId } },
      {
        $group: {
          _id: null,
          totalWatchTimeSeconds: { $sum: '$watchTimeSeconds' },
          totalCompleted: { $sum: { $cond: ['$completed', 1, 0] } },
          totalWatched: { $sum: 1 },
        },
      },
    ]);

    // Return streak too
    const user = await User.findById(req.user?.id).select('streak');

    res.json({
      success: true,
      data: {
        subjectProgress,
        overall: overallStats[0] || { totalWatchTimeSeconds: 0, totalCompleted: 0, totalWatched: 0 },
        streak: user?.streak || { current: 0, longest: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/progress/subject/:subjectId  (student)
export const getProgressBySubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const progressRecords = await Progress.find({
      studentId: req.user?.id,
      subjectId: req.params.subjectId,
    })
      .populate('videoId', 'title duration thumbnailUrl')
      .sort({ lastWatchedAt: -1 });

    res.json({ success: true, data: { progressRecords } });
  } catch (error) {
    next(error);
  }
};

// GET /api/subjects (public)
export const getSubjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let subjects = await Subject.find({ isActive: true }).sort({ name: 1 });

    if (subjects.length === 0) {
      const systemUserId = new mongoose.Types.ObjectId('000000000000000000000001');
      await Subject.insertMany(
        defaultSubjects.map((subject) => ({ ...subject, createdBy: systemUserId, isActive: true })),
        { ordered: false }
      );
      subjects = await Subject.find({ isActive: true }).sort({ name: 1 });
    }

    res.json({ success: true, data: { subjects } });
  } catch (error) {
    next(error);
  }
};

// POST /api/subjects (teacher only)
export const createSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, icon, color, description } = req.body;
    const subject = await Subject.create({ name, icon, color, description, createdBy: req.user?.id });
    res.status(201).json({ success: true, data: { subject } });
  } catch (error) {
    next(error);
  }
};
