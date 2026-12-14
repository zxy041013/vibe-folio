export type MediaMode = 'auto' | 'custom' | 'demo';

export interface NavItem {
  id: string;
  label: string;
  enLabel: string;
}

export interface HeroMediaConfig {
  /** 'auto' tries loading real frames/video and falls back to built-in interactive canvas demo */
  mode: MediaMode;
  /** Directory under public/ containing zero-padded webp frames, e.g. /media/hero-frames */
  framesDir: string;
  /** Number of calibrated frames extracted from your 10s closed-loop head-turn video */
  frameCount: number;
  /** Optional fallback looping hero video */
  videoSrc: string;
  /** Static matte background image shared across all scenes */
  backgroundSrc: string;
}

export interface ScrollMediaConfig {
  /** All-keyframe encoded video transitioning from Hero -> Biography -> Works */
  bioTransitionSrc: string;
  /** Optional outro falling / farewell video */
  outroVideoSrc: string;
  /** Scroll height multiplier (in vh) for the biography scrollytelling stage */
  bioScrollHeightVh: number;
}

export interface SiteSettings {
  brandName: string;
  brandSubtitle: string;
  roleTagline: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaText: string;
  heroTrackerHint: string;
  outroHeadline: string;
  outroSubheadline: string;
  email: string;
  location: string;
  socials: Array<{ label: string; url: string }>;
  navItems: NavItem[];
  heroMedia: HeroMediaConfig;
  scrollMedia: ScrollMediaConfig;
  bgm?: {
    enabled: boolean;
    title: string;
    src: string;
    loop: boolean;
    defaultVolume: number;
  };
}

export interface TimelineEntry {
  id: string;
  period: string;
  yearHighlight: string;
  tag: string;
  title: string;
  organization: string;
  summary: string;
  /** Scroll progress [0, 1] range inside Biography section */
  range: [number, number];
}

export interface ResumeData {
  name: string;
  headline: string;
  badges: string[];
  bioIntro: string;
  skills: string[];
  clients: string[];
  timeline: TimelineEntry[];
}

export interface WorkMediaBlock {
  type: 'image' | 'video';
  src: string;
  caption?: string;
  poster?: string;
}

export interface WorkItem {
  id: string;
  slug: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  summary: string;
  description: string;
  tags: string[];
  cover: {
    type: 'image' | 'video';
    src: string;
    alt: string;
    poster?: string;
  };
  gallery: WorkMediaBlock[];
  featured?: boolean;
  sortOrder: number;
}
