// 粒子与对象池扩展：轻量粒子发射器（爆发 / 持续发射）与通用对象池
import { Container, Graphics, Sprite } from 'pixi.js';
import { safeTickerCall } from './registry';
export const name = 'particles';

const normalizeRange = (value, fallback) => {
  if (Number.isFinite(value)) {
    return { min: value, max: value };
  }
  if (Array.isArray(value) && value.length >= 2) {
    return { min: value[0], max: value[1] };
  }
  if (value && typeof value === 'object') {
    return {
      min: Number.isFinite(value.min) ? value.min : fallback.min,
      max: Number.isFinite(value.max) ? value.max : fallback.max
    };
  }
  return fallback;
};

const randomInRange = range => range.min + Math.random() * (range.max - range.min);

export const create = (runtime, options = {}) => {
  const { app } = runtime;
  const ticker = app.ticker;
  const emitters = new Set();
  let defaultTexture = null;
  let destroyed = false;

  const getDefaultTexture = () => {
    if (!defaultTexture) {
      const graphics = new Graphics();
      graphics.circle(0, 0, 8).fill(0xffffff);
      defaultTexture = app.renderer.generateTexture(graphics);
      graphics.destroy();
    }
    return defaultTexture;
  };

  const createEmitter = (config = {}) => {
    const parent = config.parent || options.parent || app.stage;
    const texture = config.texture || getDefaultTexture();
    const container = new Container();
    parent?.addChild?.(container);

    const state = {
      x: config.x ?? 0,
      y: config.y ?? 0,
      tint: config.tint ?? 0xffffff,
      maxParticles: Number.isFinite(config.maxParticles) ? config.maxParticles : 200,
      rate: Number.isFinite(config.rate) ? config.rate : 0,
      lifetime: normalizeRange(config.lifetime, { min: 0.5, max: 1 }),
      speed: normalizeRange(config.speed, { min: 40, max: 120 }),
      angle: normalizeRange(config.angle, { min: 0, max: Math.PI * 2 }),
      gravity: { x: config.gravity?.x ?? 0, y: config.gravity?.y ?? 0 },
      scale: {
        start: config.scale?.start ?? 1,
        end: config.scale?.end ?? 0
      },
      alpha: {
        start: config.alpha?.start ?? 1,
        end: config.alpha?.end ?? 0
      },
      rotationSpeed: normalizeRange(config.rotationSpeed, { min: 0, max: 0 }),
      blendMode: config.blendMode
    };

    const active = [];
    const pool = [];
    let emitting = false;
    let emitAccumulator = 0;
    let emitterDestroyed = false;

    const acquireSprite = () => {
      const sprite = pool.pop() || new Sprite(texture);
      if (sprite.anchor?.set) {
        sprite.anchor.set(0.5, 0.5);
      } else if (sprite.anchor) {
        sprite.anchor.x = 0.5;
        sprite.anchor.y = 0.5;
      }
      if (state.blendMode && 'blendMode' in sprite) {
        sprite.blendMode = state.blendMode;
      }
      if (!sprite.parent) {
        container.addChild(sprite);
      }
      sprite.visible = true;
      return sprite;
    };

    const emitOne = (overrides = {}) => {
      if (emitterDestroyed || active.length >= state.maxParticles) {
        return null;
      }
      const sprite = acquireSprite();
      const x = overrides.x ?? state.x;
      const y = overrides.y ?? state.y;
      const angleRange = overrides.angle ? normalizeRange(overrides.angle, state.angle) : state.angle;
      const speedRange = overrides.speed ? normalizeRange(overrides.speed, state.speed) : state.speed;
      const lifetimeRange = overrides.lifetime ? normalizeRange(overrides.lifetime, state.lifetime) : state.lifetime;
      const angle = randomInRange(angleRange);
      const speed = randomInRange(speedRange);
      const lifetime = Math.max(0.01, randomInRange(lifetimeRange));
      const startScale = overrides.scale?.start ?? state.scale.start;
      const startAlpha = overrides.alpha?.start ?? state.alpha.start;
      sprite.texture = overrides.texture || texture;
      sprite.position.set(x, y);
      sprite.scale.set(startScale);
      sprite.alpha = startAlpha;
      sprite.tint = overrides.tint ?? state.tint;
      sprite.rotation = overrides.rotation ?? 0;
      const particle = {
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        lifetime,
        startScale,
        endScale: overrides.scale?.end ?? state.scale.end,
        startAlpha,
        endAlpha: overrides.alpha?.end ?? state.alpha.end,
        rotationSpeed: randomInRange(overrides.rotationSpeed ? normalizeRange(overrides.rotationSpeed, state.rotationSpeed) : state.rotationSpeed),
        gravity: overrides.gravity || state.gravity
      };
      active.push(particle);
      return sprite;
    };

    const recycle = index => {
      const particle = active[index];
      if (!particle) {
        return;
      }
      particle.sprite.visible = false;
      pool.push(particle.sprite);
      active.splice(index, 1);
    };

    const update = deltaSeconds => {
      if (emitterDestroyed || deltaSeconds <= 0) {
        return;
      }
      if (emitting && state.rate > 0) {
        emitAccumulator += state.rate * deltaSeconds;
        while (emitAccumulator >= 1 && active.length < state.maxParticles) {
          emitAccumulator -= 1;
          emitOne();
        }
      }
      for (let index = active.length - 1; index >= 0; index -= 1) {
        const particle = active[index];
        particle.age += deltaSeconds;
        if (particle.age >= particle.lifetime) {
          recycle(index);
          continue;
        }
        const progress = particle.age / particle.lifetime;
        particle.vx += particle.gravity.x * deltaSeconds;
        particle.vy += particle.gravity.y * deltaSeconds;
        const { sprite } = particle;
        sprite.position.x += particle.vx * deltaSeconds;
        sprite.position.y += particle.vy * deltaSeconds;
        sprite.rotation += particle.rotationSpeed * deltaSeconds;
        const scale = particle.startScale + (particle.endScale - particle.startScale) * progress;
        sprite.scale.set(scale);
        sprite.alpha = particle.startAlpha + (particle.endAlpha - particle.startAlpha) * progress;
      }
    };

    const emitter = {
      container,
      get x() {
        return state.x;
      },
      set x(value) {
        state.x = value;
      },
      get y() {
        return state.y;
      },
      set y(value) {
        state.y = value;
      },
      get activeCount() {
        return active.length;
      },
      get poolSize() {
        return pool.length;
      },
      get isEmitting() {
        return emitting;
      },
      setPosition(x, y) {
        if (Number.isFinite(x)) {
          state.x = x;
        }
        if (Number.isFinite(y)) {
          state.y = y;
        }
        return emitter;
      },
      setConfig(nextConfig = {}) {
        if (Number.isFinite(nextConfig.rate)) {
          state.rate = nextConfig.rate;
        }
        if (Number.isFinite(nextConfig.maxParticles)) {
          state.maxParticles = nextConfig.maxParticles;
        }
        if (nextConfig.tint !== undefined) {
          state.tint = nextConfig.tint;
        }
        return emitter;
      },
      emit: overrides => emitOne(overrides),
      burst(count = 10, overrides = {}) {
        const total = Math.max(0, Math.floor(count));
        for (let index = 0; index < total; index += 1) {
          emitOne(overrides);
        }
        return emitter;
      },
      start() {
        emitting = true;
        return emitter;
      },
      stop() {
        emitting = false;
        return emitter;
      },
      clear() {
        while (active.length > 0) {
          recycle(active.length - 1);
        }
        emitAccumulator = 0;
        return emitter;
      },
      update,
      destroy() {
        if (emitterDestroyed) {
          return;
        }
        emitterDestroyed = true;
        emitters.delete(emitter);
        active.length = 0;
        pool.length = 0;
        try {
          container.destroy({ children: true });
        } catch (error) {
          container.destroy?.();
        }
      }
    };

    emitters.add(emitter);
    if (config.autoStart) {
      emitting = true;
    }
    return emitter;
  };

  const listener = tickerObj => {
    const deltaSeconds = (tickerObj?.deltaMS ?? 16.6667) / 1000;
    emitters.forEach(emitter => emitter.update(deltaSeconds));
  };

  ticker.add(listener);

  const createPool = poolOptions => {
    const { create: createItem, reset, dispose, initial = 0, max = Infinity } = poolOptions || {};
    if (typeof createItem !== 'function') {
      throw new Error('[Pixi] createPool 需要提供 create 工厂函数');
    }
    const free = [];
    let created = 0;
    const acquire = (...args) => {
      let item;
      if (free.length > 0) {
        item = free.pop();
      } else if (created < max) {
        item = createItem(...args);
        created += 1;
      } else {
        return null;
      }
      reset?.(item, ...args);
      return item;
    };
    const release = item => {
      if (item === undefined || item === null) {
        return false;
      }
      if (free.includes(item)) {
        return false;
      }
      free.push(item);
      return true;
    };
    for (let index = 0; index < initial; index += 1) {
      if (created < max) {
        free.push(createItem());
        created += 1;
      }
    }
    return {
      acquire,
      release,
      get available() {
        return free.length;
      },
      get created() {
        return created;
      },
      clear() {
        while (free.length > 0) {
          const item = free.pop();
          dispose?.(item);
          created -= 1;
        }
      },
      destroy() {
        while (free.length > 0) {
          const item = free.pop();
          dispose?.(item);
        }
        created = 0;
      }
    };
  };

  return {
    createEmitter,
    createPool,
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      safeTickerCall(ticker, 'remove', listener);
      emitters.forEach(emitter => emitter.destroy());
      emitters.clear();
    }
  };
};
