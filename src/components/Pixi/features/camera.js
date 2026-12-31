// 摄像机扩展：跟随、边界限制、缩放、屏幕震动与坐标转换
import { safeTickerCall } from './registry';
export const name = 'camera';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const create = (runtime, options = {}) => {
  const { app } = runtime;
  const ticker = app.ticker;
  let target = app.stage;
  let x = Number.isFinite(options.x) ? options.x : 0;
  let y = Number.isFinite(options.y) ? options.y : 0;
  let zoom = Number.isFinite(options.zoom) && options.zoom > 0 ? options.zoom : 1;
  let targetZoom = zoom;
  let zoomLerp = 1;
  let bounds = options.bounds || null;
  let followSource = null;
  let followOptions = {};
  let shakeState = { intensity: 0, duration: 0, elapsed: 0, offsetX: 0, offsetY: 0 };
  let destroyed = false;

  const getViewportSize = () => {
    const width = app.screen?.width ?? app.renderer?.width ?? 0;
    const height = app.screen?.height ?? app.renderer?.height ?? 0;
    return { width, height };
  };

  const resolveFollowPosition = () => {
    if (!followSource) {
      return null;
    }
    const source = typeof followSource === 'function' ? followSource() : followSource;
    if (!source) {
      return null;
    }
    const offset = followOptions.offset || { x: 0, y: 0 };
    return {
      x: (source.x ?? 0) + (offset.x ?? 0),
      y: (source.y ?? 0) + (offset.y ?? 0)
    };
  };

  const clampToBounds = () => {
    if (!bounds) {
      return;
    }
    const { width, height } = getViewportSize();
    const halfWidth = width / (2 * zoom);
    const halfHeight = height / (2 * zoom);
    const minX = bounds.x + halfWidth;
    const maxX = bounds.x + bounds.width - halfWidth;
    const minY = bounds.y + halfHeight;
    const maxY = bounds.y + bounds.height - halfHeight;
    x = minX > maxX ? bounds.x + bounds.width / 2 : clamp(x, minX, maxX);
    y = minY > maxY ? bounds.y + bounds.height / 2 : clamp(y, minY, maxY);
  };

  const applyTransform = () => {
    if (!target || destroyed) {
      return;
    }
    const { width, height } = getViewportSize();
    target.scale.set(zoom, zoom);
    target.position.set(width / 2 - x * zoom + shakeState.offsetX, height / 2 - y * zoom + shakeState.offsetY);
  };

  const update = ticker => {
    if (destroyed) {
      return;
    }
    const deltaMS = ticker?.deltaMS ?? 16.6667;
    if (followSource) {
      const desired = resolveFollowPosition();
      if (desired) {
        const lerp = Number.isFinite(followOptions.lerp) ? followOptions.lerp : 0.12;
        const factor = lerp >= 1 ? 1 : 1 - Math.pow(1 - lerp, deltaMS / 16.6667);
        x += (desired.x - x) * factor;
        y += (desired.y - y) * factor;
      }
    }
    if (Math.abs(targetZoom - zoom) > 1e-4) {
      const factor = zoomLerp >= 1 ? 1 : 1 - Math.pow(1 - zoomLerp, deltaMS / 16.6667);
      zoom += (targetZoom - zoom) * factor;
      if (Math.abs(targetZoom - zoom) <= 1e-4) {
        zoom = targetZoom;
      }
    }
    if (shakeState.elapsed < shakeState.duration) {
      shakeState.elapsed += deltaMS;
      if (shakeState.elapsed >= shakeState.duration) {
        shakeState.offsetX = 0;
        shakeState.offsetY = 0;
      } else {
        const falloff = 1 - shakeState.elapsed / shakeState.duration;
        shakeState.offsetX = (Math.random() * 2 - 1) * shakeState.intensity * falloff;
        shakeState.offsetY = (Math.random() * 2 - 1) * shakeState.intensity * falloff;
      }
    }
    clampToBounds();
    applyTransform();
  };

  ticker.add(update);
  clampToBounds();
  applyTransform();

  return {
    setWorld(container) {
      target = container || app.stage;
      applyTransform();
    },
    getWorld: () => target,
    setPosition(nextX, nextY) {
      if (Number.isFinite(nextX)) {
        x = nextX;
      }
      if (Number.isFinite(nextY)) {
        y = nextY;
      }
      clampToBounds();
      applyTransform();
    },
    moveBy(dx, dy) {
      x += dx ?? 0;
      y += dy ?? 0;
      clampToBounds();
      applyTransform();
    },
    getPosition: () => ({ x, y }),
    setZoom(value) {
      if (!Number.isFinite(value) || value <= 0) {
        return;
      }
      zoom = value;
      targetZoom = value;
      zoomLerp = 1;
      clampToBounds();
      applyTransform();
    },
    zoomTo(value, lerp = 0.15) {
      if (!Number.isFinite(value) || value <= 0) {
        return;
      }
      targetZoom = value;
      zoomLerp = Number.isFinite(lerp) && lerp > 0 ? lerp : 0.15;
    },
    getZoom: () => zoom,
    follow(source, followConfig = {}) {
      followSource = source;
      followOptions = followConfig || {};
    },
    stopFollow() {
      followSource = null;
      followOptions = {};
    },
    setBounds(nextBounds) {
      bounds = nextBounds || null;
      clampToBounds();
      applyTransform();
    },
    getBounds: () => bounds,
    shake(intensity = 8, duration = 300) {
      if (!Number.isFinite(intensity) || !Number.isFinite(duration) || duration <= 0) {
        return;
      }
      shakeState = { intensity: Math.abs(intensity), duration, elapsed: 0, offsetX: 0, offsetY: 0 };
    },
    worldToScreen(worldX, worldY) {
      const { width, height } = getViewportSize();
      return {
        x: (worldX - x) * zoom + width / 2 + shakeState.offsetX,
        y: (worldY - y) * zoom + height / 2 + shakeState.offsetY
      };
    },
    screenToWorld(screenX, screenY) {
      const { width, height } = getViewportSize();
      return {
        x: x + (screenX - width / 2 - shakeState.offsetX) / zoom,
        y: y + (screenY - height / 2 - shakeState.offsetY) / zoom
      };
    },
    update: () => update({ deltaMS: 16.6667 }),
    destroy() {
      destroyed = true;
      safeTickerCall(ticker, 'remove', update);
      if (target && target !== app.stage) {
        target.position.set(0, 0);
        target.scale.set(1, 1);
      }
    }
  };
};
