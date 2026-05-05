import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import ffmpegPath from 'ffmpeg-static';

const runFfmpeg = (args: string[]): Promise<void> =>
  new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(new Error('ffmpeg binary not available'));
      return;
    }

    const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    proc.on('error', (error) => reject(error));
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr || `ffmpeg exited with code ${code}`));
    });
  });

const runFfmpegCapture = (args: string[]): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(new Error('ffmpeg binary not available'));
      return;
    }

    const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    proc.on('error', (error) => reject(error));
    proc.on('close', () => resolve(stderr));
  });

export interface MediaProbeResult {
  hasAudio: boolean;
  hasVideo: boolean;
}

export const probeMediaStreams = async (inputPath: string): Promise<MediaProbeResult> => {
  if (!fs.existsSync(inputPath)) {
    throw new Error('Input file not found for media probe');
  }

  const stderr = await runFfmpegCapture(['-hide_banner', '-i', inputPath]);
  const hasAudio = /Stream\s+#\d+:\d+.*Audio:/i.test(stderr);
  const hasVideo = /Stream\s+#\d+:\d+.*Video:/i.test(stderr);

  return { hasAudio, hasVideo };
};

export const transcodeToBrowserSafeMp4 = async (inputPath: string): Promise<string> => {
  const parsed = path.parse(inputPath);
  const outputPath = path.join(parsed.dir, `${parsed.name}-web.mp4`);

  await runFfmpeg([
    '-y',
    '-i',
    inputPath,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '23',
    '-vf',
    'scale=min(1280\\,iw):-2',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-ac',
    '2',
    '-ar',
    '48000',
    '-maxrate',
    '1500k',
    '-bufsize',
    '3000k',
    '-movflags',
    '+faststart',
    outputPath,
  ]);

  if (!fs.existsSync(outputPath)) {
    throw new Error('Transcoded output file not found');
  }

  const probe = await probeMediaStreams(outputPath);
  if (!probe.hasAudio) {
    throw new Error('Transcoded output has no audio stream');
  }

  return outputPath;
};

/**
 * transcodeLowQuality — produces a 240p MP4 variant for 2G/offline mode.
 * Output filename convention: <base>-low.mp4
 */
export const transcodeLowQuality = async (inputPath: string, outputPath: string): Promise<string> => {
  await runFfmpeg([
    '-y',
    '-i',
    inputPath,
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-crf',
    '32',
    '-vf',
    'scale=426:240',
    '-c:a',
    'aac',
    '-b:a',
    '64k',
    '-ac',
    '1',
    '-ar',
    '22050',
    '-maxrate',
    '300k',
    '-bufsize',
    '600k',
    '-movflags',
    '+faststart',
    outputPath,
  ]);

  if (!fs.existsSync(outputPath)) {
    throw new Error('Low-quality output file not found after transcode');
  }

  return outputPath;
};

