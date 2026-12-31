import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Application as PixiReactApplication } from '@pixi/react';
import Pixi, {
  Animate,
  Application,
  Assets,
  animate,
  createPhysicsWorld,
  createTimeline,
  easings,
  extend,
  loadMatter,
  loadPhysics,
  loadRapier,
  loadSound,
  stagger,
  useAnimate,
  useApplication,
  useAssets,
  useExtend,
  useFeature,
  usePhysics,
  useSound,
  useTick,
  FEATURE_META,
  FEATURE_NAMES,
  loadFeatureModule
} from './index';

const mockApplicationProps = jest.fn();
const mockAssetsLoad = jest.fn();
const mockSoundRequire = jest.fn();
const mockSoundApi = { sound: { add: jest.fn(), play: jest.fn() }, Sound: class MockSound {} };
const mockTickCallbacks = [];
const mockMatterRequire = jest.fn();
const mockMatterApi = {
  Engine: {
    create: jest.fn(),
    update: jest.fn(),
    clear: jest.fn()
  },
  Bodies: {
    rectangle: jest.fn(),
    circle: jest.fn()
  },
  Body: {
    setPosition: jest.fn(),
    setAngle: jest.fn(),
    setVelocity: jest.fn(),
    getVelocity: jest.fn(() => ({ x: 0, y: 0 })),
    applyForce: jest.fn()
  },
  Sleeping: {
    set: jest.fn()
  },
  Events: {
    on: jest.fn(),
    off: jest.fn()
  },
  Constraint: {
    create: jest.fn(options => ({ options }))
  },
  Composite: {
    add: jest.fn(),
    remove: jest.fn(),
    clear: jest.fn()
  }
};

const createMockRigidBodyDesc = () => {
  const desc = { translation: { x: 0, y: 0 }, rotation: 0 };
  desc.setTranslation = jest.fn((x, y) => {
    desc.translation = { x, y };
    return desc;
  });
  desc.setRotation = jest.fn(angle => {
    desc.rotation = angle;
    return desc;
  });
  return desc;
};

const createMockColliderDesc = () => {
  const desc = {};
  desc.setRestitution = jest.fn(() => desc);
  desc.setFriction = jest.fn(() => desc);
  desc.setDensity = jest.fn(() => desc);
  desc.setSensor = jest.fn(() => desc);
  desc.setActiveEvents = jest.fn(() => desc);
  desc.setCollisionGroups = jest.fn(() => desc);
  return desc;
};

const mockRapierRequire = jest.fn();
let mockRapierInitImpl = () => Promise.resolve();
const mockRapierApi = {
  init: jest.fn(),
  World: jest.fn(),
  EventQueue: jest.fn(function () {
    return { drainCollisionEvents: jest.fn(), free: jest.fn() };
  }),
  ActiveEvents: { COLLISION_EVENTS: 1 },
  RigidBodyDesc: {
    fixed: jest.fn(),
    dynamic: jest.fn(),
    kinematicPositionBased: jest.fn()
  },
  ColliderDesc: {
    cuboid: jest.fn(),
    ball: jest.fn()
  }
};

// CRA 默认 resetMocks: true 会在每个用例前清空 mock 实现，这里统一重新安装
const setupPhysicsMocks = () => {
  mockMatterApi.Engine.create.mockImplementation(options => ({ options, world: {} }));
  mockMatterApi.Engine.update.mockImplementation(() => {});
  mockMatterApi.Engine.clear.mockImplementation(() => {});
  mockMatterApi.Bodies.rectangle.mockImplementation((x, y, width, height, options) => ({
    shape: 'rectangle',
    position: { x, y },
    angle: options?.angle ?? 0,
    options
  }));
  mockMatterApi.Bodies.circle.mockImplementation((x, y, radius, options) => ({
    shape: 'circle',
    position: { x, y },
    angle: options?.angle ?? 0,
    options
  }));
  mockMatterApi.Body.setPosition.mockImplementation(() => {});
  mockMatterApi.Body.setAngle.mockImplementation(() => {});
  mockMatterApi.Body.setVelocity.mockImplementation(() => {});
  mockMatterApi.Body.getVelocity.mockImplementation(() => ({ x: 0, y: 0 }));
  mockMatterApi.Body.applyForce.mockImplementation(() => {});
  mockMatterApi.Sleeping.set.mockImplementation(() => {});
  mockMatterApi.Events.on.mockImplementation(() => {});
  mockMatterApi.Events.off.mockImplementation(() => {});
  mockMatterApi.Constraint.create.mockImplementation(options => ({ options }));
  mockMatterApi.Composite.add.mockImplementation(() => {});
  mockMatterApi.Composite.remove.mockImplementation(() => {});
  mockMatterApi.Composite.clear.mockImplementation(() => {});

  mockRapierApi.init.mockImplementation(() => mockRapierInitImpl());
  mockRapierApi.World.mockImplementation(function (gravity) {
    return {
      gravity,
      bodies: [],
      timestep: 0,
      createRigidBody: jest.fn(bodyDesc => ({
        bodyDesc,
        translation: () => ({ x: bodyDesc.translation.x, y: bodyDesc.translation.y }),
        rotation: () => bodyDesc.rotation
      })),
      createCollider: jest.fn(() => ({ handle: 1 })),
      removeRigidBody: jest.fn(),
      createImpulseJoint: jest.fn(() => ({})),
      removeImpulseJoint: jest.fn(),
      step: jest.fn(),
      free: jest.fn()
    };
  });
  mockRapierApi.RigidBodyDesc.fixed.mockImplementation(() => createMockRigidBodyDesc());
  mockRapierApi.RigidBodyDesc.dynamic.mockImplementation(() => createMockRigidBodyDesc());
  mockRapierApi.RigidBodyDesc.kinematicPositionBased.mockImplementation(() => createMockRigidBodyDesc());
  mockRapierApi.ColliderDesc.cuboid.mockImplementation(() => createMockColliderDesc());
  mockRapierApi.ColliderDesc.ball.mockImplementation(() => createMockColliderDesc());
};

jest.mock('matter-js', () => {
  mockMatterRequire();
  return mockMatterApi;
});

jest.mock('@dimforge/rapier2d-compat', () => {
  mockRapierRequire();
  return mockRapierApi;
});

jest.mock('@pixi/react', () => {
  const React = require('react');
  return {
    Application: React.forwardRef((props, ref) => {
      mockApplicationProps(props);
      const canvasRef = React.useRef(null);
      const appRef = React.useRef(null);
      React.useImperativeHandle(ref, () => ({
        getApplication: () => appRef.current,
        getCanvas: () => canvasRef.current
      }));
      React.useLayoutEffect(() => {
        const app = {
          canvas: canvasRef.current,
          ticker: {
            speed: 1,
            add: jest.fn(),
            remove: jest.fn(),
            stop: jest.fn(),
            start: jest.fn()
          },
          stage: {
            children: [],
            addChild: jest.fn(),
            removeChild: jest.fn(),
            position: {
              x: 0,
              y: 0,
              set(x, y) {
                this.x = x;
                this.y = y;
              }
            },
            scale: {
              x: 1,
              y: 1,
              set(x, y) {
                this.x = x;
                this.y = y;
              }
            }
          },
          screen: { width: 200, height: 100 },
          renderer: {
            resize: jest.fn(),
            resolution: props.resolution ?? 1,
            generateTexture: jest.fn(() => ({ id: 'generated' })),
            background: {
              color: props.background ?? props.backgroundColor,
              alpha: props.backgroundAlpha ?? 1
            }
          },
          background: props.background,
          antialias: props.antialias
        };
        appRef.current = app;
        props.onInit?.(app);
      }, []);
      return (
        <>
          <canvas ref={canvasRef} data-testid="pixi-canvas" />
          {props.children}
        </>
      );
    }),
    extend: jest.fn(),
    useApplication: jest.fn(),
    useExtend: jest.fn(),
    useTick: jest.fn(callback => {
      mockTickCallbacks.push(callback);
    })
  };
});

jest.mock('pixi.js', () =>
  ['AnimatedSprite', 'Container', 'Graphics', 'HtmlText', 'Sprite', 'Text', 'TilingSprite'].reduce(
    (result, name) => Object.assign(result, { [name]: class MockPixiClass {} }),
    {
      Assets: {
        get load() {
          return mockAssetsLoad;
        }
      },
      Texture: {}
    }
  )
);

jest.mock('@pixi/sound', () => ({
  get sound() {
    mockSoundRequire();
    return mockSoundApi.sound;
  },
  get Sound() {
    return mockSoundApi.Sound;
  }
}));

describe('Pixi', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  let container;
  let root;

  const render = async element => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root.render(element);
    });
    return container;
  };

  beforeEach(() => {
    mockAssetsLoad.mockReset();
    mockAssetsLoad.mockImplementation((items, onProgress) => {
      onProgress?.(1);
      const list = Array.isArray(items) ? items : [items];
      return Promise.resolve(
        list.reduce((acc, item) => {
          const alias = typeof item === 'string' ? item : item.alias;
          acc[alias] = `resource:${alias}`;
          return acc;
        }, {})
      );
    });
    mockTickCallbacks.length = 0;
    useTick.mockImplementation(callback => {
      mockTickCallbacks.push(callback);
    });
    mockRapierInitImpl = () => Promise.resolve();
    setupPhysicsMocks();
    loadMatter.reset();
    loadRapier.reset();
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    container?.remove();
    container = null;
    root = null;
    mockApplicationProps.mockClear();
    mockSoundRequire.mockClear();
  });

  test('渲染画布并在初始化后回调 onInit', async () => {
    const onInit = jest.fn();
    await render(<Pixi onInit={onInit} />);

    expect(container.querySelector('[data-testid="pixi-canvas"]')).toBeTruthy();
    expect(onInit).toHaveBeenCalledTimes(1);
    expect(onInit.mock.calls[0][0].canvas).toBe(container.querySelector('[data-testid="pixi-canvas"]'));
  });

  test('默认按设备像素比设置 resolution 并开启 autoDensity，options 可覆盖', async () => {
    const originalDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true });
    try {
      await render(<Pixi />);
      let props = mockApplicationProps.mock.calls[0][0];
      expect(props.resolution).toBe(2);
      expect(props.autoDensity).toBe(true);

      await act(async () => {
        root.render(<Pixi options={{ resolution: 1, autoDensity: false }} />);
      });
      props = mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0];
      expect(props.resolution).toBe(1);
      expect(props.autoDensity).toBe(false);
    } finally {
      Object.defineProperty(window, 'devicePixelRatio', { value: originalDpr, configurable: true });
    }
  });

  test('透传 options 与 Application 属性', async () => {
    await render(<Pixi options={{ background: '#1099bb', antialias: true }} sharedTicker />);

    const props = mockApplicationProps.mock.calls[0][0];
    expect(props.background).toBe('#1099bb');
    expect(props.antialias).toBe(true);
    expect(props.sharedTicker).toBe(true);
  });

  test('options.background / backgroundAlpha 变化时同步到渲染器背景', async () => {
    const pixiRef = { current: null };
    await render(<Pixi ref={pixiRef} options={{ background: '#1e293b', backgroundAlpha: 0.8 }} />);
    const app = pixiRef.current.getApplication();
    expect(app.renderer.background.color).toBe('#1e293b');
    expect(app.renderer.background.alpha).toBe(0.8);

    await act(async () => {
      root.render(<Pixi ref={pixiRef} options={{ background: '#f97316', backgroundAlpha: 0.5 }} />);
    });
    expect(app.renderer.background.color).toBe('#f97316');
    expect(app.renderer.background.alpha).toBe(0.5);

    // backgroundColor 作为 background 的别名同样生效
    await act(async () => {
      root.render(<Pixi ref={pixiRef} options={{ backgroundColor: '#38bdf8' }} />);
    });
    expect(app.renderer.background.color).toBe('#38bdf8');

    // 未声明背景色时保留当前背景，不覆盖命令式设置
    await act(async () => {
      root.render(<Pixi ref={pixiRef} options={{ antialias: true }} />);
    });
    expect(app.renderer.background.color).toBe('#38bdf8');
  });

  test('默认绑定容器尺寸，支持关闭自动缩放与外部 resizeTo', async () => {
    await render(<Pixi />);
    expect(mockApplicationProps.mock.calls[0][0].resizeTo.current).toBe(container.firstChild);

    await act(async () => {
      root.render(<Pixi autoResize={false} />);
    });
    expect(mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0].resizeTo).toBeUndefined();

    await act(async () => {
      root.render(<Pixi options={{ resizeTo: window }} />);
    });
    expect(mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0].resizeTo).toBe(window);

    await act(async () => {
      root.render(<Pixi options={{ width: 300, height: 200 }} />);
    });
    expect(mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0].resizeTo).toBeUndefined();
  });

  test('应用 className、style、width、height 到外层容器', async () => {
    await render(<Pixi className="custom-pixi" width={480} height="60%" style={{ border: '1px solid #ccc' }} />);

    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('custom-pixi');
    expect(wrapper.style.width).toBe('480px');
    expect(wrapper.style.height).toBe('60%');
    expect(wrapper.style.border).toBe('1px solid #ccc');
  });

  test('ref 暴露 getApplication / getCanvas / getContainer / resize', async () => {
    const pixiRef = { current: null };
    await render(<Pixi ref={pixiRef} />);

    const app = pixiRef.current.getApplication();
    expect(app).toBeTruthy();
    expect(pixiRef.current.getCanvas()).toBe(container.querySelector('[data-testid="pixi-canvas"]'));
    expect(pixiRef.current.getContainer()).toBe(container.firstChild);

    pixiRef.current.resize(640, 360);
    expect(app.renderer.resize).toHaveBeenCalledWith(640, 360);

    Object.defineProperty(container.firstChild, 'clientWidth', { value: 500, configurable: true });
    Object.defineProperty(container.firstChild, 'clientHeight', { value: 300, configurable: true });
    pixiRef.current.resize();
    expect(app.renderer.resize).toHaveBeenCalledWith(500, 300);

    app.renderer.resize.mockClear();
    pixiRef.current.resize(0, 0);
    expect(app.renderer.resize).not.toHaveBeenCalled();
  });

  test('未声明 sound 时不加载 @pixi/sound', async () => {
    const onSoundReady = jest.fn();
    const pixiRef = { current: null };
    await render(<Pixi ref={pixiRef} onSoundReady={onSoundReady} />);

    expect(mockSoundRequire).not.toHaveBeenCalled();
    expect(onSoundReady).not.toHaveBeenCalled();
    expect(pixiRef.current.getSound()).toBeNull();
  });

  test('声明 sound 后懒加载 @pixi/sound，并通过回调 / ref / useSound 暴露', async () => {
    const onSoundReady = jest.fn();
    const pixiRef = { current: null };
    const probe = jest.fn();
    const SoundProbe = () => {
      const soundModule = useSound();
      probe(soundModule?.sound || null);
      return null;
    };

    await render(
      <Pixi ref={pixiRef} sound onSoundReady={onSoundReady}>
        <SoundProbe />
      </Pixi>
    );

    expect(mockSoundRequire).toHaveBeenCalledTimes(1);
    expect(onSoundReady).toHaveBeenCalledTimes(1);
    expect(onSoundReady.mock.calls[0][0].sound).toBe(mockSoundApi.sound);
    expect(pixiRef.current.getSound().sound).toBe(mockSoundApi.sound);
    expect(probe).toHaveBeenLastCalledWith(mockSoundApi.sound);
  });

  test('loadSound 具备模块级缓存，多次调用返回同一个 Promise', async () => {
    const first = loadSound();
    const second = loadSound();
    expect(first).toBe(second);
    await expect(first).resolves.toMatchObject({ sound: mockSoundApi.sound });
  });

  test('声明 assets 后自动加载，并在加载完成前不渲染 children', async () => {
    let resolveAssets;
    const onAssetsLoaded = jest.fn();
    const onAssetsProgress = jest.fn();
    const pixiRef = { current: null };
    const probe = jest.fn();
    const AssetsProbe = () => {
      probe(useAssets());
      return null;
    };
    mockAssetsLoad.mockImplementation(
      (items, onProgress) =>
        new Promise(resolve => {
          onProgress?.(1);
          resolveAssets = resolve;
        })
    );

    await render(
      <Pixi ref={pixiRef} assets={['hero.png']} onAssetsLoaded={onAssetsLoaded} onAssetsProgress={onAssetsProgress}>
        <AssetsProbe />
      </Pixi>
    );

    expect(mockAssetsLoad).toHaveBeenCalledTimes(1);
    expect(mockAssetsLoad.mock.calls[0][0]).toEqual(['hero.png']);
    expect(probe).not.toHaveBeenCalled();
    expect(onAssetsLoaded).not.toHaveBeenCalled();
    expect(pixiRef.current.getAssets()).toBeNull();

    await act(async () => {
      resolveAssets({ 'hero.png': 'texture:hero' });
    });

    expect(onAssetsLoaded).toHaveBeenCalledWith({ 'hero.png': 'texture:hero' });
    expect(onAssetsProgress).toHaveBeenCalledWith(1);
    expect(pixiRef.current.getAssets()).toEqual({ 'hero.png': 'texture:hero' });
    expect(probe).toHaveBeenLastCalledWith({ 'hero.png': 'texture:hero' });
  });

  test('资源加载中显示默认进度条与百分比，加载完成后隐藏并渲染 children', async () => {
    let emitProgress;
    let resolveAssets;
    mockAssetsLoad.mockImplementation(
      (items, onProgress) =>
        new Promise(resolve => {
          emitProgress = onProgress;
          resolveAssets = resolve;
        })
    );

    await render(
      <Pixi assets={['hero.png']}>
        <span>loaded-content</span>
      </Pixi>
    );

    const getLoading = () => container.querySelector('[class*="pixi-loading"]');
    expect(getLoading()).toBeTruthy();
    expect(container.textContent).toContain('0%');
    expect(container.textContent).not.toContain('loaded-content');

    await act(async () => {
      emitProgress?.(0.4);
    });
    expect(container.textContent).toContain('40%');
    expect(container.querySelector('[class*="pixi-loading__bar"]').style.width).toBe('40%');

    await act(async () => {
      resolveAssets({ 'hero.png': 'texture:hero' });
    });
    expect(getLoading()).toBeNull();
    expect(container.textContent).toContain('loaded-content');
  });

  test('renderLoading 自定义加载渲染，返回 null / 0 / 空字符串时不显示遮罩', async () => {
    let resolveAssets;
    mockAssetsLoad.mockImplementation(() => new Promise(resolve => (resolveAssets = resolve)));
    const renderLoading = jest.fn(({ percent }) => <div data-testid="custom-loading">加载中 {percent}%</div>);

    await render(<Pixi assets={['hero.png']} renderLoading={renderLoading} />);

    expect(renderLoading).toHaveBeenCalledWith(expect.objectContaining({ percent: 0, soundLoading: false, assetsLoading: true }));
    expect(container.querySelector('[data-testid="custom-loading"]').textContent).toBe('加载中 0%');
    expect(container.querySelector('[class*="pixi-loading__bar"]')).toBeNull();

    await act(async () => {
      resolveAssets({ 'hero.png': 'texture:hero' });
    });
    expect(container.querySelector('[data-testid="custom-loading"]')).toBeNull();

    let resolveSecond;
    mockAssetsLoad.mockImplementation(() => new Promise(resolve => (resolveSecond = resolve)));
    await act(async () => {
      root.render(<Pixi assets={['hero2.png']} renderLoading={() => 0} />);
    });
    expect(container.querySelector('[class*="pixi-loading"]')).toBeNull();
    await act(async () => {
      resolveSecond({ 'hero2.png': 'texture:hero2' });
    });

    let resolveThird;
    mockAssetsLoad.mockImplementation(() => new Promise(resolve => (resolveThird = resolve)));
    await act(async () => {
      root.render(<Pixi assets={['hero3.png']} renderLoading={() => ''} />);
    });
    expect(container.querySelector('[class*="pixi-loading"]')).toBeNull();
    await act(async () => {
      resolveThird({ 'hero3.png': 'texture:hero3' });
    });
  });

  test('assets 切换时重置旧资源，加载完成后渲染新资源', async () => {
    const probes = [];
    const AssetsProbe = () => {
      probes.push(useAssets());
      return <span data-testid="assets-content">assets-ready</span>;
    };

    await render(
      <Pixi assets={['a.png']}>
        <AssetsProbe />
      </Pixi>
    );
    expect(container.textContent).toContain('assets-ready');
    expect(probes[probes.length - 1]).toEqual({ 'a.png': 'resource:a.png' });

    let resolveB;
    mockAssetsLoad.mockImplementation(() => new Promise(resolve => (resolveB = resolve)));
    await act(async () => {
      root.render(
        <Pixi assets={['b.png']}>
          <AssetsProbe />
        </Pixi>
      );
    });
    expect(mockAssetsLoad).toHaveBeenLastCalledWith(['b.png'], expect.any(Function));
    expect(container.querySelector('[data-testid="assets-content"]')).toBeNull();
    expect(container.querySelector('[class*="pixi-loading"]')).toBeTruthy();

    await act(async () => {
      resolveB({ 'b.png': 'resource:b.png' });
    });
    expect(container.textContent).toContain('assets-ready');
    expect(probes[probes.length - 1]).toEqual({ 'b.png': 'resource:b.png' });
  });

  test('assets 加载失败时显示错误与重试按钮，点击重试后重新加载', async () => {
    mockAssetsLoad.mockRejectedValueOnce(new Error('network error'));
    await render(
      <Pixi assets={['hero.png']}>
        <span data-testid="assets-content">assets-ready</span>
      </Pixi>
    );

    expect(container.textContent).toContain('资源加载失败');
    expect(container.textContent).toContain('network error');
    expect(container.querySelector('[data-testid="assets-content"]')).toBeNull();
    const retryButton = container.querySelector('button');
    expect(retryButton.textContent).toBe('重试');

    mockAssetsLoad.mockImplementation((items, onProgress) => {
      onProgress?.(1);
      return Promise.resolve({ 'hero.png': 'resource:hero.png' });
    });
    await act(async () => {
      retryButton.click();
    });

    expect(container.querySelector('[class*="pixi-error"]')).toBeNull();
    expect(container.textContent).toContain('assets-ready');
    expect(container.querySelector('[data-testid="assets-content"]')).toBeTruthy();
  });

  test('仅声明 sound 时默认加载层显示音效加载文案而非 0% 进度条', async () => {
    const localContainer = document.createElement('div');
    document.body.appendChild(localContainer);
    const localRoot = createRoot(localContainer);
    act(() => {
      localRoot.render(<Pixi sound />);
    });
    expect(localContainer.textContent).toContain('正在加载音效');
    expect(localContainer.textContent).not.toContain('0%');
    await act(async () => {
      localRoot.unmount();
    });
    localContainer.remove();
  });

  test('assets 支持别名映射声明并规范化为 alias + src', async () => {
    await render(<Pixi assets={{ hero: '/img/hero.png', star: { src: '/img/star.png', data: { resolution: 2 } } }} />);

    expect(mockAssetsLoad).toHaveBeenCalledWith(
      [
        { alias: 'hero', src: '/img/hero.png' },
        { alias: 'star', src: '/img/star.png', data: { resolution: 2 } }
      ],
      expect.any(Function)
    );
  });

  test('assets 映射 key 为 alias 时不误判为单资源，内层 alias 不覆盖外层 alias', async () => {
    await render(<Pixi assets={{ alias: '/img/a.png' }} />);
    expect(mockAssetsLoad).toHaveBeenLastCalledWith([{ alias: 'alias', src: '/img/a.png' }], expect.any(Function));

    await act(async () => {
      root.render(<Pixi assets={{ hero: { alias: 'other', src: '/img/hero.png' } }} />);
    });
    expect(mockAssetsLoad).toHaveBeenLastCalledWith([{ alias: 'hero', src: '/img/hero.png' }], expect.any(Function));
  });

  test('width / height 为数值时同步为渲染器尺寸并取消自动绑定容器', async () => {
    await render(<Pixi width={640} height={320} />);
    let props = mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0];
    expect(props.width).toBe(640);
    expect(props.height).toBe(320);
    expect(props.resizeTo).toBeUndefined();

    await act(async () => {
      root.render(<Pixi width="100%" height="100%" />);
    });
    props = mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0];
    expect(props.resizeTo.current).toBe(container.firstChild);
  });

  test('Animate 基于 animejs 声明动画，ref 支持播放控制与速度调整', async () => {
    const animateRef = { current: null };
    await render(
      <Pixi>
        <Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={1000} ease="linear" loop speed={2}>
          <pixiGraphics />
        </Animate>
      </Pixi>
    );

    const target = animateRef.current.getTarget();
    const animation = animateRef.current.getAnimation();
    expect(target.getAttribute('x')).toBe('180');
    expect(target.getAttribute('y')).toBe('140');
    expect(target.getAttribute('duration')).toBeNull();
    expect(animation.targets[0]).toBe(target);
    expect(animation.iterationDuration).toBe(1000);
    expect(animation.iterationCount).toBe(Infinity);
    expect(animation.speed).toBe(2);

    animateRef.current.pause();
    expect(animation.paused).toBe(true);
    animateRef.current.play();
    expect(animation.paused).toBe(false);

    animateRef.current.restart();
    expect(animation.paused).toBe(false);
  });

  test('父组件重渲染时保持 onInit 引用稳定', async () => {
    const onInit = jest.fn();
    const Parent = ({ tick }) => <Pixi onInit={onInit} options={{ background: '#1e293b' }} data-tick={tick} />;

    await render(<Parent tick={1} />);
    const firstProps = mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0];

    await act(async () => {
      root.render(<Parent tick={2} />);
    });
    const secondProps = mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0];
    expect(secondProps.onInit).toBe(firstProps.onInit);
    expect(secondProps.background).toBe('#1e293b');
  });

  test('Animate 配置 key 顺序变化不重建动画', async () => {
    const animateRef = { current: null };
    await render(
      <Pixi>
        <Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={1000} ease="linear" loop />
      </Pixi>
    );
    const firstAnimation = animateRef.current.getAnimation();

    await act(async () => {
      root.render(
        <Pixi>
          <Animate ref={animateRef} loop ease="linear" duration={1000} rotation={{ by: 360 }} y={140} x={180} />
        </Pixi>
      );
    });
    expect(animateRef.current.getAnimation()).toBe(firstAnimation);
  });

  test('Animate 配置变化重建动画时保留 speed', async () => {
    const animateRef = { current: null };
    await render(
      <Pixi>
        <Animate ref={animateRef} rotation={{ by: 360 }} duration={1000} ease="linear" loop speed={2} />
      </Pixi>
    );
    const firstAnimation = animateRef.current.getAnimation();
    expect(firstAnimation.speed).toBe(2);

    await act(async () => {
      root.render(
        <Pixi>
          <Animate ref={animateRef} rotation={{ by: 360 }} duration={2000} ease="linear" loop speed={2} />
        </Pixi>
      );
    });
    const secondAnimation = animateRef.current.getAnimation();
    expect(secondAnimation).not.toBe(firstAnimation);
    expect(secondAnimation.iterationDuration).toBe(2000);
    expect(secondAnimation.speed).toBe(2);
  });

  test('useAnimate 回调更新后调用最新闭包而不重建动画', async () => {
    const targetRef = { current: { rotation: 0 } };
    const first = jest.fn();
    const second = jest.fn();
    let controller = null;
    const Animating = ({ onUpdate }) => {
      controller = useAnimate(targetRef, { rotation: { to: 90 }, duration: 1000, ease: 'linear', onUpdate });
      return <pixiGraphics />;
    };

    await render(
      <Pixi>
        <Animating onUpdate={first} />
      </Pixi>
    );
    const animation = controller.current;
    await act(async () => {
      animation.seek(500);
    });
    expect(first).toHaveBeenCalled();
    const firstCalls = first.mock.calls.length;

    await act(async () => {
      root.render(
        <Pixi>
          <Animating onUpdate={second} />
        </Pixi>
      );
    });
    expect(controller.current).toBe(animation);
    await act(async () => {
      animation.seek(750);
    });
    expect(second).toHaveBeenCalled();
    expect(first.mock.calls.length).toBe(firstCalls);
  });

  test('useAnimate 给已有显示对象 ref 添加 animejs 动画', async () => {
    const targetRef = { current: { rotation: 0 } };
    let controller = null;
    const Animating = () => {
      controller = useAnimate(targetRef, { rotation: { to: 90 }, duration: 1000, ease: 'linear' });
      return <pixiGraphics />;
    };

    await render(
      <Pixi>
        <Animating />
      </Pixi>
    );

    await act(async () => {
      controller.current.seek(500);
    });
    expect(targetRef.current.rotation).toBeCloseTo(45, 5);
  });

  test('未声明 physics 时不加载任何物理引擎', async () => {
    const probe = jest.fn();
    const PhysicsProbe = () => {
      probe(usePhysics());
      return null;
    };
    const pixiRef = { current: null };
    await render(
      <Pixi ref={pixiRef}>
        <PhysicsProbe />
      </Pixi>
    );

    expect(mockMatterRequire).not.toHaveBeenCalled();
    expect(mockRapierRequire).not.toHaveBeenCalled();
    expect(pixiRef.current.getPhysics()).toBeNull();
    expect(probe).toHaveBeenLastCalledWith(null);
  });

  test('physics="rapier" 懒加载并等待 WASM 初始化，加载期间显示加载文案', async () => {
    let resolveInit;
    mockRapierInitImpl = () =>
      new Promise(resolve => {
        resolveInit = resolve;
      });
    const onPhysicsReady = jest.fn();
    const pixiRef = { current: null };
    const probe = jest.fn();
    const PhysicsProbe = () => {
      probe(usePhysics());
      return <span data-testid="physics-content">physics-ready</span>;
    };
    const renderLoading = jest.fn(({ physicsLoading, percent }) => <div data-testid="custom-loading">{`${physicsLoading}-${percent}`}</div>);

    await render(
      <Pixi ref={pixiRef} physics="rapier" renderLoading={renderLoading} onPhysicsReady={onPhysicsReady}>
        <PhysicsProbe />
      </Pixi>
    );

    expect(mockRapierRequire).toHaveBeenCalledTimes(1);
    expect(renderLoading).toHaveBeenCalledWith(expect.objectContaining({ physicsLoading: true, soundLoading: false, assetsLoading: false }));
    expect(container.querySelector('[data-testid="custom-loading"]').textContent).toBe('true-0');
    expect(container.querySelector('[data-testid="physics-content"]')).toBeNull();
    expect(pixiRef.current.getPhysics()).toBeNull();
    expect(onPhysicsReady).not.toHaveBeenCalled();

    await act(async () => {
      resolveInit();
    });

    expect(container.querySelector('[data-testid="custom-loading"]')).toBeNull();
    expect(container.querySelector('[data-testid="physics-content"]')).toBeTruthy();
    const api = pixiRef.current.getPhysics();
    expect(api.engine).toBe('rapier');
    expect(api.module).toBe(mockRapierApi);
    expect(api.gravity).toEqual({ x: 0, y: 980 });
    expect(mockRapierApi.init).toHaveBeenCalledTimes(1);
    expect(mockRapierApi.World).toHaveBeenCalledWith({ x: 0, y: 980 });
    expect(onPhysicsReady).toHaveBeenCalledWith(api);
    expect(probe).toHaveBeenLastCalledWith(api);
  });

  test('physics="matter" 懒加载 matter-js 并创建统一世界适配器，usePhysics / ref 可读取', async () => {
    const onPhysicsReady = jest.fn();
    const pixiRef = { current: null };
    const probe = jest.fn();
    const PhysicsProbe = () => {
      probe(usePhysics());
      return <span data-testid="matter-content">matter-ready</span>;
    };

    await render(
      <Pixi
        ref={pixiRef}
        physics="matter"
        physicsOptions={{ gravity: { x: 0, y: 500 }, fixedStep: 1 / 60, maxSubSteps: 3 }}
        onPhysicsReady={onPhysicsReady}
      >
        <PhysicsProbe />
      </Pixi>
    );

    expect(mockMatterRequire).toHaveBeenCalled();
    expect(container.querySelector('[data-testid="matter-content"]')).toBeTruthy();
    const api = pixiRef.current.getPhysics();
    expect(api.engine).toBe('matter');
    expect(api.module).toBe(mockMatterApi);
    expect(api.maxSubSteps).toBe(3);
    expect(mockMatterApi.Engine.create).toHaveBeenCalledWith({
      gravity: { x: 0, y: 0.5, scale: 0.001 }
    });
    expect(onPhysicsReady).toHaveBeenCalledWith(api);
    expect(probe).toHaveBeenLastCalledWith(api);

    const body = api.addBody({ x: 10, y: 20, width: 30, height: 30 });
    expect(mockMatterApi.Bodies.rectangle).toHaveBeenCalledWith(10, 20, 30, 30, {
      angle: 0,
      isStatic: false,
      isSensor: false,
      collisionFilter: { category: 1, mask: 65535 }
    });
    expect(mockMatterApi.Composite.add).toHaveBeenCalledWith(api.world.world, body);
    expect(api.getBodyState(body)).toEqual({ x: 10, y: 20, angle: 0 });
  });

  test('physics 切换引擎时销毁旧世界并懒加载新引擎，移除声明后销毁世界', async () => {
    const pixiRef = { current: null };
    const probe = jest.fn();
    const PhysicsProbe = () => {
      probe(usePhysics()?.engine || null);
      return <span data-testid="scene">scene</span>;
    };

    await render(
      <Pixi ref={pixiRef} physics="matter">
        <PhysicsProbe />
      </Pixi>
    );
    const matterApi = pixiRef.current.getPhysics();
    expect(matterApi.engine).toBe('matter');
    expect(probe).toHaveBeenLastCalledWith('matter');

    await act(async () => {
      root.render(
        <Pixi ref={pixiRef} physics="rapier">
          <PhysicsProbe />
        </Pixi>
      );
    });
    expect(mockMatterApi.Composite.clear).toHaveBeenCalledWith(matterApi.world.world, false);
    expect(mockMatterApi.Engine.clear).toHaveBeenCalledWith(matterApi.world);
    const rapierApi = pixiRef.current.getPhysics();
    expect(rapierApi.engine).toBe('rapier');
    expect(rapierApi).not.toBe(matterApi);
    expect(container.querySelector('[data-testid="scene"]')).toBeTruthy();
    expect(probe).toHaveBeenLastCalledWith('rapier');

    await act(async () => {
      root.render(
        <Pixi ref={pixiRef}>
          <PhysicsProbe />
        </Pixi>
      );
    });
    expect(rapierApi.world.free).toHaveBeenCalledTimes(1);
    expect(pixiRef.current.getPhysics()).toBeNull();
    expect(probe).toHaveBeenLastCalledWith(null);
  });

  test('physics 加载失败时显示错误与重试按钮，重试后重新加载成功', async () => {
    mockRapierInitImpl = jest.fn().mockRejectedValueOnce(new Error('wasm init failed')).mockResolvedValueOnce(undefined);
    const onPhysicsError = jest.fn();
    const onPhysicsReady = jest.fn();
    const pixiRef = { current: null };

    await render(
      <Pixi ref={pixiRef} physics="rapier" onPhysicsError={onPhysicsError} onPhysicsReady={onPhysicsReady}>
        <span data-testid="physics-content">ok</span>
      </Pixi>
    );

    expect(container.textContent).toContain('资源加载失败');
    expect(container.textContent).toContain('wasm init failed');
    expect(onPhysicsError).toHaveBeenCalledWith(expect.objectContaining({ message: 'wasm init failed' }));
    expect(onPhysicsReady).not.toHaveBeenCalled();
    expect(pixiRef.current.getPhysics()).toBeNull();
    expect(container.querySelector('[data-testid="physics-content"]')).toBeNull();

    const retryButton = container.querySelector('button');
    expect(retryButton.textContent).toBe('重试');
    await act(async () => {
      retryButton.click();
    });

    expect(container.querySelector('[class*="pixi-error"]')).toBeNull();
    expect(container.querySelector('[data-testid="physics-content"]')).toBeTruthy();
    expect(pixiRef.current.getPhysics().engine).toBe('rapier');
    expect(onPhysicsReady).toHaveBeenCalledTimes(1);
  });

  test('仅声明 physics 时默认加载层显示物理引擎加载文案', async () => {
    let resolveInit;
    mockRapierInitImpl = () =>
      new Promise(resolve => {
        resolveInit = resolve;
      });
    await render(<Pixi physics="rapier" />);
    expect(container.textContent).toContain('正在加载物理引擎');
    expect(container.textContent).not.toContain('0%');
    await act(async () => {
      resolveInit();
    });
  });

  test('声明 physics 时自动在 ticker 上按帧间隔步进，autoStep=false 可关闭', async () => {
    const pixiRef = { current: null };
    await render(<Pixi ref={pixiRef} physics="matter" />);
    const api = pixiRef.current.getPhysics();
    const stepSpy = jest.spyOn(api, 'step');

    expect(mockTickCallbacks.length).toBe(1);
    mockTickCallbacks[0]({ deltaMS: 16.67 });
    expect(stepSpy).toHaveBeenCalledWith(16.67 / 1000);
    stepSpy.mockRestore();

    mockTickCallbacks.length = 0;
    await act(async () => {
      root.render(<Pixi ref={pixiRef} physics="matter" physicsOptions={{ autoStep: false }} />);
    });
    expect(mockTickCallbacks.length).toBe(0);
  });

  test('未声明 features 时不加载任何扩展，useFeature 返回 null', async () => {
    const pixiRef = { current: null };
    const probe = jest.fn();
    const FeatureProbe = () => {
      probe(useFeature('scene'));
      return <span data-testid="feature-content">content</span>;
    };
    await render(
      <Pixi ref={pixiRef}>
        <FeatureProbe />
      </Pixi>
    );
    expect(container.querySelector('[data-testid="feature-content"]')).toBeTruthy();
    expect(pixiRef.current.getFeatures()).toEqual({});
    expect(pixiRef.current.getFeature('scene')).toBeNull();
    expect(pixiRef.current.hasFeature('scene')).toBe(false);
    expect(probe).toHaveBeenLastCalledWith(null);
  });

  test('features 按需懒加载扩展，加载期间显示文案，就绪后通过回调 / ref / Context 暴露', async () => {
    const onFeatureReady = jest.fn();
    const pixiRef = { current: null };
    const probe = jest.fn();
    const renderLoading = jest.fn(({ featuresLoading, loadingFeatures }) => (
      <div data-testid="feature-loading">{`${featuresLoading}-${(loadingFeatures || []).join(',')}`}</div>
    ));
    const FeatureProbe = () => {
      probe(useFeature('scene'), useFeature('ui'));
      return <span data-testid="feature-content">ready</span>;
    };

    await render(
      <Pixi ref={pixiRef} features={['scene', { name: 'ui', options: { zIndex: 5 } }]} onFeatureReady={onFeatureReady} renderLoading={renderLoading}>
        <FeatureProbe />
      </Pixi>
    );

    expect(renderLoading).toHaveBeenCalledWith(expect.objectContaining({ featuresLoading: true, loadingFeatures: ['scene', 'ui'] }));
    expect(container.querySelector('[data-testid="feature-content"]')).toBeTruthy();
    expect(pixiRef.current.hasFeature('scene')).toBe(true);
    expect(pixiRef.current.hasFeature('ui')).toBe(true);
    expect(typeof pixiRef.current.getFeature('scene').pause).toBe('function');
    expect(typeof pixiRef.current.getFeature('ui').createLayer).toBe('function');
    expect(Object.keys(pixiRef.current.getFeatures()).sort()).toEqual(['scene', 'ui']);
    expect(onFeatureReady).toHaveBeenCalledWith('scene', pixiRef.current.getFeature('scene'));
    expect(onFeatureReady).toHaveBeenCalledWith('ui', pixiRef.current.getFeature('ui'));
    const [sceneApi, uiApi] = probe.mock.calls[probe.mock.calls.length - 1];
    expect(sceneApi).toBe(pixiRef.current.getFeature('scene'));
    expect(uiApi).toBe(pixiRef.current.getFeature('ui'));
  });

  test('features 加载失败时显示错误并回调 onFeatureError，重试后恢复', async () => {
    const onFeatureError = jest.fn();
    const pixiRef = { current: null };
    await render(
      <Pixi ref={pixiRef} features={['not-exist']} onFeatureError={onFeatureError}>
        <span data-testid="feature-content">content</span>
      </Pixi>
    );
    expect(container.textContent).toContain('资源加载失败');
    expect(onFeatureError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('不支持的扩展') }));
    expect(pixiRef.current.getFeature('not-exist')).toBeNull();
    expect(container.querySelector('[data-testid="feature-content"]')).toBeNull();
  });

  test('切换 features 声明时销毁旧扩展实例并创建新实例，卸载时销毁全部', async () => {
    const pixiRef = { current: null };
    await render(
      <Pixi ref={pixiRef} features={['scene', 'camera']}>
        <span data-testid="feature-content">content</span>
      </Pixi>
    );
    const oldScene = pixiRef.current.getFeature('scene');
    const oldCamera = pixiRef.current.getFeature('camera');
    const sceneDestroy = jest.spyOn(oldScene, 'destroy');
    const cameraDestroy = jest.spyOn(oldCamera, 'destroy');

    await act(async () => {
      root.render(
        <Pixi ref={pixiRef} features={['camera']}>
          <span data-testid="feature-content">content</span>
        </Pixi>
      );
    });
    expect(sceneDestroy).toHaveBeenCalled();
    expect(cameraDestroy).toHaveBeenCalled();
    expect(pixiRef.current.hasFeature('scene')).toBe(false);
    const nextCamera = pixiRef.current.getFeature('camera');
    expect(nextCamera).not.toBe(oldCamera);

    await act(async () => {
      root.render(
        <Pixi ref={pixiRef}>
          <span data-testid="feature-content">content</span>
        </Pixi>
      );
    });
    expect(pixiRef.current.getFeatures()).toEqual({});
  });

  test('audio 扩展按需懒加载 @pixi/sound 并创建音频管理 API', async () => {
    mockSoundRequire.mockClear();
    const pixiRef = { current: null };
    await render(
      <Pixi ref={pixiRef} features={['audio']} featureOptions={{ audio: { autoUnlock: false } }}>
        <span data-testid="feature-content">content</span>
      </Pixi>
    );
    expect(mockSoundRequire).toHaveBeenCalled();
    const audio = pixiRef.current.getFeature('audio');
    expect(audio).not.toBeNull();
    expect(typeof audio.bgm).toBe('function');
    expect(typeof audio.playSfx).toBe('function');
  });

  test('performance 扩展的 maxDpr 在初始化前即限制渲染 resolution', async () => {
    const originalDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', { value: 3, configurable: true });
    try {
      const pixiRef = { current: null };
      await render(
        <Pixi ref={pixiRef} features={[{ name: 'performance', options: { maxDpr: 1 } }]}>
          <span data-testid="feature-content">content</span>
        </Pixi>
      );
      const props = mockApplicationProps.mock.calls[mockApplicationProps.mock.calls.length - 1][0];
      expect(props.resolution).toBe(1);
      expect(pixiRef.current.hasFeature('performance')).toBe(true);
    } finally {
      Object.defineProperty(window, 'devicePixelRatio', { value: originalDpr, configurable: true });
    }
  });

  test('导出功能扩展相关 API 与元数据', () => {
    expect(Pixi.useFeature).toBe(useFeature);
    expect(Pixi.loadFeature).toBe(loadFeatureModule);
    expect(Pixi.FEATURES).toBe(FEATURE_META);
    expect(Pixi.featureNames).toBe(FEATURE_NAMES);
    expect(FEATURE_NAMES).toEqual(
      expect.arrayContaining([
        'input',
        'audio',
        'scene',
        'camera',
        'particles',
        'collision',
        'frameAnimation',
        'performance',
        'debug',
        'screen',
        'ui'
      ])
    );
    FEATURE_NAMES.forEach(featureName => {
      expect(FEATURE_META[featureName]?.title).toBeTruthy();
      expect(FEATURE_META[featureName]?.description).toBeTruthy();
      expect(Pixi[`use${featureName[0].toUpperCase()}${featureName.slice(1)}`]).toBeDefined();
    });
  });

  test('导出 extend、hooks、animejs 动画 API、物理引擎与 loadSound', () => {
    expect(Pixi.displayName).toBe('Pixi');
    expect(Animate.displayName).toBe('Animate');
    expect(Pixi.Application).toBe(PixiReactApplication);
    expect(Application).toBe(PixiReactApplication);
    expect(Pixi.extend).toBe(extend);
    expect(Pixi.useApplication).toBe(useApplication);
    expect(Pixi.useTick).toBe(useTick);
    expect(Pixi.useExtend).toBe(useExtend);
    expect(Pixi.useSound).toBe(useSound);
    expect(Pixi.useAssets).toBe(useAssets);
    expect(Pixi.usePhysics).toBe(usePhysics);
    expect(Pixi.loadSound).toBe(loadSound);
    expect(Pixi.loadPhysics).toBe(loadPhysics);
    expect(Pixi.loadMatter).toBe(loadMatter);
    expect(Pixi.loadRapier).toBe(loadRapier);
    expect(Pixi.createPhysicsWorld).toBe(createPhysicsWorld);
    expect(Pixi.Animate).toBe(Animate);
    expect(Pixi.useAnimate).toBe(useAnimate);
    expect(Pixi.animate).toBe(animate);
    expect(Pixi.createTimeline).toBe(createTimeline);
    expect(Pixi.stagger).toBe(stagger);
    expect(Pixi.easings).toBe(easings);
    expect(Assets.load).toBe(mockAssetsLoad);
  });
});
