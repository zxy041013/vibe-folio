# AIGC 角色与单镜头影像生产指南（VIBE.LAB 实测工作流）

本指南沉淀自本项目的真实制作实践：**2K 角色锚点设定 + 单镜头闭环 360° 追视视频 + 弧长匀速重采样序列帧**。相比多段拼接，单镜头闭环能彻底消除接缝抖动与中途停顿。

---

## 01. 生成唯一角色基准图（锁定材质、光影与背景）

推荐工具：Google Flow (`Nano Banana 3`) / GPT-Image 等支持 2K 高一致性生图模型。

> A retro-minimalist 3D vinyl and matte ceramic art toy robot bust portrait, inspired by Teenage Engineering industrial design. Rounded off-white matte head with a glossy dark rounded-rectangle visor displaying minimal glowing warm-cream eyes and a friendly smile, wearing chunky vibrant field-orange studio headphones, clean minimal chest dial detail. Centered 16:9 medium close-up portrait against a deep charcoal slate-blue textured matte studio wall (#172026), soft cinematic rim lighting, subtle film grain, zero text, ultra-clean commercial product render.

**关键锁定原则**：
- 固定同一块纯色微颗粒背景（如 `#172026` 深岩灰蓝），方便后续所有场景自然过渡。
- 避免细碎头发、透明眼镜折射等容易在视频中闪烁畸变的细节。

---

## 02. 生成首屏 8 秒单镜头 360° 首尾闭环追视视频（核心技巧）

推荐工具：Google Flow (`Omni 1.2 Flash` / 高一致性首尾帧视频模型)。
**操作方式**：选择 **Start Frame + End Frame（首尾帧模式）**，**首帧和尾帧上传完全同一张正面基准图**。

> Fixed locked-off studio camera, static deep charcoal slate-blue matte wall background. The cute matte vinyl robot stays completely frozen from the neck down (shoulders, torso, and chest dial never move). Only the robot's head smoothly performs one continuous, fluid 360-degree curiosity sweep in a clean circular orbit: starting from front-facing smile -> smoothly turning to look right with a curious 'o' expression -> smoothly sweeping upward with playful star eyes -> smoothly turning left with a happy laughing squint -> smoothly glancing down with focused eyes -> smoothly returning to the exact starting front-facing smile at the end. Continuous silky motion with zero pauses, zero camera movement, zero background artifacts, silent.

导出命名为 `raw-media/hero-oneshot.mp4`，运行 `npm run prepare-media` 自动抽取 192 帧高清序列至 `public/media/hero-orbit/`。

---

## 03. 生成三大滚动转场视频（首尾帧过渡）

同样基于同一张正面基准图衍生出 3 张场景尾帧（站在画面右侧展示、坐在复古沙发敲电脑、失重漂浮仰望），再用首尾帧生成 3 条 8 秒静音过渡视频：

1. `raw-media/bio-scroll.mp4`：正面特写 → 镜头平滑拉远，机器人移至画面右侧保持自然展示姿态（左侧留空放演进日志）。
2. `raw-media/sofa-scroll.mp4`：右侧站立 → 机器人坐上右侧复古皮沙发打开笔记本电脑工作（左侧留空放能力实验台）。
3. `raw-media/outro.mp4`：工作结束 → 机器人轻盈离地进入失重漂浮状态，柔和转身告别（左侧留空放通讯终端）。

---

## 04. 一键弧长匀速抽帧（解决 AI 视频停顿卡顿）

AI 视频常在前 1–2 秒或后 2 秒几乎静止，直接按时间均分抽帧会导致滚动时“卡住不动”。运行本项目内置脚本即可自动测算逐帧光流变化量、裁除死帧并按等运动距离重采样：

```bash
npm run prepare-media
```

完成后刷新浏览器，前端的 `ImageBitmap` 分级预加载引擎会自动启用你的新角色序列！
