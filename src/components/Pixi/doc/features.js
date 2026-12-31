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
        speedButton?.setLabel(`速度 ${next}x`);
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
    hudRef.current.scoreText?.setText(`得分 ${score} · 目标 10`);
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
      hudRef.current.fpsText?.setText(`FPS ${monitor.fps} · ${monitor.frameTime}ms`);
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
        <Text type="secondary">{`已懒加载扩展：${loaded.length ? loaded.join('、') : '加载中…'}`}</Text>
        <Text type="secondary">{`相机：${sceneInfo.hasCamera ? '启用' : '未加载'} · 粒子：${sceneInfo.hasParticles ? '启用' : '未加载'} · 碰撞：${sceneInfo.hasCollision ? '启用' : '未加载'}`}</Text>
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
        <FeatureGameScene key={`${mode}-${resetKey}`} onLoaded={handleLoaded} />
      </Pixi>
    </Flex>
  );
};

render(<FeaturesExample />);
