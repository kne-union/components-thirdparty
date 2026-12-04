### API 文档

#### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| path | string | - | 动画文件路径（URL）。支持 `.json` 与 `.lottie`（含 `?filename=*.lottie`）；本地 blob URL 无扩展名时请配合 `format` |
| animationData | object | - | 动画数据对象（JSON 格式，仅 lottie-web） |
| format | string | 'auto' | 强制引擎：`auto` / `json` / `dotlottie`（`lottie` 同义）。本地上传 `.lottie` 的 blob URL 须传 `dotlottie` |
| loop | boolean | true | 是否循环播放 |
| renderer | string | 'canvas' | 渲染模式，可选 'canvas'、'svg'、'html'（仅对 JSON / animationData 生效；`.lottie` 固定 canvas） |
| autoplay | boolean | true | 是否自动播放 |

#### 渲染模式说明

| 渲染模式 | 说明 | 特点 |
|----------|------|------|
| canvas | Canvas 渲染 | 性能较好，适合复杂动画；`.lottie` 仅支持此模式 |
| svg | SVG 渲染 | 矢量图形，支持缩放（仅 JSON） |
| html | HTML 渲染 | DOM 元素渲染，适合简单动画（仅 JSON） |

#### 使用示例

```javascript
// JSON
<LottiePlayer 
  path="/animations/loading.json"
  loop={true}
  renderer="svg"
/>

// dotLottie
<LottiePlayer 
  path="/animations/banner.lottie"
  loop={true}
/>

// 内联数据
<LottiePlayer 
  animationData={animationJson}
  loop={false}
  renderer="canvas"
/>
```

#### 注意事项

- path 和 animationData 必须提供其中一个
- `.json` / `animationData` 走 lottie-web；`.lottie` 走 `@lottiefiles/dotlottie-web`（需加载 WASM）
- 组件会自动处理动画的销毁和清理
