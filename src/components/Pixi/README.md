# Pixi

### 概述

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


### 示例

#### 示例样式

```scss
.pixi-demo {
  height: 280px;
}
```

#### 示例代码

- 基础用法
- 用声明式 pixiContainer / pixiGraphics / pixiText 绘制图形，画布随容器自适应。
- _Pixi(@components/Pixi)

```jsx
const { default: Pixi } = _Pixi;

const drawRect = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xff6b6b });
  graphics.roundRect(0, 0, 120, 80, 12);
  graphics.fill();
};

const drawCircle = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xffd93d });
  graphics.circle(0, 0, 40);
  graphics.fill();
};

const BaseExample = () => {
  // <pixi*> 标签由 @pixi/react 的 extend 注册，首字母小写、无需 import
  return (
    <Pixi options={{ background: '#1099bb' }} height={280}>
      <pixiContainer x={80} y={80}>
        <pixiGraphics draw={drawRect} />
        <pixiText text="PixiJS" x={12} y={28} style={{ fill: 0xffffff, fontSize: 20, fontWeight: 'bold' }} />
      </pixiContainer>
      <pixiContainer x={280} y={120}>
        <pixiGraphics draw={drawCircle} />
      </pixiContainer>
    </Pixi>
  );
};

render(<BaseExample />);

```

- 资源加载进度条动画
- 通过 assets 声明 8 个分阶段返回的资源，加载期间在画布中央显示默认进度条与百分比，全部就绪后自动隐藏并渲染图片网格；切换 assets 时组件会重置旧资源并重新加载，点击「重新加载」可反复查看进度动画。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, Assets, ExtensionType, ImageSource, Texture, extensions, useAssets } = _Pixi;
const { Button, Flex, Space, Typography } = antd;
const { useEffect, useMemo, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 320;
const COLUMNS = 4;
const TILE_WIDTH = 140;
const TILE_HEIGHT = 110;
const GAP = 16;
const PHOTO_COUNT = 8;
const PHOTO_COLORS = [
  ['#38bdf8', '#6366f1'],
  ['#fb7185', '#f97316'],
  ['#34d399', '#0ea5e9'],
  ['#fbbf24', '#f43f5e'],
  ['#a78bfa', '#ec4899'],
  ['#22d3ee', '#2563eb'],
  ['#f472b6', '#8b5cf6'],
  ['#4ade80', '#14b8a6']
];

const createPhotoSvg = index => {
  const [from, to] = PHOTO_COLORS[index % PHOTO_COLORS.length];
  return &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220" width="280" height="220">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="280" height="220" fill="url(#g)"/>
  <circle cx="212" cy="58" r="34" fill="rgba(255,255,255,0.35)"/>
  <circle cx="170" cy="96" r="18" fill="rgba(255,255,255,0.22)"/>
  <text x="24" y="196" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="700" fill="rgba(255,255,255,0.92)">${index + 1}</text>
</svg>&#96;;
};

const loadImage = src =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

// 自定义 LoadParser：slow:// 资源按 delay 延迟返回一张生成的图片，用来模拟慢速网络，
// 方便观察默认加载进度条动画；实际项目中这里换成真实图片 URL 即可，无需此段
const SLOW_PARSER_NAME = 'pixi-demo-slow';
const slowParser = {
  name: SLOW_PARSER_NAME,
  extension: { type: ExtensionType.LoadParser, priority: 1, name: SLOW_PARSER_NAME },
  test(url) {
    return typeof url === 'string' && url.startsWith('slow://');
  },
  async load(url) {
    const params = new URL(url).searchParams;
    const index = Number(params.get('i')) || 0;
    const delay = Number(params.get('delay')) || 400;
    await new Promise(resolve => setTimeout(resolve, delay));
    const image = await loadImage(&#96;data:image/svg+xml;charset=utf-8,${encodeURIComponent(createPhotoSvg(index))}&#96;);
    return new Texture({ source: new ImageSource({ resource: image }) });
  },
  unload(texture) {
    texture.destroy(true);
  }
};

if (!Assets.loader.parsers.some(parser => parser.name === SLOW_PARSER_NAME)) {
  extensions.add(slowParser);
}

const PhotoGrid = ({ reloadKey }) => {
  const assets = useAssets();
  // 重新加载或卸载时销毁上一批纹理，避免反复加载累积 GPU 资源
  useEffect(() => {
    const textures = assets ? Object.values(assets) : [];
    return () => {
      textures.forEach(texture => texture?.destroy?.(true));
    };
  }, [assets]);
  return (
    <pixiContainer>
      {Array.from({ length: PHOTO_COUNT }, (_, index) => {
        const column = index % COLUMNS;
        const row = Math.floor(index / COLUMNS);
        return (
          <pixiSprite
            key={index}
            texture={assets[&#96;photo-${reloadKey}-${index}&#96;]}
            x={16 + column * (TILE_WIDTH + GAP)}
            y={42 + row * (TILE_HEIGHT + GAP)}
            width={TILE_WIDTH}
            height={TILE_HEIGHT}
          />
        );
      })}
    </pixiContainer>
  );
};

const LoadingExample = () => {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('loading');

  // 每次重新加载都换一批 alias 与 URL，绕开 Assets 缓存，让进度条重新走一遍
  const assets = useMemo(
    () =>
      Array.from({ length: PHOTO_COUNT }, (_, index) => ({
        alias: &#96;photo-${reloadKey}-${index}&#96;,
        src: &#96;slow://photo?i=${index}&delay=${350 + index * 350}&v=${reloadKey}&#96;
      })),
    [reloadKey]
  );

  const statusText =
    status === 'loading'
      ? '模拟慢速资源加载中：画布中央显示默认进度条与百分比…'
      : status === 'error'
        ? '资源加载失败'
        : '8 张图片加载完成，加载层自动隐藏；点击「重新加载」可再次查看进度动画';

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Button
          type="primary"
          onClick={() => {
            setStatus('loading');
            setReloadKey(value => value + 1);
          }}
        >
          重新加载
        </Button>
        <Text type="secondary">{statusText}</Text>
      </Space>
      <Pixi
        assets={assets}
        options={{ background: '#0f172a', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onAssetsLoaded={() => setStatus('loaded')}
        onAssetsError={() => setStatus('error')}
      >
        <PhotoGrid reloadKey={reloadKey} />
      </Pixi>
    </Flex>
  );
};

render(<LoadingExample />);

```

- 精灵收集场景（assets 自动加载 + 音效懒加载）
- 通过 assets 声明自动加载 SVG 贴图，通过 sound 声明按需懒加载 @pixi/sound；支持拖动、方向键与按钮操作，音效按 sfx 声道控制音量与静音。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, useAssets, useSound, useTick } = _Pixi;
const { Button, Flex, Slider, Space, Switch, Typography } = antd;
const { useCallback, useEffect, useMemo, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 320;
const HERO_RADIUS = 34;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// 用 SVG data URL 声明 assets，组件会按声明自动完成 Assets.load
const HERO_SVG = &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <circle cx="48" cy="48" r="40" fill="#ffd166"/>
  <circle cx="35" cy="40" r="5" fill="#0f172a"/>
  <circle cx="61" cy="40" r="5" fill="#0f172a"/>
  <path d="M34 54 A14 14 0 0 0 62 54" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
</svg>&#96;;
const STAR_SVG = &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M32 4 L40 24 L60 26 L45 40 L49 60 L32 49 L15 60 L19 40 L4 26 L24 24 Z" fill="#4cc9f0"/>
</svg>&#96;;
const asDataUrl = svg => &#96;data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}&#96;;

// 合成 AudioBuffer 作为音效源，配合 @pixi/sound 的声道音量/静音管理，无需外部音频文件
const createToneBuffer = (audioContext, frequency) => {
  const sampleRate = audioContext.sampleRate;
  const length = Math.floor(sampleRate * 0.18);
  const buffer = audioContext.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const decay = Math.pow(1 - i / length, 2);
    data[i] = Math.sin((2 * Math.PI * frequency * i) / sampleRate) * 0.3 * decay;
  }
  return buffer;
};

const randomPosition = () => ({
  x: 50 + Math.random() * (STAGE_WIDTH - 100),
  y: 50 + Math.random() * (STAGE_HEIGHT - 100)
});

const SceneContent = ({ movementRef, soundEnabled, volume, onCollect }) => {
  const assets = useAssets();
  const soundModule = useSound();
  const sound = soundModule?.sound;
  const heroRef = useRef(null);
  const draggingRef = useRef(false);
  const [stars, setStars] = useState(() => [
    { id: 1, ...randomPosition() },
    { id: 2, ...randomPosition() },
    { id: 3, ...randomPosition() }
  ]);
  const starsRef = useRef(stars);
  starsRef.current = stars;
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const onCollectRef = useRef(onCollect);
  onCollectRef.current = onCollect;

  useEffect(() => {
    if (!sound || sound.exists('tap')) {
      return;
    }
    const audioContext = sound.context.audioContext;
    sound.add('tap', { source: createToneBuffer(audioContext, 520), channel: 'sfx' });
    sound.add('pick', { source: createToneBuffer(audioContext, 880), channel: 'sfx' });
  }, [sound]);

  useEffect(() => {
    const sfx = sound?.channel('sfx');
    if (!sfx) {
      return;
    }
    sfx.muted = !soundEnabled;
    sfx.volume = volume;
  }, [sound, soundEnabled, volume]);

  const playEffect = alias => {
    if (soundEnabledRef.current) {
      soundRef.current?.play(alias);
    }
  };

  const tickRef = useRef(null);
  tickRef.current = ticker => {
    const movement = movementRef.current;
    const step = 0.18 * (ticker.deltaTime || 1);
    movement.x += (movement.targetX - movement.x) * step;
    movement.y += (movement.targetY - movement.y) * step;
    heroRef.current?.position.set(movement.x, movement.y);

    const hitIds = starsRef.current.filter(star => Math.hypot(star.x - movement.x, star.y - movement.y) < HERO_RADIUS + 14).map(star => star.id);
    if (hitIds.length) {
      playEffect('pick');
      onCollectRef.current(hitIds.length);
      setStars(prev => prev.map(star => (hitIds.includes(star.id) ? { id: star.id, ...randomPosition() } : star)));
    }
  };
  // 稳定的 tick 回调，避免每次渲染都重新注册 ticker
  const onTick = useCallback(ticker => {
    tickRef.current?.(ticker);
  }, []);
  useTick(onTick);

  return (
    <pixiContainer>
      {stars.map(star => (
        <pixiSprite key={star.id} texture={assets.star} x={star.x} y={star.y} anchor-x={0.5} anchor-y={0.5} />
      ))}
      <pixiSprite
        ref={heroRef}
        texture={assets.hero}
        x={movementRef.current.x}
        y={movementRef.current.y}
        anchor-x={0.5}
        anchor-y={0.5}
        eventMode="static"
        cursor="grab"
        onPointerDown={() => {
          draggingRef.current = true;
          playEffect('tap');
        }}
        onGlobalPointerMove={event => {
          if (!draggingRef.current) {
            return;
          }
          movementRef.current.targetX = clamp(event.global.x, HERO_RADIUS, STAGE_WIDTH - HERO_RADIUS);
          movementRef.current.targetY = clamp(event.global.y, HERO_RADIUS, STAGE_HEIGHT - HERO_RADIUS);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerUpOutside={() => {
          draggingRef.current = false;
        }}
        onPointerTap={() => {
          playEffect('tap');
        }}
      />
    </pixiContainer>
  );
};

const SceneExample = () => {
  const movementRef = useRef({ x: 160, y: 160, targetX: 160, targetY: 160 });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [score, setScore] = useState(0);
  const [soundReady, setSoundReady] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);

  const assets = useMemo(
    () => [
      { alias: 'hero', src: asDataUrl(HERO_SVG) },
      { alias: 'star', src: asDataUrl(STAR_SVG) }
    ],
    []
  );

  const moveBy = (dx, dy) => {
    const movement = movementRef.current;
    movement.targetX = clamp(movement.targetX + dx, HERO_RADIUS, STAGE_WIDTH - HERO_RADIUS);
    movement.targetY = clamp(movement.targetY + dy, HERO_RADIUS, STAGE_HEIGHT - HERO_RADIUS);
  };

  const handleKeyDown = event => {
    const keyMap = {
      ArrowUp: [0, -40],
      ArrowDown: [0, 40],
      ArrowLeft: [-40, 0],
      ArrowRight: [40, 0]
    };
    const delta = keyMap[event.key];
    if (delta) {
      event.preventDefault();
      moveBy(delta[0], delta[1]);
    }
  };

  return (
    <div tabIndex={0} onKeyDown={handleKeyDown} style={{ outline: 'none' }}>
      <Flex vertical gap={12}>
        <Space wrap>
          <Text>收集星星：</Text>
          <Text strong style={{ color: '#1677ff' }}>
            {score}
          </Text>
          <Text type="secondary">拖动小精灵、按方向键或点下方按钮移动，碰到星星有音效</Text>
          <Switch checked={soundEnabled} onChange={setSoundEnabled} checkedChildren="音效开" unCheckedChildren="静音" />
          <Text type="secondary">音量</Text>
          <Slider style={{ width: 120 }} min={0} max={1} step={0.1} value={volume} onChange={setVolume} />
        </Space>
        <Space wrap>
          <Text type="secondary">{&#96;资源：${assetsReady ? '已加载' : '加载中'} · 音效包：${soundReady ? '已懒加载' : '加载中'}&#96;}</Text>
        </Space>
        <Space wrap>
          <Button onClick={() => moveBy(0, -40)}>上</Button>
          <Button onClick={() => moveBy(0, 40)}>下</Button>
          <Button onClick={() => moveBy(-40, 0)}>左</Button>
          <Button onClick={() => moveBy(40, 0)}>右</Button>
          <Button
            onClick={() => {
              movementRef.current.targetX = 160;
              movementRef.current.targetY = 160;
              setScore(0);
            }}
          >
            重置
          </Button>
        </Space>
        <Pixi
          sound
          assets={assets}
          options={{ background: '#0f172a', antialias: true }}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          onSoundReady={() => setSoundReady(true)}
          onAssetsLoaded={() => setAssetsReady(true)}
        >
          <SceneContent movementRef={movementRef} soundEnabled={soundEnabled} volume={volume} onCollect={count => setScore(v => v + count)} />
        </Pixi>
      </Flex>
    </div>
  );
};

render(<SceneExample />);

```

- animejs 动画 API 与 ref 调用
- 基于 animejs v5 用 Animate 声明循环旋转与往返缩放，通过 ref 控制播放/暂停，并配合 antd 控件（Segmented 预设色与 ColorPicker 取色）实时调整画布背景色、速度与画布尺寸。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, Animate } = _Pixi;
const { Button, ColorPicker, Flex, Segmented, Space } = antd;
const { useRef, useState } = React;

const drawStar = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xffd166 });
  graphics.moveTo(0, -50);
  graphics.lineTo(14, -14);
  graphics.lineTo(50, 0);
  graphics.lineTo(14, 14);
  graphics.lineTo(0, 50);
  graphics.lineTo(-14, 14);
  graphics.lineTo(-50, 0);
  graphics.lineTo(-14, -14);
  graphics.closePath();
  graphics.fill();
};

const drawCircle = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0x4cc9f0 });
  graphics.circle(0, 0, 36);
  graphics.fill();
};

const InteractiveExample = () => {
  const pixiRef = useRef(null);
  const animateRef = useRef(null);
  const [background, setBackground] = useState('#1e293b');
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(true);

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={background}
          onChange={setBackground}
          options={[
            { label: '深色', value: '#1e293b' },
            { label: '蓝色', value: '#1099bb' },
            { label: '暖色', value: '#f97316' }
          ]}
        />
        <ColorPicker value={background} onChange={color => setBackground(color.toHexString())} showText />
        <Segmented
          value={speed}
          onChange={setSpeed}
          options={[
            { label: '正常', value: 1 },
            { label: '加速', value: 3 }
          ]}
        />
        <Button
          onClick={() => {
            if (playing) {
              animateRef.current?.pause();
            } else {
              animateRef.current?.play();
            }
            setPlaying(prev => !prev);
          }}
        >
          {playing ? '暂停旋转' : '继续旋转'}
        </Button>
        <Button onClick={() => animateRef.current?.restart()}>重新旋转</Button>
        <Button
          onClick={() => {
            const app = pixiRef.current?.getApplication();
            if (app) {
              app.renderer.resize(360, 280);
            }
          }}
        >
          固定 360 × 280
        </Button>
      </Space>
      <Pixi ref={pixiRef} options={{ background, antialias: true }} className="pixi-demo">
        {/* 动画参数透传 animejs：对象值属性为补间配置，其余属性直接透传给 pixiContainer */}
        <Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={3000} ease="linear" loop speed={speed}>
          <pixiGraphics draw={drawStar} />
        </Animate>
        <Animate x={360} y={140} scale={{ to: 1.4 }} duration={900} ease="inOutQuad" loop alternate>
          <pixiGraphics draw={drawCircle} />
        </Animate>
      </Pixi>
    </Flex>
  );
};

render(<InteractiveExample />);

```

- 物理引擎（matter / rapier 双引擎按需懒加载）
- 通过 physics="matter" | "rapier" 声明按需懒加载对应物理引擎，统一物理世界适配器自动按固定步长步进；Segmented 切换引擎会销毁旧世界并重新懒加载，点击画布空白处可投放箱子或小球。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, usePhysics, useTick } = _Pixi;
const { Button, Flex, Segmented, Space, Typography } = antd;
const { useCallback, useEffect, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 360;
const COLORS = ['#38bdf8', '#fb7185', '#fbbf24', '#34d399', '#a78bfa', '#f472b6'];

// 初始场景：静态地面/左右墙 + 5 个从上方掉落的多边形
const createInitialEntities = () => {
  const statics = [
    {
      id: 'ground',
      shape: 'rectangle',
      x: STAGE_WIDTH / 2,
      y: STAGE_HEIGHT - 12,
      width: STAGE_WIDTH,
      height: 24,
      isStatic: true,
      color: '#334155'
    },
    { id: 'wall-left', shape: 'rectangle', x: 8, y: STAGE_HEIGHT / 2, width: 16, height: STAGE_HEIGHT, isStatic: true, color: '#334155' },
    {
      id: 'wall-right',
      shape: 'rectangle',
      x: STAGE_WIDTH - 8,
      y: STAGE_HEIGHT / 2,
      width: 16,
      height: STAGE_HEIGHT,
      isStatic: true,
      color: '#334155'
    }
  ];
  const dynamic = [0, 1, 2, 3, 4].map(index => {
    const size = 18 + (index % 3) * 6;
    return {
      id: &#96;init-${index}&#96;,
      shape: index % 2 === 0 ? 'rectangle' : 'circle',
      x: 150 + index * 85,
      y: 60 + (index % 2) * 55,
      width: size * 2,
      height: size * 2,
      radius: size,
      angle: (index - 2) * 0.18,
      color: COLORS[index % COLORS.length]
    };
  });
  return [...statics, ...dynamic];
};

const PhysicsScene = ({ onCountChange }) => {
  const physics = usePhysics();
  const [entities, setEntities] = useState(createInitialEntities);
  const entitiesRef = useRef(entities);
  entitiesRef.current = entities;
  const bodiesRef = useRef(new Map());
  const spritesRef = useRef(new Map());
  const nextIdRef = useRef(1);

  // 挂载时把所有实体加入物理世界，卸载时移除（切换引擎或重置场景都会触发）
  useEffect(() => {
    if (!physics) {
      return undefined;
    }
    const bodies = new Map();
    entitiesRef.current.forEach(entity => {
      const body = physics.addBody({
        shape: entity.shape,
        x: entity.x,
        y: entity.y,
        width: entity.width,
        height: entity.height,
        radius: entity.radius,
        angle: entity.angle,
        isStatic: entity.isStatic,
        restitution: 0.55,
        friction: 0.4
      });
      if (body) {
        bodies.set(entity.id, body);
      }
    });
    bodiesRef.current = bodies;
    onCountChange?.(bodies.size);
    return () => {
      bodies.forEach(body => physics.removeBody(body));
      bodiesRef.current = new Map();
    };
  }, [physics, onCountChange]);

  // 每帧把刚体位姿同步到 Pixi 显示对象（组件内部已按固定步长自动推进物理世界）
  const tickRef = useRef(null);
  tickRef.current = () => {
    bodiesRef.current.forEach((body, id) => {
      const sprite = spritesRef.current.get(id);
      if (!sprite) {
        return;
      }
      const state = physics.getBodyState(body);
      sprite.position.set(state.x, state.y);
      sprite.rotation = state.angle;
    });
  };
  const onTick = useCallback(() => {
    tickRef.current?.();
  }, []);
  useTick(onTick);

  const spawnAt = (x, y) => {
    if (!physics) {
      return;
    }
    const sequence = nextIdRef.current + 1;
    const id = &#96;spawn-${sequence}&#96;;
    const shape = sequence % 2 === 0 ? 'circle' : 'rectangle';
    const size = 16 + Math.random() * 14;
    const spawnX = Math.min(Math.max(x, 40), STAGE_WIDTH - 40);
    const spawnY = Math.min(Math.max(y, 40), STAGE_HEIGHT - 60);
    // 新刚体若与现有刚体重叠（包括快速连续点击同一点），Rapier 的软接触解算会长时间保持穿插状态，
    // 因此投放前按刚体当前位姿做一次重叠检测，重叠时直接忽略本次点击
    const clearance = shape === 'circle' ? size : Math.hypot(size, size);
    const entityMap = new Map(entitiesRef.current.map(item => [item.id, item]));
    let blocked = false;
    bodiesRef.current.forEach((body, bodyId) => {
      if (blocked) {
        return;
      }
      const entity = entityMap.get(bodyId);
      if (!entity) {
        return;
      }
      const state = physics.getBodyState(body);
      const dx = spawnX - state.x;
      const dy = spawnY - state.y;
      const cos = Math.cos(-state.angle);
      const sin = Math.sin(-state.angle);
      const localX = dx * cos - dy * sin;
      const localY = dx * sin + dy * cos;
      const margin = 4;
      if (entity.shape === 'circle') {
        blocked = Math.hypot(localX, localY) < entity.radius + clearance + margin;
      } else {
        blocked = Math.abs(localX) < entity.width / 2 + clearance + margin && Math.abs(localY) < entity.height / 2 + clearance + margin;
      }
    });
    if (blocked) {
      return;
    }
    nextIdRef.current = sequence;
    const entity = {
      id,
      shape,
      x: spawnX,
      y: spawnY,
      width: size * 2,
      height: size * 2,
      radius: size,
      color: COLORS[sequence % COLORS.length]
    };
    const body = physics.addBody({
      shape,
      x: entity.x,
      y: entity.y,
      width: entity.width,
      height: entity.height,
      radius: entity.radius,
      restitution: 0.55,
      friction: 0.4
    });
    if (!body) {
      return;
    }
    bodiesRef.current.set(id, body);
    setEntities(prev => [...prev, entity]);
    onCountChange?.(bodiesRef.current.size);
  };

  return (
    <pixiContainer>
      {/* 背景层：点击空白处按坐标投放新的箱子或小球 */}
      <pixiGraphics
        draw={graphics => {
          graphics.clear();
          graphics.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT).fill('#111c33');
        }}
        eventMode="static"
        onPointerDown={event => spawnAt(event.global.x, event.global.y)}
      />
      {entities.map(entity => (
        <pixiGraphics
          key={entity.id}
          ref={element => {
            if (element) {
              spritesRef.current.set(entity.id, element);
            } else {
              spritesRef.current.delete(entity.id);
            }
          }}
          draw={graphics => {
            graphics.clear();
            if (entity.shape === 'circle') {
              graphics.circle(0, 0, entity.radius).fill(entity.color);
            } else {
              graphics.roundRect(-entity.width / 2, -entity.height / 2, entity.width, entity.height, 4).fill(entity.color);
            }
          }}
          x={entity.x}
          y={entity.y}
          eventMode="static"
          onPointerDown={event => event.stopPropagation()}
        />
      ))}
    </pixiContainer>
  );
};

const PhysicsExample = () => {
  const [engine, setEngine] = useState('matter');
  const [resetKey, setResetKey] = useState(0);
  const [status, setStatus] = useState('loading');
  const [count, setCount] = useState(0);

  const statusText =
    status === 'loading'
      ? &#96;正在按需懒加载 ${engine} 物理引擎…&#96;
      : status === 'error'
        ? '物理引擎加载失败，请点击重试'
        : &#96;当前引擎：${engine} · 刚体数：${count} · 点击画布空白处可投放新物体&#96;;

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={engine}
          onChange={value => {
            setStatus('loading');
            setCount(0);
            setEngine(value);
          }}
          options={[
            { label: 'Matter.js（纯 JS）', value: 'matter' },
            { label: 'Rapier（Rust + WASM）', value: 'rapier' }
          ]}
        />
        <Button onClick={() => setResetKey(value => value + 1)}>重置场景</Button>
        <Text type="secondary">{statusText}</Text>
      </Space>
      <Pixi
        physics={engine}
        physicsOptions={{ gravity: { x: 0, y: 980 }, fixedStep: 1 / 60, maxSubSteps: 4 }}
        options={{ background: '#0f172a', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onPhysicsReady={() => setStatus('ready')}
        onPhysicsError={() => setStatus('error')}
      >
        <PhysicsScene key={&#96;${engine}-${resetKey}&#96;} onCountChange={setCount} />
      </Pixi>
    </Flex>
  );
};

render(<PhysicsExample />);

```

- 小游戏功能扩展（按需懒加载 features）
- 通过 features 声明按需懒加载输入、音频、场景状态、摄像机、粒子、非物理碰撞、帧动画、性能、调试、屏幕与 HUD 扩展；Segmented 可在「完整扩展」与「精简模式」间切换，未声明的扩展模块不会加载，切换时会销毁旧实例并重新创建。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const {
  default: Pixi,
  useSound,
  useTick,
  useInput,
  useAudio,
  useScene,
  useCamera,
  useCollision,
  useParticles,
  useFrameAnimation,
  usePerformance,
  useDebug,
  useScreen,
  useUi,
  Texture
} = _Pixi;
const { Button, Flex, Segmented, Space, Typography } = antd;
const { useCallback, useEffect, useMemo, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 360;
const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 560;
const PLAYER_RADIUS = 16;
const COIN_RADIUS = 12;
const PLAYER_SPEED = 220;
const COIN_COUNT = 5;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// 完整模式声明全部扩展，精简模式只加载输入、场景与 HUD，未声明的扩展模块不会进入主包
const LITE_FEATURES = ['input', 'scene', 'ui'];
const FULL_FEATURES = [
  'input',
  'audio',
  'scene',
  { name: 'camera', options: { zoom: 1.15, bounds: { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT } } },
  'particles',
  'collision',
  'frameAnimation',
  { name: 'performance', options: { maxDpr: 1.5 } },
  'debug',
  'screen',
  'ui'
];

// 合成 AudioBuffer 作为音效源，无需外部音频文件
const createToneBuffer = (audioContext, frequency) => {
  const sampleRate = audioContext.sampleRate;
  const length = Math.floor(sampleRate * 0.12);
  const buffer = audioContext.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const decay = Math.pow(1 - i / length, 2);
    data[i] = Math.sin((2 * Math.PI * frequency * i) / sampleRate) * 0.3 * decay;
  }
  return buffer;
};

// 用离屏 canvas 生成 4 帧金币旋转贴图，演示 frameAnimation 帧动画扩展
const createCoinFrames = () => {
  const scales = [1, 0.7, 0.35, 0.7];
  return scales.map(scaleX => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    context.translate(16, 16);
    context.scale(scaleX, 1);
    context.beginPath();
    context.arc(0, 0, 12, 0, Math.PI * 2);
    context.fillStyle = '#fbbf24';
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = '#f59e0b';
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 6, 0, Math.PI * 2);
    context.strokeStyle = '#fef3c7';
    context.stroke();
    return Texture.from(canvas);
  });
};

const createCoins = () =>
  Array.from({ length: COIN_COUNT }, (_, index) => ({
    id: index + 1,
    x: 120 + Math.random() * (WORLD_WIDTH - 240),
    y: 100 + Math.random() * (WORLD_HEIGHT - 200)
  }));

const CoinSprite = ({ coin, frames }) => {
  const frameAnimation = useFrameAnimation();
  const spriteRef = useRef(null);

  useEffect(() => {
    if (!frameAnimation || !spriteRef.current || frames.length === 0) {
      return undefined;
    }
    const controller = frameAnimation.create(spriteRef.current, { frames, fps: 8, loop: true });
    return () => controller?.destroy();
  }, [frameAnimation, frames]);

  return <pixiSprite ref={spriteRef} texture={frames[0]} x={coin.x} y={coin.y} anchor-x={0.5} anchor-y={0.5} />;
};

const FeatureGameScene = ({ onLoaded }) => {
  const input = useInput();
  const audio = useAudio();
  const scene = useScene();
  const camera = useCamera();
  const particles = useParticles();
  const collision = useCollision();
  const performance = usePerformance();
  const debug = useDebug();
  const screen = useScreen();
  const ui = useUi();
  const soundModule = useSound();

  const frames = useMemo(createCoinFrames, []);
  const player = useRef({ x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 });
  const playerRef = useRef(null);
  const [coins, setCoins] = useState(createCoins);
  const coinsRef = useRef(coins);
  coinsRef.current = coins;
  const scoreRef = useRef(0);
  const timeScaleRef = useRef(1);
  const emitterRef = useRef(null);
  const joystickRef = useRef(null);
  const monitorRef = useRef(null);
  const gridRef = useRef(null);
  const hudRef = useRef({});
  const apiRef = useRef({});
  apiRef.current = { input, audio, scene, camera, particles, collision, performance, debug, screen, ui, soundModule };

  // 注册可选的点击音效，演示 audio 扩展的分组音量与手势解锁
  useEffect(() => {
    const sound = soundModule?.sound;
    if (!sound || typeof sound.exists !== 'function' || sound.exists('coin')) {
      return;
    }
    const audioContext = sound.context?.audioContext;
    if (!audioContext) {
      return;
    }
    sound.add('coin', { source: createToneBuffer(audioContext, 880), channel: 'sfx' });
  }, [soundModule]);

  // 摄像机跟随玩家（精简模式下 camera 为 null）
  useEffect(() => {
    if (!camera) {
      return undefined;
    }
    camera.follow(player.current, { lerp: 0.15 });
    return () => camera.stopFollow();
  }, [camera]);

  // 粒子发射器与虚拟摇杆
  useEffect(() => {
    if (particles) {
      emitterRef.current = particles.createEmitter({
        texture: frames[0],
        rate: 0,
        maxParticles: 120,
        lifetime: { min: 0.25, max: 0.5 },
        speed: { min: 60, max: 180 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 1, end: 0 }
      });
    }
    return () => {
      emitterRef.current?.destroy();
      emitterRef.current = null;
    };
  }, [particles, frames]);

  useEffect(() => {
    if (!input) {
      return undefined;
    }
    joystickRef.current = input.createVirtualJoystick({ position: { right: '16px', bottom: '16px' }, size: 104 });
    return () => {
      joystickRef.current?.destroy();
      joystickRef.current = null;
    };
  }, [input]);

  // FPS 监控与调试网格
  useEffect(() => {
    if (performance) {
      monitorRef.current = performance.createMonitor({ sampleWindow: 500 });
    }
    return () => {
      monitorRef.current?.destroy();
      monitorRef.current = null;
    };
  }, [performance]);

  useEffect(() => {
    if (!debug) {
      return undefined;
    }
    gridRef.current = debug.showGrid({ x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT, size: 80, color: 0x1e3a5f, alpha: 0.6 });
    return () => {
      gridRef.current?.destroy();
      gridRef.current = null;
    };
  }, [debug]);

  // 通过 ui 扩展创建 DOM HUD：得分、能量条、暂停 / 速度 / 网格 / 全屏按钮
  useEffect(() => {
    if (!ui) {
      return undefined;
    }
    const layer = ui.createLayer({ position: 'top-left', gap: '8px', padding: '12px' });
    if (!layer) {
      return undefined;
    }
    const scoreText = ui.createText({ text: '得分 0 · 目标 10', layer, position: 'static', fontSize: '18px', fontWeight: 700 });
    const bar = ui.createProgressBar({ width: 180, height: 10, max: 10, value: 0, layer, position: 'static' });
    const fpsText = ui.createText({ text: performance ? 'FPS --' : 'FPS 未启用', layer, position: 'static', fontSize: '12px', color: '#94a3b8' });
    const pauseButton = ui.createButton({
      label: '暂停 (P)',
      layer,
      position: 'static',
      onClick: () => apiRef.current.scene?.toggle()
    });
    const speedButton = ui.createButton({
      label: '速度 1x',
      layer,
      position: 'static',
      onClick: () => {
        const next = timeScaleRef.current === 1 ? 0.5 : timeScaleRef.current === 0.5 ? 1.5 : 1;
        timeScaleRef.current = next;
        apiRef.current.scene?.setTimeScale(next);
        speedButton?.setLabel(&#96;速度 ${next}x&#96;);
      }
    });
    const gridButton = debug
      ? ui.createButton({
          label: '网格 开',
          layer,
          position: 'static',
          onClick: () => {
            if (gridRef.current) {
              gridRef.current.destroy();
              gridRef.current = null;
              gridButton?.setLabel('网格 关');
            } else {
              gridRef.current = apiRef.current.debug?.showGrid({
                x: 0,
                y: 0,
                width: WORLD_WIDTH,
                height: WORLD_HEIGHT,
                size: 80,
                color: 0x1e3a5f,
                alpha: 0.6
              });
              gridButton?.setLabel('网格 开');
            }
          }
        })
      : null;
    const fullscreenButton = screen
      ? ui.createButton({
          label: '全屏',
          layer,
          position: 'static',
          onClick: () => apiRef.current.screen?.toggleFullscreen()
        })
      : null;
    const handleFullscreenChange = () => {
      hudRef.current.fullscreenButton?.setLabel(document.fullscreenElement ? '退出全屏' : '全屏');
    };
    if (screen) {
      document.addEventListener('fullscreenchange', handleFullscreenChange);
    }
    hudRef.current = { layer, scoreText, bar, fpsText, pauseButton, speedButton, gridButton, fullscreenButton };
    onLoaded?.({
      hasCamera: Boolean(camera),
      hasParticles: Boolean(particles),
      hasCollision: Boolean(collision),
      hasDebug: Boolean(debug)
    });
    return () => {
      if (screen) {
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
      }
      layer.destroy();
      hudRef.current = {};
    };
  }, [ui, performance, debug, screen, camera, particles, collision, onLoaded]);

  // 键盘 P 切换暂停（暂停后 ticker 停止，无法在 tick 中读取按键，因此用事件监听）
  useEffect(() => {
    if (!input) {
      return undefined;
    }
    const offPause = input.on('keydown', ({ code }) => {
      if (code === 'KeyP') {
        apiRef.current.scene?.toggle();
      }
    });
    return () => offPause();
  }, [input]);

  const collectCoin = coin => {
    const next = {
      id: coin.id,
      x: 100 + Math.random() * (WORLD_WIDTH - 200),
      y: 80 + Math.random() * (WORLD_HEIGHT - 160)
    };
    coinsRef.current = coinsRef.current.map(item => (item.id === coin.id ? next : item));
    setCoins(coinsRef.current);
    scoreRef.current += 1;
    const score = scoreRef.current;
    hudRef.current.scoreText?.setText(&#96;得分 ${score} · 目标 10&#96;);
    hudRef.current.bar?.setValue(score % 10);
    emitterRef.current?.burst(14, { x: coin.x, y: coin.y, tint: 0xfbbf24 });
    apiRef.current.camera?.shake(6, 160);
    apiRef.current.audio?.playSfx('coin', { group: 'sfx', volume: 0.7 });
  };

  const tickRef = useRef(null);
  tickRef.current = ticker => {
    const dt = Math.min((ticker?.deltaMS ?? 16.6667) / 1000, 0.05);
    let dx = 0;
    let dy = 0;
    const currentInput = apiRef.current.input;
    if (currentInput) {
      if (currentInput.isDown('ArrowLeft') || currentInput.isDown('KeyA')) {
        dx -= 1;
      }
      if (currentInput.isDown('ArrowRight') || currentInput.isDown('KeyD')) {
        dx += 1;
      }
      if (currentInput.isDown('ArrowUp') || currentInput.isDown('KeyW')) {
        dy -= 1;
      }
      if (currentInput.isDown('ArrowDown') || currentInput.isDown('KeyS')) {
        dy += 1;
      }
    }
    const joystick = joystickRef.current;
    if (joystick?.vector?.active) {
      dx += joystick.vector.x;
      dy += joystick.vector.y;
    }
    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy) || 1;
      const position = player.current;
      position.x = clamp(position.x + (dx / length) * PLAYER_SPEED * dt, PLAYER_RADIUS, WORLD_WIDTH - PLAYER_RADIUS);
      position.y = clamp(position.y + (dy / length) * PLAYER_SPEED * dt, PLAYER_RADIUS, WORLD_HEIGHT - PLAYER_RADIUS);
      playerRef.current?.position.set(position.x, position.y);
    }
    const currentCollision = apiRef.current.collision;
    if (currentCollision) {
      coinsRef.current.forEach(coin => {
        const hit = currentCollision.circleCircle(
          { x: player.current.x, y: player.current.y, radius: PLAYER_RADIUS },
          { x: coin.x, y: coin.y, radius: COIN_RADIUS }
        );
        if (hit) {
          collectCoin(coin);
        }
      });
    }
    const monitor = monitorRef.current;
    if (monitor && monitor.fps > 0) {
      hudRef.current.fpsText?.setText(&#96;FPS ${monitor.fps} · ${monitor.frameTime}ms&#96;);
    }
  };
  const onTick = useCallback(ticker => {
    tickRef.current?.(ticker);
  }, []);
  useTick(onTick);

  // 监听暂停状态变化，同步暂停按钮文案
  useEffect(() => {
    if (!scene) {
      return undefined;
    }
    return scene.on('change', ({ paused }) => {
      hudRef.current.pauseButton?.setLabel(paused ? '继续 (P)' : '暂停 (P)');
    });
  }, [scene]);

  return (
    <pixiContainer>
      <pixiGraphics
        draw={graphics => {
          graphics.clear();
          graphics.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill('#0b1224');
          graphics.rect(0, 0, WORLD_WIDTH, 6).fill('#1d4ed8');
          graphics.rect(0, WORLD_HEIGHT - 6, WORLD_WIDTH, 6).fill('#1d4ed8');
        }}
      />
      {coins.map(coin => (
        <CoinSprite key={coin.id} coin={coin} frames={frames} />
      ))}
      <pixiGraphics
        ref={playerRef}
        draw={graphics => {
          graphics.clear();
          graphics.circle(0, 0, PLAYER_RADIUS).fill('#38bdf8');
          graphics.circle(0, 0, PLAYER_RADIUS - 6).fill('#e0f2fe');
        }}
        x={player.current.x}
        y={player.current.y}
      />
    </pixiContainer>
  );
};

const FeaturesExample = () => {
  const [mode, setMode] = useState('full');
  const [loaded, setLoaded] = useState([]);
  const [error, setError] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const [sceneInfo, setSceneInfo] = useState({});
  const pixiRef = useRef(null);

  const features = mode === 'full' ? FULL_FEATURES : LITE_FEATURES;

  const handleLoaded = useCallback(info => {
    setSceneInfo(info);
  }, []);

  const switchMode = value => {
    setLoaded([]);
    setError('');
    setMode(value);
  };

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={mode}
          onChange={switchMode}
          options={[
            { label: '完整扩展（11 个）', value: 'full' },
            { label: '精简模式（3 个）', value: 'lite' }
          ]}
        />
        <Button
          onClick={() => {
            setResetKey(value => value + 1);
          }}
        >
          重置场景
        </Button>
        <Text type="secondary">WASD / 方向键或左下角摇杆移动，收集金币；P 暂停</Text>
      </Space>
      <Space wrap>
        <Text type="secondary">{&#96;已懒加载扩展：${loaded.length ? loaded.join('、') : '加载中…'}&#96;}</Text>
        <Text type="secondary">{&#96;相机：${sceneInfo.hasCamera ? '启用' : '未加载'} · 粒子：${sceneInfo.hasParticles ? '启用' : '未加载'} · 碰撞：${sceneInfo.hasCollision ? '启用' : '未加载'}&#96;}</Text>
        {error ? <Text type="danger">{error}</Text> : null}
      </Space>
      <Pixi
        ref={pixiRef}
        features={features}
        options={{ background: '#0b1224', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onFeatureReady={featureName => {
          setLoaded(prev => (prev.includes(featureName) ? prev : [...prev, featureName]));
        }}
        onFeatureError={featureError => setError(featureError?.message || '扩展加载失败')}
      >
        <FeatureGameScene key={&#96;${mode}-${resetKey}&#96;} onLoaded={handleLoaded} />
      </Pixi>
    </Flex>
  );
};

render(<FeaturesExample />);

```

### API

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
