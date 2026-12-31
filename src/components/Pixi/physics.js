// 物理引擎按需懒加载：仅当组件声明 physics="matter" | "rapier" 时才动态 import 对应引擎
// 模块级缓存保证整个应用只加载一次；失败后清空缓存以便重试
const createLazyLoader = loader => {
  let promise = null;
  const load = () => {
    if (!promise) {
      promise = loader().catch(error => {
        promise = null;
        throw error;
      });
    }
    return promise;
  };
  // 供测试或特殊场景重置模块级缓存，失败重试由 catch 内部自动清空
  load.reset = () => {
    promise = null;
  };
  return load;
};

/** 懒加载 matter-js，返回含 Engine / Bodies / Composite 的模块对象 */
export const loadMatter = createLazyLoader(() =>
  import('matter-js').then(module => {
    const matter = module?.default?.Engine ? module.default : module;
    if (!matter?.Engine) {
      throw new Error('matter-js 加载失败：未找到 Engine');
    }
    return matter;
  })
);

/** 懒加载 @dimforge/rapier2d-compat 并完成 WASM 初始化，返回 RAPIER 模块对象 */
export const loadRapier = createLazyLoader(() =>
  import('@dimforge/rapier2d-compat').then(async module => {
    const rapier = module?.default?.World ? module.default : module;
    if (!rapier?.init) {
      throw new Error('@dimforge/rapier2d-compat 加载失败：未找到 init');
    }
    await rapier.init();
    return rapier;
  })
);

const PHYSICS_ENGINE_ALIASES = {
  matter: 'matter',
  'matter-js': 'matter',
  matterjs: 'matter',
  rapier: 'rapier',
  rapier2d: 'rapier',
  'rapier-2d': 'rapier',
  'rapier2d-compat': 'rapier'
};

/** 规范化 physics 声明，支持 "matter" / "rapier" 及常见别名，未声明返回 null */
export const normalizePhysics = physics => {
  if (!physics) {
    return null;
  }
  const key = typeof physics === 'string' ? physics.trim().toLowerCase() : '';
  const engine = PHYSICS_ENGINE_ALIASES[key];
  if (!engine) {
    console.warn(`[Pixi] 不支持的 physics 配置：${String(physics)}，可选值为 "matter" 或 "rapier"`);
    return null;
  }
  return engine;
};

/** 按引擎名称懒加载对应模块，返回带模块级缓存的 Promise */
export const loadPhysics = engine => {
  const normalized = normalizePhysics(engine);
  if (normalized === 'matter') {
    return loadMatter();
  }
  if (normalized === 'rapier') {
    return loadRapier();
  }
  return Promise.reject(new Error(`[Pixi] 不支持的物理引擎：${String(engine)}`));
};

// 统一使用 PixiJS 像素坐标系（y 向下），默认重力 980 像素/秒² 接近真实重力手感
const DEFAULT_GRAVITY = { x: 0, y: 980 };
const DEFAULT_FIXED_STEP = 1 / 60;
const DEFAULT_MAX_SUB_STEPS = 5;
const STEP_EPSILON = 1e-9;
const DEFAULT_COLLISION_CATEGORY = 1;
const DEFAULT_COLLISION_MASK = 0xffff;
// Matter 内部速度单位为「每 1/60 秒的位移」，换算为像素/秒
const MATTER_VELOCITY_SCALE = 60;

/** 固定步长累积器：按 fixedStep 拆分帧间隔，最多补 maxSubSteps 步，避免掉帧导致穿透或爆炸 */
const createFixedStepper = ({ fixedStep, maxSubSteps, advance }) => {
  let accumulator = 0;
  return deltaSeconds => {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      return 0;
    }
    accumulator += Math.min(deltaSeconds, fixedStep * maxSubSteps);
    let steps = 0;
    while (accumulator + STEP_EPSILON >= fixedStep && steps < maxSubSteps) {
      advance(fixedStep);
      accumulator = Math.max(0, accumulator - fixedStep);
      steps += 1;
    }
    return steps;
  };
};

const normalizeBodyDescriptor = (descriptor = {}) => {
  const { shape = 'rectangle', x = 0, y = 0, width = 40, height = width, radius = width / 2 } = descriptor;
  return Object.assign({}, descriptor, {
    shape: shape === 'circle' ? 'circle' : 'rectangle',
    x,
    y,
    width,
    height,
    radius
  });
};

const normalizeBodyMeta = descriptor => {
  const { shape, width, height, radius, isStatic = false, isKinematic = false, isSensor = false, label } = descriptor;
  const collisionCategory = (descriptor.collisionCategory ?? DEFAULT_COLLISION_CATEGORY) & 0xffff;
  const collisionMask = (descriptor.collisionMask ?? DEFAULT_COLLISION_MASK) & 0xffff;
  return {
    shape,
    width,
    height,
    radius,
    isStatic: Boolean(isStatic),
    isKinematic: Boolean(isKinematic),
    isSensor: Boolean(isSensor),
    collisionCategory,
    collisionMask,
    label
  };
};

const createEventBus = () => {
  const listeners = new Map();
  const on = (event, handler) => {
    if (typeof handler !== 'function') {
      return () => {};
    }
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event).add(handler);
    return () => off(event, handler);
  };
  const off = (event, handler) => {
    listeners.get(event)?.delete(handler);
  };
  const emit = (event, payload) => {
    const handlers = listeners.get(event);
    if (!handlers) {
      return;
    }
    handlers.forEach(handler => {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[Pixi] 物理事件 ${event} 回调执行失败`, error);
      }
    });
  };
  const clear = () => listeners.clear();
  return { on, off, emit, clear };
};

// ---------------- 统一几何工具（射线 / 点查询 / 区域查询 / 调试共用） ----------------

const rotateVector = (x, y, angle) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
};

const toLocalPoint = (px, py, state) => {
  const dx = px - state.x;
  const dy = py - state.y;
  const cos = Math.cos(state.angle);
  const sin = Math.sin(state.angle);
  return { x: dx * cos + dy * sin, y: -dx * sin + dy * cos };
};

const toLocalVector = (vx, vy, angle) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: vx * cos + vy * sin, y: -vx * sin + vy * cos };
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const pointInShape = (px, py, state, meta) => {
  if (meta.shape === 'circle') {
    return Math.hypot(px - state.x, py - state.y) <= meta.radius;
  }
  const local = toLocalPoint(px, py, state);
  return Math.abs(local.x) <= meta.width / 2 && Math.abs(local.y) <= meta.height / 2;
};

const circleOverlapsCircle = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= a.radius + b.radius;

const circleOverlapsRect = (circle, rect) => {
  const local = toLocalPoint(circle.x, circle.y, rect);
  const qx = clamp(local.x, -rect.width / 2, rect.width / 2);
  const qy = clamp(local.y, -rect.height / 2, rect.height / 2);
  return Math.hypot(local.x - qx, local.y - qy) <= circle.radius;
};

const projectRectRadius = (rect, axis) => {
  const ux = Math.cos(rect.angle);
  const uy = Math.sin(rect.angle);
  const vx = -Math.sin(rect.angle);
  const vy = Math.cos(rect.angle);
  return Math.abs(ux * axis.x + uy * axis.y) * (rect.width / 2) + Math.abs(vx * axis.x + vy * axis.y) * (rect.height / 2);
};

const rectOverlapsRect = (a, b) => {
  const axes = [
    { x: Math.cos(a.angle), y: Math.sin(a.angle) },
    { x: -Math.sin(a.angle), y: Math.cos(a.angle) },
    { x: Math.cos(b.angle), y: Math.sin(b.angle) },
    { x: -Math.sin(b.angle), y: Math.cos(b.angle) }
  ];
  return axes.every(axis => {
    const distance = Math.abs((a.x - b.x) * axis.x + (a.y - b.y) * axis.y);
    return distance <= projectRectRadius(a, axis) + projectRectRadius(b, axis);
  });
};

const shapesOverlap = (a, b) => {
  if (a.shape === 'circle' && b.shape === 'circle') {
    return circleOverlapsCircle(a, b);
  }
  if (a.shape === 'circle') {
    return circleOverlapsRect(a, b);
  }
  if (b.shape === 'circle') {
    return circleOverlapsRect(b, a);
  }
  return rectOverlapsRect(a, b);
};

const rayCircle = (ox, oy, dx, dy, cx, cy, radius) => {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const discriminant = b * b - 4 * c;
  if (discriminant < 0) {
    return null;
  }
  const sqrt = Math.sqrt(discriminant);
  let t = (-b - sqrt) / 2;
  if (t < 0) {
    if (c <= 0) {
      return { t: 0, normal: { x: -dx, y: -dy } };
    }
    t = (-b + sqrt) / 2;
    if (t < 0) {
      return null;
    }
  }
  const px = ox + dx * t;
  const py = oy + dy * t;
  const length = Math.hypot(px - cx, py - cy) || 1;
  return { t, normal: { x: (px - cx) / length, y: (py - cy) / length } };
};

const rayRect = (ox, oy, dx, dy, state, meta) => {
  const localOrigin = toLocalPoint(ox, oy, state);
  const localDir = toLocalVector(dx, dy, state.angle);
  const halfWidth = meta.width / 2;
  const halfHeight = meta.height / 2;
  const axes = [
    { origin: localOrigin.x, dir: localDir.x, half: halfWidth },
    { origin: localOrigin.y, dir: localDir.y, half: halfHeight }
  ];
  let tMin = -Infinity;
  let tMax = Infinity;
  let normalAxis = 0;
  let normalSign = 0;
  for (let index = 0; index < axes.length; index += 1) {
    const { origin, dir, half } = axes[index];
    if (Math.abs(dir) < 1e-9) {
      if (origin < -half || origin > half) {
        return null;
      }
      continue;
    }
    let t1 = (-half - origin) / dir;
    let t2 = (half - origin) / dir;
    if (t1 > t2) {
      const temp = t1;
      t1 = t2;
      t2 = temp;
    }
    if (t1 > tMin) {
      tMin = t1;
      normalAxis = index;
      normalSign = dir > 0 ? -1 : 1;
    }
    if (t2 < tMax) {
      tMax = t2;
    }
    if (tMin > tMax) {
      return null;
    }
  }
  if (tMax < 0) {
    return null;
  }
  if (tMin < 0) {
    return { t: 0, normal: { x: -dx, y: -dy } };
  }
  const localNormal = normalAxis === 0 ? { x: normalSign, y: 0 } : { x: 0, y: normalSign };
  return { t: tMin, normal: rotateVector(localNormal.x, localNormal.y, state.angle) };
};

const toAreaShape = area => {
  if (!area) {
    return null;
  }
  if (area.shape === 'circle') {
    return { shape: 'circle', x: area.x ?? 0, y: area.y ?? 0, radius: area.radius ?? 0 };
  }
  const width = area.width ?? 0;
  const height = area.height ?? width;
  return { shape: 'rectangle', x: area.x ?? 0, y: area.y ?? 0, angle: area.angle ?? 0, width, height };
};

const createMatterPhysics = (Matter, { gravity, fixedStep, maxSubSteps }) => {
  // Matter 的重力加速度 = gravity.y * gravity.scale（像素/毫秒²），换算为像素/秒² 后与 Rapier 保持一致
  const engine = Matter.Engine.create({
    gravity: {
      x: (gravity.x ?? 0) / 1000,
      y: (gravity.y ?? 0) / 1000,
      scale: 0.001
    }
  });
  let destroyed = false;
  const activeBodies = new Set();
  const activeJoints = new Set();
  const removedBodies = new WeakSet();
  const bodyMeta = new WeakMap();
  const bus = createEventBus();
  // 缓存最近一次位姿：刚体被移除或世界销毁后，旧场景的 tick 可能尚未解绑，此时返回缓存值避免读取失效对象
  const stateCache = new WeakMap();
  const readState = body => ({ x: body.position.x, y: body.position.y, angle: body.angle });
  const cacheState = body => {
    if (!body || removedBodies.has(body)) {
      return;
    }
    stateCache.set(body, readState(body));
  };

  const eventHandlers = [];
  const bindEngineEvents = () => {
    ['collisionStart', 'collisionEnd', 'collisionActive'].forEach(type => {
      const handler = event => {
        event.pairs.forEach(pair => {
          const metaA = bodyMeta.get(pair.bodyA);
          const metaB = bodyMeta.get(pair.bodyB);
          bus.emit(type, {
            bodyA: pair.bodyA,
            bodyB: pair.bodyB,
            sensorA: Boolean(metaA?.isSensor),
            sensorB: Boolean(metaB?.isSensor),
            pair
          });
        });
      };
      Matter.Events.on(engine, type, handler);
      eventHandlers.push([type, handler]);
    });
  };
  bindEngineEvents();

  const addBody = (descriptor = {}) => {
    if (destroyed) {
      return null;
    }
    const normalized = normalizeBodyDescriptor(descriptor);
    const meta = normalizeBodyMeta(normalized);
    const { shape, x, y, width, height, radius, angle = 0, restitution, friction, density, label } = normalized;
    const options = {
      angle,
      isStatic: meta.isStatic || meta.isKinematic,
      isSensor: meta.isSensor,
      collisionFilter: { category: meta.collisionCategory, mask: meta.collisionMask }
    };
    if (restitution !== undefined) {
      options.restitution = restitution;
    }
    if (friction !== undefined) {
      options.friction = friction;
    }
    if (density !== undefined) {
      options.density = density;
    }
    if (label !== undefined) {
      options.label = label;
    }
    const body = shape === 'circle' ? Matter.Bodies.circle(x, y, radius, options) : Matter.Bodies.rectangle(x, y, width, height, options);
    Matter.Composite.add(engine.world, body);
    activeBodies.add(body);
    bodyMeta.set(body, meta);
    return body;
  };

  const removeJoint = joint => {
    if (destroyed || !joint) {
      return;
    }
    activeJoints.delete(joint);
    Matter.Composite.remove(engine.world, joint.raw);
  };

  const removeBody = body => {
    if (destroyed || !body) {
      return;
    }
    activeJoints.forEach(joint => {
      if (joint.bodyA === body || joint.bodyB === body) {
        removeJoint(joint);
      }
    });
    cacheState(body);
    removedBodies.add(body);
    activeBodies.delete(body);
    Matter.Composite.remove(engine.world, body);
  };

  const getBodyState = body => {
    if (destroyed || !body || removedBodies.has(body)) {
      return stateCache.get(body) || { x: 0, y: 0, angle: 0 };
    }
    const state = readState(body);
    stateCache.set(body, state);
    return state;
  };

  const getBodyMeta = body => bodyMeta.get(body) || null;

  const setBodyState = (body, state = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    const current = readState(body);
    const next = {
      x: Number.isFinite(state.x) ? state.x : current.x,
      y: Number.isFinite(state.y) ? state.y : current.y
    };
    if (Number.isFinite(state.x) || Number.isFinite(state.y)) {
      Matter.Body.setPosition(body, next, Boolean(bodyMeta.get(body)?.isKinematic));
      stateCache.set(body, Object.assign({}, stateCache.get(body) || current, next));
    }
    if (Number.isFinite(state.angle)) {
      Matter.Body.setAngle(body, state.angle);
      stateCache.set(body, Object.assign({}, stateCache.get(body) || readState(body), { angle: state.angle }));
    }
    Matter.Sleeping.set(body, false);
  };

  const setVelocity = (body, velocity = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    Matter.Body.setVelocity(body, {
      x: (velocity.x ?? 0) / MATTER_VELOCITY_SCALE,
      y: (velocity.y ?? 0) / MATTER_VELOCITY_SCALE
    });
    Matter.Sleeping.set(body, false);
  };

  const getVelocity = body => {
    if (destroyed || !body || removedBodies.has(body)) {
      return { x: 0, y: 0 };
    }
    const velocity = Matter.Body.getVelocity(body);
    return { x: velocity.x * MATTER_VELOCITY_SCALE, y: velocity.y * MATTER_VELOCITY_SCALE };
  };

  const applyForce = (body, force = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    Matter.Body.applyForce(body, body.position, { x: force.x ?? 0, y: force.y ?? 0 });
  };

  const applyImpulse = (body, impulse = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    const current = getVelocity(body);
    const mass = body.mass || 1;
    setVelocity(body, {
      x: current.x + (impulse.x ?? 0) / mass,
      y: current.y + (impulse.y ?? 0) / mass
    });
  };

  const wakeUp = body => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    Matter.Sleeping.set(body, false);
  };

  const setGravity = (nextGravity = {}) => {
    if (destroyed) {
      return;
    }
    const next = {
      x: Number.isFinite(nextGravity.x) ? nextGravity.x : gravity.x,
      y: Number.isFinite(nextGravity.y) ? nextGravity.y : gravity.y
    };
    gravity.x = next.x;
    gravity.y = next.y;
    engine.gravity.x = next.x / 1000;
    engine.gravity.y = next.y / 1000;
    engine.gravity.scale = 0.001;
  };

  const raycast = (origin, direction, maxDistance = Infinity, options = {}) => {
    if (destroyed || !origin || !direction) {
      return null;
    }
    const length = Math.hypot(direction.x, direction.y);
    if (!length) {
      return null;
    }
    const dx = direction.x / length;
    const dy = direction.y / length;
    let best = null;
    activeBodies.forEach(body => {
      const meta = bodyMeta.get(body);
      if (!meta) {
        return;
      }
      if (options.includeSensors === false && meta.isSensor) {
        return;
      }
      if (typeof options.filter === 'function' && !options.filter(body, meta)) {
        return;
      }
      const state = readState(body);
      const hit =
        meta.shape === 'circle'
          ? rayCircle(origin.x, origin.y, dx, dy, state.x, state.y, meta.radius)
          : rayRect(origin.x, origin.y, dx, dy, state, meta);
      if (!hit || hit.t < 0 || hit.t > maxDistance) {
        return;
      }
      if (!best || hit.t < best.distance) {
        best = {
          body,
          point: { x: origin.x + dx * hit.t, y: origin.y + dy * hit.t },
          normal: hit.normal,
          distance: hit.t
        };
      }
    });
    return best;
  };

  const queryPoint = (point, options = {}) => {
    if (destroyed || !point) {
      return [];
    }
    const result = [];
    activeBodies.forEach(body => {
      const meta = bodyMeta.get(body);
      if (!meta) {
        return;
      }
      if (options.includeSensors === false && meta.isSensor) {
        return;
      }
      if (typeof options.filter === 'function' && !options.filter(body, meta)) {
        return;
      }
      if (pointInShape(point.x, point.y, readState(body), meta)) {
        result.push(body);
      }
    });
    return result;
  };

  const queryArea = (area, options = {}) => {
    if (destroyed) {
      return [];
    }
    const shape = toAreaShape(area);
    if (!shape) {
      return [];
    }
    const result = [];
    activeBodies.forEach(body => {
      const meta = bodyMeta.get(body);
      if (!meta) {
        return;
      }
      if (options.includeSensors === false && meta.isSensor) {
        return;
      }
      if (typeof options.filter === 'function' && !options.filter(body, meta)) {
        return;
      }
      const state = readState(body);
      const bodyShape =
        meta.shape === 'circle'
          ? { shape: 'circle', x: state.x, y: state.y, radius: meta.radius }
          : { shape: 'rectangle', x: state.x, y: state.y, angle: state.angle, width: meta.width, height: meta.height };
      if (shapesOverlap(shape, bodyShape)) {
        result.push(body);
      }
    });
    return result;
  };

  const createJoint = (type, bodyA, bodyB, options = {}) => {
    if (destroyed || !bodyA || !bodyB || removedBodies.has(bodyA) || removedBodies.has(bodyB)) {
      return null;
    }
    const anchorA = options.anchorA || { x: 0, y: 0 };
    const anchorB = options.anchorB || { x: 0, y: 0 };
    let raw;
    if (type === 'revolute') {
      raw = Matter.Constraint.create({
        bodyA,
        bodyB,
        pointA: anchorA,
        pointB: anchorB,
        length: 0,
        stiffness: 1
      });
    } else if (type === 'distance') {
      const stateA = readState(bodyA);
      const stateB = readState(bodyB);
      const length = Number.isFinite(options.length) && options.length >= 0 ? options.length : Math.hypot(stateB.x - stateA.x, stateB.y - stateA.y);
      raw = Matter.Constraint.create({
        bodyA,
        bodyB,
        pointA: anchorA,
        pointB: anchorB,
        length,
        stiffness: Number.isFinite(options.stiffness) ? options.stiffness : 0.7,
        damping: Number.isFinite(options.damping) ? options.damping : 0.1
      });
    } else {
      throw new Error(`[Pixi] 不支持的关节类型：${String(type)}`);
    }
    Matter.Composite.add(engine.world, raw);
    const joint = { type: type === 'revolute' ? 'revolute' : 'distance', bodyA, bodyB, raw };
    activeJoints.add(joint);
    return joint;
  };

  const getBodies = () => Array.from(activeBodies);

  const getDebugShapes = () =>
    Array.from(activeBodies).map(body => {
      const meta = bodyMeta.get(body);
      const state = readState(body);
      return {
        body,
        shape: meta.shape,
        x: state.x,
        y: state.y,
        angle: state.angle,
        width: meta.width,
        height: meta.height,
        radius: meta.radius,
        isStatic: meta.isStatic,
        isKinematic: meta.isKinematic,
        isSensor: meta.isSensor,
        label: meta.label
      };
    });

  const stepper = createFixedStepper({
    fixedStep,
    maxSubSteps,
    advance: stepSeconds => Matter.Engine.update(engine, stepSeconds * 1000)
  });
  const step = deltaSeconds => (destroyed ? 0 : stepper(deltaSeconds));

  const destroy = () => {
    if (destroyed) {
      return;
    }
    activeBodies.forEach(cacheState);
    activeJoints.forEach(joint => {
      Matter.Composite.remove(engine.world, joint.raw);
    });
    activeJoints.clear();
    activeBodies.clear();
    eventHandlers.forEach(([type, handler]) => {
      Matter.Events.off(engine, type, handler);
    });
    eventHandlers.length = 0;
    bus.clear();
    destroyed = true;
    Matter.Composite.clear(engine.world, false);
    Matter.Engine.clear(engine);
  };

  return {
    engine: 'matter',
    module: Matter,
    world: engine,
    gravity,
    fixedStep,
    maxSubSteps,
    addBody,
    removeBody,
    getBodyState,
    setBodyState,
    getVelocity,
    setVelocity,
    applyForce,
    applyImpulse,
    wakeUp,
    setGravity,
    getBodies,
    getBodyMeta,
    getDebugShapes,
    raycast,
    queryPoint,
    queryArea,
    createJoint,
    removeJoint,
    on: bus.on,
    off: bus.off,
    step,
    destroy
  };
};

const createRapierPhysics = (RAPIER, { gravity, fixedStep, maxSubSteps }) => {
  const world = new RAPIER.World({ x: gravity.x ?? 0, y: gravity.y ?? 0 });
  world.timestep = fixedStep;
  const eventQueue = typeof RAPIER.EventQueue === 'function' ? new RAPIER.EventQueue(true) : null;
  let destroyed = false;
  const activeBodies = new Set();
  const activeJoints = new Set();
  const removedBodies = new WeakSet();
  const bodyMeta = new WeakMap();
  const colliderBodyMap = new Map();
  const bus = createEventBus();
  // 缓存最近一次位姿：Rapier 的 RigidBody 被移除或 world.free() 后继续读取会触发 WASM panic
  // 旧场景的 tick 可能尚未解绑，此时返回缓存值避免访问已失效的刚体
  const stateCache = new WeakMap();
  const readState = body => {
    const translation = body.translation();
    return { x: translation.x, y: translation.y, angle: body.rotation() };
  };
  const cacheState = body => {
    if (!body || removedBodies.has(body)) {
      return;
    }
    try {
      stateCache.set(body, readState(body));
    } catch (error) {
      // 刚体已失效时保留上一次缓存值，销毁流程不应抛出异常
    }
  };

  const addBody = (descriptor = {}) => {
    if (destroyed) {
      return null;
    }
    const normalized = normalizeBodyDescriptor(descriptor);
    const meta = normalizeBodyMeta(normalized);
    const { shape, x, y, width, height, radius, angle = 0, restitution, friction, density } = normalized;
    const bodyDesc = meta.isKinematic
      ? RAPIER.RigidBodyDesc.kinematicPositionBased()
      : meta.isStatic
        ? RAPIER.RigidBodyDesc.fixed()
        : RAPIER.RigidBodyDesc.dynamic();
    const body = world.createRigidBody(bodyDesc.setTranslation(x, y).setRotation(angle));
    const colliderDesc = shape === 'circle' ? RAPIER.ColliderDesc.ball(radius) : RAPIER.ColliderDesc.cuboid(width / 2, height / 2);
    colliderDesc.setSensor(meta.isSensor);
    colliderDesc.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    colliderDesc.setCollisionGroups(((meta.collisionCategory & 0xffff) << 16) | (meta.collisionMask & 0xffff));
    if (restitution !== undefined) {
      colliderDesc.setRestitution(restitution);
    }
    if (friction !== undefined) {
      colliderDesc.setFriction(friction);
    }
    if (density !== undefined) {
      colliderDesc.setDensity(density);
    }
    const collider = world.createCollider(colliderDesc, body);
    if (collider) {
      colliderBodyMap.set(collider.handle, body);
    }
    activeBodies.add(body);
    bodyMeta.set(body, meta);
    return body;
  };

  const removeJoint = joint => {
    if (destroyed || !joint) {
      return;
    }
    activeJoints.delete(joint);
    world.removeImpulseJoint(joint.raw, true);
  };

  const removeBody = body => {
    if (destroyed || !body) {
      return;
    }
    activeJoints.forEach(joint => {
      if (joint.bodyA === body || joint.bodyB === body) {
        removeJoint(joint);
      }
    });
    // 移除前缓存位姿并标记失效，之后 getBodyState 不再触碰已移除的刚体
    cacheState(body);
    removedBodies.add(body);
    activeBodies.delete(body);
    if (typeof body.numColliders === 'function') {
      for (let index = 0; index < body.numColliders(); index += 1) {
        colliderBodyMap.delete(body.collider(index).handle);
      }
    }
    world.removeRigidBody(body);
  };

  const getBodyState = body => {
    if (destroyed || !body || removedBodies.has(body)) {
      return stateCache.get(body) || { x: 0, y: 0, angle: 0 };
    }
    const state = readState(body);
    stateCache.set(body, state);
    return state;
  };

  const getBodyMeta = body => bodyMeta.get(body) || null;

  const setBodyState = (body, state = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    const current = readState(body);
    const next = {
      x: Number.isFinite(state.x) ? state.x : current.x,
      y: Number.isFinite(state.y) ? state.y : current.y
    };
    if (Number.isFinite(state.x) || Number.isFinite(state.y)) {
      body.setTranslation(next, true);
      stateCache.set(body, Object.assign({}, stateCache.get(body) || current, next));
    }
    if (Number.isFinite(state.angle)) {
      body.setRotation(state.angle, true);
      stateCache.set(body, Object.assign({}, stateCache.get(body) || readState(body), { angle: state.angle }));
    }
    body.wakeUp();
  };

  const setVelocity = (body, velocity = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    body.setLinvel({ x: velocity.x ?? 0, y: velocity.y ?? 0 }, true);
  };

  const getVelocity = body => {
    if (destroyed || !body || removedBodies.has(body)) {
      return { x: 0, y: 0 };
    }
    const velocity = body.linvel();
    return { x: velocity.x, y: velocity.y };
  };

  const applyForce = (body, force = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    body.addForce({ x: force.x ?? 0, y: force.y ?? 0 }, true);
  };

  const applyImpulse = (body, impulse = {}) => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    body.applyImpulse({ x: impulse.x ?? 0, y: impulse.y ?? 0 }, true);
  };

  const wakeUp = body => {
    if (destroyed || !body || removedBodies.has(body)) {
      return;
    }
    body.wakeUp();
  };

  const setGravity = (nextGravity = {}) => {
    if (destroyed) {
      return;
    }
    const next = {
      x: Number.isFinite(nextGravity.x) ? nextGravity.x : gravity.x,
      y: Number.isFinite(nextGravity.y) ? nextGravity.y : gravity.y
    };
    gravity.x = next.x;
    gravity.y = next.y;
    world.gravity = { x: next.x, y: next.y };
  };

  const raycast = (origin, direction, maxDistance = Infinity, options = {}) => {
    if (destroyed || !origin || !direction) {
      return null;
    }
    const length = Math.hypot(direction.x, direction.y);
    if (!length) {
      return null;
    }
    const dx = direction.x / length;
    const dy = direction.y / length;
    let best = null;
    activeBodies.forEach(body => {
      const meta = bodyMeta.get(body);
      if (!meta) {
        return;
      }
      if (options.includeSensors === false && meta.isSensor) {
        return;
      }
      if (typeof options.filter === 'function' && !options.filter(body, meta)) {
        return;
      }
      const state = readState(body);
      const hit =
        meta.shape === 'circle'
          ? rayCircle(origin.x, origin.y, dx, dy, state.x, state.y, meta.radius)
          : rayRect(origin.x, origin.y, dx, dy, state, meta);
      if (!hit || hit.t < 0 || hit.t > maxDistance) {
        return;
      }
      if (!best || hit.t < best.distance) {
        best = {
          body,
          point: { x: origin.x + dx * hit.t, y: origin.y + dy * hit.t },
          normal: hit.normal,
          distance: hit.t
        };
      }
    });
    return best;
  };

  const queryPoint = (point, options = {}) => {
    if (destroyed || !point) {
      return [];
    }
    const result = [];
    activeBodies.forEach(body => {
      const meta = bodyMeta.get(body);
      if (!meta) {
        return;
      }
      if (options.includeSensors === false && meta.isSensor) {
        return;
      }
      if (typeof options.filter === 'function' && !options.filter(body, meta)) {
        return;
      }
      if (pointInShape(point.x, point.y, readState(body), meta)) {
        result.push(body);
      }
    });
    return result;
  };

  const queryArea = (area, options = {}) => {
    if (destroyed) {
      return [];
    }
    const shape = toAreaShape(area);
    if (!shape) {
      return [];
    }
    const result = [];
    activeBodies.forEach(body => {
      const meta = bodyMeta.get(body);
      if (!meta) {
        return;
      }
      if (options.includeSensors === false && meta.isSensor) {
        return;
      }
      if (typeof options.filter === 'function' && !options.filter(body, meta)) {
        return;
      }
      const state = readState(body);
      const bodyShape =
        meta.shape === 'circle'
          ? { shape: 'circle', x: state.x, y: state.y, radius: meta.radius }
          : { shape: 'rectangle', x: state.x, y: state.y, angle: state.angle, width: meta.width, height: meta.height };
      if (shapesOverlap(shape, bodyShape)) {
        result.push(body);
      }
    });
    return result;
  };

  const createJoint = (type, bodyA, bodyB, options = {}) => {
    if (destroyed || !bodyA || !bodyB || removedBodies.has(bodyA) || removedBodies.has(bodyB)) {
      return null;
    }
    const anchorA = options.anchorA || { x: 0, y: 0 };
    const anchorB = options.anchorB || { x: 0, y: 0 };
    let jointData;
    if (type === 'revolute') {
      jointData = RAPIER.JointData.revolute(anchorA, anchorB);
    } else if (type === 'distance') {
      const stateA = readState(bodyA);
      const stateB = readState(bodyB);
      const length = Number.isFinite(options.length) && options.length >= 0 ? options.length : Math.hypot(stateB.x - stateA.x, stateB.y - stateA.y);
      const stiffness = Number.isFinite(options.stiffness) ? options.stiffness : 0.7;
      const damping = Number.isFinite(options.damping) ? options.damping : 0.1;
      jointData = RAPIER.JointData.spring(length, stiffness * 1000, damping * 100, anchorA, anchorB);
    } else {
      throw new Error(`[Pixi] 不支持的关节类型：${String(type)}`);
    }
    const raw = world.createImpulseJoint(jointData, bodyA, bodyB, true);
    const joint = { type: type === 'revolute' ? 'revolute' : 'distance', bodyA, bodyB, raw };
    activeJoints.add(joint);
    return joint;
  };

  const getBodies = () => Array.from(activeBodies);

  const getDebugShapes = () =>
    Array.from(activeBodies).map(body => {
      const meta = bodyMeta.get(body);
      const state = readState(body);
      return {
        body,
        shape: meta.shape,
        x: state.x,
        y: state.y,
        angle: state.angle,
        width: meta.width,
        height: meta.height,
        radius: meta.radius,
        isStatic: meta.isStatic,
        isKinematic: meta.isKinematic,
        isSensor: meta.isSensor,
        label: meta.label
      };
    });

  const drainCollisionEvents = () => {
    eventQueue?.drainCollisionEvents((handle1, handle2, started) => {
      const bodyA = colliderBodyMap.get(handle1);
      const bodyB = colliderBodyMap.get(handle2);
      if (!bodyA || !bodyB || !activeBodies.has(bodyA) || !activeBodies.has(bodyB)) {
        return;
      }
      const metaA = bodyMeta.get(bodyA);
      const metaB = bodyMeta.get(bodyB);
      bus.emit(started ? 'collisionStart' : 'collisionEnd', {
        bodyA,
        bodyB,
        sensorA: Boolean(metaA?.isSensor),
        sensorB: Boolean(metaB?.isSensor)
      });
    });
  };

  const stepper = createFixedStepper({
    fixedStep,
    maxSubSteps,
    advance: stepSeconds => {
      world.timestep = stepSeconds;
      if (eventQueue) {
        world.step(eventQueue);
        drainCollisionEvents();
      } else {
        world.step();
      }
    }
  });
  const step = deltaSeconds => (destroyed ? 0 : stepper(deltaSeconds));

  const destroy = () => {
    if (destroyed) {
      return;
    }
    activeBodies.forEach(cacheState);
    activeBodies.clear();
    activeJoints.clear();
    colliderBodyMap.clear();
    bus.clear();
    destroyed = true;
    try {
      eventQueue?.free?.();
    } catch (error) {
      // EventQueue 已释放时忽略
    }
    world.free();
  };

  return {
    engine: 'rapier',
    module: RAPIER,
    world,
    gravity,
    fixedStep,
    maxSubSteps,
    addBody,
    removeBody,
    getBodyState,
    setBodyState,
    getVelocity,
    setVelocity,
    applyForce,
    applyImpulse,
    wakeUp,
    setGravity,
    getBodies,
    getBodyMeta,
    getDebugShapes,
    raycast,
    queryPoint,
    queryArea,
    createJoint,
    removeJoint,
    on: bus.on,
    off: bus.off,
    step,
    destroy
  };
};

/**
 * 创建统一的物理世界适配器，屏蔽 matter-js 与 rapier 的 API 差异。
 * 返回对象包含：engine、module、world、gravity、fixedStep、maxSubSteps、
 * addBody(descriptor)、removeBody(body)、getBodyState(body)、setBodyState(body, state)、
 * getVelocity(body)、setVelocity(body, velocity)、applyForce(body, force)、applyImpulse(body, impulse)、
 * wakeUp(body)、setGravity(gravity)、getBodies()、getBodyMeta(body)、getDebugShapes()、
 * raycast(origin, direction, maxDistance, options)、queryPoint(point, options)、queryArea(area, options)、
 * createJoint(type, bodyA, bodyB, options)、removeJoint(joint)、on/off、step(deltaSeconds)、destroy()。
 */
export const createPhysicsWorld = (engine, module, options = {}) => {
  const normalized = normalizePhysics(engine);
  const config = {
    gravity: Object.assign({}, DEFAULT_GRAVITY, options.gravity || {}),
    fixedStep: Number.isFinite(options.fixedStep) && options.fixedStep > 0 ? options.fixedStep : DEFAULT_FIXED_STEP,
    maxSubSteps: Number.isFinite(options.maxSubSteps) && options.maxSubSteps > 0 ? Math.floor(options.maxSubSteps) : DEFAULT_MAX_SUB_STEPS
  };
  if (normalized === 'matter') {
    return createMatterPhysics(module, config);
  }
  if (normalized === 'rapier') {
    return createRapierPhysics(module, config);
  }
  throw new Error(`[Pixi] 不支持的物理引擎：${String(engine)}`);
};
