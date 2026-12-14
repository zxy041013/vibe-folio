import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Command,
  Copy,
  Cpu,
  LayoutGrid,
  List,
  Mail,
  Maximize2,
  Pause,
  Play,
  Radio,
  Sliders,
  X,
} from 'lucide-react';
import { assetUrl } from '../lib/assetUrl';
import {
  preloadFrameSequence,
  resolveNearestFrame,
  type DrawableFrame,
  type SequenceHandle,
} from '../lib/frameSequence';
import { LAB_MODULES_BY_LOCALE, UI_COPY, type Locale } from '../lib/i18n';
import { playHardwareClick, playSynthNote } from '../lib/synthSound';
import type { ResumeData, SiteSettings, WorkItem } from '../types/content';
import { WebGLRefractHero } from './WebGLRefractHero';

interface OneShotStageProps {
  settings: SiteSettings;
  resume: ResumeData;
  works: WorkItem[];
  locale: Locale;
  sfxEnabled: boolean;
  externalWorkToOpen: WorkItem | null;
  onClearExternalWork: () => void;
  onOpenCommand: () => void;
  onActiveSectionChange: (sectionId: string) => void;
  jumpTargetRef: React.MutableRefObject<((sectionId: string) => void) | null>;
}

const BIO_FRAMES = 96;
const SOFA_FRAMES = 96;
const OUTRO_FRAMES = 96;

export const SECTION_ANCHORS: Record<string, number> = {
  hero: 0.0,
  biography: 0.21,
  lab: 0.48,
  works: 0.62,
  outro: 0.99,
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function bandOpacity(p: number, inStart: number, inEnd: number, outStart: number, outEnd: number): number {
  if (p <= inStart || p >= outEnd) return 0;
  if (p < inEnd) return (p - inStart) / (inEnd - inStart);
  if (p > outStart) return (outEnd - p) / (outEnd - outStart);
  return 1;
}

function applyLayerStyle(
  el: HTMLElement | null,
  opacity: number,
  slideY = 0,
  interactiveThreshold = 0.25
) {
  if (!el) return;
  if (opacity <= 0.005) {
    if (el.style.visibility !== 'hidden') {
      el.style.visibility = 'hidden';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
    }
    return;
  }
  el.style.visibility = 'visible';
  el.style.opacity = opacity.toFixed(3);
  el.style.pointerEvents = opacity > interactiveThreshold ? 'auto' : 'none';
  el.style.transform = slideY !== 0 ? `translate3d(0, ${slideY.toFixed(1)}px, 0)` : 'translate3d(0, 0, 0)';
}

function formatUtc8Clock(): string {
  const now = new Date();
  const utc8 = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  const hh = String(utc8.getHours()).padStart(2, '0');
  const mm = String(utc8.getMinutes()).padStart(2, '0');
  const ss = String(utc8.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function OneShotStage({
  settings,
  resume,
  works,
  locale,
  sfxEnabled,
  externalWorkToOpen,
  onClearExternalWork,
  onOpenCommand,
  onActiveSectionChange,
  jumpTargetRef,
}: OneShotStageProps) {
  const ui = UI_COPY[locale];
  const labModules = LAB_MODULES_BY_LOCALE[locale];

  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const worksScrimRef = useRef<HTMLDivElement | null>(null);
  const leftGradRef = useRef<HTMLDivElement | null>(null);
  const outroGradRef = useRef<HTMLDivElement | null>(null);

  const bioLayerRef = useRef<HTMLElement | null>(null);
  const labLayerRef = useRef<HTMLElement | null>(null);
  const worksLayerRef = useRef<HTMLElement | null>(null);
  const outroLayerRef = useRef<HTMLElement | null>(null);

  const worksRailRef = useRef<HTMLDivElement | null>(null);
  const rulerAsideRef = useRef<HTMLElement | null>(null);
  const rulerFillRef = useRef<HTMLDivElement | null>(null);
  const rulerPctRef = useRef<HTMLSpanElement | null>(null);

  const [bioStep, setBioStep] = useState<number>(0);
  const [bioPaused, setBioPaused] = useState<boolean>(false);
  const [activeLabIdx, setActiveLabIdx] = useState<number>(0);
  const [activePadKey, setActivePadKey] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>(ui.allCategory);
  const [archiveView, setArchiveView] = useState<'filmstrip' | 'index'>('filmstrip');
  const [activeWork, setActiveWork] = useState<WorkItem | null>(null);
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);
  const [focusedCardIdx, setFocusedCardIdx] = useState<number>(0);

  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [clockText, setClockText] = useState<string>(() => formatUtc8Clock());

  const bioFramesRef = useRef<Array<DrawableFrame | undefined>>([]);
  const sofaFramesRef = useRef<Array<DrawableFrame | undefined>>([]);
  const outroFramesRef = useRef<Array<DrawableFrame | undefined>>([]);
  const bioFallbackRef = useRef<HTMLImageElement | null>(null);
  const sofaFallbackRef = useRef<HTMLImageElement | null>(null);
  const outroFallbackRef = useRef<HTMLImageElement | null>(null);
  const stagedWarmupStartedRef = useRef<boolean>(false);
  const stagedHandlesRef = useRef<SequenceHandle[]>([]);

  const targetScrollRef = useRef<number>(0);
  const smoothScrollRef = useRef<number>(0);
  const lastDrawnFrameRef = useRef<DrawableFrame | null>(null);
  const bioPausedRef = useRef<boolean>(false);
  bioPausedRef.current = bioPaused;
  const bioStepRef = useRef<number>(0);
  bioStepRef.current = bioStep;
  const archiveViewRef = useRef<'filmstrip' | 'index'>('filmstrip');
  archiveViewRef.current = archiveView;

  // Reset category filter cleanly when switching language
  useEffect(() => {
    setSelectedCategory(UI_COPY[locale].allCategory);
    setFocusedCardIdx(0);
  }, [locale]);

  useEffect(() => {
    if (externalWorkToOpen) {
      setActiveWork(externalWorkToOpen);
      onClearExternalWork();
    }
  }, [externalWorkToOpen, onClearExternalWork]);

  useEffect(() => {
    const id = window.setInterval(() => setClockText(formatUtc8Clock()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of works) {
      map.set(w.category, (map.get(w.category) ?? 0) + 1);
    }
    return [
      { name: ui.allCategory, count: works.length },
      ...Array.from(map.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [ui.allCategory, works]);

  const filteredWorks = useMemo(() => {
    if (selectedCategory === ui.allCategory) return works;
    return works.filter((w) => w.category === selectedCategory);
  }, [selectedCategory, ui.allCategory, works]);

  const filteredLenRef = useRef<number>(filteredWorks.length);
  filteredLenRef.current = filteredWorks.length;

  const jumpToSection = (sectionId: string) => {
    const anchor = SECTION_ANCHORS[sectionId] ?? 0;
    const track = trackRef.current;
    if (!track) return;
    if (sfxEnabled) playHardwareClick(520, 0.025);
    const totalScrollable = track.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(anchor * totalScrollable),
      behavior: 'smooth',
    });
  };
  jumpTargetRef.current = jumpToSection;

  // Staged Hero-First Sequential Background Preloader (zero bandwidth contention on first paint!)
  const startStagedWarmup = useCallback(() => {
    if (stagedWarmupStartedRef.current) return;
    stagedWarmupStartedRef.current = true;

    let cancelled = false;
    (async () => {
      const bioLoader = preloadFrameSequence('/media/bio-frames', BIO_FRAMES, undefined, undefined, {
        concurrency: 6,
        coarseStride: 6,
      });
      stagedHandlesRef.current.push(bioLoader);
      bioFramesRef.current = bioLoader.frames;
      await bioLoader.done;
      if (cancelled) return;

      const sofaLoader = preloadFrameSequence('/media/sofa-frames', SOFA_FRAMES, undefined, undefined, {
        concurrency: 6,
        coarseStride: 6,
      });
      stagedHandlesRef.current.push(sofaLoader);
      sofaFramesRef.current = sofaLoader.frames;
      await sofaLoader.done;
      if (cancelled) return;

      const outroLoader = preloadFrameSequence('/media/outro-frames', OUTRO_FRAMES, undefined, undefined, {
        concurrency: 6,
        coarseStride: 6,
      });
      stagedHandlesRef.current.push(outroLoader);
      outroFramesRef.current = outroLoader.frames;
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const bImg = new Image();
    bImg.src = assetUrl('/media/demo/bio-pose.jpg');
    bImg.onload = () => {
      bioFallbackRef.current = bImg;
    };
    const sImg = new Image();
    sImg.src = assetUrl('/media/demo/sofa-pose.jpg');
    sImg.onload = () => {
      sofaFallbackRef.current = sImg;
    };
    const oImg = new Image();
    oImg.src = assetUrl('/media/demo/outro-fall.jpg');
    oImg.onload = () => {
      outroFallbackRef.current = oImg;
    };

    // Safety timer: even on very slow connections, begin warming Act 1-4 after 1.8s
    const fallbackTimer = window.setTimeout(() => startStagedWarmup(), 1800);

    return () => {
      window.clearTimeout(fallbackTimer);
      for (const h of stagedHandlesRef.current) h.cancel();
      stagedHandlesRef.current = [];
      stagedWarmupStartedRef.current = false;
    };
  }, [startStagedWarmup]);

  useEffect(() => {
    let lastActiveId = 'hero';
    const onScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const total = track.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      const p = clamp01(window.scrollY / total);
      targetScrollRef.current = p;

      // Immediately start background sequences if user scrolls early
      if (p > 0.02 && !stagedWarmupStartedRef.current) {
        startStagedWarmup();
      }

      let activeId = 'hero';
      if (p >= 0.82) activeId = 'outro';
      else if (p >= 0.56) activeId = 'works';
      else if (p >= 0.35) activeId = 'lab';
      else if (p >= 0.08) activeId = 'biography';
      if (activeId !== lastActiveId) {
        lastActiveId = activeId;
        onActiveSectionChange(activeId);
      }

      if (!bioPausedRef.current) {
        const bp = clamp01((p - 0.09) / 0.25);
        const nextIdx = Math.max(
          0,
          resume.timeline.findIndex(
            (item, idx) =>
              bp >= item.range[0] && (bp < item.range[1] || idx === resume.timeline.length - 1)
          )
        );
        setBioStep((prev) => (prev === nextIdx ? prev : nextIdx));
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [onActiveSectionChange, resume.timeline, startStagedWarmup]);

  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const SRC_W = 960;
    const SRC_H = 540;
    canvas.width = SRC_W;
    canvas.height = SRC_H;

    let rafId = 0;

    const tick = () => {
      const diff = targetScrollRef.current - smoothScrollRef.current;
      if (Math.abs(diff) > 0.0002) {
        smoothScrollRef.current += diff * 0.38;
      } else {
        smoothScrollRef.current = targetScrollRef.current;
      }

      const p = smoothScrollRef.current;

      const bioVis = bandOpacity(p, 0.09, 0.14, 0.31, 0.35);
      const labVis = bandOpacity(p, 0.39, 0.45, 0.53, 0.57);
      const worksVis = bandOpacity(p, 0.55, 0.6, 0.78, 0.82);
      const outroVis = clamp01((p - 0.86) / 0.07);

      applyLayerStyle(bioLayerRef.current, bioVis, (1 - bioVis) * 20);
      applyLayerStyle(labLayerRef.current, labVis, (1 - labVis) * 20);
      applyLayerStyle(worksLayerRef.current, worksVis, (1 - worksVis) * 18);
      applyLayerStyle(outroLayerRef.current, outroVis, (1 - outroVis) * 24);

      if (worksScrimRef.current) {
        worksScrimRef.current.style.opacity = (worksVis * 0.88).toFixed(3);
      }
      if (leftGradRef.current) {
        leftGradRef.current.style.opacity = Math.max(bioVis, labVis).toFixed(3);
      }
      if (outroGradRef.current) {
        outroGradRef.current.style.opacity = outroVis.toFixed(3);
      }
      if (rulerFillRef.current) {
        rulerFillRef.current.style.transform = `scaleY(${p.toFixed(4)})`;
      }
      if (rulerPctRef.current) {
        rulerPctRef.current.textContent = `${String(Math.round(p * 100)).padStart(3, '0')}%`;
      }
      // Auto-fade right-edge ruler during Archive act so it never overlaps horizontal cards
      if (rulerAsideRef.current) {
        rulerAsideRef.current.style.opacity = (1 - worksVis * 0.88).toFixed(3);
      }

      const rail = worksRailRef.current;
      if (rail && worksVis > 0.01 && archiveViewRef.current === 'filmstrip') {
        const worksP = clamp01((p - 0.57) / 0.23);
        const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);
        rail.scrollLeft = worksP * maxScrollLeft;

        const len = filteredLenRef.current;
        if (len > 0) {
          const approxIdx = Math.min(len - 1, Math.max(0, Math.round(worksP * (len - 1))));
          setFocusedCardIdx((prev) => (prev === approxIdx ? prev : approxIdx));
        }
      }

      if (p > 0.045) {
        let activeFrames: Array<DrawableFrame | undefined>;
        let fallback: DrawableFrame | undefined;
        let idx = 0;

        if (p < 0.34) {
          activeFrames = bioFramesRef.current;
          fallback = bioFallbackRef.current || undefined;
          const bioP =
            p <= 0.08
              ? 0
              : bioPausedRef.current
                ? Math.max(0.35, resume.timeline[bioStepRef.current]?.range[0] ?? 0.5)
                : clamp01((p - 0.08) / 0.26);
          idx = Math.min(BIO_FRAMES - 1, Math.max(0, Math.round(bioP * (BIO_FRAMES - 1))));
        } else if (p < 0.8) {
          activeFrames = sofaFramesRef.current;
          fallback = sofaFallbackRef.current || undefined;
          const sofaP = clamp01((p - 0.34) / 0.16);
          idx = Math.min(SOFA_FRAMES - 1, Math.max(0, Math.round(sofaP * (SOFA_FRAMES - 1))));
        } else {
          activeFrames = outroFramesRef.current;
          fallback = outroFallbackRef.current || undefined;
          const outroP = clamp01((p - 0.8) / 0.19);
          idx = Math.min(OUTRO_FRAMES - 1, Math.max(0, Math.round(outroP * (OUTRO_FRAMES - 1))));
        }

        const frame = resolveNearestFrame(activeFrames, idx, fallback);
        if (frame && frame !== lastDrawnFrameRef.current) {
          ctx.drawImage(frame, 0, 0, SRC_W, SRC_H);
          lastDrawnFrameRef.current = frame;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [resume.timeline]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomedSrc) setZoomedSrc(null);
        else if (activeWork) setActiveWork(null);
      } else if (activeWork && e.key === 'ArrowRight') {
        const idx = filteredWorks.findIndex((w) => w.id === activeWork.id);
        if (idx >= 0) setActiveWork(filteredWorks[(idx + 1) % filteredWorks.length]);
      } else if (activeWork && e.key === 'ArrowLeft') {
        const idx = filteredWorks.findIndex((w) => w.id === activeWork.id);
        if (idx >= 0) {
          setActiveWork(filteredWorks[(idx - 1 + filteredWorks.length) % filteredWorks.length]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeWork, filteredWorks, zoomedSrc]);

  const jumpWorksToIndex = (nextIdx: number) => {
    const track = trackRef.current;
    if (!track || filteredWorks.length <= 1) return;
    if (sfxEnabled) playHardwareClick(660, 0.025);
    const clamped = Math.max(0, Math.min(filteredWorks.length - 1, nextIdx));
    const targetWorksP = clamped / (filteredWorks.length - 1);
    const targetGlobalP = 0.57 + targetWorksP * 0.23;
    const totalScrollable = track.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(targetGlobalP * totalScrollable),
      behavior: 'smooth',
    });
  };

  const handleCopyEmail = async () => {
    if (sfxEnabled) playHardwareClick(820, 0.03);
    try {
      await navigator.clipboard.writeText(settings.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${settings.email}`;
    }
  };

  const triggerSynthPad = (keyLabel: string, freq: number) => {
    playSynthNote(freq);
    setActivePadKey(keyLabel);
    window.setTimeout(() => setActivePadKey((curr) => (curr === keyLabel ? null : curr)), 240);
  };

  const activeEntry = resume.timeline[bioStep] ?? resume.timeline[0];
  const activeLab = labModules[activeLabIdx] ?? labModules[0];
  const activeWorkIdx = activeWork ? filteredWorks.findIndex((w) => w.id === activeWork.id) : -1;

  return (
    <div ref={trackRef} className="relative h-[560vh] w-full">
      {/* Shared Fullscreen 120FPS Cinema Stage */}
      <div className="fixed inset-0 z-0 overflow-hidden">
        <canvas
          ref={stageCanvasRef}
          aria-hidden="true"
          className="h-full w-full object-cover"
        />
        <div
          ref={worksScrimRef}
          className="lab-grid-bg pointer-events-none absolute inset-0 bg-[#0b1116]"
          style={{ opacity: 0 }}
        />
        <div
          ref={leftGradRef}
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b1116]/90 via-[#0b1116]/52 to-transparent"
          style={{ opacity: 0 }}
        />
        <div
          ref={outroGradRef}
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b1116]/78 via-[#0b1116]/32 to-[#090e13]/92"
          style={{ opacity: 0 }}
        />
      </div>

      {/* ACT 00: SIGNAL HERO */}
      <WebGLRefractHero
        settings={settings}
        locale={locale}
        scrollProgressRef={smoothScrollRef}
        onJumpToSection={jumpToSection}
        onOpenCommand={onOpenCommand}
        onHeroReady={startStagedWarmup}
      />

      {/* ACT 01: ENGINEERING LOG */}
      <section
        ref={bioLayerRef}
        aria-label={ui.logSectionTag}
        style={{ visibility: 'hidden', opacity: 0 }}
        className="fixed inset-0 z-10 flex items-center pt-12 pb-14 will-change-transform md:pb-0"
      >
        <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-4 px-6 md:grid-cols-12 md:gap-5 md:px-14">
          <div className="hw-frame flex flex-col justify-between p-5 md:col-span-4 md:p-6">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 font-mono text-[11px] tracking-[0.14em]">
                <span style={{ color: 'var(--accent)' }}>{ui.logSectionTag}</span>
                <span className="text-[#f3f1e7]/48">{ui.specSheet}</span>
              </div>
              <h2 className="mt-4 whitespace-pre-line font-display text-3xl leading-[1.05] font-bold tracking-[-0.02em] text-[#f3f1e7] md:text-5xl">
                {resume.headline}
              </h2>
              <p className="mt-3 font-mono text-xs font-semibold tracking-[0.08em] text-[#f3f1e7]">
                {resume.name}
              </p>
              <ul className="mt-2 space-y-1 text-xs text-[#f3f1e7]/65">
                {resume.badges.map((badge) => (
                  <li key={badge}>· {badge}</li>
                ))}
              </ul>
              <p className="mt-3 hidden text-xs leading-relaxed text-[#f3f1e7]/78 sm:block">
                {resume.bioIntro}
              </p>
            </div>

            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="mb-2 font-mono text-[10px] tracking-[0.16em] text-[#f3f1e7]/45">
                {ui.coreSkills}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resume.skills.map((skill) => (
                  <span
                    key={skill}
                    className="border border-white/14 bg-white/[0.03] px-2 py-0.5 text-[11px] text-[#f3f1e7]/85"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="hw-frame flex flex-col justify-between p-5 md:col-span-5 md:p-7">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 font-mono text-[11px] tracking-[0.12em]">
                <span className="text-[#f3f1e7]/55">
                  {ui.entryLabel} 0{bioStep + 1} / 0{resume.timeline.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (sfxEnabled) playHardwareClick(600, 0.025);
                    setBioPaused((v) => !v);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[10px] tracking-[0.1em] text-[#f3f1e7]/85 transition hover:border-[var(--accent)]"
                >
                  {bioPaused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
                  <span>{bioPaused ? ui.syncHold : ui.syncAuto}</span>
                </button>
              </div>

              {activeEntry && (
                <div key={activeEntry.id} className="animate-bio-enter pt-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <span
                      className="font-display text-5xl leading-none font-bold tracking-[-0.05em] tabular-nums md:text-7xl"
                      style={{ color: 'rgba(243,241,231,0.16)' }}
                    >
                      {activeEntry.yearHighlight}
                    </span>
                    <span
                      className="font-mono text-xs tracking-[0.1em]"
                      style={{ color: 'var(--accent)' }}
                    >
                      {activeEntry.period}
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-[11px] tracking-[0.12em] text-[#f3f1e7]/58">
                    {activeEntry.tag}
                  </div>
                  <h3 className="mt-2 text-base font-bold tracking-tight text-[#f3f1e7] md:text-xl">
                    {activeEntry.organization} — {activeEntry.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#f3f1e7]/82 md:text-sm">
                    {activeEntry.summary}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
              {resume.timeline.map((item, idx) => {
                const active = idx === bioStep;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (sfxEnabled) playHardwareClick(580 + idx * 90, 0.024);
                      setBioStep(idx);
                    }}
                    className={`cursor-pointer border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.14)] text-[#f3f1e7]'
                        : 'border-white/12 bg-white/[0.02] text-[#f3f1e7]/55 hover:border-white/30 hover:text-[#f3f1e7]'
                    }`}
                  >
                    <div className="font-mono text-[10px] opacity-70">
                      {ui.stagePrefix} 0{idx + 1}
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold tabular-nums">
                      {item.yearHighlight}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ACT 02: MODULAR CAPABILITY LAB */}
      <section
        ref={labLayerRef}
        aria-label={ui.labSectionTag}
        style={{ visibility: 'hidden', opacity: 0 }}
        className="fixed inset-0 z-10 flex items-center pt-12 pb-14 will-change-transform md:pb-0"
      >
        <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-6 px-6 md:grid-cols-12 md:px-14">
          <div className="md:col-span-7">
            <div className="hw-frame overflow-hidden bg-[#0c1319]/88 backdrop-blur-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-white/[0.02] px-5 py-3">
                <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em]">
                  <Sliders className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span style={{ color: 'var(--accent)' }}>{ui.labSectionTag}</span>
                  <span className="hidden text-[#f3f1e7]/48 sm:inline">{ui.labSubtitle}</span>
                </div>
                <div className="hidden items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-[#f3f1e7]/55 sm:flex">
                  <Cpu className="h-3 w-3" />
                  <span>{ui.labStatus}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 border-b border-white/12">
                {labModules.map((mod, idx) => {
                  const selected = idx === activeLabIdx;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        if (sfxEnabled) playHardwareClick(540 + idx * 110, 0.026);
                        setActiveLabIdx(idx);
                      }}
                      className={`relative flex cursor-pointer flex-col items-start border-r border-white/12 px-3 py-2.5 text-left transition-colors last:border-r-0 sm:px-4 sm:py-3 ${
                        selected
                          ? 'bg-[rgba(var(--accent-rgb),0.12)] text-[#f3f1e7]'
                          : 'bg-transparent text-[#f3f1e7]/52 hover:bg-white/[0.03] hover:text-[#f3f1e7]/88'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between font-mono text-[10px] tracking-[0.14em]">
                        <span>{mod.code}</span>
                        <span
                          className="h-1.5 w-1.5 rounded-[1px]"
                          style={{
                            backgroundColor: selected ? 'var(--accent)' : 'rgba(243,241,231,0.2)',
                            boxShadow: selected ? '0 0 8px var(--accent)' : 'none',
                          }}
                        />
                      </div>
                      <span className="mt-1 text-xs font-bold tracking-wide sm:text-sm">
                        {mod.name}
                      </span>
                      {selected && (
                        <span
                          className="absolute right-0 bottom-0 left-0 h-[2px]"
                          style={{ backgroundColor: 'var(--accent)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div key={`${locale}-${activeLab.id}`} className="animate-bio-enter p-5 md:p-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
                  <div className="lg:col-span-7">
                    <div className="font-mono text-[11px] tracking-[0.14em] text-[#f3f1e7]/50">
                      {activeLab.code} // {activeLab.name}
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#f3f1e7] md:text-3xl">
                      {activeLab.cnTitle}
                    </h2>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#f3f1e7]/80 md:text-sm">
                      {activeLab.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {activeLab.stack.map((tech) => (
                        <span
                          key={tech}
                          className="border border-white/14 bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-[#f3f1e7]/82"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between border-t border-white/10 pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <div className="space-y-2.5">
                      {activeLab.meters.map((m) => {
                        const litCount = Math.round((m.value / 100) * 12);
                        return (
                          <div key={m.label}>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#f3f1e7]/70">{m.label}</span>
                              <span
                                className="font-mono tabular-nums"
                                style={{ color: 'var(--accent)' }}
                              >
                                {m.value}%
                              </span>
                            </div>
                            <div className="mt-1 grid grid-cols-12 gap-1">
                              {Array.from({ length: 12 }).map((_, segIdx) => (
                                <span
                                  key={segIdx}
                                  className="h-2 rounded-[1px]"
                                  style={{
                                    backgroundColor:
                                      segIdx < litCount
                                        ? 'var(--accent)'
                                        : 'rgba(243,241,231,0.1)',
                                    opacity: segIdx < litCount ? 0.5 + (segIdx / 12) * 0.5 : 1,
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 border-t border-white/10 pt-3">
                      <div className="mb-2 flex items-center justify-between text-[11px] text-[#f3f1e7]/58">
                        <span className="inline-flex items-center gap-1.5">
                          <Radio className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                          <span>{ui.synthTitle}</span>
                        </span>
                        <span className="flex h-3 items-end gap-0.5">
                          {[0, 1, 2, 3].map((b) => (
                            <span
                              key={b}
                              className={`w-[2px] ${activePadKey ? 'animate-eq-bar' : ''}`}
                              style={{
                                height: activePadKey ? '100%' : '30%',
                                animationDelay: `${b * 120}ms`,
                                backgroundColor: activePadKey
                                  ? 'var(--accent)'
                                  : 'rgba(243,241,231,0.28)',
                              }}
                            />
                          ))}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {activeLab.notes.map((n) => {
                          const pressed = activePadKey === n.key;
                          return (
                            <button
                              key={n.key}
                              type="button"
                              onClick={() => triggerSynthPad(n.key, n.freq)}
                              className={`cursor-pointer border py-1.5 font-mono text-[10px] font-bold transition-all active:scale-95 ${
                                pressed
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0b1116]'
                                  : 'border-white/15 bg-white/[0.04] text-[#f3f1e7]/80 hover:border-[var(--accent)]'
                              }`}
                            >
                              {n.key}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                  <span className="hidden text-[11px] text-[#f3f1e7]/48 sm:inline">
                    {ui.synthHint}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(activeLab.archiveCategory);
                      setFocusedCardIdx(0);
                      jumpToSection('works');
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold tracking-[0.08em] text-[#0b1116] transition hover:brightness-110"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <span>{ui.inspectArchive(activeLab.archiveCategory)}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACT 03: ARCHIVE (FILMSTRIP <-> INDEX) */}
      <section
        ref={worksLayerRef}
        aria-label={ui.archiveHeading}
        style={{ visibility: 'hidden', opacity: 0 }}
        className="fixed inset-0 z-10 flex flex-col justify-center overflow-hidden pt-16 pb-16 will-change-transform md:pt-16 md:pb-6"
      >
        <div className="mx-auto w-full max-w-[1360px] px-6 md:px-14">
          <div className="flex flex-col justify-between gap-2.5 border-b border-white/12 pb-3 md:flex-row md:items-end md:gap-4">
            <div>
              <div
                className="font-mono text-[10px] tracking-[0.16em]"
                style={{ color: 'var(--accent)' }}
              >
                {ui.archiveSectionTag}
              </div>
              <h2 className="mt-0.5 font-display text-2xl font-bold tracking-[-0.02em] md:text-4xl">
                {ui.archiveHeading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex border border-white/15 bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => {
                    if (sfxEnabled) playHardwareClick(620, 0.022);
                    setArchiveView('filmstrip');
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${
                    archiveView === 'filmstrip'
                      ? 'bg-[var(--accent)] font-bold text-[#0b1116]'
                      : 'text-[#f3f1e7]/65 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>{ui.viewFilmstrip}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (sfxEnabled) playHardwareClick(720, 0.022);
                    setArchiveView('index');
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 border-l border-white/15 px-3 py-1.5 text-xs transition-colors ${
                    archiveView === 'index'
                      ? 'bg-[var(--accent)] font-bold text-[#0b1116]'
                      : 'text-[#f3f1e7]/65 hover:text-white'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>{ui.viewIndex}</span>
                </button>
              </div>

              {archiveView === 'filmstrip' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => jumpWorksToIndex(focusedCardIdx - 1)}
                    aria-label={ui.prevEntry}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-white/[0.03] transition hover:border-[var(--accent)] hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpWorksToIndex(focusedCardIdx + 1)}
                    aria-label={ui.nextEntry}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-white/[0.03] transition hover:border-[var(--accent)] hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 md:mt-4">
            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    if (sfxEnabled) playHardwareClick(560, 0.02);
                    setSelectedCategory(cat.name);
                    setFocusedCardIdx(0);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-2 border px-3 py-1 text-xs transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.16)] text-[#f3f1e7]'
                      : 'border-white/12 bg-white/[0.02] text-[#f3f1e7]/62 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="font-mono text-[10px] opacity-65">
                    {String(cat.count).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {archiveView === 'filmstrip' ? (
          <>
            <div
              ref={worksRailRef}
              className="no-scrollbar mt-3 flex items-center gap-6 overflow-x-auto px-[8vw] py-3 md:mt-4 md:px-[max(8rem,calc((100vw-580px)/2))]"
            >
              {filteredWorks.map((work, idx) => {
                const isFocused = idx === focusedCardIdx;
                return (
                  <article
                    key={work.id}
                    onClick={() => setActiveWork(work)}
                    className={`group w-[82vw] shrink-0 cursor-pointer transition-all duration-300 sm:w-[62vw] md:w-[540px] lg:w-[580px] ${
                      isFocused ? 'scale-100 opacity-100' : 'scale-[0.92] opacity-45 hover:opacity-80'
                    }`}
                  >
                    <div
                      className={`hw-frame overflow-hidden bg-[#0a0f14] ${
                        isFocused ? 'shadow-[0_24px_60px_rgba(0,0,0,0.75)]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-white/12 bg-white/[0.02] px-3.5 py-2 font-mono text-[11px] tracking-[0.12em]">
                        <span style={{ color: 'var(--accent)' }}>{work.enTitle}</span>
                        <span className="text-[#f3f1e7]/55">
                          {work.category} // {work.year}
                        </span>
                      </div>

                      <div className="relative aspect-video w-full overflow-hidden">
                        <img
                          src={assetUrl(work.cover.src)}
                          alt={work.cover.alt}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090e13]/80 via-transparent to-transparent" />
                        <div className="absolute right-3.5 bottom-3.5">
                          <span className="inline-flex items-center gap-1.5 border border-white/25 bg-[#0b1116]/85 px-3 py-1 text-xs text-[#f3f1e7] transition group-hover:border-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[#0b1116]">
                            <span>{ui.openDossier}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-4 border-t border-white/10 px-4 py-3.5">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-bold tracking-tight text-[#f3f1e7] md:text-lg">
                            {work.title}
                          </h3>
                          <p className="mt-1 line-clamp-1 text-xs text-[#f3f1e7]/65">
                            {work.summary}
                          </p>
                        </div>
                        <div className="shrink-0 font-mono text-base font-bold tabular-nums text-[#f3f1e7]/85">
                          {String(idx + 1).padStart(2, '0')}
                          <span className="text-[11px] text-[#f3f1e7]/40">
                            /{String(filteredWorks.length).padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredWorks.length > 1 && (
              <div className="mx-auto mt-3 flex items-center justify-center gap-1.5">
                {filteredWorks.map((w, i) => {
                  const active = i === focusedCardIdx;
                  return (
                    <button
                      key={`step-${w.id}`}
                      type="button"
                      aria-label={`${i + 1}`}
                      onClick={() => jumpWorksToIndex(i)}
                      className={`cursor-pointer border px-2.5 py-1 font-mono text-[10px] tabular-nums transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[#0b1116]'
                          : 'border-white/15 bg-white/[0.03] text-[#f3f1e7]/55 hover:border-white/40 hover:text-white'
                      }`}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="mx-auto mt-5 w-full max-w-[1360px] px-6 md:px-14">
            <div className="hw-frame divide-y divide-white/10 bg-[#0b1116]/90">
              <div className="hidden grid-cols-12 px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] text-[#f3f1e7]/48 md:grid">
                <span className="col-span-2">{ui.tableCode}</span>
                <span className="col-span-5">{ui.tableTitle}</span>
                <span className="col-span-2">{ui.tableDiscipline}</span>
                <span className="col-span-2">{ui.tableYear}</span>
                <span className="col-span-1 text-right">{ui.tableAction}</span>
              </div>
              {filteredWorks.map((work) => (
                <button
                  key={work.id}
                  type="button"
                  onClick={() => setActiveWork(work)}
                  className="group grid w-full cursor-pointer grid-cols-1 items-center gap-2 px-4 py-3.5 text-left transition-colors hover:bg-[rgba(var(--accent-rgb),0.1)] md:grid-cols-12"
                >
                  <span
                    className="font-mono text-xs font-bold tracking-[0.1em] md:col-span-2"
                    style={{ color: 'var(--accent)' }}
                  >
                    {work.id.toUpperCase()}
                  </span>
                  <div className="md:col-span-5">
                    <div className="font-display text-sm font-bold text-[#f3f1e7]">
                      {work.title}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-xs text-[#f3f1e7]/58">
                      {work.summary}
                    </div>
                  </div>
                  <span className="text-xs text-[#f3f1e7]/72 md:col-span-2">{work.category}</span>
                  <span className="font-mono text-xs tabular-nums text-[#f3f1e7]/62 md:col-span-2">
                    {work.year}
                  </span>
                  <span className="flex justify-end text-[#f3f1e7]/75 group-hover:text-white md:col-span-1">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ACT 04: UPLINK TERMINAL */}
      <footer
        ref={outroLayerRef}
        aria-label={ui.uplinkHeader}
        style={{ visibility: 'hidden', opacity: 0 }}
        className="fixed inset-0 z-10 flex flex-col justify-between px-6 pt-20 pb-20 will-change-transform md:px-14 md:pt-24 md:pb-10"
      >
        <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3 font-mono text-[11px] tracking-[0.14em]">
          <span style={{ color: 'var(--accent)' }}>{ui.uplinkHeader}</span>
          <span className="tabular-nums text-[#f3f1e7]/65">
            {settings.location} · {clockText}
          </span>
        </div>

        <div className="mx-auto w-full max-w-[1360px]">
          <div className="hw-frame max-w-2xl p-6 md:p-8">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[#34d399]">
              <span className="h-2 w-2 rounded-[1px] bg-[#34d399] shadow-[0_0_8px_#34d399]" />
              <span>{ui.uplinkStatus}</span>
            </div>
            <h2 className="mt-3 font-display text-3xl leading-[1.06] font-bold tracking-[-0.02em] text-[#f3f1e7] sm:text-5xl">
              {settings.outroHeadline}
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#f3f1e7]/82">
              {settings.outroSubheadline}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex cursor-pointer items-center gap-2.5 px-5 py-3 font-mono text-xs font-bold tracking-[0.08em] text-[#0b1116] transition hover:brightness-110"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {copiedEmail ? <Check className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                <span>{copiedEmail ? ui.copiedToast : settings.email}</span>
                {!copiedEmail && <Copy className="h-3.5 w-3.5 opacity-80" />}
              </button>

              {settings.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 border border-white/18 bg-[#0b1116]/80 px-4 py-3 text-xs tracking-[0.08em] text-[#f3f1e7]/85 transition hover:border-[var(--accent)] hover:text-white"
                >
                  <span>{s.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4 font-mono text-[11px] tracking-[0.1em] text-[#f3f1e7]/50">
          <span>
            {settings.brandName} // {ui.footerColophon}
          </span>
          <button
            type="button"
            onClick={onOpenCommand}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[#f3f1e7]/72 transition hover:text-white"
          >
            <Command className="h-3 w-3" style={{ color: 'var(--accent)' }} />
            <span>{ui.footerCmdHint}</span>
          </button>
        </div>
      </footer>

      {/* Right-edge Vertical Telemetry Ruler (auto-fades on Archive act) */}
      <aside
        ref={rulerAsideRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 right-3 z-30 hidden -translate-y-1/2 flex-col items-center gap-2 transition-opacity duration-200 lg:flex"
      >
        <span
          ref={rulerPctRef}
          className="font-mono text-[9px] tracking-[0.12em] tabular-nums text-[#f3f1e7]/55"
        >
          000%
        </span>
        <div className="relative h-36 w-[2px] bg-white/14">
          <div
            ref={rulerFillRef}
            className="h-full w-full origin-top will-change-transform"
            style={{ transform: 'scaleY(0)', backgroundColor: 'var(--accent)' }}
          />
        </div>
        <span className="text-[9px] text-[#f3f1e7]/38">{ui.rulerPos}</span>
      </aside>

      {/* Work Dossier Modal */}
      {activeWork && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeWork.title}
          onClick={() => setActiveWork(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-md md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hw-frame relative max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#0c1319] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/12 bg-[#0c1319]/95 px-6 py-4 backdrop-blur-md">
              <div>
                <div
                  className="font-mono text-[11px] tracking-[0.14em]"
                  style={{ color: 'var(--accent)' }}
                >
                  {ui.dossierPrefix} // {activeWork.enTitle} · {activeWork.year}
                </div>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#f3f1e7] md:text-xl">
                  {activeWork.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveWork(null)}
                aria-label="Close"
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-white/[0.04] text-[#f3f1e7] hover:border-[var(--accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <p className="text-sm leading-relaxed text-[#f3f1e7]/85">{activeWork.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {activeWork.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-white/15 bg-white/[0.03] px-2.5 py-0.5 text-xs text-[#f3f1e7]/78"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="space-y-4">
                {activeWork.gallery.map((media, idx) => (
                  <figure
                    key={`${activeWork.id}-m-${idx}`}
                    className="overflow-hidden border border-white/12 bg-[#080d11]"
                  >
                    <div className="group relative">
                      <img
                        src={assetUrl(media.src)}
                        alt={media.caption || activeWork.title}
                        onClick={() => setZoomedSrc(assetUrl(media.src))}
                        className="w-full cursor-zoom-in object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setZoomedSrc(assetUrl(media.src))}
                        className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 border border-white/25 bg-[#0b1116]/85 px-3 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100"
                      >
                        <Maximize2 className="h-3 w-3" />
                        <span>{ui.inspectFullres}</span>
                      </button>
                    </div>
                    {media.caption && (
                      <figcaption className="border-t border-white/10 px-4 py-2.5 text-xs text-[#f3f1e7]/65">
                        {media.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>

              {filteredWorks.length > 1 && activeWorkIdx >= 0 && (
                <div className="flex items-center justify-between border-t border-white/12 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveWork(
                        filteredWorks[
                          (activeWorkIdx - 1 + filteredWorks.length) % filteredWorks.length
                        ]
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 px-3.5 py-2 text-xs text-[#f3f1e7]/80 hover:border-[var(--accent)] hover:text-white"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>{ui.prevEntry}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveWork(filteredWorks[(activeWorkIdx + 1) % filteredWorks.length])
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 px-3.5 py-2 text-xs text-[#f3f1e7]/80 hover:border-[var(--accent)] hover:text-white"
                  >
                    <span>{ui.nextEntry}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {zoomedSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedSrc(null)}
          className="fixed inset-0 z-[60] flex cursor-zoom-out items-center justify-center bg-black/94 p-4"
        >
          <button
            type="button"
            onClick={() => setZoomedSrc(null)}
            aria-label="Close"
            className="absolute top-6 right-6 flex h-10 w-10 cursor-pointer items-center justify-center border border-white/25 bg-black/60 text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={zoomedSrc}
            alt="Full resolution preview"
            className="max-h-[92vh] max-w-[94vw] border border-white/15 object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
