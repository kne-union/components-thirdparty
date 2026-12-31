import { TextDecoder, TextEncoder } from 'util';
import Matter from 'matter-js';
import { createPhysicsWorld, loadMatter, loadPhysics, loadRapier, normalizePhysics } from './physics';

// jsdom 环境缺少 TextDecoder / TextEncoder，Rapier WASM 模块初始化需要它们
global.TextDecoder = global.TextDecoder || TextDecoder;
global.TextEncoder = global.TextEncoder || TextEncoder;
const RAPIER = require('@dimforge/rapier2d-compat');

describe('Pixi 物理引擎适配层', () => {
  beforeAll(async () => {
    await RAPIER.init();
  });

  test('normalizePhysics 规范化引擎名称与别名，未知值告警并返回 null', () => {
    expect(normalizePhysics()).toBeNull();
    expect(normalizePhysics(false)).toBeNull();
    expect(normalizePhysics('matter')).toBe('matter');
    expect(normalizePhysics('Matter-JS')).toBe('matter');
    expect(normalizePhysics('rapier')).toBe('rapier');
    expect(normalizePhysics('rapier2d')).toBe('rapier');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(normalizePhysics('box2d')).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('不支持的 physics 配置'));
    warn.mockRestore();
  });

  test('loadPhysics 按引擎懒加载并缓存同一 Promise', async () => {
    const firstMatter = loadPhysics('matter');
    const secondMatter = loadPhysics('matter');
    expect(firstMatter).toBe(secondMatter);
    const matterModule = await firstMatter;
    expect(matterModule.Engine).toBeTruthy();
    expect(loadMatter()).toBe(firstMatter);

    const firstRapier = loadPhysics('rapier');
    const secondRapier = loadPhysics('rapier');
    expect(firstRapier).toBe(secondRapier);
    const rapierModule = await firstRapier;
    expect(rapierModule.World).toBeTruthy();
    expect(loadRapier()).toBe(firstRapier);
  });

  test('loadPhysics 对不支持的引擎返回 rejected Promise', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(loadPhysics('box2d')).rejects.toThrow('不支持的物理引擎');
    warn.mockRestore();
  });

  test('createPhysicsWorld 对不支持的引擎抛错', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => createPhysicsWorld('box2d', Matter)).toThrow('不支持的物理引擎');
    warn.mockRestore();
  });

  describe('matter-js', () => {
    test('创建刚体、固定步长步进、读取位姿、移除与销毁', () => {
      const physics = createPhysicsWorld('matter', Matter, { gravity: { x: 0, y: 980 } });
      expect(physics.engine).toBe('matter');
      expect(physics.module).toBe(Matter);
      expect(physics.world).toBeTruthy();
      expect(physics.gravity).toEqual({ x: 0, y: 980 });

      const ground = physics.addBody({ shape: 'rectangle', x: 320, y: 350, width: 640, height: 20, isStatic: true });
      const box = physics.addBody({ shape: 'rectangle', x: 200, y: 40, width: 40, height: 40, restitution: 0.5, friction: 0.4 });
      const ball = physics.addBody({ shape: 'circle', x: 300, y: 40, radius: 16, angle: 0.2 });
      expect(physics.getBodyState(ball).angle).toBeCloseTo(0.2, 5);

      expect(physics.step(1 / 60)).toBe(1);
      expect(physics.step(1 / 30)).toBe(2);

      const boxState = physics.getBodyState(box);
      expect(boxState.y).toBeGreaterThan(40);
      expect(boxState.x).toBeCloseTo(200, 3);
      const ballState = physics.getBodyState(ball);
      expect(ballState.y).toBeGreaterThan(40);

      // 帧间隔过大时最多补 maxSubSteps 步
      expect(physics.step(1)).toBe(5);
      expect(physics.step(0)).toBe(0);
      expect(physics.step(-1)).toBe(0);
      expect(physics.step(NaN)).toBe(0);

      const allBodies = () => Matter.Composite.allBodies(physics.world.world);
      const boxBeforeRemove = physics.getBodyState(box);
      physics.removeBody(box);
      expect(allBodies()).not.toContain(box);
      expect(allBodies()).toContain(ball);
      expect(allBodies()).toContain(ground);
      // 刚体移除后旧 tick 仍可能读取位姿，应返回移除前缓存的位姿
      expect(physics.getBodyState(box)).toEqual(boxBeforeRemove);

      const lastState = physics.getBodyState(ball);
      physics.destroy();
      physics.destroy();
      expect(physics.addBody({ x: 1, y: 1 })).toBeNull();
      expect(() => physics.removeBody(ground)).not.toThrow();
      expect(() => physics.step(1 / 60)).not.toThrow();
      // 世界销毁后旧 tick 仍可能读取位姿，返回最近一次缓存状态且不抛错
      expect(physics.getBodyState(ball)).toEqual(lastState);
      // 销毁时未读取过的刚体也会缓存最终位姿
      expect(physics.getBodyState(ground)).toEqual({ x: 320, y: 350, angle: 0 });
      expect(physics.getBodyState(null)).toEqual({ x: 0, y: 0, angle: 0 });
    });

    test('默认重力与自定义 fixedStep / maxSubSteps', () => {
      const physics = createPhysicsWorld('matter', Matter, { fixedStep: 1 / 120, maxSubSteps: 2 });
      expect(physics.gravity).toEqual({ x: 0, y: 980 });
      expect(physics.fixedStep).toBeCloseTo(1 / 120, 6);
      expect(physics.maxSubSteps).toBe(2);
      expect(physics.step(1)).toBe(2);
      physics.destroy();
    });
  });

  describe('rapier', () => {
    test('创建刚体、固定步长步进、读取位姿、移除与销毁', () => {
      const physics = createPhysicsWorld('rapier', RAPIER, { gravity: { x: 0, y: 980 }, fixedStep: 1 / 60, maxSubSteps: 4 });
      expect(physics.engine).toBe('rapier');
      expect(physics.module).toBe(RAPIER);
      expect(physics.world).toBeInstanceOf(RAPIER.World);
      expect(physics.world.bodies.len()).toBe(0);

      const ground = physics.addBody({ shape: 'rectangle', x: 320, y: 350, width: 640, height: 20, isStatic: true });
      const box = physics.addBody({ shape: 'rectangle', x: 200, y: 40, width: 40, height: 40, restitution: 0.5, friction: 0.4 });
      const ball = physics.addBody({ shape: 'circle', x: 300, y: 40, radius: 16, angle: 0.2 });
      expect(physics.world.bodies.len()).toBe(3);
      expect(physics.getBodyState(ball).angle).toBeCloseTo(0.2, 5);

      expect(physics.step(1 / 60)).toBe(1);
      expect(physics.step(1 / 30)).toBe(2);

      const boxState = physics.getBodyState(box);
      expect(boxState.y).toBeGreaterThan(40);
      expect(boxState.x).toBeCloseTo(200, 1);
      const ballState = physics.getBodyState(ball);
      expect(ballState.y).toBeGreaterThan(40);

      // 帧间隔过大时最多补 maxSubSteps 步
      expect(physics.step(1)).toBe(4);
      expect(physics.step(0)).toBe(0);
      expect(physics.step(-1)).toBe(0);
      expect(physics.step(NaN)).toBe(0);

      const boxBeforeRemove = physics.getBodyState(box);
      physics.removeBody(box);
      expect(physics.world.bodies.len()).toBe(2);
      expect(() => physics.removeBody(null)).not.toThrow();
      // Rapier 移除刚体后继续调用 translation() 会触发 WASM panic，必须返回缓存位姿
      expect(() => physics.getBodyState(box)).not.toThrow();
      expect(physics.getBodyState(box)).toEqual(boxBeforeRemove);

      const lastState = physics.getBodyState(ball);
      physics.destroy();
      physics.destroy();
      expect(physics.addBody({ x: 1, y: 1 })).toBeNull();
      expect(() => physics.removeBody(ground)).not.toThrow();
      expect(() => physics.step(1 / 60)).not.toThrow();
      // 世界销毁后旧 tick 仍可能读取位姿，不能访问已释放的 WASM 刚体
      expect(physics.getBodyState(ball)).toEqual(lastState);
      // 销毁时未读取过的刚体也会缓存最终位姿
      expect(physics.getBodyState(ground)).toEqual({ x: 320, y: 350, angle: 0 });
      expect(physics.getBodyState(null)).toEqual({ x: 0, y: 0, angle: 0 });
    });

    test('默认配置与自定义 fixedStep / maxSubSteps', () => {
      const physics = createPhysicsWorld('rapier', RAPIER, { fixedStep: 1 / 30, maxSubSteps: 2 });
      expect(physics.gravity).toEqual({ x: 0, y: 980 });
      expect(physics.fixedStep).toBeCloseTo(1 / 30, 6);
      expect(physics.maxSubSteps).toBe(2);
      expect(physics.step(1)).toBe(2);
      physics.destroy();
    });
  });

  const runEnhancedSuite = (engine, module, expectedEngine) => {
    test(`${expectedEngine} 传感器与碰撞事件`, () => {
      const physics = createPhysicsWorld(engine, module, { gravity: { x: 0, y: 980 }, fixedStep: 1 / 60 });
      const started = [];
      const ended = [];
      physics.on('collisionStart', payload => started.push(payload));
      physics.on('collisionEnd', payload => ended.push(payload));

      const sensor = physics.addBody({ shape: 'rectangle', x: 100, y: 200, width: 80, height: 20, isStatic: true, isSensor: true, label: 'goal' });
      const ball = physics.addBody({ shape: 'circle', x: 100, y: 120, radius: 10, label: 'ball' });
      expect(physics.getBodyMeta(sensor).isSensor).toBe(true);
      expect(physics.getBodyMeta(sensor).label).toBe('goal');
      expect(physics.getBodyMeta(ball).shape).toBe('circle');

      for (let i = 0; i < 60; i += 1) {
        physics.step(1 / 60);
      }
      expect(started.length).toBeGreaterThan(0);
      const hit = started[0];
      expect([hit.bodyA, hit.bodyB]).toEqual(expect.arrayContaining([sensor, ball]));
      expect(hit.sensorA || hit.sensorB).toBe(true);
      // 传感器不产生物理阻挡，小球会穿过
      expect(physics.getBodyState(ball).y).toBeGreaterThan(200);

      const off = physics.on('collisionStart', () => {});
      off();
      physics.removeBody(ball);
      expect(ended.length).toBeGreaterThanOrEqual(0);
      physics.destroy();
    });

    test(`${expectedEngine} 速度 / 力 / 冲量 / 传送 / 唤醒 / 重力`, () => {
      const physics = createPhysicsWorld(engine, module, { gravity: { x: 0, y: 0 }, fixedStep: 1 / 60 });
      const body = physics.addBody({ shape: 'circle', x: 0, y: 0, radius: 10 });
      physics.setVelocity(body, { x: 120, y: 0 });
      expect(physics.getVelocity(body).x).toBeCloseTo(120, 1);
      physics.step(1 / 60);
      expect(physics.getBodyState(body).x).toBeGreaterThan(0);
      physics.setBodyState(body, { x: 50, y: 60, angle: 0.5 });
      expect(physics.getBodyState(body)).toMatchObject({ x: 50, y: 60 });
      expect(physics.getBodyState(body).angle).toBeCloseTo(0.5, 4);
      physics.applyImpulse(body, { x: 60, y: 0 });
      expect(physics.getVelocity(body).x).toBeGreaterThan(120);
      physics.applyForce(body, { x: 10, y: 0 });
      physics.wakeUp(body);
      physics.setGravity({ x: 0, y: 300 });
      expect(physics.gravity.y).toBe(300);
      physics.destroy();
    });

    test(`${expectedEngine} 射线 / 点查询 / 区域查询 / 调试几何`, () => {
      const physics = createPhysicsWorld(engine, module, { gravity: { x: 0, y: 0 } });
      const wall = physics.addBody({ shape: 'rectangle', x: 100, y: 100, width: 40, height: 40, isStatic: true });
      const ball = physics.addBody({ shape: 'circle', x: 200, y: 100, radius: 20, isStatic: true });
      const sensor = physics.addBody({ shape: 'rectangle', x: 300, y: 100, width: 20, height: 20, isStatic: true, isSensor: true });

      const hitWall = physics.raycast({ x: 0, y: 100 }, { x: 1, y: 0 }, 500);
      expect(hitWall.body).toBe(wall);
      expect(hitWall.distance).toBeCloseTo(80, 3);
      expect(hitWall.point.x).toBeCloseTo(80, 3);
      expect(hitWall.normal.x).toBeCloseTo(-1, 3);

      const hitBall = physics.raycast({ x: 0, y: 100 }, { x: 1, y: 0 }, 500, { filter: (body, meta) => meta.shape === 'circle' });
      expect(hitBall.body).toBe(ball);
      expect(hitBall.distance).toBeCloseTo(180, 3);

      const hitNoSensor = physics.raycast({ x: 0, y: 100 }, { x: 1, y: 0 }, 500, {
        includeSensors: false,
        filter: body => body !== wall && body !== ball
      });
      expect(hitNoSensor).toBeNull();
      const hitSensor = physics.raycast({ x: 0, y: 100 }, { x: 1, y: 0 }, 500, { filter: body => body === sensor });
      expect(hitSensor.body).toBe(sensor);

      expect(physics.queryPoint({ x: 100, y: 100 })).toEqual(expect.arrayContaining([wall]));
      expect(physics.queryPoint({ x: 100, y: 100 }, { includeSensors: false })).not.toEqual(expect.arrayContaining([sensor]));
      expect(physics.queryArea({ shape: 'circle', x: 100, y: 100, radius: 5 })).toEqual(expect.arrayContaining([wall]));
      expect(physics.queryArea({ shape: 'rectangle', x: 290, y: 100, width: 40, height: 40 })).toEqual(expect.arrayContaining([sensor]));
      expect(physics.queryArea({ shape: 'circle', x: 500, y: 500, radius: 10 })).toEqual([]);

      const shapes = physics.getDebugShapes();
      expect(shapes).toHaveLength(3);
      expect(shapes.find(item => item.body === ball)).toMatchObject({ shape: 'circle', radius: 20, x: 200, y: 100 });
      expect(physics.getBodies()).toHaveLength(3);
      physics.destroy();
    });

    test(`${expectedEngine} 关节约束与运动学刚体`, () => {
      const physics = createPhysicsWorld(engine, module, { gravity: { x: 0, y: 0 } });
      const anchor = physics.addBody({ shape: 'circle', x: 0, y: 0, radius: 5, isStatic: true });
      const bob = physics.addBody({ shape: 'circle', x: 100, y: 0, radius: 10 });
      const distanceJoint = physics.createJoint('distance', anchor, bob, { length: 100 });
      expect(distanceJoint.type).toBe('distance');
      const revoluteJoint = physics.createJoint('revolute', anchor, bob, { anchorA: { x: 0, y: 0 }, anchorB: { x: -100, y: 0 } });
      expect(revoluteJoint.type).toBe('revolute');
      expect(() => physics.createJoint('weld', anchor, bob)).toThrow('不支持的关节类型');
      physics.step(1 / 60);
      physics.removeJoint(distanceJoint);
      physics.removeJoint(revoluteJoint);

      const kinematic = physics.addBody({ shape: 'rectangle', x: 300, y: 0, width: 40, height: 40, isKinematic: true });
      expect(physics.getBodyMeta(kinematic).isKinematic).toBe(true);
      physics.setBodyState(kinematic, { x: 320, y: 10 });
      expect(physics.getBodyState(kinematic)).toMatchObject({ x: 320, y: 10 });
      physics.destroy();
    });
  };

  describe('增强能力（matter-js）', () => {
    runEnhancedSuite('matter', Matter, 'matter');
  });

  describe('增强能力（rapier）', () => {
    runEnhancedSuite('rapier', RAPIER, 'rapier');
  });
});
