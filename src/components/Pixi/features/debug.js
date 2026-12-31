// 调试扩展：物理碰撞体调试绘制、网格与 FPS 面板
import { Graphics } from 'pixi.js';
import { safeTickerCall } from './registry';
export const name = 'debug';

export const create = (runtime, options = {}) => {
  const { app, container } = runtime;
  const ticker = app.ticker;
  const overlays = new Set();
  let destroyed = false;

  const showColliders = (physics, colliderOptions = {}) => {
    const {
      color = 0x22d3ee,
      sensorColor = 0xf59e0b,
      staticColor = 0x94a3b8,
      lineWidth = 1,
      fillAlpha = 0.08,
      parent = app.stage,
      autoUpdate = true
    } = colliderOptions;
    const graphics = new Graphics();
    parent?.addChild?.(graphics);

    const draw = () => {
      if (!physics || typeof physics.getDebugShapes !== 'function') {
        return;
      }
      graphics.clear();
      const shapes = physics.getDebugShapes();
      shapes.forEach(shape => {
        const strokeColor = shape.isSensor ? sensorColor : shape.isStatic || shape.isKinematic ? staticColor : color;
        if (shape.shape === 'circle') {
          graphics
            .circle(shape.x, shape.y, shape.radius)
            .fill({ color: strokeColor, alpha: fillAlpha })
            .stroke({ width: lineWidth, color: strokeColor });
        } else {
          const halfWidth = shape.width / 2;
          const halfHeight = shape.height / 2;
          const cos = Math.cos(shape.angle);
          const sin = Math.sin(shape.angle);
          const corners = [
            [-halfWidth, -halfHeight],
            [halfWidth, -halfHeight],
            [halfWidth, halfHeight],
            [-halfWidth, halfHeight]
          ];
          const points = [];
          corners.forEach(([localX, localY]) => {
            points.push(shape.x + localX * cos - localY * sin, shape.y + localX * sin + localY * cos);
          });
          graphics.poly(points, true).fill({ color: strokeColor, alpha: fillAlpha }).stroke({ width: lineWidth, color: strokeColor });
        }
      });
    };

    const listener = () => draw();
    if (autoUpdate) {
      ticker.add(listener);
    }
    draw();

    const overlay = {
      graphics,
      refresh: draw,
      destroy() {
        safeTickerCall(ticker, 'remove', listener);
        overlays.delete(overlay);
        graphics.destroy();
      }
    };
    overlays.add(overlay);
    return overlay;
  };

  const showGrid = (gridOptions = {}) => {
    const {
      x = 0,
      y = 0,
      width = app.screen?.width ?? 0,
      height = app.screen?.height ?? 0,
      size = 50,
      color = 0x475569,
      alpha = 0.4,
      lineWidth = 1,
      parent = app.stage
    } = gridOptions;
    const graphics = new Graphics();
    parent?.addChild?.(graphics);
    const draw = () => {
      graphics.clear();
      for (let gx = x; gx <= x + width; gx += size) {
        graphics.moveTo(gx, y).lineTo(gx, y + height);
      }
      for (let gy = y; gy <= y + height; gy += size) {
        graphics.moveTo(x, gy).lineTo(x + width, gy);
      }
      graphics.stroke({ width: lineWidth, color, alpha });
    };
    draw();
    const overlay = {
      graphics,
      refresh: draw,
      destroy() {
        overlays.delete(overlay);
        graphics.destroy();
      }
    };
    overlays.add(overlay);
    return overlay;
  };

  const showStats = (statsOptions = {}) => {
    const sampleWindow = Number.isFinite(statsOptions.sampleWindow) ? statsOptions.sampleWindow : 500;
    const element = document.createElement('div');
    Object.assign(element.style, {
      position: 'absolute',
      top: statsOptions.top || '8px',
      right: statsOptions.right || '8px',
      padding: '4px 8px',
      background: 'rgba(15, 23, 42, 0.65)',
      color: '#e2e8f0',
      fontFamily: 'monospace',
      fontSize: '12px',
      lineHeight: '1.4',
      borderRadius: '4px',
      pointerEvents: 'none',
      zIndex: 20
    });
    if (container) {
      try {
        if (window.getComputedStyle(container).position === 'static') {
          container.style.position = 'relative';
        }
      } catch (error) {
        // 忽略样式读取异常
      }
      container.appendChild(element);
    }
    let elapsed = 0;
    let frames = 0;
    const stats = { fps: 0, frameTime: 0, element };
    const listener = tickerObj => {
      const deltaMS = tickerObj?.deltaMS ?? 16.6667;
      elapsed += deltaMS;
      frames += 1;
      if (elapsed >= sampleWindow) {
        stats.fps = Math.round((frames / elapsed) * 1000 * 10) / 10;
        stats.frameTime = Math.round((elapsed / frames) * 100) / 100;
        element.textContent = `FPS ${stats.fps} · ${stats.frameTime}ms`;
        elapsed = 0;
        frames = 0;
      }
    };
    ticker.add(listener);
    const overlay = {
      element,
      get fps() {
        return stats.fps;
      },
      get frameTime() {
        return stats.frameTime;
      },
      destroy() {
        safeTickerCall(ticker, 'remove', listener);
        element.remove();
        overlays.delete(overlay);
      }
    };
    overlays.add(overlay);
    return overlay;
  };

  return {
    showColliders,
    showGrid,
    showStats,
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      overlays.forEach(overlay => overlay.destroy());
      overlays.clear();
    }
  };
};
