import mongoose, { Document, Schema } from 'mongoose';

export type QuestionType = 'mcq' | 'text';

export interface IQuestion {
  _id?: mongoose.Types.ObjectId;
  questionText: string;
  type: QuestionType;
  options?: string[]; // for MCQ
  correctAnswer: string; // option text or text answer
  marks: number;
}

export interface IAssignment extends Document {
  _id: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  title: string;
  instructions?: string;
  questions: IQuestion[];
  totalMarks: number;
  dueDate?: Date;
  createdBy: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const questionSchema = new Schema<IQuestion>({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
  },
  type: {
    type: String,
    enum: ['mcq', 'text'],
    required: true,
    default: 'mcq',
  },
  options: [{ type: String, trim: true }],
  correctAnswer: {
    type: String,
    required: [true, 'Correct answer is required'],
    trim: true,
  },
  marks: { type: Number, required: true, default: 1, min: 0 },
});

const assignmentSchema = new Schema<IAssignment>(
  {
    videoId: {
      type: Schema.Types.ObjectId,
      ref: 'Video',
      required: [true, 'Video reference is required'],
    },
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    instructions: { type: String, trim: true },
    questions: {
      type: [questionSchema],
      required: true,
      validate: {
        validator: (v: IQuestion[]) => v.length > 0,
        message: 'Assignment must have at least one question',
      },
    },
    totalMarks: { type: Number, required: true, min: 0 },
    dueDate: { type: Date },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

assignmentSchema.index({ videoId: 1 });
assignmentSchema.index({ createdBy: 1 });

export const Assignment = mongoose.model<IAssignment>('Assignment', assignmentSchema);
