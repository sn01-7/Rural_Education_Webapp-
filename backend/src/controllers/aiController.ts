import { Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import path from 'path';
import fs from 'fs';
import Groq from 'groq-sdk';
import { Video } from '../models/Video';
import { config } from '../config/env';
import { generateSubtitles } from '../services/subtitleService';

// ─── Groq Client ─────────────────────────────────────────────────────────────
const getClient = () => new Groq({ apiKey: config.groqApiKey || undefined });

// ─── Constants ────────────────────────────────────────────────────────────────
const SUPPORTED_LANG_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिंदी)',
  kn: 'Kannada (ಕನ್ನಡ)',
  te: 'Telugu (తెలుగు)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
};

const SUPPORTED_MODES = ['explain-simple', 'exam-prep', 'bilingual'] as const;
type TutorMode = (typeof SUPPORTED_MODES)[number];

// ─── Validation ───────────────────────────────────────────────────────────────
export const askValidation = [
  body('videoId').notEmpty().withMessage('videoId is required'),
  body('question')
    .notEmpty()
    .trim()
    .isLength({ max: 500 })
    .withMessage('question is required (max 500 chars)'),
  body('language')
    .optional()
    .isIn(Object.keys(SUPPORTED_LANG_NAMES))
    .withMessage('unsupported language'),
  body('mode')
    .optional()
    .isIn(SUPPORTED_MODES)
    .withMessage('unsupported tutor mode'),
];

export const subtitleValidation = [
  body('videoId').notEmpty().withMessage('videoId is required'),
  body('language')
    .notEmpty()
    .isIn(['en', 'hi', 'kn', 'te', 'ta', 'bn', 'mr', 'gu', 'pa', 'ur'])
    .withMessage('unsupported language code'),
];

// ─── POST /api/ai/ask ─────────────────────────────────────────────────────────
export const askQuestion = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ success: false, errors: errors.array() });
      return;
    }

    const {
      videoId,
      question,
      language = 'en',
      mode = 'explain-simple',
    } = req.body as {
      videoId: string;
      question: string;
      language?: string;
      mode?: TutorMode;
    };

    const langName = SUPPORTED_LANG_NAMES[language] || 'English';

    // Fetch video context
    const video = await Video.findById(videoId).populate('subjectId', 'name');
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    const subjectName =
      (video.subjectId as unknown as { name: string })?.name || 'General';

    const modeGuidance: Record<TutorMode, string> = {
      'explain-simple':
        'Explain in very simple language with one everyday example and a 2-line summary at the end.',
      'exam-prep':
        'Answer with short exam-focused bullets: key point, formula/fact (if any), and one likely exam question.',
      bilingual: `Give a bilingual response: first in ${langName}, then a short English recap (max 2 lines).`,
    };

    // Dev stub — no Groq key configured
    if (!config.groqApiKey) {
      res.json({
        success: true,
        data: {
          answer: `[AI Tutor — set GROQ_API_KEY in backend/.env to enable] Mode: ${mode}. Question: "${question}"`,
          videoId,
          language,
          mode,
          followUpQuestions: [
            'Can you explain this with an example?',
            'What is the most important point to remember?',
            'Can you give me one practice question?',
          ],
        },
      });
      return;
    }

    const systemPrompt = `You are a friendly and patient tutor for rural Indian school students (ages 8–18).
The student is watching a video titled "${video.title}" from the subject "${subjectName}".
IMPORTANT RULES:
- Respond ONLY in ${langName}. Do NOT switch to English even partially (unless bilingual mode is requested).
- Keep your answer under 150 words.
- Use very simple language appropriate for a school student.
- Avoid technical jargon. Use local analogies from everyday rural Indian life when helpful.
- Be encouraging and warm.
MODE INSTRUCTION: ${modeGuidance[mode]}`;

    const client = getClient();
    const message = await client.chat.completions.create({
      // llama-3.3-70b-versatile — current stable Groq model
      model: 'llama-3.3-70b-versatile',
      max_tokens: 300,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
    });

    const answer =
      message.choices[0].message.content ||
      'Sorry, I could not generate an answer right now.';

    res.json({
      success: true,
      data: {
        answer,
        videoId,
        language,
        mode,
        followUpQuestions: [
          'Can you explain this in an even simpler way?',
          'Give me one question to practice this topic.',
          'What should I revise next from this chapter?',
        ],
      },
    });
  } catch (error) {
    console.error('❌ Groq API Error (ask):', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    // Always return the real error — makes debugging much easier
    res.status(500).json({
      success: false,
      message: `AI error: ${msg}`,
    });
  }
};

// ─── POST /api/ai/subtitles ───────────────────────────────────────────────────
export const generateVideoSubtitles = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ success: false, errors: errors.array() });
      return;
    }

    const { videoId, language = 'en' } = req.body as {
      videoId: string;
      language?: string;
    };

    // Find the video record
    const video = await Video.findById(videoId);
    if (!video || !video.isPublished) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    // Cloudinary-hosted videos: we cannot access the file locally
    if (/^https?:\/\//i.test(video.videoUrl) && !video.publicId.match(/^\d/)) {
      res.status(422).json({
        success: false,
        message:
          'Subtitle generation is only available for locally hosted videos. ' +
          'This video is stored on an external cloud service.',
      });
      return;
    }

    // Resolve the local file path
    const videoPath = path.resolve(
      process.cwd(),
      'uploads',
      'videos',
      video.publicId,
    );

    if (!fs.existsSync(videoPath)) {
      res.status(404).json({
        success: false,
        message: 'Video file not found on server. It may have been deleted.',
      });
      return;
    }

    if (!config.groqApiKey) {
      res.status(422).json({
        success: false,
        message:
          'AI subtitle generation requires a GROQ_API_KEY. ' +
          'Please configure it in backend/.env.',
      });
      return;
    }

    console.log(
      `🎬 Generating ${SUPPORTED_LANG_NAMES[language] || language} subtitles for: ${video.title}`,
    );

    const vttContent = await generateSubtitles(videoPath, language);

    res.json({
      success: true,
      data: {
        videoId,
        language,
        languageName: SUPPORTED_LANG_NAMES[language] || language,
        vttContent,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('❌ Subtitle generation error:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      message: msg || 'Failed to generate subtitles. Please try again.',
    });
  }
};
