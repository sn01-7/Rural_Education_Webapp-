import mongoose, { Document, Schema } from 'mongoose';

export interface IProgress extends Document {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  subjectId: mongoose.Types.ObjectId;
  watchTimeSeconds: number;
  completed: boolean;
  completedAt?: Date;
  lastWatchedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const progressSchema = new Schema<IProgress>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    videoId: {
      type: Schema.Types.ObjectId,
      ref: 'Video',
      required: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    watchTimeSeconds: { type: Number, default: 0, min: 0 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date },
    lastWatchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Unique progress per student per video
progressSchema.index({ studentId: 1, videoId: 1 }, { unique: true });
progressSchema.index({ studentId: 1, subjectId: 1 });

export const Progress = mongoose.model<IProgress>('Progress', progressSchema);
