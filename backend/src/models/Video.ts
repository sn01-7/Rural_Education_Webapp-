import mongoose, { Document, Schema } from 'mongoose';

export interface ICurriculumTag {
  board: string;
  class?: number;
  subject?: string;
  chapter?: string;
}

export interface IVideo extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  subjectId: mongoose.Types.ObjectId;
  videoUrl: string;
  thumbnailUrl: string;
  publicId: string;
  duration: number;
  fileSize: number;
  uploadedBy: mongoose.Types.ObjectId;
  isPublished: boolean;
  views: number;
  tags: string[];
  curriculumTags: ICurriculumTag[];
  createdAt: Date;
  updatedAt: Date;
}

const curriculumTagSchema = new Schema<ICurriculumTag>({
  board: { type: String, required: true, trim: true },
  class: { type: Number, min: 1, max: 12 },
  subject: { type: String, trim: true },
  chapter: { type: String, trim: true },
}, { _id: false });

const videoSchema = new Schema<IVideo>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    videoUrl: {
      type: String,
      required: [true, 'Video URL is required'],
    },
    thumbnailUrl: {
      type: String,
      default: '',
    },
    publicId: {
      type: String,
      required: true,
    },
    duration: { type: Number, default: 0 },
    fileSize: { type: Number, default: 0 },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isPublished: { type: Boolean, default: true },
    views: { type: Number, default: 0 },
    tags: [{ type: String, trim: true }],
    curriculumTags: { type: [curriculumTagSchema], default: [] },
  },
  { timestamps: true }
);

// Index for search
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });
videoSchema.index({ subjectId: 1 });
videoSchema.index({ uploadedBy: 1 });
// Curriculum filter index (Priority 8)
videoSchema.index({ 'curriculumTags.board': 1, 'curriculumTags.class': 1, 'curriculumTags.subject': 1 });

export const Video = mongoose.model<IVideo>('Video', videoSchema);
