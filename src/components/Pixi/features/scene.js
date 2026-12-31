// 场景状态扩展：暂停/恢复、时间缩放、页面隐藏自动暂停、重启事件与动画联动
import { safeTickerCall } from './registry';
export const name = 'scene';

export const create = (runtime, options = {}) => {
  const { app } = runtime;
  const ticker = app.ticker;
  const listeners = new Map();
  const animations = new Map();
  let paused = false;
  let timeScale = 1;
  let pausedByVisibility = false;

  const emit = (event, payload) => {
    const handlers = listeners.get(event);
    if (!handlers) {
      return;
    }
    handlers.forEach(handler => {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[Pixi] scene 事件 ${event} 回调执行失败`, error);
      }
    });
  };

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

  const applyAnimationSpeed = () => {
    animations.forEach((baseSpeed, controller) => {
      try {
        controller.speed = baseSpeed * timeScale;
      } catch (error) {
        // 忽略动画实例异常
      }
    });
  };

  const pause = () => {
    if (paused) {
      return;
    }
    paused = true;
    try {
      ticker.stop();
    } catch (error) {
      // 忽略 ticker 异常
    }
    animations.forEach((baseSpeed, controller) => {
      try {
        controller.pause?.();
      } catch (error) {
        // 忽略动画实例异常
      }
    });
    emit('pause');
    emit('change', { paused, timeScale });
  };

  const resume = () => {
    if (!paused) {
      return;
    }
    paused = false;
    try {
      ticker.start();
    } catch (error) {
      // 忽略 ticker 异常
    }
    animations.forEach((baseSpeed, controller) => {
      try {
        controller.play?.();
      } catch (error) {
        // 忽略动画实例异常
      }
    });
    emit('resume');
    emit('change', { paused, timeScale });
  };

  const toggle = () => {
    if (paused) {
      resume();
    } else {
      pause();
    }
    return paused;
  };

  const setTimeScale = value => {
    if (!Number.isFinite(value) || value <= 0) {
      return timeScale;
    }
    timeScale = value;
    try {
      ticker.speed = value;
    } catch (error) {
      // 忽略 ticker 异常
    }
    applyAnimationSpeed();
    emit('change', { paused, timeScale });
    return timeScale;
  };

  const registerAnimation = (controller, baseSpeed = 1) => {
    if (!controller) {
      return () => {};
    }
    const normalizedSpeed = Number.isFinite(baseSpeed) ? baseSpeed : 1;
    animations.set(controller, normalizedSpeed);
    try {
      controller.speed = normalizedSpeed * timeScale;
      if (paused) {
        controller.pause?.();
      }
    } catch (error) {
      // 忽略动画实例异常
    }
    return () => {
      animations.delete(controller);
    };
  };

  const restart = () => {
    emit('restart');
  };

  const handleVisibility = () => {
    if (typeof document === 'undefined') {
      return;
    }
    if (document.hidden) {
      if (!paused) {
        pausedByVisibility = true;
        pause();
      }
    } else if (pausedByVisibility) {
      pausedByVisibility = false;
      resume();
    }
  };

  if (options.autoPauseOnBlur !== false && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }

  return {
    get paused() {
      return paused;
    },
    get timeScale() {
      return timeScale;
    },
    isPaused: () => paused,
    getTimeScale: () => timeScale,
    pause,
    resume,
    toggle,
    setTimeScale,
    registerAnimation,
    restart,
    on,
    off,
    destroy() {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (paused) {
        paused = false;
        try {
          safeTickerCall(ticker, 'start');
        } catch (error) {
          // 忽略 ticker 异常
        }
      }
      try {
        ticker.speed = 1;
      } catch (error) {
        // 忽略 ticker 异常
      }
      animations.clear();
      listeners.clear();
    }
  };
};
