import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, Command } from 'lucide-react';
import { assetUrl } from '../lib/assetUrl';
import {
  preloadFrameSequence,
  resolveNearestFrame,
  type DrawableFrame,
} from '../lib/frameSequence';
import { UI_COPY, type Locale } from '../lib/i18n';
import type { SiteSettings } from '../types/content';
import { FluidRippleOverlay } from './FluidRippleOverlay';

const TOTAL_FRAMES = 192;
const SRC_W = 960;
const SRC_H = 540;

function angleDegToCalibratedFrame(deg: number): number {
  if (deg < 90) return 36 + (deg / 90) * (76 - 36);
  if (deg < 180) return 76 + ((deg - 90) / 90) * (112 - 76);
  if (deg < 270) return 112 + ((deg - 180) / 90) * (152 - 112);
  const t = (deg - 270) / 90;
  return (152 + t * (TOTAL_FRAMES - 152 + 36)) % TOTAL_FRAMES;
}

interface WebGLRefractHeroProps {
  settings: SiteSettings;
  locale: Locale;
  scrollProgressRef: React.MutableRefObject<number>;
  onJumpToSection: (sectionId: string) => void;
  onOpenCommand: () => void;
  onHeroReady?: () => void;
}

/**
 * 00 / SIGNAL — Progressive Coarse-to-Fine 192-Frame 360° Optical Tracking Stage
 */
export function WebGLRefractHero({
  settings,
  locale,
  scrollProgressRef,
  onJumpToSection,
  onOpenCommand,
  onHeroReady,
}: WebGLRefractHeroProps) {
  const ui = UI_COPY[locale];
  const uiRef = useRef(ui);
  uiRef.current = ui;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const azimuthReadoutRef = useRef<HTMLSpanElement | null>(null);

  const [loadPct, setLoadPct] = useState<number>(0);
  const [heroActive, setHeroActive] = useState<boolean>(true);
  const [trackingLocked, setTrackingLocked] = useState<boolean>(false);

  const framesRef = useRef<Array<DrawableFrame | undefined>>([]);
  const fallbackImgRef = useRef<DrawableFrame | null>(null);

  const targetFrameRef = useRef<number>(0);
  const currentFrameRef = useRef<number>(0);
  const lastDrawnFrameRef = useRef<DrawableFrame | null>(null);
  const lastInteractionTimeRef = useRef<number>(0);

  // Refresh default idle optic label when switching language
  useEffect(() => {
    if (!trackingLocked && azimuthReadoutRef.current) {
      azimuthReadoutRef.current.textContent = ui.opticSweep;
    }
  }, [trackingLocked, ui.opticSweep]);

  useEffect(() => {
    const img = new Image();
    img.src = assetUrl('/media/hero-orbit/frame_0001.jpg?v8-prod');
    img.onload = () => {
      fallbackImgRef.current = img;
      lastDrawnFrameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const loader = preloadFrameSequence(
      '/media/hero-orbit',
      TOTAL_FRAMES,
      (pct, firstReady) => {
        setLoadPct(pct);
        if (firstReady && !lastDrawnFrameRef.current) {
          lastDrawnFrameRef.current = null;
        }
      },
      () => {
        onHeroReady?.();
      },
      { concurrency: 10, coarseStride: 8 }
    );
    framesRef.current = loader.frames;
    return () => loader.cancel();
  }, [onHeroReady]);

  useEffect(() => {
    const applyCoords = (clientX: number, clientY: number) => {
      if (scrollProgressRef.current > 0.025) return;
      lastInteractionTimeRef.current = performance.now();
      setTrackingLocked((prev) => (prev ? prev : true));

      const nx = Math.max(-1, Math.min(1, (clientX / window.innerWidth) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, (clientY / window.innerHeight) * 2 - 1));
      const dist = Math.hypot(nx, ny);

      if (dist < 0.14) {
        targetFrameRef.current = 0;
        if (azimuthReadoutRef.current) {
          azimuthReadoutRef.current.textContent = uiRef.current.opticCenter;
        }
        return;
      }

      let deg = (Math.atan2(-ny, nx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      targetFrameRef.current = angleDegToCalibratedFrame(deg);

      if (azimuthReadoutRef.current) {
        azimuthReadoutRef.current.textContent = uiRef.current.opticLocked(
          String(Math.round(deg)).padStart(3, '0')
        );
      }
    };

    const onPointerMove = (e: PointerEvent) => applyCoords(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) applyCoords(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onPointerLeave = () => {
      targetFrameRef.current = 0;
      setTrackingLocked(false);
      if (azimuthReadoutRef.current) {
        azimuthReadoutRef.current.textContent = uiRef.current.opticSweep;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [scrollProgressRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    canvas.width = SRC_W;
    canvas.height = SRC_H;

    let rafId = 0;
    let wasActive = true;

    const tick = () => {
      const p = scrollProgressRef.current;
      const vis = Math.max(0, Math.min(1, 1 - (p - 0.05) / 0.022));
      const root = rootRef.current;

      const isNowActive = vis > 0.005;
      if (isNowActive !== wasActive) {
        wasActive = isNowActive;
        setHeroActive(isNowActive);
      }

      if (root) {
        if (!isNowActive) {
          if (root.style.visibility !== 'hidden') {
            root.style.visibility = 'hidden';
            root.style.opacity = '0';
            root.style.pointerEvents = 'none';
          }
          rafId = window.requestAnimationFrame(tick);
          return;
        }
        root.style.visibility = 'visible';
        root.style.opacity = vis.toFixed(3);
        root.style.pointerEvents = vis > 0.25 ? 'auto' : 'none';
      }

      if (copyRef.current) {
        const copyFade = Math.max(0, Math.min(1, (vis - 0.32) / 0.68));
        copyRef.current.style.opacity = copyFade.toFixed(3);
        copyRef.current.style.transform = `translate3d(0, ${((1 - copyFade) * -22).toFixed(1)}px, 0)`;
      }

      let target = targetFrameRef.current;
      let lerpSpeed = 0.28;

      if (p > 0.015) {
        target = 0;
        lerpSpeed = 0.32;
      } else {
        const idleMs = performance.now() - lastInteractionTimeRef.current;
        if (lastInteractionTimeRef.current === 0 || idleMs > 3800) {
          const cycleSec = ((performance.now() / 1000) % 14) / 14;
          if (cycleSec < 0.25) {
            target = 0;
          } else {
            const sweepP = (cycleSec - 0.25) / 0.75;
            target = (sweepP * TOTAL_FRAMES) % TOTAL_FRAMES;
          }
          lerpSpeed = 0.06;
        }
      }

      let curr = currentFrameRef.current;
      let delta = target - curr;
      if (delta > TOTAL_FRAMES / 2) delta -= TOTAL_FRAMES;
      if (delta < -TOTAL_FRAMES / 2) delta += TOTAL_FRAMES;

      if (Math.abs(delta) > 0.08) {
        curr = (curr + delta * lerpSpeed + TOTAL_FRAMES) % TOTAL_FRAMES;
      } else {
        curr = target;
      }
      currentFrameRef.current = curr;

      const idx = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(curr) % TOTAL_FRAMES));
      const frame = resolveNearestFrame(framesRef.current, idx, fallbackImgRef.current);
      if (frame && frame !== lastDrawnFrameRef.current) {
        ctx.drawImage(frame, 0, 0, SRC_W, SRC_H);
        lastDrawnFrameRef.current = frame;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scrollProgressRef]);

  const isLoaded = loadPct >= 100;

  return (
    <div ref={rootRef} className="fixed inset-0 z-10">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1116]/90 via-transparent to-[#0b1116]/50" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b1116]/55 via-transparent to-[#0b1116]/25" />

      <div className="pointer-events-none absolute inset-x-6 top-20 bottom-8 hidden border border-white/[0.06] md:inset-x-10 md:block">
        <span className="absolute -top-2 -left-1.5 font-mono text-[10px] text-white/25">+</span>
        <span className="absolute -top-2 -right-1.5 font-mono text-[10px] text-white/25">+</span>
        <span className="absolute -bottom-2 -left-1.5 font-mono text-[10px] text-white/25">+</span>
        <span className="absolute -right-1.5 -bottom-2 font-mono text-[10px] text-white/25">+</span>
      </div>

      <FluidRippleOverlay active={heroActive} />

      <div
        ref={copyRef}
        className="relative z-10 flex h-full w-full flex-col justify-between px-6 pt-20 pb-20 will-change-transform md:px-14 md:pt-24 md:pb-12"
      >
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between">
          <div className="inline-flex items-center gap-2.5 border border-white/14 bg-[#0b1116]/75 px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] text-[#f3f1e7]/85">
            <span
              className={`h-2 w-2 rounded-[1px] ${isLoaded ? '' : 'animate-pulse'}`}
              style={{
                backgroundColor: isLoaded ? '#34d399' : 'var(--accent)',
                boxShadow: isLoaded ? '0 0 8px #34d399' : '0 0 8px var(--accent)',
              }}
            />
            <span>
              {isLoaded ? ui.heroOnline : `${ui.heroCalibrating} · ${loadPct}%`}
            </span>
          </div>

          <div className="hidden items-center gap-2 border border-white/14 bg-[#0b1116]/75 px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] sm:inline-flex">
            <span
              className="h-1.5 w-1.5 rounded-[1px]"
              style={{
                backgroundColor: trackingLocked ? 'var(--accent)' : 'rgba(243,241,231,0.4)',
              }}
            />
            <span
              ref={azimuthReadoutRef}
              className="tabular-nums"
              style={{ color: trackingLocked ? 'var(--accent)' : 'rgba(243,241,231,0.65)' }}
            >
              {ui.opticSweep}
            </span>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1360px] flex-col items-start justify-between gap-5 border-t border-white/12 pt-5 md:flex-row md:items-end md:gap-6 md:pt-6">
          <div className="max-w-2xl">
            <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tracking-[0.14em] text-[#f3f1e7]/55">
              <span className="whitespace-nowrap" style={{ color: 'var(--accent)' }}>
                {ui.heroSectionTag}
              </span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{settings.roleTagline}</span>
            </div>
            <h1 className="whitespace-pre-line font-display text-4xl leading-[1.06] font-bold tracking-[-0.02em] text-[#f3f1e7] sm:text-6xl lg:text-[66px]">
              {settings.heroHeadline}
            </h1>
            <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-[#f3f1e7]/82 md:text-[15px]">
              {settings.heroSubheadline}
            </p>
            <p className="mt-2 font-mono text-[11px] tracking-[0.08em] text-[#f3f1e7]/48">
              {settings.heroTrackerHint}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onJumpToSection('biography')}
              className="inline-flex cursor-pointer items-center gap-2 px-5 py-3 text-xs font-bold tracking-[0.14em] text-[#0b1116] transition hover:brightness-110"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <span>{settings.heroCtaText}</span>
              <ArrowDownRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCommand}
              className="inline-flex cursor-pointer items-center gap-2 border border-white/20 bg-[#0b1116]/80 px-4 py-3 text-xs tracking-[0.12em] text-[#f3f1e7]/88 transition hover:border-[var(--accent)] hover:text-white"
            >
              <Command className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span>{ui.cmdBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
