import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { Video } from '../models/Video';
import { Progress } from '../models/Progress';
import { Submission } from '../models/Submission';

// GET /api/teacher/dashboard
export const getTeacherDashboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user?.id);

    const [totalVideos, totalStudents, recentVideos] = await Promise.all([
      Video.countDocuments({ uploadedBy: teacherId }),
      User.countDocuments({ role: 'student', isActive: true }),
      Video.find({ uploadedBy: teacherId })
        .populate('subjectId', 'name icon')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    // Total views on teacher's videos
    const viewsAgg = await Video.aggregate([
      { $match: { uploadedBy: teacherId } },
      { $group: { _id: null, totalViews: { $sum: '$views' } } },
    ]);

    // Avg completion across teacher's videos
    const completionAgg = await Progress.aggregate([
      {
        $lookup: {
          from: 'videos',
          localField: 'videoId',
          foreignField: '_id',
          as: 'video',
        },
      },
      { $unwind: '$video' },
      { $match: { 'video.uploadedBy': teacherId } },
      {
        $group: {
          _id: null,
          completedCount: { $sum: { $cond: ['$completed', 1, 0] } },
          totalCount: { $sum: 1 },
        },
      },
      {
        $project: {
          completionRate: {
            $round: [
              { $multiply: [{ $divide: ['$completedCount', { $max: ['$totalCount', 1] }] }, 100] },
              1,
            ],
          },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalVideos,
          totalStudents,
          totalViews: viewsAgg[0]?.totalViews || 0,
          completionRate: completionAgg[0]?.completionRate || 0,
        },
        recentVideos,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/students
export const getStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const students = await User.find({ role: 'student', isActive: true })
      .select('name email grade schoolName createdAt')
      .sort({ createdAt: -1 });

    // Attach quick progress summary for each student
    const studentData = await Promise.all(
      students.map(async (student) => {
        const progressStats = await Progress.aggregate([
          { $match: { studentId: student._id } },
          {
            $group: {
              _id: null,
              totalCompleted: { $sum: { $cond: ['$completed', 1, 0] } },
              totalWatched: { $sum: 1 },
              totalWatchTimeSeconds: { $sum: '$watchTimeSeconds' },
            },
          },
        ]);

        const submissionStats = await Submission.aggregate([
          { $match: { studentId: student._id } },
          {
            $group: {
              _id: null,
              avgScore: { $avg: '$percentage' },
              totalSubmissions: { $sum: 1 },
            },
          },
        ]);

        return {
          ...student.toObject(),
          progress: progressStats[0] || { totalCompleted: 0, totalWatched: 0, totalWatchTimeSeconds: 0 },
          assignments: submissionStats[0] || { avgScore: 0, totalSubmissions: 0 },
        };
      })
    );

    res.json({ success: true, data: { students: studentData } });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/students/:studentId/progress
export const getStudentProgress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const student = await User.findById(req.params.studentId).select('name email grade schoolName');
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    const progressRecords = await Progress.find({ studentId: req.params.studentId })
      .populate({ path: 'videoId', select: 'title duration', populate: { path: 'subjectId', select: 'name icon' } })
      .sort({ lastWatchedAt: -1 });

    const submissions = await Submission.find({ studentId: req.params.studentId })
      .populate({ path: 'assignmentId', select: 'title totalMarks' })
      .sort({ submittedAt: -1 });

    res.json({ success: true, data: { student, progressRecords, submissions } });
  } catch (error) {
    next(error);
  }
};
