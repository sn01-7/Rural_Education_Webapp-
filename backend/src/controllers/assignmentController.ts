import { Request, Response, NextFunction } from 'express';
import path from 'path';
import { Assignment, IQuestion } from '../models/Assignment';
import { Submission } from '../models/Submission';
import { cloudinary } from '../config/cloudinary';
import { hasRealCloudinaryConfig } from '../config/env';

const cloudinaryEnabled = hasRealCloudinaryConfig();

// POST /api/assignments  (teacher only)
export const createAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, title, instructions, questions, dueDate } = req.body;

    const totalMarks = questions.reduce((sum: number, q: IQuestion) => sum + (q.marks || 1), 0);

    const assignment = await Assignment.create({
      videoId,
      title,
      instructions,
      questions,
      totalMarks,
      dueDate,
      createdBy: req.user?.id,
    });

    res.status(201).json({ success: true, data: { assignment } });
  } catch (error) {
    next(error);
  }
};

// GET /api/assignments/video/:videoId
export const getAssignmentByVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const assignment = await Assignment.findOne({ videoId: req.params.videoId, isActive: true });
    if (!assignment) {
      res.status(404).json({ success: false, message: 'No assignment for this video' });
      return;
    }

    // Check if student already submitted
    let submission = null;
    if (req.user?.role === 'student') {
      submission = await Submission.findOne({
        studentId: req.user.id,
        assignmentId: assignment._id,
      });
    }

    // Hide correct answers for students who haven't submitted
    const assignmentData = assignment.toObject();
    if (req.user?.role === 'student' && !submission) {
      assignmentData.questions = assignmentData.questions.map((q) => ({
        ...q,
        correctAnswer: '',
      }));
    }

    res.json({ success: true, data: { assignment: assignmentData, submission } });
  } catch (error) {
    next(error);
  }
};

// POST /api/assignments/:id/submit  (student only)
export const submitAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { answers } = req.body; // [{ questionId, answer }]

    const existing = await Submission.findOne({
      studentId: req.user?.id,
      assignmentId: req.params.id,
    });
    if (existing) {
      res.status(400).json({ success: false, message: 'You have already submitted this assignment' });
      return;
    }

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment || !assignment.isActive) {
      res.status(404).json({ success: false, message: 'Assignment not found' });
      return;
    }

    // Auto-grade MCQ
    let score = 0;
    for (const answer of answers) {
      const question = assignment.questions.find(
        (q) => q._id?.toString() === answer.questionId
      );
      if (question && question.type === 'mcq') {
        if (question.correctAnswer.toLowerCase() === answer.answer.toLowerCase()) {
          score += question.marks;
        }
      }
    }

    const percentage = Math.round((score / assignment.totalMarks) * 100);

    const submission = await Submission.create({
      studentId: req.user?.id,
      assignmentId: req.params.id,
      answers,
      score,
      totalMarks: assignment.totalMarks,
      percentage,
      isGraded: true,
    });

    res.status(201).json({
      success: true,
      message: 'Assignment submitted successfully',
      data: { submission },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/assignments/submissions/my  (student)
export const getMySubmissions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const submissions = await Submission.find({ studentId: req.user?.id })
      .populate({
        path: 'assignmentId',
        select: 'title videoId totalMarks',
        populate: { path: 'videoId', select: 'title subjectId' },
      })
      .sort({ submittedAt: -1 });

    res.json({ success: true, data: { submissions } });
  } catch (error) {
    next(error);
  }
};

// GET /api/assignments/submission/:submissionId  (auth)
export const getSubmission = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const submission = await Submission.findById(req.params.submissionId)
      .populate({
        path: 'assignmentId',
        select: 'title videoId totalMarks questions',
      });

    if (!submission) {
      res.status(404).json({ success: false, message: 'Submission not found' });
      return;
    }

    // Students can only see their own; teachers see all
    if (req.user?.role === 'student' && submission.studentId.toString() !== req.user?.id) {
      res.status(403).json({ success: false, message: 'Access denied' });
      return;
    }

    res.json({ success: true, data: { submission } });
  } catch (error) {
    next(error);
  }
};

// POST /api/assignments/:submissionId/voice-feedback  (teacher only)
export const uploadVoiceFeedback = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'Audio file is required' });
      return;
    }

    const submission = await Submission.findById(req.params.submissionId);
    if (!submission) {
      res.status(404).json({ success: false, message: 'Submission not found' });
      return;
    }

    let voiceFeedbackUrl: string;

    if (cloudinaryEnabled) {
      const uploadedFile = req.file as Express.Multer.File & { path?: string };
      voiceFeedbackUrl = uploadedFile.path || '';
    } else {
      // Serve from local uploads/audio
      const filename = (req.file as Express.Multer.File & { filename?: string }).filename || req.file.originalname;
      voiceFeedbackUrl = `/uploads/audio/${filename}`;
    }

    submission.voiceFeedbackUrl = voiceFeedbackUrl;
    await submission.save();

    res.json({ success: true, message: 'Voice feedback uploaded', data: { voiceFeedbackUrl } });
  } catch (error) {
    next(error);
  }
};
