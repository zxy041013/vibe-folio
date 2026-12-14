import type { SiteSettings } from '../types/content';

/**
 * VIBE.LAB 全局配置（独立开发者 / AI 创作者版）
 * ---------------------------------------------------------------------------
 * 修改此文件即可替换全站品牌名、导航项、首尾文案与联系方式。
 */
export const siteConfig: SiteSettings = {
  brandName: 'VIBE.LAB',
  brandSubtitle: 'UNIT-01 // 独立开发者 · AI 创作者',
  roleTagline: 'AI 应用开发 · 开源工具 · 创意交互网站',
  heroHeadline: '用代码与 AI，\n造点好玩的东西。',
  heroSubheadline: '独立开发者与 AI 创作者，专注把大模型工作流、开源工具与丝滑交互打磨成开箱即用的 Web 产品。',
  heroCtaText: '开始探索',
  heroTrackerHint: '移动鼠标或拖动屏幕校准视线 · 按 ⌘K 打开快捷指令',
  outroHeadline: '一起造点有意思的。',
  outroSubheadline: '欢迎开源协作、AI 应用共创、技术交流或独立产品合作，随时发邮件联系。',
  email: 'hello@vibelab.dev',
  location: '中国 · UTC+8',
  socials: [
    { label: 'GitHub', url: 'https://github.com/zxy041013/vibe-folio' },
    { label: 'X / Twitter', url: 'https://x.com' },
    { label: '小红书 / 抖音', url: 'https://www.xiaohongshu.com' },
  ],
  navItems: [
    { id: 'hero', label: '信号', enLabel: '00 / 信号接入' },
    { id: 'biography', label: '履历', enLabel: '01 / 成长日志' },
    { id: 'lab', label: '实验台', enLabel: '02 / 能力实验台' },
    { id: 'works', label: '项目', enLabel: '03 / 项目档案' },
    { id: 'outro', label: '联系', enLabel: '04 / 建立连接' },
  ],
  heroMedia: {
    mode: 'auto',
    framesDir: '/media/hero-orbit',
    frameCount: 192,
    videoSrc: '/media/hero-loop.mp4',
    backgroundSrc: '/media/demo/hero-mascot.jpg',
  },
  scrollMedia: {
    bioTransitionSrc: '/media/bio-scroll-keyframe.mp4',
    outroVideoSrc: '/media/outro-loop.mp4',
    bioScrollHeightVh: 560,
  },
  bgm: {
    enabled: false,
    title: '硬件合成器',
    src: '/media/bgm.mp3',
    loop: true,
    defaultVolume: 0.35,
  },
};
