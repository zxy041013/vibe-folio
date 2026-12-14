# VIBE.LAB // UNIT-01

<p align="center">
  <strong>工业硬件实验室风 · 120FPS 实时序列帧个人作品集开源框架</strong><br />
  <a href="https://zxy041013.github.io/vibe-folio/">在线演示 (Live Demo)</a> · <a href="./README.md">简体中文</a> · <a href="./README.en.md">English</a>
</p>

![VIBE.LAB 预览截图](./docs/preview-hero.jpg)

> 受 Teenage Engineering / Braun 工业设计启发，融合 **192 帧单镜头 360° 光学视线追踪**、**零重渲染 120FPS 滚动影像舞台**、**模块化能力实验台（含 Web Audio 合成器）** 与 **`⌘K` 快捷指令面板**，开箱即用，5 分钟改造为你的专属个人网站。

---

## 核心特性

- **00 / 信号接入 — 单镜头 192 帧 360° 光学追视**：支持桌面端鼠标指针与移动端触摸拖动，静止 `3.8s` 后自动进入轻柔环视巡检；内置粗到精交错加载与版本化强缓存，首屏秒出。
- **01 / 演进日志 — 规格卡 + 阶段记录器**：零 React 滚动重渲染驱动的 96 帧丝滑背景表演，叠加可选中复制的个人规格卡、时间轴与 `滚动联动：自动 / 锁定` 切换。
- **02 / 能力实验台 — 模块化硬件控制台**：3 通道能力模块切换、12 段 LED 遥测仪表、内置零外部依赖的 **Web Audio API 4 键迷你合成器试音垫**，支持一键按领域筛选并跳转作品档案。
- **03 / 作品档案 — 双视图切换**：支持「**胶片横滑（Filmstrip）**」与「**目录索引（Index）**」一键切换，内置分类筛选、项目技术档案弹窗（Dossier）、全屏大图灯箱与键盘 `← / → / ESC` 操控。
- **04 / 建立连接 — 通讯终端**：实时 `UTC+8` 时钟、一键复制邮箱回执与社媒外链。
- **工业硬件 HUD 套件**：
  - 顶部 3 通道实时主题色切换（`信号橙` / `示波绿` / `冰川蓝`）
  - 一键 **中 / 英双语切换（`中 / EN`）**，自动记忆偏好
  - Web Audio 硬件微动按键音效开关（`静音 / 音效开`）
  - 全局 `⌘K` / `Ctrl+K` 快捷指令面板 + 数字键 `1`–`5` 直达五幕 + 移动端底部快捷导航栏
- **渐进式 Sanity CMS 接入**：默认零配置走本地 TypeScript 数据；在 `.env` 中填入 Sanity 参数即可无缝切换为在线内容后台。

---

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发预览（默认 http://localhost:4173）
npm run dev

# 3. 生产构建
npm run build
```

---

## 5 分钟改成你自己的网站

只需要修改 3 个数据文件即可替换全部文案、履历与作品：

| 文件路径 | 作用 |
| :--- | :--- |
| `src/config/site.ts` | 品牌名、首尾标题、邮箱、社媒链接与导航配置 |
| `src/data/resume.ts` | 个人简介、技能标签、履历阶段时间轴 |
| `src/data/works.ts` | 作品卡片、分类、封面图路径与详情画廊 |
| `src/lib/i18n.ts` | 英文版文案与「能力实验台」模块配置 |

---

## 替换为你自己的 AI 角色视频（弧长匀速抽帧管线）

传统 AI 视频直接当滚动背景容易出现“头尾死停顿、中段忽快忽慢、倒放掉帧”。本项目内置 `scripts/prepare-media.mjs`，通过测量逐帧像素光流变化量，自动裁掉静态死帧并按**等运动弧长**重新采样。

1. 参考 [prompts/aigc-prompts.md](./prompts/aigc-prompts.md) 生成你的单镜头闭环视频与转场视频。
2. 将原始视频放入根目录 `raw-media/`：
   - `raw-media/hero-oneshot.mp4` — 首屏 8 秒单镜头 360° 首尾闭环转头视频
   - `raw-media/bio-scroll.mp4` — 履历幕过渡视频
   - `raw-media/sofa-scroll.mp4` — 实验台工作站过渡视频
   - `raw-media/outro.mp4` — 尾幕失重/收尾视频
3. 运行一键抽帧管线（使用内置 FFmpeg，无需手动安装系统级 ffmpeg）：

```bash
npm run prepare-media
```

---

## 一键部署

项目内置 `netlify.toml`，推送到 GitHub 后连接 **Netlify**、**Vercel** 或 **Cloudflare Pages** 即可自动上线：

- **Build Command**: `npm run build`
- **Publish Directory**: `dist`

---

## 技术栈

`React 19` · `TypeScript 5.8` · `Vite 6` · `Tailwind CSS v4` · `Space Grotesk & JetBrains Mono` · `ImageBitmap 120FPS Canvas` · `Web Audio API` · `Sanity CMS (Optional)`

## License

[MIT](./LICENSE)
