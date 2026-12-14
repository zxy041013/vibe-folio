import type { ResumeData } from '../types/content';

export const localResume: ResumeData = {
  name: 'ALEX // 独立开发者',
  headline: '编码。\n造物。\n开源。',
  badges: [
    '独立开发者 / 全栈 Web 工程师',
    'AI 工作流与 Vibe Coding 实践者',
    'GitHub 开源项目作者',
  ],
  bioIntro:
    '热衷于探索 AI 编程、多模态内容管线与高帧率前端交互，相信一个人配上一套好工具，也能做出让人眼前一亮的创意产品。',
  skills: [
    'TypeScript / React',
    'AI Agent 工作流',
    'Canvas / WebGL',
    'Node.js / 全栈',
    'AIGC 视觉管线',
    '开源工程化',
  ],
  clients: ['GitHub OSS', 'Indie Hackers', 'AI Creators', 'Web Studio'],
  timeline: [
    {
      id: 'rev-01',
      period: '2020 — 2022',
      yearHighlight: '2020',
      tag: '阶段 01 // 全栈工程基础',
      title: '现代 Web 前端与工程化实践',
      organization: '全栈开发阶段',
      summary: '系统打磨现代前端架构、组件设计系统与渲染性能优化，积累多个高并发 Web 应用与工具库的实战落地经验。',
      range: [0, 0.33],
    },
    {
      id: 'rev-02',
      period: '2022 — 2024',
      yearHighlight: '2022',
      tag: '阶段 02 // AI 应用与自动化',
      title: 'AI 工具链与多模态产品开发',
      organization: 'AI 创作与效率探索',
      summary: '深入大模型应用开发、Agent 编排与多模态生成管线，打造多款面向开发者与创作者的提效插件和自动化脚本。',
      range: [0.33, 0.67],
    },
    {
      id: 'rev-03',
      period: '2024 — 至今',
      yearHighlight: '2024',
      tag: '阶段 03 // 独立开发与开源',
      title: '独立开发者 & 开源项目发起人',
      organization: 'VIBE.LAB 独立实验室',
      summary: '聚焦 Vibe Coding 与创意交互 Web 应用，将 120fps AI 动态个人站引擎、视频抽帧工具链与全套工作流开源分享。',
      range: [0.67, 1.0],
    },
  ],
};
