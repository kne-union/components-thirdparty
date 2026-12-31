### Pixi

基于 `@pixi/react` 的 PixiJS v8 画布组件，默认随外层容器尺寸自适应。

#### 属性说明

| 属性名           | 说明                                                                                                                                                                                                                                                                                                                                                          | 类型                      | 默认值     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ---------- |
| options          | 传给 `@pixi/react` `<Application>` 的 PixiJS 初始化配置，如 `background`、`backgroundAlpha`、`antialias`、`resolution`、`autoDensity`、`preference`、`resizeTo` 等；默认 `{ resolution: window.devicePixelRatio \|\| 1, autoDensity: true }`，可覆盖；其中 `background` / `backgroundColor` / `backgroundAlpha` 支持运行时动态更新                            | object                    | 见说明     |
| width            | 外层容器 CSS 宽度；未传时跟随父容器；传数值时同时作为渲染器固定宽度，不再自动绑定容器 resize                                                                                                                                                                                                                                                                  | number \| string          | -          |
| height           | 外层容器 CSS 高度；未传时跟随父容器；传数值时同时作为渲染器固定高度，不再自动绑定容器 resize                                                                                                                                                                                                                                                                  | number \| string          | -          |
| autoResize       | 是否在未指定 `options.resizeTo` 且未固定渲染器尺寸（`options.width` / `options.height` 或数值型 `width` / `height`）时，自动将画布尺寸绑定到外层容器                                                                                                                                                                                                          | boolean                   | true       |
| assets           | 声明需要预加载的资源，组件自动调用 PixiJS `Assets.load`；支持 URL 字符串、数组（`'/a.png'` 或 `{ alias, src, data }`）、映射对象（`{ hero: '/hero.png' }`）或单个资源描述；加载完成前不渲染 `children`                                                                                                                                                        | string \| array \| object | -          |
| sound            | 是否按需懒加载 `@pixi/sound`（动态 `import`，未声明时不会加载该包）；声明后先加载音效包再加载 `assets`，以便注册音频 loader                                                                                                                                                                                                                                   | boolean                   | false      |
| physics          | 声明物理引擎并按需懒加载：`'matter'` 动态加载 `matter-js`，`'rapier'` 动态加载 `@dimforge/rapier2d-compat` 并完成 WASM 初始化；未声明时不会加载任何物理包；加载完成前不渲染 `children`，切换引擎会销毁旧物理世界并重新加载                                                                                                                                    | `'matter' \| 'rapier'`    | -          |
| physicsOptions   | 物理世界配置：`{ gravity, fixedStep, maxSubSteps, autoStep }`；`gravity` 单位为像素/秒²（默认 `{ x: 0, y: 980 }`，y 向下），`fixedStep` 固定步长（默认 `1 / 60` 秒），`maxSubSteps` 单帧最多补步数（默认 `5`），`autoStep` 是否每帧自动推进（默认 `true`）；仅在创建世界时读取，修改后需切换 `physics` 或重新挂载生效                                         | object                    | 见说明     |
| features         | 声明需要按需懒加载的功能扩展，支持字符串（`'input'`）、数组（`['scene', { name: 'camera', options: { zoom: 1.2 } }]`）或单个字符串；每个扩展通过动态 `import` 独立分包，未声明时不会加载对应模块；全部就绪后渲染 `children`，切换声明或卸载时销毁旧实例                                                                                                       | string \| array           | -          |
| featureOptions   | 按扩展名称配置选项，如 `{ camera: { zoom: 1.2 }, performance: { maxDpr: 1.5 } }`，与内联 `{ name, options }` 合并（内联优先）；`performance.maxDpr` 会在 `Application` 初始化前即限制渲染 `resolution`                                                                                                                                                        | object                    | -          |
| renderLoading    | 自定义加载与错误态渲染方法，参数为 `{ progress, percent, soundLoading, assetsLoading, physicsLoading, featuresLoading, loadingFeatures, error, retry }`；返回 `null` / `false` / `0` / 空字符串可隐藏遮罩；不传时默认显示进度条与百分比（仅加载音效或物理引擎时显示对应文案），加载失败时显示错误信息与「重试」按钮；加载层由组件内部上下左右居中覆盖在画布上 | function(state)           | 默认加载层 |
| onInit           | 应用初始化完成回调，参数为 PixiJS `Application` 实例                                                                                                                                                                                                                                                                                                          | function(app)             | -          |
| onAssetsLoaded   | `assets` 加载完成回调，参数为 `alias -> resource` 映射                                                                                                                                                                                                                                                                                                        | function(resources)       | -          |
| onAssetsProgress | `assets` 加载进度回调                                                                                                                                                                                                                                                                                                                                         | function(progress)        | -          |
| onAssetsError    | `assets` 加载失败回调                                                                                                                                                                                                                                                                                                                                         | function(error)           | -          |
| onSoundReady     | `@pixi/sound` 懒加载完成回调，参数为模块对象（含 `sound`、`Sound`、`filters` 等）                                                                                                                                                                                                                                                                             | function(module)          | -          |
| onSoundError     | `@pixi/sound` 懒加载失败回调                                                                                                                                                                                                                                                                                                                                  | function(error)           | -          |
| onPhysicsReady   | 物理引擎懒加载并创建世界完成回调，参数为统一物理世界适配器（见下方「物理引擎」）                                                                                                                                                                                                                                                                              | function(physics)         | -          |
| onPhysicsError   | 物理引擎懒加载或初始化失败回调                                                                                                                                                                                                                                                                                                                                | function(error)           | -          |
| onFeatureReady   | 单个功能扩展加载并创建实例完成回调，参数为 `(name, api)`；按 `features` 声明顺序逐个触发                                                                                                                                                                                                                                                                      | function(name, api)       | -          |
| onFeatureError   | 功能扩展懒加载或创建失败回调，参数为 `error`；加载层同时显示错误信息与「重试」按钮                                                                                                                                                                                                                                                                            | function(error)           | -          |
| children         | 声明式 PixiJS 子节点，如 `<pixiContainer />`、`<pixiGraphics />`、`<pixiText />`；仅在 `sound`、`assets`、`physics` 与 `features` 均就绪后渲染                                                                                                                                                                                                                | ReactNode                 | -          |
| className        | 外层容器类名                                                                                                                                                                                                                                                                                                                                                  | string                    | -          |
| style            | 外层容器样式                                                                                                                                                                                                                                                                                                                                                  | object                    | -          |
| ...props         | 其余属性直接透传给 `@pixi/react` 的 `<Application>`                                                                                                                                                                                                                                                                                                           | -                         | -          |

#### Ref 方法

| 方法名         | 参数                            | 返回值                    | 说明                                                                     |
| -------------- | ------------------------------- | ------------------------- | ------------------------------------------------------------------------ |
| getApplication | -                               | Application \| null       | 获取 PixiJS `Application` 实例                                           |
| getCanvas      | -                               | HTMLCanvasElement \| null | 获取画布元素                                                             |
| getContainer   | -                               | HTMLDivElement \| null    | 获取外层容器元素                                                         |
| getSound       | -                               | object \| null            | 获取懒加载完成的 `@pixi/sound` 模块，未声明 `sound` 或加载中返回 null    |
| getAssets      | -                               | object \| null            | 获取已加载的 `alias -> resource` 映射，未声明 `assets` 或加载中返回 null |
| getPhysics     | -                               | object \| null            | 获取统一物理世界适配器，未声明 `physics` 或加载中返回 null               |
| getFeature     | name: string                    | object \| null            | 按名称获取已创建的功能扩展 API，未声明或加载中返回 null                  |
| getFeatures    | -                               | Record<string, object>    | 获取全部已创建的功能扩展 API 映射                                        |
| hasFeature     | name: string                    | boolean                   | 判断某个功能扩展是否已加载就绪                                           |
| resize         | width?: number, height?: number | void                      | 调整渲染器尺寸；省略参数时使用容器当前宽高                               |

#### 预注册标签与导出

默认通过 `extend` 注册 `AnimatedSprite`、`Container`、`Graphics`、`HtmlText`、`Sprite`、`Text`、`TilingSprite`，对应 `<pixiAnimatedSprite />`、`<pixiContainer />`、`<pixiGraphics />`、`<pixiHtmlText />`、`<pixiSprite />`、`<pixiText />`、`<pixiTilingSprite />`。

这些 `pixi*` 标签由 `extend` 注册到 `@pixi/react` 的全局 catalogue，加载 Pixi 组件后即可直接使用，**无需 import，且首字母必须小写**（React 将小写标签作为 intrinsic 元素交给 `@pixi/react` 的 reconciler；`@pixi/react` 会去掉 `pixi` 前缀再匹配已注册的类）。若写成 `<PixiContainer />`，React 会按 JS 变量查找而报错。需要注册自定义类时可调用 `Pixi.extend({ MyPixiClass })`，然后使用 `<pixiMyPixiClass />`。

| 名称                                                                                                                                                      | 说明                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pixi.extend                                                                                                                                               | 暴露 `@pixi/react` 的 `extend`，用于注册更多 PixiJS 类                                                                                                    |
| useApplication                                                                                                                                            | 在子节点中获取当前 `Application` 上下文                                                                                                                   |
| useTick                                                                                                                                                   | 在当前 `Application` 的 ticker 上注册逐帧回调                                                                                                             |
| useExtend                                                                                                                                                 | 以 Hook 方式注册 PixiJS 类                                                                                                                                |
| useSound                                                                                                                                                  | 在 `children` 中获取懒加载完成的 `@pixi/sound` 模块，未声明 `sound` 或加载中返回 null                                                                     |
| useAssets                                                                                                                                                 | 在 `children` 中获取 `assets` 加载完成的 `alias -> resource` 映射                                                                                         |
| usePhysics                                                                                                                                                | 在 `children` 中获取统一物理世界适配器，未声明 `physics` 或加载中返回 null                                                                                |
| useFeature / useInput / useAudio / useScene / useCamera / useParticles / useCollision / useFrameAnimation / usePerformance / useDebug / useScreen / useUi | 在 `children` 中按名称或对应扩展获取已加载的功能扩展 API，未声明或加载中返回 null（`useFeature(name)` 可获取任意扩展）                                    |
| Pixi.loadFeature / loadFeatureModule                                                                                                                      | 手动按名称懒加载扩展模块，返回带模块级缓存的 Promise，失败后允许重试                                                                                      |
| Pixi.FEATURES / FEATURE_META、Pixi.featureNames / FEATURE_NAMES                                                                                           | 扩展元信息映射（`{ title, description }`）与支持的全部扩展名称列表                                                                                        |
| Pixi.loadSound / loadSound                                                                                                                                | 手动触发 `@pixi/sound` 懒加载，返回带模块级缓存的 Promise，多处调用只加载一次                                                                             |
| Pixi.loadPhysics / loadPhysics                                                                                                                            | 按引擎名称（`'matter'` / `'rapier'`）懒加载对应物理模块，返回带模块级缓存的 Promise                                                                       |
| Pixi.loadMatter / loadMatter、Pixi.loadRapier / loadRapier                                                                                                | 分别懒加载 `matter-js` 与 `@dimforge/rapier2d-compat`（后者包含 `await RAPIER.init()`）                                                                   |
| Pixi.createPhysicsWorld / createPhysicsWorld                                                                                                              | 根据引擎名称与模块创建统一物理世界适配器                                                                                                                  |
| Pixi.Application / Application                                                                                                                            | 从 `@pixi/react` 重新导出的 `Application` 组件                                                                                                            |
| Animate / useAnimate / animate                                                                                                                            | 基于 animejs v5 的声明式与命令式动画 API                                                                                                                  |
| createTimeline / stagger / easings                                                                                                                        | 从 `animejs` 重新导出，用于时间轴编排、交错延迟与缓动函数；`easings` 为 animejs 原生对象（含 `eases` 与 `parseEaseString`，如 `easings.eases.inOutQuad`） |
| Assets / Texture / ImageSource / extensions / ExtensionType / AnimatedSprite / Container / Graphics / HtmlText / Sprite / Text / TilingSprite             | 从 `pixi.js` 重新导出的常用对象与工具；`extensions` + `ExtensionType.LoadParser` 可注册自定义资源解析器                                                   |

#### 动画 API（animejs v5）

组件动画基于 [animejs](https://animejs.com/) v5，透传其原生参数与播放能力，仅对 PixiJS 的 `ObservablePoint`（`scale` / `position` / `pivot` / `anchor` / `skew`）做 `set()` 同步适配：支持 `scale={{ to: 1.4 }}`、`position={{ to: { x: 300, y: 50 } }}`、`position={{ to: [300, 50] }}`、`{ by }` 与 `{ from, by }` 等写法，x / y 两个分量分别补间并保留各自初始值。

声明式用法：`<Animate>` 渲染一个 `pixiContainer`，对象值属性作为补间配置，其余属性透传给该容器；也兼容 `{ by: 360 }`、`yoyo`、`repeat`、`easeInOutQuad` 等写法。

```jsx
<Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={3000} ease="linear" loop speed={2}>
  <pixiGraphics draw={drawStar} />
</Animate>
<Animate x={360} y={140} scale={{ to: 1.4 }} duration={900} ease="inOutQuad" loop alternate>
  <pixiGraphics draw={drawCircle} />
</Animate>
```

| 名称                          | 说明                                                                                                                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Animate                       | 声明式动画容器，支持 animejs 全部参数（`duration`、`delay`、`ease`、`loop`、`alternate`、`keyframes`、`onUpdate`、`onComplete` 等）；`speed` 映射为 `playbackRate` 并可实时调整；ref 提供 `play` / `pause` / `stop` / `restart` / `getTarget` / `getAnimation` |
| useAnimate(targetRef, config) | 给已有显示对象 ref 添加动画，返回动画控制器 ref，卸载时自动 `stop()`                                                                                                                                                                                           |
| animate(target, config)       | 命令式创建动画，直接返回 animejs 动画实例（附加 `stop()` / `getTarget()`），可配合 `createTimeline`、`stagger` 编排                                                                                                                                            |

动画事件回调（`onUpdate`、`onComplete` 等）的参数为 animejs 动画实例，回调更新后始终调用最新闭包且不会重建动画；缓动名称优先使用 animejs 原生写法（如 `inOutQuad`、`outBack`、`outElastic`），也兼容 `easeInOutQuad`、`easeOutBounce` 等全部 `easeIn*` / `easeOut*` / `easeInOut*` 别名，未知名称会在控制台给出警告。`easings` 为 animejs 原生导出对象（含 `eases`、`parseEaseString`），没有 `easings.easeInOutQuad` 这类扁平属性，可直接使用字符串或 `easings.eases.inOutQuad`。

#### 物理引擎（matter / rapier）

PixiJS 官方不提供物理引擎。组件通过 `physics` 声明按需懒加载第三方物理引擎，并把两者的差异收敛为同一套世界适配器，业务代码可在不感知引擎差异的情况下切换：

```jsx
const { default: Pixi, usePhysics, useTick } = _Pixi;

const Scene = () => {
  const physics = usePhysics(); // { engine, module, world, addBody, removeBody, getBodyState, step, destroy }
  const bodyRef = useRef(null);

  useEffect(() => {
    bodyRef.current = physics.addBody({ shape: 'rectangle', x: 200, y: 40, width: 40, height: 40, restitution: 0.5 });
    return () => physics.removeBody(bodyRef.current);
  }, [physics]);

  useTick(() => {
    const state = physics.getBodyState(bodyRef.current);
    spriteRef.current?.position.set(state.x, state.y);
  });

  return <pixiGraphics ref={spriteRef} draw={drawBox} />;
};

<Pixi physics="matter" physicsOptions={{ gravity: { x: 0, y: 980 } }}>
  <Scene />
</Pixi>;
```

| 适配器成员                                       | 说明                                                                                                                                                                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| engine                                           | 当前引擎名称：`'matter'` 或 `'rapier'`                                                                                                                                                                                                                 |
| module                                           | 懒加载得到的原始模块（`matter-js` 模块对象或 `@dimforge/rapier2d-compat` 的 RAPIER 对象）                                                                                                                                                              |
| world                                            | 原始物理世界：Matter 为 `Engine` 实例，Rapier 为 `World` 实例                                                                                                                                                                                          |
| gravity / fixedStep / maxSubSteps                | 创建时生效的物理世界配置                                                                                                                                                                                                                               |
| addBody(descriptor)                              | 创建刚体并加入世界，返回刚体句柄；`descriptor` 支持 `{ shape: 'rectangle' \| 'circle', x, y, width, height, radius, angle, isStatic, isKinematic, isSensor, collisionCategory, collisionMask, restitution, friction, density, label }`，`angle` 为弧度 |
| removeBody(body)                                 | 从世界中移除刚体；移除前会缓存其最近位姿并标记失效，世界销毁后调用安全跳过                                                                                                                                                                             |
| getBodyState(body)                               | 读取刚体位姿，返回 `{ x, y, angle }`（`angle` 为弧度）；刚体移除后或世界销毁后返回最近一次缓存位姿，避免旧场景 tick 访问已失效的刚体（Rapier 会触发 WASM panic）                                                                                       |
| setBodyState(body, state)                        | 传送刚体到指定位姿 `{ x, y, angle }`，并唤醒刚体；运动学刚体同样生效                                                                                                                                                                                   |
| getVelocity(body) / setVelocity(body, velocity)  | 读取或设置线速度，单位像素/秒；Matter 内部速度按每帧位移换算                                                                                                                                                                                           |
| applyForce(body, force)                          | 对刚体施加持续力（像素/秒² 量级），下一物理步生效                                                                                                                                                                                                      |
| applyImpulse(body, impulse)                      | 对刚体施加瞬时冲量，按质量换算为速度增量                                                                                                                                                                                                               |
| wakeUp(body)                                     | 唤醒休眠中的刚体                                                                                                                                                                                                                                       |
| setGravity(gravity)                              | 运行时修改重力 `{ x, y }`（像素/秒²）                                                                                                                                                                                                                  |
| getBodies()                                      | 获取当前世界所有有效刚体数组                                                                                                                                                                                                                           |
| getBodyMeta(body)                                | 获取创建时记录的刚体元信息（形状、尺寸、碰撞过滤、传感器、静态/运动学标记等）                                                                                                                                                                          |
| getDebugShapes()                                 | 获取所有刚体的调试绘制几何（`{ shape, x, y, angle, width, height, radius, isStatic, isKinematic, isSensor, label }`），配合 `debug.showColliders` 使用                                                                                                 |
| raycast(origin, direction, maxDistance, options) | 射线检测，返回最近命中 `{ body, distance, point, normal }` 或 `null`；`options` 支持 `{ includeSensors, filter }`                                                                                                                                      |
| queryPoint(point, options)                       | 点查询，返回包含该点的刚体数组（`options.includeSensors` 可包含传感器）                                                                                                                                                                                |
| queryArea(area, options)                         | 区域查询，`area` 支持 `{ x, y, width, height }` 或 `{ x, y, radius }`，返回相交刚体数组                                                                                                                                                                |
| createJoint(type, bodyA, bodyB, options)         | 创建关节约束，`type` 为 `'revolute'`（旋转关节）或 `'distance'` / `'spring'`（距离/弹簧约束），返回关节句柄                                                                                                                                            |
| removeJoint(joint)                               | 移除关节约束                                                                                                                                                                                                                                           |
| on(event, handler) / off(event, handler)         | 监听物理事件：`'collisionStart'`、`'collisionEnd'`、`'collisionActive'`，载荷为 `{ bodyA, bodyB, sensorA, sensorB }`；返回取消函数                                                                                                                     |
| step(deltaSeconds)                               | 按固定步长推进模拟：内部用累积器把帧间隔拆分为 `fixedStep` 的整数倍，最多补 `maxSubSteps` 步；返回本次实际步数                                                                                                                                         |
| destroy()                                        | 销毁物理世界（切换引擎或组件卸载时自动调用，重复调用安全）                                                                                                                                                                                             |

- 两种引擎统一使用 **PixiJS 像素坐标系**（y 向下）：`gravity` 以像素/秒² 表示，默认 `{ x: 0, y: 980 }`；Matter 侧会自动换算为其内部重力比例，Rapier 侧直接作为世界重力使用
- 声明 `physics` 后，组件在 `Application` 的 ticker 上每帧自动调用 `physics.step(ticker.deltaMS / 1000)`；将 `physicsOptions.autoStep` 设为 `false` 可关闭自动步进，由业务自行控制
- `physics` 变化（如从 `'matter'` 切到 `'rapier'`）时，组件会销毁旧物理世界、重新懒加载新引擎，并在加载期间显示加载层，完成后重新挂载 `children`
- 物理引擎加载失败时复用统一的错误态与「重试」按钮；`renderLoading` 参数新增 `physicsLoading`，`onPhysicsReady` / `onPhysicsError` 可监听加载结果
- `matter-js` 与 `@dimforge/rapier2d-compat` 的懒加载均在模块级缓存，失败后允许重试；Rapier 的 `loadRapier` 会等待 `RAPIER.init()` 完成 WASM 初始化

#### 功能扩展（features，按需懒加载）

小游戏常用的输入、音频、场景状态、摄像机、粒子、碰撞辅助、帧动画、性能、调试、屏幕与 HUD 能力拆分为 11 个独立扩展。调用方通过 `features` 声明所需扩展，组件用动态 `import` 分别打包与加载，未声明的扩展不会进入首屏加载；全部就绪后创建实例并通过 React Context 与 ref 暴露：

```jsx
const { default: Pixi, useInput, useCamera, useUi } = _Pixi;

const Scene = () => {
  const input = useInput(); // 键盘 / 指针 / 摇杆 / 按钮
  const camera = useCamera(); // 跟随、缩放、边界、震动
  const ui = useUi(); // DOM HUD / 按钮 / 进度条 / 文本
  useTick(() => {
    if (input?.isDown('ArrowRight')) {
      /* 移动角色 */
    }
  });
  return <pixiContainer />;
};

<Pixi features={['input', 'camera', { name: 'ui', options: {} }]} featureOptions={{ camera: { zoom: 1.2 } }} onFeatureReady={(name, api) => {}}>
  <Scene />
</Pixi>;
```

- `features` 支持 `'input'`、`['input', 'scene']`、`[{ name: 'camera', options: { zoom: 2 } }]`；`featureOptions` 按名称补充或覆盖选项（内联 `options` 优先）
- 扩展加载期间 `renderLoading` 会收到 `featuresLoading: true` 与 `loadingFeatures`（尚未就绪的扩展名数组），默认加载文案显示「扩展（a、b）」
- 扩展加载或创建失败时进入统一错误态（可重试），并回调 `onFeatureError(error)`；每个扩展创建成功时回调 `onFeatureReady(name, api)`
- 切换 `features` 声明或组件卸载时自动销毁旧扩展实例（逆序调用 `destroy()`）并重新创建
- 扩展实例可通过 `useFeature(name)` / `useInput()` 等 Hook 在 `children` 中读取，也可通过 ref 的 `getFeature(name)`、`getFeatures()`、`hasFeature(name)` 读取；`audio` 扩展会自动触发 `@pixi/sound` 懒加载
- 扩展运行时对象为 `{ app, container, canvas, getPhysics, getSound, getAssets, getFeatures }`，各扩展模块导出 `name` 与 `create(runtime, options)`，返回对象均含 `destroy()`

##### input：输入管理

键盘：`isDown(code)`、`wasPressed(code)`（读取并消耗）、`getKeys()`、`clearPressed()`，事件 `keydown` / `keyup`；默认阻止方向键与空格滚动，失焦或页面隐藏时清空按键。

指针与手势：`getPointer(id?)`、`getPointers()`、`isPointerDown(id?)`，支持多点；事件 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`tap`、`longpress`、`dragstart`、`dragmove`、`dragend`、`pinch`；`on(event, handler)` 返回取消函数。指针坐标已按画布尺寸换算为 `{ x, y }`。

DOM 控件：`createVirtualJoystick({ size, knobSize, deadzone, position, background, knobColor, opacity, onChange, onEnd })` 返回 `{ element, knob, vector, getVector(), reset(), destroy() }`（`vector` 为 `{ x, y, active, angle, magnitude }`）；`createButton({ label, size, position, style, onClick, onDown, onUp, onChange })` 返回 `{ element, isPressed(), setPressed(), setLabel(), destroy() }`；`getJoysticks()`、`getButtons()`。

##### audio：音频管理

基于 `@pixi/sound`：`play(alias, { group, volume, ... })`、`playSfx(alias, opts)`（`single: false`，支持叠播）、`stop(alias)`、`stopAll()`、`pause(alias)`、`resume(alias)`、`pauseAll()`、`resumeAll()`、`bgm(alias, opts)`（同曲不重播、切曲自动停旧曲，默认循环）、`stopBgm()`、`getBgm()`、`setMasterVolume(value)` / `getMasterVolume()`、`setMuted(value)` / `isMuted()` / `toggleMute()`、`setGroupVolume(group, value)` / `getGroupVolume(group)`、`unlock()` / `isUnlocked()`（首次用户手势自动解锁 WebAudio）。

##### scene：场景状态

`pause()`、`resume()`、`toggle()`、`isPaused()`、`setTimeScale(value)`（同步 `app.ticker.speed` 与已注册动画速度）、`restart()`、`on('pause' | 'resume' | 'change' | 'restart', handler)`；`registerAnimation(controller, baseSpeed)` 用于把 animejs 动画控制器纳入暂停与时间缩放联动（`<Animate>` / `useAnimate` 已自动注册）；页面隐藏时默认自动暂停（`autoPauseOnBlur: false` 可关闭）。

##### camera：摄像机

`setWorld(container)`（默认 `app.stage`）、`setPosition(x, y)`、`moveBy(dx, dy)`、`getPosition()`、`setZoom(value)`、`zoomTo(value, lerp)`、`getZoom()`、`follow(source | () => source, { offset, lerp })`、`stopFollow()`、`setBounds({ x, y, width, height })`、`getBounds()`、`shake(intensity, duration)`、`worldToScreen(x, y)`、`screenToWorld(x, y)`、`update()`。摄像机以视口中心对齐世界坐标并自动限制在边界内。

##### particles：粒子与对象池

`createEmitter(config)`：支持 `x, y, tint, maxParticles, rate, lifetime, speed, angle, gravity, scale: { start, end }, alpha: { start, end }, rotationSpeed, blendMode, autoStart, texture, parent`；返回 `{ container, x, y, activeCount, poolSize, isEmitting, setPosition, setConfig, emit(overrides), burst(count, overrides), start, stop, clear, update(deltaSeconds), destroy }`，内部复用精灵对象池。

`createPool({ create, reset, dispose, initial, max })` 返回通用对象池 `{ acquire(...args), release(item), available, created, clear(), destroy() }`。

##### collision：非物理碰撞辅助

纯函数：`normalizeBounds`、`rectRect`、`pointInRect`、`pointInCircle`、`circleCircle`、`circleRect`、`rayAabb(origin, direction, rect, maxDistance)`（返回 `{ distance, point, normal } | null`）、`createPixelMask(texture, { alphaThreshold })`、`pixelHitTest(spriteA, spriteB, { step, alphaThreshold })`（纹理不可读时退化为包围盒检测）。

空间分区：`createSpatialHash({ cellSize })` 返回 `{ insert, update, remove, query, queryRect, queryPoint, clear, size }`；`createQuadtree({ x, y, width, height, maxObjects, maxDepth })` 返回 `{ insert, query, queryRect, clear }`。

##### frameAnimation：帧动画

`create(target, config)`：`frames`（Texture 数组或帧名字符串数组）或 `sheet` + `animation`（spritesheet 的动画名），支持 `fps, loop, pingpong, speed, startFrame, autoplay, onFrame, onLoop, onComplete`；返回控制器 `{ currentFrame, totalFrames, isPlaying, isFinished, fps, speed, frames, play(), pause(), resume(), stop(), gotoAndStop(index), gotoAndPlay(index), setSpeed(value), setFps(value), setLoop(value), destroy() }`。

##### performance：性能与资源

`setMaxDpr(value)` / `getMaxDpr()` / `getResolution()` / `applyResolution()`（`maxDpr` 也会在 `Application` 初始化前限制 `resolution`，并监听窗口 resize）；`createMonitor({ sampleWindow, overlay })` 返回 `{ fps, frameTime, minFrameTime, maxFrameTime, frames, element, reset(), destroy() }`；`createCuller({ container, margin, getViewport, getBounds, autoUpdate })` 按视口裁剪 `container.children` 可见性（`child.cullable === false` 可跳过），返回 `{ update, setContainer, setEnabled, destroy }`；`unload(aliases)` / `unloadAll()` 卸载 `Assets` 资源并返回每个资源的成功布尔数组。

##### debug：调试工具

`showColliders(physics, { color, sensorColor, staticColor, lineWidth, fillAlpha, parent, autoUpdate })` 绘制物理碰撞体并逐帧刷新，返回 `{ graphics, refresh, destroy }`；`showGrid({ x, y, width, height, size, color, alpha, lineWidth, parent })` 绘制调试网格；`showStats({ sampleWindow, top, right })` 在容器内显示 FPS 面板，返回 `{ element, fps, frameTime, destroy }`。

##### screen：屏幕与设备

设置容器 `touchAction: 'none'`、禁止选择与长按菜单，阻止 `contextmenu` 与手势缩放事件；`orientation`（`'landscape' | 'portrait'`）不匹配时在容器内显示提示覆盖层（`orientationMessage` 可自定义文案，`setOrientationMode(mode)` 运行时切换）；`isFullscreen()`、`enterFullscreen(element?)`、`exitFullscreen()`、`toggleFullscreen(element?)`（默认对组件容器全屏，进入后自动将容器与渲染器铺满屏幕并在退出时恢复原尺寸，`resizeOnFullscreen: false` 可关闭）；`loadFonts([{ family, url, descriptors }] | string[])` 使用 `FontFace` 预加载 WebFont；`getOrientation()`、`onOrientationChange(handler)`。

##### ui：HUD 与按钮

懒加载的 DOM 叠加层：`createLayer({ position, inset, pointerEvents, display, flexDirection, alignItems, justifyContent, gap, padding, zIndex, style })` 返回 `{ element, add(child), remove(child), destroy() }`；`createButton({ label, position, style, background, color, padding, borderRadius, fontSize, zIndex, disabled, layer, onClick })` 返回 `{ element, setLabel(text), setDisabled(value), destroy() }`；`createProgressBar({ width, height, max, value, color, background, borderRadius, position, transition, zIndex, layer })` 返回 `{ element, setValue(value), setMax(max), getValue(), getMax(), destroy() }`；`createText({ text, color, fontSize, fontWeight, position, zIndex, textShadow, style, layer })` 返回 `{ element, setText(text), destroy() }`。子元素传入 `layer` 且 `position: 'static'` 时按层内流式布局排列，否则按绝对定位摆放。

#### 注意事项

- 默认按 `window.devicePixelRatio || 1` 设置 `resolution` 并开启 `autoDensity`：Retina 下画布像素缓冲为 2 倍，CSS 尺寸仍与容器一致；如需关闭可传 `options={{ resolution: 1, autoDensity: false }}`
- `useTick` 的回调参数直接是 PixiJS v8 的 `Ticker`，通过 `ticker.deltaTime` 编写逐帧逻辑；补间动画推荐使用 `<Animate>` / `animate`（animejs v5 自带 rAF 引擎）
- `<pixiGraphics>` 通过 `draw` 回调绘制图形，每次更新时先调用 `graphics.clear()` 再绘制
- 若传入 `options.resizeTo`，或同时指定 `options.width` / `options.height`（含数值型 `width` / `height`），则不再自动绑定容器尺寸
- `assets`、`sound`、`physics` 与 `features` 均为可选声明：未声明时不会加载对应依赖；声明后组件自动完成加载，并在全部就绪后渲染 `children`；`assets` 声明变化时会重置旧资源并重新加载，加载失败时显示错误信息与重试按钮，`sound` 加载失败不再阻塞 `assets` 加载
- 加载期间组件在容器内上下左右居中显示进度条与百分比（`progress` 取值 0 到 1、`percent` 取值 0 到 100），仅加载音效、物理引擎或功能扩展时显示对应文案（如「正在加载扩展（scene、ui）…」）；可通过 `renderLoading={({ percent, error, retry, featuresLoading, loadingFeatures }) => ...}` 自定义加载与错误态内容，返回 `null` / `false` / `0` / 空字符串隐藏遮罩；未声明 `assets` / `sound` / `physics` / `features` 时不显示
- `@pixi/react@9` 的 peer 依赖要求 React >= 19，作为远程组件被宿主加载时需宿主提供 React 19
- `options.background` / `backgroundColor` / `backgroundAlpha` 变化时会自动同步到 `app.renderer.background`，可用于配合 antd 等外部控件实时切换背景色；`backgroundAlpha` 是否支持透明画布仍由初始化时的值决定，其余初始化选项（如 `antialias`、`resolution`、`preference`）仅在初始化时生效
- `Assets.load` 自带缓存，重复别名直接复用已加载资源；`@pixi/sound` 与物理引擎的懒加载均在模块级缓存，失败后允许重试
- 组件卸载时由 `@pixi/react` 负责销毁 `Application` 与渲染器，组件自身负责销毁物理世界
