### 组件概述

LottiePlayer 用于播放 Lottie 动画：`.json` / 内联数据走 lottie-web，`.lottie`（dotLottie）走 `@lottiefiles/dotlottie-web`。

### 主要特性

- 支持外部动画文件路径加载（`.json` / `.lottie`）
- 支持内联动画数据（JSON）
- 可配置循环播放
- JSON 支持 Canvas、SVG、HTML 渲染；`.lottie` 使用 canvas
- 自动播放控制
- 资源自动清理
- 支持自定义样式和属性

### 使用场景

适用于需要展示动画效果的应用，如加载动画、交互反馈、登录 Banner 叠层、UI 动画等。支持从 URL 加载 `.json` / `.lottie`，或直接传入 JSON 动画数据。
