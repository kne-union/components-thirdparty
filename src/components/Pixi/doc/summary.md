### 组件概述

Pixi 基于 PixiJS v8 与官方 React 绑定 `@pixi/react`，以声明式 JSX 渲染 2D 图形、精灵与文字，替代手写 Application 初始化与销毁逻辑。

### 主要特性

- 默认自适应外层容器尺寸，并按设备像素比渲染（Retina 下自动 2 倍像素缓冲，CSS 尺寸不变）
- 支持通过 `options.background` / `backgroundAlpha` 动态切换画布背景色，便于配合外部控件实时调色
- 支持声明式 `<pixiContainer />`、`<pixiGraphics />`、`<pixiText />` 等 PixiJS 显示对象
- 已预注册常用显示对象，并可通过 `Pixi.extend` 扩展自定义类型
- 提供 `onInit` 与 ref 获取 `Application`、`canvas`，兼顾命令式绘制
- 支持通过 `assets` 声明自动预加载贴图等资源，通过 `sound` 声明按需懒加载 `@pixi/sound`，资源就绪后再渲染 children，并提供 `useAssets` / `useSound` 在子节点中读取
- 支持通过 `physics="matter" | "rapier"` 按需懒加载物理引擎（`matter-js` 或 Rust/WASM 的 `@dimforge/rapier2d-compat`），统一物理世界适配器与固定步长自动步进，可通过 `usePhysics` / ref 读取并在两种引擎间切换
- 支持通过 `features` 按需懒加载 11 个功能扩展（输入、音频、场景状态、摄像机、粒子、碰撞辅助、帧动画、性能、调试、屏幕与 HUD），未声明时不加载对应分包，切换声明时自动销毁旧实例
- 资源加载期间默认在容器内上下左右居中显示带动画的进度条与百分比，支持通过 `renderLoading` 自定义渲染；加载失败时显示错误信息并支持重试
- 基于 animejs v5 提供 `<Animate>` / `useAnimate` / `animate` 简洁动画 API，支持时间轴、交错与原生缓动
- 暴露 `useTick`、`useApplication`、`useExtend`，便于在 React 中编写逐帧逻辑
- 基于 `@pixi/react@9`，要求宿主提供 React 19+

### 使用场景

适用于需要高性能 Canvas / WebGL 2D 渲染的场景，如互动动画、粒子效果、游戏画布、可视化叠层与贴图编辑等。
