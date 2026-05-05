import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Progress } from '../models/Progress';
import { Submission } from '../models/Submission';
import { User } from '../models/User';

// GET /api/leaderboard?scope=school&schoolId=xxx
export const getLeaderboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { scope, schoolId } = req.query;

    // Current month boundaries
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Build user filter
    const userFilter: Record<string, unknown> = { role: 'student', isActive: true };
    if (scope === 'school' && schoolId) {
      userFilter.schoolId = schoolId as string;
    }

    // Get eligible student IDs
    const eligibleUsers = await User.find(userFilter).select('_id name').lean();
    const eligibleIds = eligibleUsers.map((u) => new mongoose.Types.ObjectId(u._id.toString()));

    if (eligibleIds.length === 0) {
      res.json({ success: true, data: { leaderboard: [] } });
      return;
    }

    // Aggregate watch time for current month
    const watchAgg = await Progress.aggregate([
      {
        $match: {
          studentId: { $in: eligibleIds },
          lastWatchedAt: { $gte: monthStart, $lte: monthEnd },
        },
      },
      {
        $group: {
          _id: '$studentId',
          totalWatchSeconds: { $sum: '$watchTimeSeconds' },
        },
      },
    ]);

    // Aggregate assignment scores for current month
    const scoreAgg = await Submission.aggregate([
      {
        $match: {
          studentId: { $in: eligibleIds },
          submittedAt: { $gte: monthStart, $lte: monthEnd },
        },
      },
      {
        $group: {
          _id: '$studentId',
          avgPercentage: { $avg: '$percentage' },
          submissionCount: { $sum: 1 },
        },
      },
    ]);

    // Build maps
    const watchMap = new Map<string, number>();
    for (const w of watchAgg) watchMap.set(w._id.toString(), w.totalWatchSeconds);

    const scoreMap = new Map<string, { avg: number; count: number }>();
    for (const s of scoreAgg) scoreMap.set(s._id.toString(), { avg: s.avgPercentage, count: s.submissionCount });

    // Compute combined score: 60% watch time (normalised to 0-100, cap 3 hrs), 40% avg assignment score
    const MAX_WATCH_SECONDS = 3 * 60 * 60; // 3 hours = 100 points
    const combined = eligibleUsers.map((u) => {
      const uid = u._id.toString();
      const watchSeconds = watchMap.get(uid) || 0;
      const watchScore = Math.min((watchSeconds / MAX_WATCH_SECONDS) * 100, 100);
      const assignScore = scoreMap.get(uid)?.avg || 0;
      const totalScore = watchScore * 0.6 + assignScore * 0.4;

      const nameParts = (u.name as string).split(' ');
      const firstName = nameParts[0] || 'Student';

      return {
        studentId: uid,
        firstName,
        watchMinutes: Math.round(watchSeconds / 60),
        avgScore: Math.round(assignScore),
        combinedScore: Math.round(totalScore),
      };
    });

    // Sort and take top 10
    combined.sort((a, b) => b.combinedScore - a.combinedScore);
    const top10 = combined.slice(0, 10).map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

    res.json({ success: true, data: { leaderboard: top10, month: `${now.getFullYear()}-${now.getMonth() + 1}` } });
  } catch (error) {
    next(error);
  }
};

// GET /api/leaderboard/me/gamification
export const getMyGamification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    const user = await User.findById(userId).select('name schoolId streak role isActive').lean();
    if (!user || user.role !== 'student' || !user.isActive) {
      // In local development with in-memory DB, persisted auth tokens can outlive recreated user IDs.
      // Return a safe empty summary instead of hard failing the whole dashboard widget.
      res.json({
        success: true,
        data: {
          student: { id: userId, name: 'Student' },
          streak: { current: 0, longest: 0 },
          rank: { current: 1, totalStudents: 1 },
          today: { watchMinutes: 0, completedLessons: 0 },
          dailyMission: {
            title: 'Complete 20 minutes of focused learning today',
            targetMinutes: 20,
            progressMinutes: 0,
            completed: false,
          },
          badges: [
            { id: 'first-steps', label: 'First Steps', unlocked: false, description: 'Complete your first lesson' },
            { id: 'consistency-3', label: '3-Day Streak', unlocked: false, description: 'Learn 3 days in a row' },
            { id: 'consistency-7', label: '7-Day Streak', unlocked: false, description: 'Learn 7 days in a row' },
            { id: 'focus-learner', label: 'Focus Learner', unlocked: false, description: 'Study at least 20 minutes today' },
          ],
        },
      });
      return;
    }

    const eligibleUsers = await User.find({ role: 'student', isActive: true, schoolId: user.schoolId })
      .select('_id name')
      .lean();
    const eligibleIds = eligibleUsers.map((u) => new mongoose.Types.ObjectId(u._id.toString()));

    const watchAgg = await Progress.aggregate([
      {
        $match: {
          studentId: { $in: eligibleIds },
          lastWatchedAt: { $gte: monthStart, $lte: monthEnd },
        },
      },
      {
        $group: {
          _id: '$studentId',
          totalWatchSeconds: { $sum: '$watchTimeSeconds' },
        },
      },
    ]);

    const scoreAgg = await Submission.aggregate([
      {
        $match: {
          studentId: { $in: eligibleIds },
          submittedAt: { $gte: monthStart, $lte: monthEnd },
        },
      },
      {
        $group: {
          _id: '$studentId',
          avgPercentage: { $avg: '$percentage' },
        },
      },
    ]);

    const watchMap = new Map<string, number>();
    for (const w of watchAgg) watchMap.set(w._id.toString(), w.totalWatchSeconds);

    const scoreMap = new Map<string, number>();
    for (const s of scoreAgg) scoreMap.set(s._id.toString(), s.avgPercentage);

    const MAX_WATCH_SECONDS = 3 * 60 * 60;
    const ranked = eligibleUsers.map((u) => {
      const uid = u._id.toString();
      const watchSeconds = watchMap.get(uid) || 0;
      const watchScore = Math.min((watchSeconds / MAX_WATCH_SECONDS) * 100, 100);
      const assignScore = scoreMap.get(uid) || 0;
      const combinedScore = Math.round(watchScore * 0.6 + assignScore * 0.4);
      return { studentId: uid, combinedScore };
    });
    ranked.sort((a, b) => b.combinedScore - a.combinedScore);

    const myRankIndex = ranked.findIndex((r) => r.studentId === userId);
    const rank = myRankIndex >= 0 ? myRankIndex + 1 : ranked.length;
    const totalStudents = Math.max(ranked.length, 1);

    const completedCount = await Progress.countDocuments({ studentId: userId, completed: true });
    const todayProgress = await Progress.aggregate([
      {
        $match: {
          studentId: new mongoose.Types.ObjectId(userId),
          lastWatchedAt: { $gte: todayStart, $lt: tomorrowStart },
        },
      },
      {
        $group: {
          _id: null,
          todayWatchSeconds: { $sum: '$watchTimeSeconds' },
          todayCompleted: { $sum: { $cond: ['$completed', 1, 0] } },
        },
      },
    ]);

    const todayWatchSeconds = todayProgress[0]?.todayWatchSeconds || 0;
    const todayCompleted = todayProgress[0]?.todayCompleted || 0;

    const streakCurrent = user.streak?.current || 0;
    const streakLongest = user.streak?.longest || 0;

    const badges = [
      {
        id: 'first-steps',
        label: 'First Steps',
        unlocked: completedCount >= 1,
        description: 'Complete your first lesson',
      },
      {
        id: 'consistency-3',
        label: '3-Day Streak',
        unlocked: streakCurrent >= 3,
        description: 'Learn 3 days in a row',
      },
      {
        id: 'consistency-7',
        label: '7-Day Streak',
        unlocked: streakCurrent >= 7,
        description: 'Learn 7 days in a row',
      },
      {
        id: 'focus-learner',
        label: 'Focus Learner',
        unlocked: todayWatchSeconds >= 20 * 60,
        description: 'Study at least 20 minutes today',
      },
    ];

    const dailyMissionTargetMinutes = 20;
    const todayMinutes = Math.round(todayWatchSeconds / 60);
    const dailyMission = {
      title: 'Complete 20 minutes of focused learning today',
      targetMinutes: dailyMissionTargetMinutes,
      progressMinutes: todayMinutes,
      completed: todayMinutes >= dailyMissionTargetMinutes,
    };

    res.json({
      success: true,
      data: {
        student: { id: userId, name: user.name },
        streak: { current: streakCurrent, longest: streakLongest },
        rank: { current: rank, totalStudents },
        today: {
          watchMinutes: todayMinutes,
          completedLessons: todayCompleted,
        },
        dailyMission,
        badges,
      },
    });
  } catch (error) {
    next(error);
  }
};
