import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Progress } from '../models/Progress';
import { Submission } from '../models/Submission';
import { Assignment } from '../models/Assignment';
import { config } from '../config/env';

const PARENT_TOKEN_EXPIRY = 30 * 24 * 60 * 60; // 30 days in seconds

// POST /api/students/:studentId/generate-parent-link
export const generateParentLink = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { studentId } = req.params;

    // Only the student themselves or a teacher can generate
    if (req.user?.role === 'student' && req.user?.id !== studentId) {
      res.status(403).json({ success: false, message: 'You can only generate a link for your own account' });
      return;
    }

    const student = await User.findOne({ _id: studentId, role: 'student', isActive: true });
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    const shareToken = jwt.sign(
      { role: 'parent_view', studentId },
      config.jwt.accessSecret,
      { expiresIn: PARENT_TOKEN_EXPIRY }
    );

    const shareUrl = `${config.frontendUrl}/parent/${shareToken}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`View ${student.name.split(' ')[0]}'s progress: ${shareUrl}`)}`;

    res.json({
      success: true,
      data: { shareToken, shareUrl, whatsappUrl, expiresInDays: 30 },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/students/:studentId/parent-report?token=<shareToken>
export const getParentReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.query;
    const { studentId } = req.params;

    if (!token || typeof token !== 'string') {
      res.status(403).json({ success: false, message: 'Share token is required' });
      return;
    }

    let decoded: { role: string; studentId: string };
    try {
      decoded = jwt.verify(token, config.jwt.accessSecret) as { role: string; studentId: string };
    } catch {
      res.status(401).json({ success: false, message: 'Share link has expired or is invalid' });
      return;
    }

    if (decoded.role !== 'parent_view' || decoded.studentId !== studentId) {
      res.status(403).json({ success: false, message: 'Invalid share token' });
      return;
    }

    const student = await User.findOne({ _id: studentId, role: 'student', isActive: true })
      .select('name grade schoolName createdAt')
      .lean();

    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    // Subject completion stats
    const progress = await Progress.aggregate([
      { $match: { studentId: student._id } },
      {
        $group: {
          _id: '$subjectId',
          completedVideos: { $sum: { $cond: ['$completed', 1, 0] } },
          totalWatched: { $sum: 1 },
          lastWatchedAt: { $max: '$lastWatchedAt' },
        },
      },
      {
        $lookup: {
          from: 'videos',
          localField: '_id',
          foreignField: 'subjectId',
          as: 'allVideos',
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
        $project: {
          subjectName: '$subject.name',
          icon: '$subject.icon',
          completionPercent: {
            $round: [{
              $multiply: [
                { $divide: ['$completedVideos', { $max: [{ $size: '$allVideos' }, 1] }] },
                100,
              ],
            }, 0],
          },
          lastWatchedAt: 1,
        },
      },
    ]);

    // Last 3 submissions
    const recentSubmissions = await Submission.find({ studentId: student._id })
      .sort({ submittedAt: -1 })
      .limit(3)
      .populate({ path: 'assignmentId', select: 'title', populate: { path: 'videoId', select: 'title' } })
      .lean();

    const lastActive = progress.length > 0
      ? new Date(Math.max(...progress.map(p => new Date(p.lastWatchedAt).getTime())))
      : null;

    // Only return first name for privacy
    const firstName = (student.name as string).split(' ')[0];

    res.json({
      success: true,
      data: {
        student: {
          firstName,
          grade: student.grade,
          schoolName: student.schoolName,
          lastActiveDate: lastActive,
        },
        subjectProgress: progress.map(p => ({
          subjectName: p.subjectName,
          icon: p.icon,
          completionPercent: p.completionPercent,
        })),
        recentScores: recentSubmissions.map((s) => ({
          assignmentTitle: (s.assignmentId as unknown as { title: string })?.title || 'Assignment',
          score: s.score,
          totalMarks: s.totalMarks,
          percentage: s.percentage,
          submittedAt: s.submittedAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};
