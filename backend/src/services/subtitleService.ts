/**
 * subtitleService.ts
 *
 * Node 18 compatible subtitle generation pipeline:
 *   1. Extract mono 16kHz WAV via ffmpeg to os.tmpdir()
 *   2. Polyfill globalThis.File (required by Groq SDK on Node <20)
 *   3. Transcribe with Groq whisper-large-v3
 *   4. Translate with Groq llama-3.3-70b-versatile if needed
 *   5. Return WebVTT string
 */

// ── Node 18 polyfill: Groq SDK checks globalThis.File before toFile() ────────
// Must be set BEFORE importing groq-sdk
if (typeof globalThis.File === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { File: NodeFile } = require('node:buffer') as { File: typeof File };
  (globalThis as typeof globalThis & { File: typeof File }).File = NodeFile;
}

import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import Groq from 'groq-sdk';
import { config } from '../config/env';

const execFileAsync = promisify(execFile);

// ffmpeg-static ships a bundled ffmpeg binary
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ffmpegBin: string = require('ffmpeg-static') as string;

const GROQ_LANG_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  te: 'Telugu',
  ta: 'Tamil',
  bn: 'Bengali',
  mr: 'Marathi',
  gu: 'Gujarati',
  pa: 'Punjabi',
  ur: 'Urdu',
};

export interface SubtitleSegment {
  start: number;
  end: number;
  text: string;
}

/** Extracts audio to a temp WAV in os.tmpdir(). */
async function extractAudio(videoPath: string): Promise<string> {
  const safeName = path.basename(videoPath, path.extname(videoPath))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const tmpPath = path.join(os.tmpdir(), `sub_${safeName}_${Date.now()}.wav`);

  try {
    await execFileAsync(ffmpegBin, [
      '-y',
      '-i', videoPath,
      '-vn',
      '-ac', '1',
      '-ar', '16000',
      '-acodec', 'pcm_s16le',
      tmpPath,
    ]);
  } catch (err) {
    throw new Error(`ffmpeg failed to extract audio: ${(err as Error).message}`);
  }

  if (!fs.existsSync(tmpPath)) {
    throw new Error(`ffmpeg did not produce output file at: ${tmpPath}`);
  }

  return tmpPath;
}

/** Transcribes audio with Groq Whisper using a manual File object. */
async function transcribeAudio(
  audioPath: string,
  client: Groq,
): Promise<SubtitleSegment[]> {
  const buffer = fs.readFileSync(audioPath);
  // Use globalThis.File (polyfilled above for Node 18)
  const file = new globalThis.File([buffer], path.basename(audioPath), {
    type: 'audio/wav',
  });

  const response = await client.audio.transcriptions.create({
    file,
    model: 'whisper-large-v3',
    response_format: 'verbose_json',
    timestamp_granularities: ['segment'],
  });

  const raw = response as unknown as {
    segments?: Array<{ start: number; end: number; text: string }>;
    text?: string;
  };

  if (raw.segments && raw.segments.length > 0) {
    return raw.segments.map((s) => ({
      start: s.start,
      end: s.end,
      text: s.text.trim(),
    }));
  }

  return [{ start: 0, end: 9999, text: raw.text?.trim() || '' }];
}

/** Translates subtitle segments via Groq LLaMA (batch, one API call). */
async function translateSegments(
  segments: SubtitleSegment[],
  targetLang: string,
  client: Groq,
): Promise<SubtitleSegment[]> {
  if (targetLang === 'en') return segments;

  const langName = GROQ_LANG_NAMES[targetLang] || 'Hindi';
  const batchText = segments.map((s, i) => `[${i}] ${s.text}`).join('\n');

  const completion = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 2048,
    messages: [
      {
        role: 'system',
        content: `You are a professional subtitle translator. Translate each numbered line to ${langName}.
Keep the [N] numbering. One translated line per input line. Output ONLY the translated lines.`,
      },
      { role: 'user', content: batchText },
    ],
  });

  const translated = completion.choices[0].message.content || batchText;
  const lines = translated.split('\n').filter((l) => l.trim());

  return segments.map((seg, i) => {
    const line = lines.find((l) => l.startsWith(`[${i}]`));
    const text = line ? line.replace(/^\[\d+\]\s*/, '').trim() : seg.text;
    return { ...seg, text };
  });
}

function formatVttTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function toWebVTT(segments: SubtitleSegment[]): string {
  const cues = segments
    .filter((s) => s.text)
    .map((s, i) => {
      const start = formatVttTime(s.start);
      const end = formatVttTime(Math.max(s.start + 0.1, s.end));
      return `${i + 1}\n${start} --> ${end}\n${s.text}`;
    })
    .join('\n\n');
  return `WEBVTT\n\n${cues}`;
}

/**
 * Main entry — called by aiController.generateVideoSubtitles
 */
export async function generateSubtitles(
  videoPath: string,
  targetLang: string,
): Promise<string> {
  if (!config.groqApiKey) {
    throw new Error('GROQ_API_KEY is not configured in backend/.env');
  }

  const client = new Groq({ apiKey: config.groqApiKey });
  let tmpAudioPath: string | null = null;

  try {
    tmpAudioPath = await extractAudio(videoPath);

    const audioSizeMb = fs.statSync(tmpAudioPath).size / (1024 * 1024);
    if (audioSizeMb > 24) {
      throw new Error(
        `Extracted audio is ${audioSizeMb.toFixed(1)} MB (limit 24 MB). ` +
        'Use a shorter video for subtitle generation.',
      );
    }

    const segments = await transcribeAudio(tmpAudioPath, client);

    if (!segments.length || segments.every((s) => !s.text.trim())) {
      throw new Error('No speech detected in this video.');
    }

    const finalSegments = await translateSegments(segments, targetLang, client);
    return toWebVTT(finalSegments);
  } finally {
    if (tmpAudioPath && fs.existsSync(tmpAudioPath)) {
      fs.unlinkSync(tmpAudioPath);
    }
  }
}
