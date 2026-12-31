// 帧动画扩展：spritesheet 帧动画播放控制（播放/暂停/跳帧/速度/循环/回调）
import { safeTickerCall } from './registry';
export const name = 'frameAnimation';

const isTextureLike = value => Boolean(value && (value.frame || value.source || value.baseTexture || value.width !== undefined));

const resolveFrames = (config, runtime) => {
  const { frames, sheet, animation } = config;
  if (Array.isArray(frames) && frames.length > 0) {
    if (typeof frames[0] === 'string') {
      const source = typeof sheet === 'string' ? runtime.getAssets?.()?.[sheet] : sheet;
      const textures = source?.textures || source?.data?.textures || {};
      return frames.map(frameName => textures[frameName]).filter(Boolean);
    }
    return frames.filter(isTextureLike);
  }
  const source = typeof sheet === 'string' ? runtime.getAssets?.()?.[sheet] : sheet;
  if (source && animation) {
    const animations = source.animations || source.data?.animations || {};
    if (Array.isArray(animations[animation])) {
      return animations[animation];
    }
  }
  return [];
};

export const create = (runtime, options = {}) => {
  const { app } = runtime;
  const ticker = app.ticker;
  const animations = new Set();
  const controllerTickMap = new Map();
  let destroyed = false;

  const createController = (target, config = {}) => {
    const frames = resolveFrames(config, runtime);
    if (!target || !frames.length) {
      console.warn('[Pixi] frameAnimation：未解析到可用帧，请检查 frames / sheet 配置');
      return null;
    }
    let fps = Number.isFinite(config.fps) && config.fps > 0 ? config.fps : 12;
    let loop = config.loop !== false;
    let pingpong = Boolean(config.pingpong);
    let speed = Number.isFinite(config.speed) ? config.speed : 1;
    let index = Math.min(Math.max(0, config.startFrame ?? 0), frames.length - 1);
    let direction = 1;
    let elapsed = 0;
    let playing = false;
    let finished = false;
    let destroyedController = false;

    const applyFrame = () => {
      const texture = frames[index];
      if (texture) {
        try {
          target.texture = texture;
        } catch (error) {
          // 忽略只读 texture 异常
        }
      }
      config.onFrame?.(index, texture);
    };

    const advance = () => {
      if (pingpong && frames.length > 1) {
        if (index + direction >= frames.length || index + direction < 0) {
          direction = -direction;
        }
        index += direction;
      } else {
        index += 1;
        if (index >= frames.length) {
          if (loop) {
            index = 0;
            config.onLoop?.();
          } else {
            index = frames.length - 1;
            playing = false;
            finished = true;
            applyFrame();
            config.onComplete?.();
            return false;
          }
        }
      }
      applyFrame();
      return true;
    };

    const update = tickerObj => {
      if (!playing || destroyedController) {
        return;
      }
      const deltaSeconds = ((tickerObj?.deltaMS ?? 16.6667) / 1000) * speed;
      elapsed += deltaSeconds;
      const frameDuration = 1 / fps;
      let guard = 0;
      while (elapsed >= frameDuration && playing && guard < 1000) {
        elapsed -= frameDuration;
        guard += 1;
        if (!advance()) {
          break;
        }
      }
    };

    const controller = {
      get currentFrame() {
        return index;
      },
      get totalFrames() {
        return frames.length;
      },
      get isPlaying() {
        return playing;
      },
      get isFinished() {
        return finished;
      },
      get fps() {
        return fps;
      },
      get speed() {
        return speed;
      },
      get frames() {
        return frames.slice();
      },
      play() {
        if (destroyedController) {
          return controller;
        }
        playing = true;
        finished = false;
        elapsed = 0;
        applyFrame();
        return controller;
      },
      pause() {
        playing = false;
        return controller;
      },
      resume() {
        if (destroyedController) {
          return controller;
        }
        if (finished) {
          index = 0;
          direction = 1;
          finished = false;
        }
        playing = true;
        return controller;
      },
      stop() {
        playing = false;
        finished = false;
        index = Math.min(Math.max(0, config.startFrame ?? 0), frames.length - 1);
        direction = 1;
        elapsed = 0;
        applyFrame();
        return controller;
      },
      gotoAndStop(frameIndex) {
        index = Math.min(Math.max(0, frameIndex), frames.length - 1);
        playing = false;
        applyFrame();
        return controller;
      },
      gotoAndPlay(frameIndex) {
        index = Math.min(Math.max(0, frameIndex), frames.length - 1);
        playing = true;
        finished = false;
        elapsed = 0;
        applyFrame();
        return controller;
      },
      setSpeed(value) {
        if (Number.isFinite(value)) {
          speed = value;
        }
        return controller;
      },
      setFps(value) {
        if (Number.isFinite(value) && value > 0) {
          fps = value;
        }
        return controller;
      },
      setLoop(value) {
        loop = Boolean(value);
        return controller;
      },
      destroy() {
        if (destroyedController) {
          return;
        }
        destroyedController = true;
        playing = false;
        animations.delete(controller);
        controllerTickMap.delete(controller);
      }
    };

    animations.add(controller);
    controllerTickMap.set(controller, update);
    applyFrame();
    if (config.autoplay !== false) {
      controller.play();
    }
    return controller;
  };

  const listener = tickerObj => {
    controllerTickMap.forEach(update => update(tickerObj));
  };

  ticker.add(listener);

  return {
    create: createController,
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      safeTickerCall(ticker, 'remove', listener);
      animations.forEach(controller => controller.destroy());
      animations.clear();
      controllerTickMap.clear();
    }
  };
};
