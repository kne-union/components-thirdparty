const { default: Pixi, useAssets, useSound, useTick } = _Pixi;
const { Button, Flex, Slider, Space, Switch, Typography } = antd;
const { useCallback, useEffect, useMemo, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 320;
const HERO_RADIUS = 34;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// 用 SVG data URL 声明 assets，组件会按声明自动完成 Assets.load
const HERO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <circle cx="48" cy="48" r="40" fill="#ffd166"/>
  <circle cx="35" cy="40" r="5" fill="#0f172a"/>
  <circle cx="61" cy="40" r="5" fill="#0f172a"/>
  <path d="M34 54 A14 14 0 0 0 62 54" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
</svg>`;
const STAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M32 4 L40 24 L60 26 L45 40 L49 60 L32 49 L15 60 L19 40 L4 26 L24 24 Z" fill="#4cc9f0"/>
</svg>`;
const asDataUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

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
          <Text type="secondary">{`资源：${assetsReady ? '已加载' : '加载中'} · 音效包：${soundReady ? '已懒加载' : '加载中'}`}</Text>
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
