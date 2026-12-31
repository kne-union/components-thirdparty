import { animate, createTimeline, easings, stagger } from './animate';

const createObservablePoint = (x = 1, y = x) => {
  const point = {
    x,
    y,
    set(value, nextY = value) {
      this.x = value;
      this.y = nextY;
    }
  };
  return point;
};

const createTarget = () => ({
  x: 0,
  rotation: 0,
  alpha: 1,
  position: createObservablePoint(100, 200),
  scale: createObservablePoint()
});

describe('Pixi animate (animejs 薄封装)', () => {
  const instances = [];
  const track = instance => {
    instances.push(instance);
    return instance;
  };

  afterEach(() => {
    instances.forEach(instance => instance.cancel());
    instances.length = 0;
  });

  test('直接驱动 Pixi 普通数值属性并支持相对增量 by', () => {
    const target = createTarget();
    const animation = track(animate(target, { rotation: { by: 360 }, x: 100, duration: 1000, ease: 'linear' }));

    animation.seek(500);
    expect(target.rotation).toBeCloseTo(180, 5);
    expect(target.x).toBeCloseTo(50, 5);

    animation.seek(1000);
    expect(target.rotation).toBeCloseTo(360, 5);
    expect(target.x).toBe(100);
  });

  test('透传 animejs 原生语法（字符串相对值 / ease / loop / alternate）', () => {
    const target = createTarget();
    const animation = track(animate(target, { rotation: '+=360', duration: 1000, ease: 'inOutQuad', loop: true, alternate: true }));

    animation.seek(500);
    expect(target.rotation).toBeCloseTo(180, 5);

    animation.seek(1500);
    expect(target.rotation).toBeCloseTo(180, 5);

    animation.seek(2000);
    expect(target.rotation).toBeCloseTo(0, 5);
  });

  test('兼容 easeInOutQuad 别名并支持动态修改 speed', () => {
    const target = createTarget();
    const animation = track(animate(target, { x: 100, duration: 1000, ease: 'easeInOutQuad' }));

    animation.seek(250);
    expect(target.x).toBeCloseTo(12.5, 5);

    animation.speed = 2;
    expect(animation.speed).toBe(2);
  });

  test('speed 参数映射为 animejs playbackRate', () => {
    const target = createTarget();
    const animation = track(animate(target, { x: 100, duration: 1000, ease: 'linear', speed: 2 }));

    expect(animation.speed).toBe(2);
    animation.seek(250);
    expect(target.x).toBeCloseTo(25, 5);
  });

  test('ObservablePoint（scale）通过 set 同步，保持对象引用不变', () => {
    const target = createTarget();
    const originalScale = target.scale;
    const animation = track(animate(target, { scale: { to: 1.4 }, duration: 1000, ease: 'linear' }));

    animation.seek(500);
    expect(target.scale).toBe(originalScale);
    expect(target.scale.x).toBeCloseTo(1.2, 5);
    expect(target.scale.y).toBeCloseTo(1.2, 5);

    animation.seek(1000);
    expect(target.scale.x).toBeCloseTo(1.4, 5);
  });

  test('ObservablePoint（position）保留初始 x / y 并支持数字、对象与数组目标', () => {
    const target = createTarget();
    const animation = track(animate(target, { position: { to: 300 }, duration: 1000, ease: 'linear' }));
    animation.seek(500);
    expect(target.position.x).toBeCloseTo(200, 5);
    expect(target.position.y).toBeCloseTo(250, 5);
    animation.seek(1000);
    expect(target.position.x).toBeCloseTo(300, 5);
    expect(target.position.y).toBeCloseTo(300, 5);

    const target2 = createTarget();
    const animation2 = track(animate(target2, { position: { to: { x: 300, y: 50 } }, duration: 1000, ease: 'linear' }));
    animation2.seek(500);
    expect(target2.position.x).toBeCloseTo(200, 5);
    expect(target2.position.y).toBeCloseTo(125, 5);

    const target3 = createTarget();
    const animation3 = track(animate(target3, { position: { to: [300, 50] }, duration: 1000, ease: 'linear' }));
    animation3.seek(500);
    expect(target3.position.x).toBeCloseTo(200, 5);
    expect(target3.position.y).toBeCloseTo(125, 5);
  });

  test('ObservablePoint 支持 by / from / from+by 与 { x, y } 写法', () => {
    const target = createTarget();
    const animation = track(animate(target, { position: { by: { x: 100, y: -100 } }, duration: 1000, ease: 'linear' }));
    animation.seek(1000);
    expect(target.position.x).toBeCloseTo(200, 5);
    expect(target.position.y).toBeCloseTo(100, 5);

    const target2 = createTarget();
    const animation2 = track(animate(target2, { position: { from: 0, by: 100 }, duration: 1000, ease: 'linear' }));
    animation2.seek(500);
    expect(target2.position.x).toBeCloseTo(50, 5);
    expect(target2.position.y).toBeCloseTo(50, 5);

    const target3 = createTarget();
    const animation3 = track(animate(target3, { position: { x: 0, y: 0 }, duration: 1000, ease: 'linear' }));
    animation3.seek(1000);
    expect(target3.position.x).toBeCloseTo(0, 5);
    expect(target3.position.y).toBeCloseTo(0, 5);
  });

  test('同时补间普通属性与 ObservablePoint 时两者都生效', () => {
    const target = createTarget();
    const animation = track(animate(target, { rotation: { to: 90 }, position: { to: { x: 200, y: 100 } }, duration: 1000, ease: 'linear' }));
    animation.seek(1000);
    expect(target.rotation).toBeCloseTo(90, 5);
    expect(target.position.x).toBeCloseTo(200, 5);
    expect(target.position.y).toBeCloseTo(100, 5);
  });

  test('支持 { from, by } 写法', () => {
    const target = createTarget();
    target.rotation = 5;
    const animation = track(animate(target, { rotation: { from: 0, by: 360 }, duration: 1000, ease: 'linear' }));
    animation.seek(500);
    expect(target.rotation).toBeCloseTo(180, 5);
    animation.seek(1000);
    expect(target.rotation).toBeCloseTo(360, 5);
  });

  test('补全 ease 别名（easeOutBounce 等）并对未知 ease 发出警告', () => {
    const target = createTarget();
    const animation = track(animate(target, { x: 100, duration: 1000, ease: 'easeOutBounce' }));
    animation.seek(500);
    expect(target.x).toBeCloseTo(76.5625, 2);

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const target2 = createTarget();
      const animation2 = track(animate(target2, { x: 100, duration: 1000, ease: 'notARealEase' }));
      animation2.seek(500);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('未知的 ease'));
    } finally {
      warnSpy.mockRestore();
    }
  });

  test('提供 play / pause / restart / stop 控制并暴露 getTarget', () => {
    const target = createTarget();
    const animation = track(animate(target, { rotation: { to: 90 }, duration: 1000, ease: 'linear', autoplay: false }));

    expect(animation.getTarget()).toBe(target);
    animation.seek(500);
    expect(target.rotation).toBeCloseTo(45, 5);

    animation.pause();
    expect(animation.paused).toBe(true);

    animation.restart();
    animation.seek(500);
    expect(target.rotation).toBeCloseTo(45, 5);

    animation.seek(1000);
    expect(target.rotation).toBeCloseTo(90, 5);

    animation.stop();
    expect(animation.cancelled).toBe(true);
  });

  test('导出 animejs 原生 easings / createTimeline / stagger', () => {
    expect(typeof easings.parseEaseString).toBe('function');
    expect(createTimeline).toBeInstanceOf(Function);
    expect(stagger).toBeInstanceOf(Function);
  });
});
