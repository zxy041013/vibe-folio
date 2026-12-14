import type { WorkItem } from '../types/content';

export const localWorks: WorkItem[] = [
  {
    id: 'arc-01',
    slug: 'pulse-ai-workbench',
    title: 'PULSE.AI // 多模态 AI 创作者控制台',
    enTitle: 'ARC-01 · AI 应用',
    category: 'AI 应用',
    year: '2026',
    summary: '集提示词版本管理、多模型并行对比与可视化工作流于一体的轻量级 Web 端 AI 创作控制台。',
    description:
      '针对日常 AI 创作中频繁切平台、提示词难复用的痛点，基于 React 与流式接口打造统一工作台。支持多模型并排输出对比、快捷键调度与一键导出标准化资产配置。',
    tags: ['AI Agent', 'LLM 工作流', 'React 19'],
    cover: {
      type: 'image',
      src: '/media/demo/work-hmi.jpg?v9-covers',
      alt: 'PULSE.AI 多模态 AI 创作者控制台',
    },
    gallery: [
      {
        type: 'image',
        src: '/media/demo/work-hmi.jpg?v9-covers',
        caption: '图 01.1 — 暗色高密度遥测风格的多模型并行工作台界面',
      },
    ],
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'arc-02',
    slug: 'unit-01-optical-loop',
    title: 'UNIT-01 // 单镜头 360° AI 光学追视管线',
    enTitle: 'ARC-02 · AI 影像',
    category: 'AI 应用',
    year: '2026',
    summary: '打通 2K 角色锚点生图、单镜头闭环 AI 视频与浏览器端 192 帧实时视线追踪的完整 AIGC 方案。',
    description:
      '相比传统多段视频拼接容易出现闪烁与停顿，采用首尾同帧闭环生成策略配合分段角度校准算法，实现鼠标与手机触屏 360° 零接缝跟随，并在静止时自动巡视。',
    tags: ['AIGC 管线', '360° 追视', 'Canvas 2D'],
    cover: {
      type: 'image',
      src: '/media/demo/work-ip.jpg?v9-covers',
      alt: 'UNIT-01 单镜头 360° AI 光学追视管线',
    },
    gallery: [
      {
        type: 'image',
        src: '/media/demo/work-ip.jpg?v9-covers',
        caption: '图 02.1 — 原创哑光陶瓷潮玩机器人与工业橙耳机 2K 锚点设定',
      },
    ],
    featured: true,
    sortOrder: 2,
  },
  {
    id: 'arc-03',
    slug: 'arc-frame-cli',
    title: 'ARC-FRAME // AI 视频弧长匀速抽帧 CLI',
    enTitle: 'ARC-03 · 开源项目',
    category: '开源项目',
    year: '2026',
    summary: '专为滚动叙事网页打造的 Node.js 开源工具，自动测算光流变化、裁除 AI 视频死帧并等速重采样。',
    description:
      'AI 生成视频常在首尾停顿或中段变速，导致网页滚动时出现卡滞。该工具内置 FFmpeg，通过逐帧像素灰度差分曲线自动裁剪静态区间，按等累积运动弧长输出轻量序列帧。',
    tags: ['Node.js CLI', 'FFmpeg', 'MIT 开源'],
    cover: {
      type: 'image',
      src: '/media/demo/work-brand.jpg?v9-covers',
      alt: 'ARC-FRAME 弧长匀速抽帧开源工具',
    },
    gallery: [
      {
        type: 'image',
        src: '/media/demo/work-brand.jpg?v9-covers',
        caption: '图 03.1 — 工业工具包定位的命令行规范与开源文档体系',
      },
    ],
    featured: true,
    sortOrder: 3,
  },
  {
    id: 'arc-04',
    slug: 'vibelab-cinema-starter',
    title: 'VIBE.LAB // 120FPS 零重渲染个人站开源框架',
    enTitle: 'ARC-04 · Web 应用',
    category: 'Web 应用',
    year: '2026',
    summary: '本站开源模板本体：ImageBitmap 交错预加载、Direct-DOM 合成引擎、中英双语与 ⌘K 快捷指令。',
    description:
      '彻底告别传统 video 标签倒放卡顿和滚动掉帧。采用粗到精交错位图缓存、零 React 滚动重渲染合成循环、Web Audio 迷你合成器与可选 Sanity CMS 后台，5 分钟即可部署上线。',
    tags: ['TypeScript', 'ImageBitmap', 'Tailwind v4'],
    cover: {
      type: 'image',
      src: '/media/demo/hero-mascot.jpg?v9-covers',
      alt: 'VIBE.LAB 120FPS 零重渲染个人站开源框架',
    },
    gallery: [
      {
        type: 'image',
        src: '/media/demo/bio-pose.jpg',
        caption: '图 04.1 — 工业 HUD 界面与 120fps 全屏序列帧舞台分层架构',
      },
    ],
    featured: true,
    sortOrder: 4,
  },
];
