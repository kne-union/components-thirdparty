import { loadFeatureModule, normalizeFeatureEntries, resetFeatureModuleCache, safeTickerCall } from './features/registry';
import * as inputFeature from './features/input';
import * as sceneFeature from './features/scene';
import * as cameraFeature from './features/camera';
import * as audioFeature from './features/audio';
import * as collisionFeature from './features/collision';
import * as frameAnimationFeature from './features/frameAnimation';
import * as particlesFeature from './features/particles';
import * as performanceFeature from './features/performance';
import * as debugFeature from './features/debug';
import * as screenFeature from './features/screen';
import * as uiFeature from './features/ui';
import { Assets } from 'pixi.js';

jest.mock('pixi.js', () => {
  class MockPoint {
    constructor() {
      this.x = 0;
      this.y = 0;
    }
    set(x, y) {
      this.x = x;
      this.y = y;
      return this;
    }
  }
  class MockContainer {
    constructor() {
      this.children = [];
      this.parent = null;
      this.position = new MockPoint();
      this.scale = new MockPoint();
      this.visible = true;
    }
    addChild(child) {
      child.parent = this;
      this.children.push(child);
      return child;
    }
    removeChild(child) {
      const index = this.children.indexOf(child);
      if (index >= 0) {
        this.children.splice(index, 1);
      }
      child.parent = null;
      return child;
    }
    destroy() {
      this.children = [];
      this.parent = null;
    }
  }
  class MockSprite extends MockContainer {
    constructor(texture) {
      super();
      this.texture = texture;
      this.anchor = new MockPoint();
      this.alpha = 1;
      this.tint = 0xffffff;
      this.rotation = 0;
    }
  }
  class MockGraphics extends MockContainer {
    constructor() {
      super();
      this.operations = [];
    }
    circle(...args) {
      this.operations.push(['circle', ...args]);
      return this;
    }
    poly(...args) {
      this.operations.push(['poly', ...args]);
      return this;
    }
    fill(...args) {
      this.operations.push(['fill', ...args]);
      return this;
    }
    stroke(...args) {
      this.operations.push(['stroke', ...args]);
      return this;
    }
    clear() {
      this.operations = [];
      return this;
    }
    moveTo(...args) {
      this.operations.push(['moveTo', ...args]);
      return this;
    }
    lineTo(...args) {
      this.operations.push(['lineTo', ...args]);
      return this;
    }
  }
  return {
    Container: MockContainer,
    Sprite: MockSprite,
    Graphics: MockGraphics,
    Assets: { unload: jest.fn(() => Promise.resolve()) }
  };
});

const createTicker = () => ({
  listeners: new Set(),
  speed: 1,
  started: true,
  add(fn) {
    this.listeners.add(fn);
  },
  remove(fn) {
    this.listeners.delete(fn);
  },
  stop() {
    this.started = false;
  },
  start() {
    this.started = true;
  },
  emit(deltaMS = 16.6667) {
    this.listeners.forEach(fn => fn({ deltaMS }));
  }
});

const createApp = () => {
  const ticker = createTicker();
  return {
    ticker,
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
      resolution: 2,
      resize: jest.fn(),
      generateTexture: jest.fn(() => ({ id: 'generated-texture' }))
    },
    canvas: null
  };
};

const createRuntime = (overrides = {}) => {
  const app = overrides.app || createApp();
  const container = overrides.container || document.createElement('div');
  if (!container.parentNode) {
    document.body.appendChild(container);
  }
  return Object.assign(
    {
      app,
      container,
      canvas: app.canvas,
      getPhysics: () => null,
      getSound: () => null,
      getAssets: () => ({}),
      getFeatures: () => ({})
    },
    overrides
  );
};

describe('Pixi 功能扩展（features）', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('registry：规范化 features 声明并懒加载模块', async () => {
    const entries = normalizeFeatureEntries(['input', { name: 'camera', options: { zoom: 2 } }, 'input', null], {
      camera: { bounds: { x: 0, y: 0, width: 100, height: 100 } },
      input: { keyboard: true }
    });
    expect(entries.map(entry => entry.name)).toEqual(['input', 'camera']);
    expect(entries[0].options).toEqual({ keyboard: true });
    expect(entries[1].options).toEqual({ bounds: { x: 0, y: 0, width: 100, height: 100 }, zoom: 2 });
    expect(normalizeFeatureEntries()).toEqual([]);
    expect(normalizeFeatureEntries('scene')).toEqual([{ name: 'scene', options: {} }]);
    await expect(loadFeatureModule('not-exist')).rejects.toThrow('不支持的扩展');
    const module = await loadFeatureModule('input');
    expect(typeof module.create).toBe('function');
    resetFeatureModuleCache();
    const brokenTicker = {
      remove: () => {
        throw new TypeError("Cannot read properties of null (reading 'next')");
      }
    };
    expect(() => safeTickerCall(brokenTicker, 'remove', () => {})).not.toThrow();
    expect(() => safeTickerCall(null, 'remove')).not.toThrow();
  });

  test('input：键盘状态、wasPressed 消耗与阻止默认行为', () => {
    const runtime = createRuntime();
    const input = inputFeature.create(runtime, { autoPauseOnBlur: false });
    const down = new KeyboardEvent('keydown', { code: 'ArrowLeft', key: 'ArrowLeft', cancelable: true });
    window.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(input.isDown('ArrowLeft')).toBe(true);
    expect(input.wasPressed('ArrowLeft')).toBe(true);
    expect(input.wasPressed('ArrowLeft')).toBe(false);
    const events = [];
    input.on('keydown', payload => events.push(payload.code));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', cancelable: true }));
    expect(events).toEqual(['Space']);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowLeft', key: 'ArrowLeft' }));
    expect(input.isDown('ArrowLeft')).toBe(false);
    expect(input.getKeys()).toEqual(['Space']);
    input.destroy();
    expect(window.dispatchEvent).toBeDefined();
  });

  test('input：指针 tap / drag 手势与虚拟摇杆、按钮 DOM', () => {
    const canvas = document.createElement('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100 });
    const app = createApp();
    app.canvas = canvas;
    const runtime = createRuntime({ app, canvas });
    const input = inputFeature.create(runtime, { autoPauseOnBlur: false });
    const makePointerEvent = (type, clientX, clientY, pointerId = 1) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY });
      Object.defineProperty(event, 'pointerId', { value: pointerId });
      Object.defineProperty(event, 'pointerType', { value: 'touch' });
      return event;
    };
    const taps = [];
    const drags = [];
    input.on('tap', payload => taps.push(payload));
    input.on('dragstart', payload => drags.push(payload));
    input.on('dragend', payload => drags.push(payload));

    canvas.dispatchEvent(makePointerEvent('pointerdown', 10, 10));
    expect(input.isPointerDown()).toBe(true);
    window.dispatchEvent(makePointerEvent('pointerup', 11, 10));
    expect(taps).toHaveLength(1);
    expect(input.isPointerDown()).toBe(false);

    canvas.dispatchEvent(makePointerEvent('pointerdown', 20, 20));
    window.dispatchEvent(makePointerEvent('pointermove', 40, 20));
    window.dispatchEvent(makePointerEvent('pointerup', 40, 20));
    expect(drags.map(item => item.pointer.dragging)).toContain(true);

    const joystick = input.createVirtualJoystick({ size: 100, position: { left: '10px', bottom: '10px' } });
    expect(joystick.element.parentNode).toBe(runtime.container);
    joystick.element.getBoundingClientRect = () => ({ left: 10, top: 10, width: 100, height: 100, right: 110, bottom: 110 });
    joystick.element.dispatchEvent(makePointerEvent('pointerdown', 100, 60, 9));
    expect(joystick.vector.active).toBe(true);
    expect(joystick.vector.x).toBeGreaterThan(0);
    window.dispatchEvent(makePointerEvent('pointerup', 100, 60, 9));
    expect(joystick.vector.active).toBe(false);

    const clicks = [];
    const button = input.createButton({ label: 'A', onClick: () => clicks.push('click'), onDown: () => clicks.push('down') });
    button.element.dispatchEvent(makePointerEvent('pointerdown', 0, 0, 3));
    expect(button.isPressed()).toBe(true);
    button.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clicks).toEqual(['down', 'click']);
    expect(input.getJoysticks()).toHaveLength(1);
    expect(input.getButtons()).toHaveLength(1);
    input.destroy();
    expect(runtime.container.querySelector('button')).toBeNull();
  });

  test('scene：暂停恢复、时间缩放与动画注册联动', () => {
    const app = createApp();
    const runtime = createRuntime({ app });
    const scene = sceneFeature.create(runtime, { autoPauseOnBlur: false });
    const events = [];
    scene.on('change', payload => events.push(payload));
    const controller = {
      paused: false,
      speed: 1,
      pause: jest.fn(() => (controller.paused = true)),
      play: jest.fn(() => (controller.paused = false))
    };
    const unregister = scene.registerAnimation(controller, 2);
    expect(controller.speed).toBe(2);
    scene.pause();
    expect(scene.isPaused()).toBe(true);
    expect(app.ticker.started).toBe(false);
    expect(controller.pause).toHaveBeenCalled();
    scene.setTimeScale(0.5);
    expect(controller.speed).toBe(1);
    expect(app.ticker.speed).toBe(0.5);
    scene.resume();
    expect(app.ticker.started).toBe(true);
    expect(controller.play).toHaveBeenCalled();
    const restarts = [];
    scene.on('restart', () => restarts.push(1));
    scene.restart();
    expect(restarts).toHaveLength(1);
    unregister();
    scene.toggle();
    expect(scene.isPaused()).toBe(true);
    scene.destroy();
    expect(app.ticker.started).toBe(true);
    expect(app.ticker.speed).toBe(1);
    expect(events.length).toBeGreaterThan(0);
  });

  test('camera：位置、缩放、边界、跟随、震动与坐标转换', () => {
    const app = createApp();
    app.screen = { width: 800, height: 600 };
    const runtime = createRuntime({ app });
    const camera = cameraFeature.create(runtime, { x: 100, y: 100, zoom: 2 });
    expect(app.stage.position.x).toBe(800 / 2 - 100 * 2);
    expect(app.stage.position.y).toBe(600 / 2 - 100 * 2);
    expect(app.stage.scale.x).toBe(2);
    expect(camera.worldToScreen(100, 100)).toEqual({ x: 400, y: 300 });
    expect(camera.screenToWorld(400, 300)).toEqual({ x: 100, y: 100 });

    camera.setBounds({ x: 0, y: 0, width: 1000, height: 800 });
    camera.setPosition(-500, -500);
    expect(camera.getPosition()).toEqual({ x: 200, y: 150 });

    const followSource = { x: 600, y: 500 };
    camera.follow(followSource, { lerp: 1 });
    app.ticker.emit(16.6667);
    expect(camera.getPosition()).toEqual({ x: 600, y: 500 });
    camera.setZoom(1);
    camera.zoomTo(2, 1);
    app.ticker.emit(16.6667);
    expect(camera.getZoom()).toBe(2);
    camera.shake(10, 100);
    app.ticker.emit(16.6667);
    camera.stopFollow();
    camera.setWorld(app.stage);
    camera.destroy();
  });

  test('audio：音量/分组/静音/BGM 与解锁', () => {
    const lib = {
      play: jest.fn(() => ({ id: 'instance' })),
      stop: jest.fn(),
      stopAll: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      pauseAll: jest.fn(),
      resumeAll: jest.fn(),
      muteAll: jest.fn(),
      unmuteAll: jest.fn(),
      volume: jest.fn(),
      volumeAll: 1,
      context: { audioContext: { resume: jest.fn() } }
    };
    const runtime = createRuntime({ getSound: () => ({ sound: lib }) });
    const audio = audioFeature.create(runtime, { autoUnlock: false, volume: 0.8, groupVolumes: { sfx: 0.5 } });
    audio.playSfx('jump', { volume: 0.5, group: 'sfx' });
    expect(lib.play).toHaveBeenCalledWith('jump', expect.objectContaining({ volume: 0.2, single: false }));
    audio.bgm('theme');
    expect(lib.play).toHaveBeenLastCalledWith('theme', expect.objectContaining({ loop: true, single: true }));
    audio.bgm('other');
    expect(lib.stop).toHaveBeenCalledWith('theme');
    expect(audio.getBgm()).toBe('other');
    audio.setMuted(true);
    expect(lib.muteAll).toHaveBeenCalled();
    expect(audio.isMuted()).toBe(true);
    audio.toggleMute();
    expect(lib.unmuteAll).toHaveBeenCalled();
    audio.setMasterVolume(0.5);
    expect(audio.getMasterVolume()).toBe(0.5);
    audio.setGroupVolume('sfx', 1);
    expect(audio.getGroupVolume('sfx')).toBe(1);
    expect(audio.unlock()).toBe(true);
    expect(audio.isUnlocked()).toBe(true);
    audio.stopBgm();
    expect(audio.getBgm()).toBeNull();
    audio.destroy();
    expect(lib.stopAll).toHaveBeenCalled();
  });

  test('collision：几何检测、射线、空间哈希、四叉树与像素碰撞回退', () => {
    const collision = collisionFeature.create();
    expect(collision.rectRect({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
    expect(collision.rectRect({ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 20, width: 5, height: 5 })).toBe(false);
    expect(collision.circleRect({ x: 5, y: 5, radius: 4 }, { x: 0, y: 0, width: 10, height: 10 })).toBe(true);
    expect(collision.circleCircle({ x: 0, y: 0, radius: 5 }, { x: 8, y: 0, radius: 5 })).toBe(true);
    expect(collision.pointInRect({ x: 5, y: 5 }, { x: 0, y: 0, width: 10, height: 10 })).toBe(true);
    expect(collision.pointInCircle({ x: 3, y: 4 }, { x: 0, y: 0, radius: 5 })).toBe(true);
    const hit = collision.rayAabb({ x: 0, y: 5 }, { x: 1, y: 0 }, { x: 10, y: 0, width: 10, height: 10 }, 100);
    expect(hit).toEqual({ distance: 10, point: { x: 10, y: 5 }, normal: { x: -1, y: 0 } });
    expect(collision.rayAabb({ x: 0, y: 50 }, { x: 1, y: 0 }, { x: 10, y: 0, width: 10, height: 10 }, 100)).toBeNull();

    const hash = collision.createSpatialHash({ cellSize: 10 });
    hash.insert('a', { x: 0, y: 0, width: 5, height: 5 });
    hash.insert('b', { x: 30, y: 30, width: 5, height: 5 });
    expect(hash.queryRect(0, 0, 10, 10)).toEqual(['a']);
    expect(hash.queryPoint(31, 31)).toEqual(['b']);
    hash.update('a', { x: 35, y: 35, width: 5, height: 5 });
    expect(hash.queryRect(0, 0, 10, 10)).toEqual([]);
    expect(hash.size).toBe(2);
    hash.remove('a');
    expect(hash.size).toBe(1);

    const tree = collision.createQuadtree({ x: 0, y: 0, width: 100, height: 100, maxObjects: 1 });
    for (let index = 0; index < 6; index += 1) {
      tree.insert(index, { x: index * 10, y: index * 10, width: 4, height: 4 });
    }
    expect(tree.queryRect(0, 0, 20, 20).sort()).toEqual([0, 1]);
    expect(tree.queryRect(40, 40, 20, 20)).toEqual([4, 5]);
    tree.clear();
    expect(tree.queryRect(0, 0, 100, 100)).toEqual([]);

    const spriteA = {
      getBounds: () => ({ x: 0, y: 0, width: 10, height: 10 }),
      getLocalBounds: () => ({ x: 0, y: 0, width: 10, height: 10 }),
      texture: null
    };
    const spriteB = {
      getBounds: () => ({ x: 5, y: 5, width: 10, height: 10 }),
      getLocalBounds: () => ({ x: 0, y: 0, width: 10, height: 10 }),
      texture: null
    };
    expect(collision.pixelHitTest(spriteA, spriteB)).toBe(true);
    expect(collision.pixelHitTest(spriteA, { ...spriteB, getBounds: () => ({ x: 50, y: 50, width: 10, height: 10 }) })).toBe(false);
  });

  test('frameAnimation：帧推进、循环、完成、跳帧与暂停', () => {
    const app = createApp();
    const runtime = createRuntime({ app });
    const animation = frameAnimationFeature.create(runtime);
    const frames = [
      { id: 0, width: 1, height: 1 },
      { id: 1, width: 1, height: 1 },
      { id: 2, width: 1, height: 1 }
    ];
    const target = { texture: null };
    const onComplete = jest.fn();
    const onFrame = jest.fn();
    const controller = animation.create(target, { frames, fps: 10, loop: false, onComplete, onFrame });
    expect(controller.isPlaying).toBe(true);
    expect(target.texture).toBe(frames[0]);
    app.ticker.emit(100);
    expect(controller.currentFrame).toBe(1);
    app.ticker.emit(100);
    expect(controller.currentFrame).toBe(2);
    app.ticker.emit(100);
    expect(controller.isPlaying).toBe(false);
    expect(controller.isFinished).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
    controller.gotoAndStop(0);
    expect(target.texture).toBe(frames[0]);
    expect(controller.currentFrame).toBe(0);
    controller.gotoAndPlay(1);
    app.ticker.emit(100);
    expect(controller.currentFrame).toBe(2);
    controller.setSpeed(2);
    controller.setFps(20);
    controller.pause();
    app.ticker.emit(1000);
    expect(controller.currentFrame).toBe(2);
    controller.destroy();
    animation.destroy();
  });

  test('particles：发射器生命周期、对象池复用与通用对象池', () => {
    const app = createApp();
    const runtime = createRuntime({ app });
    const particles = particlesFeature.create(runtime);
    const emitter = particles.createEmitter({ x: 10, y: 20, rate: 0, lifetime: 0.5, speed: 0, maxParticles: 5 });
    emitter.burst(3);
    expect(emitter.activeCount).toBe(3);
    expect(emitter.container.children).toHaveLength(3);
    app.ticker.emit(600);
    expect(emitter.activeCount).toBe(0);
    expect(emitter.poolSize).toBe(3);
    emitter.start();
    emitter.setConfig({ rate: 10 });
    app.ticker.emit(250);
    expect(emitter.activeCount).toBeGreaterThan(0);
    emitter.stop();
    emitter.clear();
    expect(emitter.activeCount).toBe(0);
    emitter.destroy();

    const pool = particles.createPool({
      create: () => ({ value: 0 }),
      reset: (item, value) => {
        item.value = value;
      },
      max: 2
    });
    const first = pool.acquire(1);
    const second = pool.acquire(2);
    expect(pool.acquire(3)).toBeNull();
    expect(pool.created).toBe(2);
    pool.release(first);
    expect(pool.available).toBe(1);
    const reused = pool.acquire(5);
    expect(reused).toBe(first);
    expect(reused.value).toBe(5);
    pool.release(second);
    pool.destroy();
    particles.destroy();
  });

  test('performance：DPR 调整、FPS 监控、裁剪与资源卸载', async () => {
    const app = createApp();
    const container = document.createElement('div');
    const runtime = createRuntime({ app, container, getAssets: () => ({ hero: 'x', bgm: 'y' }) });
    const performance = performanceFeature.create(runtime, { maxDpr: 1 });
    expect(app.renderer.resize).toHaveBeenCalledWith(200, 100, 1);
    performance.setMaxDpr(2);
    expect(performance.getMaxDpr()).toBe(2);

    const monitor = performance.createMonitor({ sampleWindow: 100, overlay: true });
    app.ticker.emit(50);
    app.ticker.emit(50);
    expect(monitor.fps).toBe(20);
    expect(monitor.element.textContent).toContain('FPS');
    monitor.destroy();

    const childA = { visible: true, getBounds: () => ({ x: 0, y: 0, width: 20, height: 20 }) };
    const childB = { visible: true, getBounds: () => ({ x: 500, y: 500, width: 20, height: 20 }) };
    app.stage.children = [childA, childB];
    const culler = performance.createCuller({ container: app.stage });
    expect(childA.visible).toBe(true);
    expect(childB.visible).toBe(false);
    culler.destroy();

    Assets.unload.mockImplementation(() => Promise.resolve());
    const results = await performance.unload(['hero']);
    expect(results).toEqual([true]);
    const allResults = await performance.unloadAll();
    expect(allResults).toEqual([true, true]);
    performance.destroy();
  });

  test('debug：碰撞体、网格与 FPS 面板', () => {
    const app = createApp();
    const container = document.createElement('div');
    const runtime = createRuntime({ app, container });
    const debug = debugFeature.create(runtime);
    const physics = {
      getDebugShapes: () => [
        { shape: 'circle', x: 10, y: 20, radius: 5, isSensor: false },
        { shape: 'rectangle', x: 50, y: 60, angle: 0, width: 20, height: 10, isStatic: true }
      ]
    };
    const colliders = debug.showColliders(physics);
    expect(colliders.graphics.operations.some(item => item[0] === 'circle')).toBe(true);
    expect(colliders.graphics.operations.some(item => item[0] === 'poly')).toBe(true);
    colliders.destroy();
    const grid = debug.showGrid({ x: 0, y: 0, width: 100, height: 100, size: 50 });
    expect(grid.graphics.operations.length).toBeGreaterThan(0);
    grid.destroy();
    const stats = debug.showStats({ sampleWindow: 100 });
    app.ticker.emit(100);
    expect(stats.element.textContent).toContain('FPS');
    stats.destroy();
    debug.destroy();
  });

  test('screen：触屏样式、横竖屏提示与全屏/字体方法', async () => {
    const app = createApp();
    const container = document.createElement('div');
    const runtime = createRuntime({ app, container });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 400 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    const screen = screenFeature.create(runtime, { orientation: 'landscape', orientationMessage: '请横屏' });
    expect(container.style.touchAction).toBe('none');
    expect(screen.getOrientation()).toBe('portrait');
    expect(container.textContent).toContain('请横屏');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });
    window.dispatchEvent(new Event('resize'));
    expect(container.textContent).not.toContain('请横屏');
    expect(screen.isFullscreen()).toBe(false);
    expect(await screen.exitFullscreen()).toBe(false);
    const fonts = await screen.loadFonts([{ family: 'Test', url: '/test.woff2' }]);
    expect(Array.isArray(fonts)).toBe(true);
    const unsubscribe = screen.onOrientationChange(() => {});
    unsubscribe();
    screen.destroy();
    expect(container.style.touchAction).toBe('');
  });

  test('screen：全屏时容器铺满并调整渲染器尺寸，退出后恢复', async () => {
    const app = createApp();
    const container = document.createElement('div');
    container.style.width = '640px';
    container.style.height = '360px';
    let fullscreenElement = null;
    let clientWidth = 640;
    let clientHeight = 360;
    Object.defineProperty(container, 'clientWidth', { configurable: true, get: () => clientWidth });
    Object.defineProperty(container, 'clientHeight', { configurable: true, get: () => clientHeight });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreenElement });
    container.requestFullscreen = jest.fn(async () => {
      fullscreenElement = container;
      clientWidth = 1920;
      clientHeight = 1080;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    document.exitFullscreen = jest.fn(async () => {
      fullscreenElement = null;
      clientWidth = 640;
      clientHeight = 360;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    const runtime = createRuntime({ app, container });
    const screen = screenFeature.create(runtime);
    expect(await screen.toggleFullscreen()).toBe(true);
    expect(screen.isFullscreen()).toBe(true);
    expect(container.style.width).toBe('100%');
    expect(container.style.height).toBe('100%');
    expect(app.renderer.resize).toHaveBeenCalledWith(1920, 1080, 2);
    expect(await screen.toggleFullscreen()).toBe(true);
    expect(screen.isFullscreen()).toBe(false);
    expect(container.style.width).toBe('640px');
    expect(container.style.height).toBe('360px');
    expect(app.renderer.resize).toHaveBeenLastCalledWith(640, 360, 2);
    screen.destroy();
    delete document.fullscreenElement;
    delete document.exitFullscreen;
  });

  test('screen：resizeOnFullscreen 为 false 时不干预容器与渲染尺寸', async () => {
    const app = createApp();
    const container = document.createElement('div');
    let fullscreenElement = null;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreenElement });
    container.requestFullscreen = jest.fn(async () => {
      fullscreenElement = container;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    const runtime = createRuntime({ app, container });
    const screen = screenFeature.create(runtime, { resizeOnFullscreen: false });
    await screen.enterFullscreen();
    expect(container.style.width).toBe('');
    expect(app.renderer.resize).not.toHaveBeenCalled();
    screen.destroy();
    delete document.fullscreenElement;
  });

  test('ui：HUD 层、按钮、进度条与文本', () => {
    const runtime = createRuntime();
    const ui = uiFeature.create(runtime);
    const layer = ui.createLayer({ position: 'top-left' });
    expect(layer.element.parentNode).toBe(runtime.container);
    const flowText = ui.createText({ text: '流式文本', layer, position: 'static' });
    expect(flowText.element.style.position).toBe('static');
    expect(flowText.element.parentNode).toBe(layer.element);
    flowText.destroy();
    const clicks = [];
    const button = ui.createButton({ label: '开始', onClick: () => clicks.push('start') });
    button.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clicks).toEqual(['start']);
    button.setLabel('暂停');
    expect(button.element.textContent).toBe('暂停');
    button.setDisabled(true);
    expect(button.element.disabled).toBe(true);
    const bar = ui.createProgressBar({ value: 25, max: 100 });
    expect(bar.element.firstChild.style.width).toBe('25%');
    bar.setValue(80);
    expect(bar.element.firstChild.style.width).toBe('80%');
    bar.setMax(200);
    expect(bar.element.firstChild.style.width).toBe('40%');
    const text = ui.createText({ text: '得分 0' });
    text.setText('得分 10');
    expect(text.element.textContent).toBe('得分 10');
    text.destroy();
    bar.destroy();
    button.destroy();
    layer.destroy();
    ui.destroy();
  });
});
