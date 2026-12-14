import { assetUrl } from './assetUrl';

export type DrawableFrame = ImageBitmap | HTMLImageElement;

const CACHE_TAG = 'v8-prod';

export interface SequenceHandle {
  frames: Array<DrawableFrame | undefined>;
  done: Promise<void>;
  cancel: () => void;
}

/**
 * Build a coarse-to-fine frame loading order so the sequence becomes
 * interactively smooth after just ~12% of frames have arrived.
 */
function buildInterleavedOrder(count: number, coarseStride: number): number[] {
  const order: number[] = [];
  const seen = new Uint8Array(count);

  const push = (idx: number) => {
    if (idx >= 0 && idx < count && !seen[idx]) {
      seen[idx] = 1;
      order.push(idx);
    }
  };

  push(0);
  if (coarseStride > 1) {
    for (let i = coarseStride; i < count; i += coarseStride) push(i);
    const halfStride = Math.max(2, Math.floor(coarseStride / 2));
    for (let i = halfStride; i < count; i += coarseStride) push(i);
  }
  for (let i = 1; i < count; i++) push(i);
  return order;
}

/**
 * Preloads a numbered frame sequence (`frame_0001.jpg` .. `frame_NNNN.jpg`)
 * and decodes frames off-main-thread into GPU-ready `ImageBitmap` objects.
 * Uses versioned `force-cache` so repeat visits decode from browser cache instantly.
 */
export function preloadFrameSequence(
  dir: string,
  count: number,
  onProgress?: (pct: number, firstReady: boolean) => void,
  onDone?: () => void,
  options?: { concurrency?: number; coarseStride?: number }
): SequenceHandle {
  const frames: Array<DrawableFrame | undefined> = new Array(count);
  let cancelled = false;
  let loaded = 0;
  let firstReady = false;

  const concurrency = options?.concurrency ?? 8;
  const order = buildInterleavedOrder(count, options?.coarseStride ?? 8);
  let cursor = 1; // index 0 is loaded first synchronously before workers fan out

  const loadOne = async (i: number) => {
    const filename = `frame_${String(i + 1).padStart(4, '0')}.jpg`;
    const url = assetUrl(`${dir}/${filename}?${CACHE_TAG}`);
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok || cancelled) return;
      const blob = await res.blob();
      if (cancelled) return;

      let frame: DrawableFrame;
      if (typeof createImageBitmap === 'function') {
        frame = await createImageBitmap(blob);
      } else {
        const img = new Image();
        img.src = URL.createObjectURL(blob);
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
        frame = img;
      }

      if (cancelled) {
        if ('close' in frame) frame.close();
        return;
      }

      frames[i] = frame;
      loaded += 1;
      if (i === 0) firstReady = true;
      onProgress?.(Math.round((loaded / count) * 100), firstReady);
    } catch {
      // Ignore individual missing frame errors gracefully
    }
  };

  const worker = async () => {
    while (!cancelled && cursor < order.length) {
      const i = order[cursor++];
      await loadOne(i);
    }
  };

  const done = (async () => {
    await loadOne(0);
    if (cancelled) return;
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    if (!cancelled) onDone?.();
  })();

  return {
    frames,
    done,
    cancel: () => {
      cancelled = true;
      for (const f of frames) {
        if (f && 'close' in f) {
          try {
            f.close();
          } catch {
            // ignore
          }
        }
      }
    },
  };
}

/**
 * Nearest-ready frame fallback: during early progressive loading, returns the
 * closest already-decoded frame within +/-12 indices so motion never freezes!
 */
export function resolveNearestFrame(
  frames: Array<DrawableFrame | undefined>,
  idx: number,
  fallback?: DrawableFrame | null
): DrawableFrame | undefined {
  const direct = frames[idx];
  if (direct) return direct;
  const len = frames.length;
  for (let d = 1; d <= 12; d++) {
    if (idx - d >= 0 && frames[idx - d]) return frames[idx - d];
    if (idx + d < len && frames[idx + d]) return frames[idx + d];
  }
  return frames[0] || fallback || undefined;
}
