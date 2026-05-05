import mongoose, { Document, Schema } from 'mongoose';

export interface IAnswer {
  questionId: mongoose.Types.ObjectId;
  answer: string;
}

export interface ISubmission extends Document {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  assignmentId: mongoose.Types.ObjectId;
  answers: IAnswer[];
  score: number;
  totalMarks: number;
  percentage: number;
  isGraded: boolean;
  feedback?: string;
  voiceFeedbackUrl?: string;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const answerSchema = new Schema<IAnswer>({
  questionId: { type: Schema.Types.ObjectId, required: true },
  answer: { type: String, required: true, trim: true },
});

const submissionSchema = new Schema<ISubmission>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
    },
    answers: [answerSchema],
    score: { type: Number, default: 0, min: 0 },
    totalMarks: { type: Number, required: true, min: 0 },
    percentage: { type: Number, default: 0, min: 0, max: 100 },
    isGraded: { type: Boolean, default: false },
    feedback: { type: String, trim: true },
    voiceFeedbackUrl: { type: String },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate submissions
submissionSchema.index({ studentId: 1, assignmentId: 1 }, { unique: true });

export const Submission = mongoose.model<ISubmission>('Submission', submissionSchema);
