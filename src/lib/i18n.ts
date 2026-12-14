import type { ResumeData, SiteSettings, WorkItem } from '../types/content';
import { siteConfig } from '../config/site';
import { localWorks } from '../data/works';

export type Locale = 'zh' | 'en';

export interface LabModuleSpec {
  id: string;
  code: string;
  name: string;
  cnTitle: string;
  archiveCategory: string;
  summary: string;
  meters: Array<{ label: string; value: number }>;
  stack: string[];
  notes: Array<{ key: string; freq: number }>;
}

export interface UILabels {
  accentLabel: string;
  accentNames: Record<'signal' | 'phosphor' | 'cobalt', string>;
  sfxOn: string;
  sfxOff: string;
  heroOnline: string;
  heroCalibrating: string;
  opticSweep: string;
  opticCenter: string;
  opticLocked: (deg: string) => string;
  heroSectionTag: string;
  cmdBtn: string;
  logSectionTag: string;
  specSheet: string;
  coreSkills: string;
  entryLabel: string;
  syncAuto: string;
  syncHold: string;
  stagePrefix: string;
  labSectionTag: string;
  labSubtitle: string;
  labStatus: string;
  synthTitle: string;
  synthHint: string;
  inspectArchive: (cat: string) => string;
  archiveSectionTag: string;
  archiveHeading: string;
  viewFilmstrip: string;
  viewIndex: string;
  allCategory: string;
  openDossier: string;
  tableCode: string;
  tableTitle: string;
  tableDiscipline: string;
  tableYear: string;
  tableAction: string;
  dossierPrefix: string;
  inspectFullres: string;
  prevEntry: string;
  nextEntry: string;
  uplinkHeader: string;
  uplinkStatus: string;
  copiedToast: string;
  footerColophon: string;
  footerCmdHint: string;
  rulerPos: string;
  cmdPlaceholder: string;
  cmdEmpty: string;
  cmdGroupNav: string;
  cmdGroupTheme: string;
  cmdGroupUtil: string;
  cmdGroupArchive: string;
  cmdKeyHint: (n: number) => string;
  cmdActive: string;
  cmdSwitch: string;
  cmdMuteSfx: string;
  cmdEnableSfx: string;
  cmdSwitchLang: string;
  cmdCopyEmail: string;
  cmdClipboard: string;
  cmdFooterHint: string;
}

export const UI_COPY: Record<Locale, UILabels> = {
  zh: {
    accentLabel: '配色',
    accentNames: { signal: '信号橙', phosphor: '示波绿', cobalt: '冰川蓝' },
    sfxOn: '音效开',
    sfxOff: '静音',
    heroOnline: '系统在线 · 2026 开放开源与合作',
    heroCalibrating: '光学序列校准中',
    opticSweep: '视线 // 自动巡视中',
    opticCenter: '视线 // 000° 正面居中',
    opticLocked: (deg) => `视线 // ${deg}° 已锁定`,
    heroSectionTag: '00 / 信号接入',
    cmdBtn: '快捷指令',
    logSectionTag: '01 / 成长日志',
    specSheet: '开发者档案',
    coreSkills: '核心技术栈',
    entryLabel: '记录',
    syncAuto: '滚动联动：自动',
    syncHold: '滚动联动：已锁定',
    stagePrefix: '阶段',
    labSectionTag: '02 / 能力实验台',
    labSubtitle: '· 模块化技术控制台',
    labStatus: 'UNIT-01 正在工作站运行',
    synthTitle: '合成器试音垫',
    synthHint: '点击琴键实时试听 Web Audio 音效 · 或直接筛选对应项目',
    inspectArchive: (cat) => `查看${cat}项目`,
    archiveSectionTag: '03 / 项目档案 · AI 与开源精选',
    archiveHeading: '精选项目档案。',
    viewFilmstrip: '胶片横滑',
    viewIndex: '目录索引',
    allCategory: '全部',
    openDossier: '查看详情',
    tableCode: '项目编号',
    tableTitle: '项目名称',
    tableDiscipline: '分类',
    tableYear: '年份',
    tableAction: '详情',
    dossierPrefix: '项目档案',
    inspectFullres: '全屏放大',
    prevEntry: '上一个项目',
    nextEntry: '下一个项目',
    uplinkHeader: '04 / 建立连接 · 通讯终端',
    uplinkStatus: '频道开放 · 欢迎开源协作与 AI 项目交流',
    copiedToast: '已复制到剪贴板',
    footerColophon: 'MIT 开源项目 · 120FPS 零重渲染引擎',
    footerCmdHint: '按 ⌘K 呼出快捷指令',
    rulerPos: '进度',
    cmdPlaceholder: '输入指令、章节、配色或项目名称...',
    cmdEmpty: '未找到匹配的指令或项目。',
    cmdGroupNav: '章节跳转',
    cmdGroupTheme: '硬件主题配色',
    cmdGroupUtil: '系统控制',
    cmdGroupArchive: '打开项目档案',
    cmdKeyHint: (n) => `快捷键 ${n}`,
    cmdActive: '当前使用',
    cmdSwitch: '切换',
    cmdMuteSfx: '关闭硬件按键音效',
    cmdEnableSfx: '开启硬件按键音效',
    cmdSwitchLang: '切换界面语言为 English',
    cmdCopyEmail: '复制联系邮箱',
    cmdClipboard: '剪贴板',
    cmdFooterHint: '↑↓ 选择 · ↵ 执行 · ESC 关闭',
  },
  en: {
    accentLabel: 'CH',
    accentNames: { signal: 'SIGNAL', phosphor: 'PHOSPHOR', cobalt: 'COBALT' },
    sfxOn: 'SFX',
    sfxOff: 'MUTE',
    heroOnline: 'SYS // ONLINE · OPEN FOR COLLAB 2026',
    heroCalibrating: 'CALIBRATING OPTICS',
    opticSweep: 'OPTIC // AUTO SWEEP',
    opticCenter: 'OPTIC // 000° CENTER',
    opticLocked: (deg) => `OPTIC // ${deg}° LOCKED`,
    heroSectionTag: '00 / SIGNAL',
    cmdBtn: 'COMMANDS',
    logSectionTag: '01 / LOG',
    specSheet: 'DEV PROFILE',
    coreSkills: 'CORE STACK',
    entryLabel: 'ENTRY',
    syncAuto: 'SYNC: AUTO',
    syncHold: 'SYNC: HOLD',
    stagePrefix: 'REV.',
    labSectionTag: '02 / LAB',
    labSubtitle: '· MODULAR CAPABILITY DECK',
    labStatus: 'UNIT-01 ACTIVE ON WORKSTATION',
    synthTitle: 'TEST SYNTH PAD',
    synthHint: 'CLICK PADS TO TEST WEB AUDIO · OR FILTER MATCHING PROJECTS',
    inspectArchive: (cat) => `INSPECT ${cat}`,
    archiveSectionTag: '03 / PROJECTS · AI & OPEN SOURCE',
    archiveHeading: 'SELECTED PROJECTS.',
    viewFilmstrip: 'FILMSTRIP',
    viewIndex: 'INDEX',
    allCategory: 'ALL',
    openDossier: 'OPEN DOSSIER',
    tableCode: 'CODE',
    tableTitle: 'PROJECT TITLE',
    tableDiscipline: 'CATEGORY',
    tableYear: 'YEAR',
    tableAction: 'OPEN',
    dossierPrefix: 'DOSSIER',
    inspectFullres: 'INSPECT FULLRES',
    prevEntry: 'PREV PROJECT',
    nextEntry: 'NEXT PROJECT',
    uplinkHeader: '04 / UPLINK · COMMUNICATION CHANNEL',
    uplinkStatus: 'SIGNAL OPEN · OPEN SOURCE & AI COLLABORATION',
    copiedToast: 'COPIED TO CLIPBOARD',
    footerColophon: 'MIT OPEN SOURCE · 120FPS ZERO-RERENDER ENGINE',
    footerCmdHint: 'PRESS ⌘K FOR QUICK COMMANDS',
    rulerPos: 'POS',
    cmdPlaceholder: 'Type command, section, theme or project...',
    cmdEmpty: 'No matching command or project found.',
    cmdGroupNav: 'NAVIGATION',
    cmdGroupTheme: 'HARDWARE ACCENT CHANNEL',
    cmdGroupUtil: 'SYSTEM CONTROLS',
    cmdGroupArchive: 'OPEN PROJECT DOSSIER',
    cmdKeyHint: (n) => `KEY ${n}`,
    cmdActive: 'ACTIVE',
    cmdSwitch: 'SWITCH',
    cmdMuteSfx: 'Mute Hardware Click SFX',
    cmdEnableSfx: 'Enable Hardware Click SFX',
    cmdSwitchLang: 'Switch Language to 简体中文',
    cmdCopyEmail: 'Copy Uplink Email',
    cmdClipboard: 'CLIPBOARD',
    cmdFooterHint: '↑↓ NAVIGATE · ↵ EXECUTE · ESC CLOSE',
  },
};

export const LAB_MODULES_BY_LOCALE: Record<Locale, LabModuleSpec[]> = {
  zh: [
    {
      id: 'ai-apps',
      code: 'MOD-01',
      name: 'AI 应用',
      cnTitle: 'AI Agent 与多模态工作流',
      archiveCategory: 'AI 应用',
      summary:
        '围绕大模型工具调用、自动化任务编排与 AIGC 视觉生成，把复杂的 AI 能力封装成直觉好用的独立 Web 产品。',
      meters: [
        { label: '模型编排能力', value: 96 },
        { label: '多模态管线', value: 95 },
        { label: '提示词工程', value: 94 },
      ],
      stack: ['LLM API', 'MCP / Agent', 'AI 视频工作流', '自动化脚本'],
      notes: [
        { key: 'C4', freq: 261.63 },
        { key: 'E4', freq: 329.63 },
        { key: 'G4', freq: 392.0 },
        { key: 'B4', freq: 493.88 },
      ],
    },
    {
      id: 'open-source',
      code: 'MOD-02',
      name: '开源项目',
      cnTitle: 'CLI 与创作者效率工具链',
      archiveCategory: '开源项目',
      summary:
        '把日常开发中踩过的坑沉淀成零配置开源工具，覆盖视频光流抽帧、媒体自动化处理与脚手架模板，开箱即用。',
      meters: [
        { label: '工程化封装', value: 97 },
        { label: '零配置体验', value: 96 },
        { label: '文档可维护性', value: 95 },
      ],
      stack: ['Node.js', 'FFmpeg 管线', 'Vite / CLI', 'TypeScript'],
      notes: [
        { key: 'D4', freq: 293.66 },
        { key: 'F#4', freq: 369.99 },
        { key: 'A4', freq: 440.0 },
        { key: 'C#5', freq: 554.37 },
      ],
    },
    {
      id: 'web-apps',
      code: 'MOD-03',
      name: 'Web 应用',
      cnTitle: '120FPS 创意交互前端架构',
      archiveCategory: 'Web 应用',
      summary:
        '坚持 Direct-DOM 合成循环与零滚动重渲染策略，让全屏序列帧、Web Audio 音效与键盘快捷指令在桌面和手机端都极其跟手。',
      meters: [
        { label: '零重渲染引擎', value: 99 },
        { label: '交互跟手度', value: 97 },
        { label: '双端响应式', value: 95 },
      ],
      stack: ['React 19', 'Canvas / WebGL', 'Tailwind v4', 'Web Audio API'],
      notes: [
        { key: 'F4', freq: 349.23 },
        { key: 'A4', freq: 440.0 },
        { key: 'C5', freq: 523.25 },
        { key: 'E5', freq: 659.25 },
      ],
    },
  ],
  en: [
    {
      id: 'ai-apps',
      code: 'MOD-01',
      name: 'AI APPS',
      cnTitle: 'AI Agents & Multimodal Workflows',
      archiveCategory: 'AI APP',
      summary:
        'Packaging LLM tool-use, automated pipelines, and multimodal AIGC generation into intuitive, fast indie web products.',
      meters: [
        { label: 'AGENT ORCHESTRATION', value: 96 },
        { label: 'MULTIMODAL PIPELINE', value: 95 },
        { label: 'PROMPT ENGINEERING', value: 94 },
      ],
      stack: ['LLM API', 'MCP / AGENT', 'AI VIDEO PIPELINE', 'AUTOMATION'],
      notes: [
        { key: 'C4', freq: 261.63 },
        { key: 'E4', freq: 329.63 },
        { key: 'G4', freq: 392.0 },
        { key: 'B4', freq: 493.88 },
      ],
    },
    {
      id: 'open-source',
      code: 'MOD-02',
      name: 'OPEN SOURCE',
      cnTitle: 'CLI & Creator Tooling',
      archiveCategory: 'OPEN SOURCE',
      summary:
        'Turning real production pain points into zero-config open-source utilities for video resampling, media pipelines, and starters.',
      meters: [
        { label: 'DX & PACKAGING', value: 97 },
        { label: 'ZERO-CONFIG SETUP', value: 96 },
        { label: 'DOCS & MODULARITY', value: 95 },
      ],
      stack: ['NODE.JS', 'FFMPEG PIPELINE', 'VITE / CLI', 'TYPESCRIPT'],
      notes: [
        { key: 'D4', freq: 293.66 },
        { key: 'F#4', freq: 369.99 },
        { key: 'A4', freq: 440.0 },
        { key: 'C#5', freq: 554.37 },
      ],
    },
    {
      id: 'web-apps',
      code: 'MOD-03',
      name: 'WEB APPS',
      cnTitle: '120FPS Creative Frontend Architecture',
      archiveCategory: 'WEB APP',
      summary:
        'Direct-DOM compositor loops with zero scroll React re-renders, Web Audio feedback, and responsive keyboard-first interfaces.',
      meters: [
        { label: 'ZERO-RERENDER ENGINE', value: 99 },
        { label: 'INTERACTION FEEL', value: 97 },
        { label: 'DESKTOP & MOBILE UX', value: 95 },
      ],
      stack: ['REACT 19', 'CANVAS / WEBGL', 'TAILWIND V4', 'WEB AUDIO API'],
      notes: [
        { key: 'F4', freq: 349.23 },
        { key: 'A4', freq: 440.0 },
        { key: 'C5', freq: 523.25 },
        { key: 'E5', freq: 659.25 },
      ],
    },
  ],
};

const EN_SITE_CONFIG: SiteSettings = {
  ...siteConfig,
  brandSubtitle: 'UNIT-01 // INDIE DEV · AI CREATOR',
  roleTagline: 'AI APPS · OPEN SOURCE · CREATIVE WEB',
  heroHeadline: 'BUILDING WITH\nCODE & AI.',
  heroSubheadline:
    'Indie developer & AI creator turning LLM workflows, open-source tooling, and high-framerate interactions into ready-to-use web products.',
  heroCtaText: 'EXPLORE',
  heroTrackerHint: 'MOVE CURSOR OR DRAG TO CALIBRATE OPTICS · PRESS ⌘K FOR COMMANDS',
  outroHeadline: "LET'S BUILD TOGETHER.",
  outroSubheadline:
    'Open to open-source collaboration, AI product co-creation, technical chats, and indie partnerships.',
  location: 'CHINA · UTC+8',
  socials: [
    { label: 'GITHUB', url: 'https://github.com/zxy041013/vibe-folio' },
    { label: 'X / TWITTER', url: 'https://x.com' },
    { label: 'REDNOTE / DOUYIN', url: 'https://www.xiaohongshu.com' },
  ],
  navItems: [
    { id: 'hero', label: 'SIGNAL', enLabel: '00 / SIGNAL' },
    { id: 'biography', label: 'LOG', enLabel: '01 / LOG' },
    { id: 'lab', label: 'LAB', enLabel: '02 / LAB' },
    { id: 'works', label: 'PROJECTS', enLabel: '03 / PROJECTS' },
    { id: 'outro', label: 'UPLINK', enLabel: '04 / UPLINK' },
  ],
};

const EN_RESUME: ResumeData = {
  name: 'ALEX // INDIE DEVELOPER',
  headline: 'CODE.\nSHIP.\nSHARE.',
  badges: [
    'INDIE DEVELOPER / FULL-STACK ENGINEER',
    'AI WORKFLOW & VIBE CODING PRACTITIONER',
    'GITHUB OPEN-SOURCE AUTHOR',
  ],
  bioIntro:
    'Exploring AI coding, multimodal media pipelines, and 120fps frontend interactions—proving one builder with great tools can ship standout products.',
  skills: [
    'TypeScript / React',
    'AI Agent Workflows',
    'Canvas / WebGL',
    'Node.js / Full-Stack',
    'AIGC Visual Pipeline',
    'Open Source Tooling',
  ],
  clients: ['GitHub OSS', 'Indie Hackers', 'AI Creators', 'Web Studio'],
  timeline: [
    {
      id: 'rev-01',
      period: '2020 — 2022',
      yearHighlight: '2020',
      tag: 'REV.01 // FULL-STACK FOUNDATION',
      title: 'Modern Web Architecture & Engineering',
      organization: 'FULL-STACK DEVELOPMENT',
      summary:
        'Mastered modern frontend architecture, component systems, and rendering performance across production web apps and shared libraries.',
      range: [0, 0.33],
    },
    {
      id: 'rev-02',
      period: '2022 — 2024',
      yearHighlight: '2022',
      tag: 'REV.02 // AI APPS & AUTOMATION',
      title: 'AI Tooling & Multimodal Product Dev',
      organization: 'AI CREATOR WORKFLOWS',
      summary:
        'Built LLM applications, agent orchestration workflows, and multimodal automation utilities for developers and digital creators.',
      range: [0.33, 0.67],
    },
    {
      id: 'rev-03',
      period: '2024 — NOW',
      yearHighlight: '2024',
      tag: 'REV.03 // INDIE DEV & OPEN SOURCE',
      title: 'Indie Developer & OSS Maintainer',
      organization: 'VIBE.LAB STUDIO',
      summary:
        'Focused on Vibe Coding and high-craft interactive web apps, open-sourcing 120fps AI scrollytelling engines and CLI pipelines.',
      range: [0.67, 1.0],
    },
  ],
};

const EN_WORKS: WorkItem[] = [
  {
    ...localWorks[0],
    title: 'PULSE.AI // Multimodal Creator Workbench',
    enTitle: 'ARC-01 · AI APP',
    category: 'AI APP',
    summary:
      'Lightweight browser AI workbench unifying prompt versioning, side-by-side model comparison, and visual workflows.',
    description:
      'Eliminates tab-switching during AI creation by unifying streaming model comparison, keyboard-first prompt presets, and one-click JSON config export.',
    tags: ['AI AGENT', 'LLM WORKFLOW', 'REACT 19'],
    gallery: [
      {
        type: 'image',
        src: '/media/demo/work-hmi.jpg?v9-covers',
        caption: 'FIG 01.1 — Dark telemetry-inspired multi-model parallel workbench UI',
      },
    ],
  },
  {
    ...localWorks[1],
    title: 'UNIT-01 // Single-Take 360° AI Optical Loop',
    enTitle: 'ARC-02 · AI MOTION',
    category: 'AI APP',
    summary:
      'End-to-end AIGC pipeline combining 2K character anchors, single-take closed-loop video, and 192-frame real-time gaze tracking.',
    description:
      'Uses identical start/end anchor frames with piecewise angle calibration to deliver seamless 360° mouse & touch tracking plus autonomous idle patrol.',
    tags: ['AIGC PIPELINE', '360° TRACKING', 'CANVAS 2D'],
    gallery: [
      {
        type: 'image',
        src: '/media/demo/work-ip.jpg?v9-covers',
        caption: 'FIG 02.1 — Original matte ceramic robot character with field-orange studio headphones',
      },
    ],
  },
  {
    ...localWorks[2],
    title: 'ARC-FRAME // Arc-Length Video Resampling CLI',
    enTitle: 'ARC-03 · OPEN SOURCE',
    category: 'OPEN SOURCE',
    summary:
      'Node.js open-source CLI that measures optical frame deltas, trims AI video dead pauses, and exports constant-velocity frames.',
    description:
      'Solves uneven pacing in AI-generated clips by measuring grayscale pixel deltas via bundled FFmpeg and resampling frames along equal motion arc-length.',
    tags: ['NODE.JS CLI', 'FFMPEG', 'MIT LICENSE'],
    gallery: [
      {
        type: 'image',
        src: '/media/demo/work-brand.jpg?v9-covers',
        caption: 'FIG 03.1 — Industrial CLI packaging and open-source documentation kit',
      },
    ],
  },
  {
    ...localWorks[3],
    title: 'VIBE.LAB // 120FPS Zero-Rerender Portfolio Starter',
    enTitle: 'ARC-04 · WEB APP',
    category: 'WEB APP',
    summary:
      'This open-source template itself: progressive ImageBitmap caching, Direct-DOM cinema loop, ZH/EN i18n, and ⌘K commands.',
    description:
      'Replaces stuttery HTML5 video scrubbing with coarse-to-fine GPU bitmaps, zero-rerender rAF compositing, Web Audio synth pads, and optional Sanity CMS.',
    tags: ['TYPESCRIPT', 'IMAGEBITMAP', 'TAILWIND V4'],
    gallery: [
      {
        type: 'image',
        src: '/media/demo/bio-pose.jpg',
        caption: 'FIG 04.1 — Hardware HUD layered cleanly over the 120fps sequence stage',
      },
    ],
  },
];

export function getLocalizedData(
  locale: Locale,
  cmsSettings: SiteSettings,
  cmsResume: ResumeData,
  cmsWorks: WorkItem[]
) {
  if (locale === 'zh') {
    return { settings: cmsSettings, resume: cmsResume, works: cmsWorks };
  }
  return {
    settings: EN_SITE_CONFIG,
    resume: EN_RESUME,
    works: EN_WORKS,
  };
}
