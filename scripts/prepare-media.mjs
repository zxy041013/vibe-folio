#!/usr/bin/env node
/**
 * VIBE.LAB // Arc-Length Uniform Resampling & Single-Take Media Pipeline
 * ---------------------------------------------------------------------------
 * 1. `raw-media/hero-oneshot.mp4` -> `public/media/hero-orbit/` (192 native frames)
 *    Extracts crisp 960px frames from a single continuous 360° closed-loop video.
 *
 * 2. `raw-media/bio-scroll.mp4`  -> `public/media/bio-frames/`   (96 arc-length uniform frames)
 *    `raw-media/sofa-scroll.mp4` -> `public/media/sofa-frames/`  (96 arc-length uniform frames)
 *    `raw-media/outro.mp4`       -> `public/media/outro-frames/` (96 arc-length uniform frames)
 *    Automatically measures per-frame optical pixel deltas, trims static dead
 *    pauses at head/tail, and resamples frames at constant visual motion speed.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'raw-media');
const OUT_DIR = path.join(ROOT, 'public', 'media');

async function resolveFfmpeg() {
  try {
    const mod = await import('@ffmpeg-installer/ffmpeg');
    if (mod.default?.path && fs.existsSync(mod.default.path)) {
      return mod.default.path;
    }
  } catch {
    // fallback to system ffmpeg
  }
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  return 'ffmpeg';
}

function extractSingleTakeNative(ffmpegBin, srcPath, destDir, targetCount = 192, width = 960, quality = 5) {
  const tmpDir = `${destDir}_tmp`;
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });

  execFileSync(
    ffmpegBin,
    [
      '-y',
      '-i',
      srcPath,
      '-vf',
      `scale=${width}:-2:flags=lanczos`,
      '-vsync',
      '0',
      '-q:v',
      String(quality),
      '-an',
      path.join(tmpDir, 'raw_%05d.jpg'),
    ],
    { stdio: 'pipe' }
  );

  const rawFiles = fs.readdirSync(tmpDir).filter((f) => f.endsWith('.jpg')).sort();
  const total = rawFiles.length;
  for (let k = 0; k < targetCount; k++) {
    const idx = Math.min(total - 1, Math.round((k / Math.max(1, targetCount - 1)) * (total - 1)));
    fs.copyFileSync(
      path.join(tmpDir, rawFiles[idx]),
      path.join(destDir, `frame_${String(k + 1).padStart(4, '0')}.jpg`)
    );
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(`  ✓ 单镜头 360° 追视序列：原片 ${total} 帧 -> ${targetCount} 帧 -> ${path.relative(ROOT, destDir)}`);
}

function extractArcLengthUniform(ffmpegBin, srcPath, destDir, targetCount, options = {}) {
  const { width = 960, quality = 5, trimThresholdRatio = 0.16 } = options;
  const tmpAllDir = `${destDir}_all_tmp`;
  fs.rmSync(tmpAllDir, { recursive: true, force: true });
  fs.mkdirSync(tmpAllDir, { recursive: true });
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });

  const W = 64;
  const H = 36;
  const frameBytes = W * H;
  const rawGray = execFileSync(
    ffmpegBin,
    ['-i', srcPath, '-vf', `scale=${W}:${H},format=gray`, '-vsync', '0', '-f', 'rawvideo', '-'],
    { maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }
  );
  const totalNative = Math.floor(rawGray.length / frameBytes);
  const deltas = new Float64Array(totalNative);
  let maxDelta = 0;

  for (let i = 1; i < totalNative; i++) {
    let sum = 0;
    const baseA = (i - 1) * frameBytes;
    const baseB = i * frameBytes;
    for (let j = 0; j < frameBytes; j++) {
      sum += Math.abs(rawGray[baseB + j] - rawGray[baseA + j]);
    }
    const avg = sum / frameBytes;
    deltas[i] = avg;
    if (avg > maxDelta) maxDelta = avg;
  }

  const smooth = new Float64Array(totalNative);
  for (let i = 0; i < totalNative; i++) {
    let acc = 0;
    let cnt = 0;
    for (let k = Math.max(1, i - 3); k <= Math.min(totalNative - 1, i + 3); k++) {
      acc += deltas[k];
      cnt += 1;
    }
    smooth[i] = cnt ? acc / cnt : 0;
  }

  const threshold = Math.max(0.22, maxDelta * trimThresholdRatio);
  let startIdx = 0;
  let endIdx = totalNative - 1;
  while (startIdx < totalNative - 10 && smooth[startIdx] < threshold) startIdx++;
  while (endIdx > startIdx + 10 && smooth[endIdx] < threshold) endIdx--;

  startIdx = Math.max(0, startIdx - 2);
  endIdx = Math.min(totalNative - 1, endIdx + 2);

  const span = endIdx - startIdx + 1;
  const cumArc = new Float64Array(span);
  for (let i = 1; i < span; i++) {
    cumArc[i] = cumArc[i - 1] + deltas[startIdx + i] + 0.12;
  }
  const totalArc = cumArc[span - 1] || 1;

  const chosenIndices = [];
  for (let k = 0; k < targetCount; k++) {
    const wantArc = (k / Math.max(1, targetCount - 1)) * totalArc;
    let lo = 0;
    let hi = span - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumArc[mid] < wantArc) lo = mid + 1;
      else hi = mid;
    }
    chosenIndices.push(startIdx + lo);
  }
  chosenIndices[0] = 0;
  chosenIndices[chosenIndices.length - 1] = totalNative - 1;

  console.log(
    `▶ 弧长匀速重采样 ${path.basename(srcPath)}：原片 ${totalNative} 帧 -> 裁除死帧 [${startIdx}..${endIdx}] -> 抽取 ${targetCount} 帧`
  );

  execFileSync(
    ffmpegBin,
    [
      '-y',
      '-i',
      srcPath,
      '-vf',
      `scale=${width}:-2:flags=lanczos`,
      '-vsync',
      '0',
      '-q:v',
      String(quality),
      '-an',
      path.join(tmpAllDir, 'raw_%05d.jpg'),
    ],
    { stdio: 'pipe' }
  );

  const rawFiles = fs.readdirSync(tmpAllDir).filter((f) => f.endsWith('.jpg')).sort();
  chosenIndices.forEach((nativeIdx, outIdx) => {
    const safeIdx = Math.min(rawFiles.length - 1, Math.max(0, nativeIdx));
    fs.copyFileSync(
      path.join(tmpAllDir, rawFiles[safeIdx]),
      path.join(destDir, `frame_${String(outIdx + 1).padStart(4, '0')}.jpg`)
    );
  });

  fs.rmSync(tmpAllDir, { recursive: true, force: true });
  console.log(`  ✓ 完成 ${chosenIndices.length} 帧 -> ${path.relative(ROOT, destDir)}`);
}

const ffmpegBin = await resolveFfmpeg();
let processed = 0;

const heroOneShot = path.join(RAW_DIR, 'hero-oneshot.mp4');
if (fs.existsSync(heroOneShot)) {
  extractSingleTakeNative(ffmpegBin, heroOneShot, path.join(OUT_DIR, 'hero-orbit'), 192, 960, 5);
  processed++;
} else {
  console.log('ℹ 跳过 hero-oneshot.mp4（未检测到文件，保留现有 public/media/hero-orbit）');
}

const scrollTasks = [
  { file: 'bio-scroll.mp4', out: 'bio-frames', count: 96, threshold: 0.16 },
  { file: 'sofa-scroll.mp4', out: 'sofa-frames', count: 96, threshold: 0.16 },
  { file: 'outro.mp4', out: 'outro-frames', count: 96, threshold: 0.15 },
];

for (const task of scrollTasks) {
  const src = path.join(RAW_DIR, task.file);
  if (fs.existsSync(src)) {
    extractArcLengthUniform(ffmpegBin, src, path.join(OUT_DIR, task.out), task.count, {
      width: 960,
      quality: 5,
      trimThresholdRatio: task.threshold,
    });
    processed++;
  } else {
    console.log(`ℹ 跳过 ${task.file}（未检测到文件，保留现有 public/media/${task.out}）`);
  }
}

console.log(
  processed > 0
    ? `\n🎬 媒体管线完成：共处理 ${processed} 条素材。\n`
    : '\n⚠ raw-media/ 中未发现待处理视频，请参考 prompts/aigc-prompts.md 放入素材后再运行。\n'
);
