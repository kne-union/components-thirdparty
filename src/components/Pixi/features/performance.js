// 性能与资源扩展：DPR 上限、FPS 统计面板、手动裁剪与资源卸载
import { Assets } from 'pixi.js';
import { safeTickerCall } from './registry';
export const name = 'performance';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const create = (runtime, options = {}) => {
  const { app, container } = runtime;
  const ticker = app.ticker;
  const originalResolution = app.renderer?.resolution ?? 1;
  let maxDpr = Number.isFinite(options.maxDpr) && options.maxDpr > 0 ? options.maxDpr : null;
  let destroyed = false;

  const getDeviceDpr = () => (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

  const applyResolution = () => {
    if (destroyed || !app.renderer) {
      return;
    }
    const dpr = getDeviceDpr();
    const resolution = maxDpr ? Math.min(dpr, maxDpr) : dpr;
    try {
      const width = app.screen?.width ?? app.renderer.width;
      const height = app.screen?.height ?? app.renderer.height;
      if (Math.abs((app.renderer.resolution ?? 1) - resolution) > 1e-3) {
        app.renderer.resize(width, height, resolution);
      }
    } catch (error) {
      console.warn('[Pixi] performance 调整 resolution 失败', error);
    }
  };

  if (maxDpr) {
    applyResolution();
  }

  const handleResize = () => applyResolution();
  if (maxDpr && typeof window !== 'undefined') {
    window.addEventListener('resize', handleResize);
  }

  const monitors = new Set();
  const cullers = new Set();
  const overlays = new Set();

  const createMonitor = (monitorOptions = {}) => {
    const sampleWindow = Number.isFinite(monitorOptions.sampleWindow) ? monitorOptions.sampleWindow : 500;
    const stats = {
      fps: 0,
      frameTime: 0,
      minFrameTime: Infinity,
      maxFrameTime: 0,
      frames: 0,
      element: null
    };
    let elapsed = 0;
    let frameCount = 0;
    let frameTimeSum = 0;
    let minFrameTime = Infinity;
    let maxFrameTime = 0;
    let displayAccumulator = 0;

    let element = null;
    if (monitorOptions.overlay) {
      element = document.createElement('div');
      Object.assign(element.style, {
        position: 'absolute',
        top: '8px',
        left: '8px',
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
      overlays.add(element);
    }
    stats.element = element;

    const listener = tickerObj => {
      const deltaMS = tickerObj?.deltaMS ?? 16.6667;
      elapsed += deltaMS;
      frameCount += 1;
      frameTimeSum += deltaMS;
      minFrameTime = Math.min(minFrameTime, deltaMS);
      maxFrameTime = Math.max(maxFrameTime, deltaMS);
      displayAccumulator += deltaMS;
      if (elapsed >= sampleWindow) {
        const fps = (frameCount / elapsed) * 1000;
        stats.fps = Math.round(fps * 10) / 10;
        stats.frameTime = Math.round((frameTimeSum / frameCount) * 100) / 100;
        stats.minFrameTime = Math.round(minFrameTime * 100) / 100;
        stats.maxFrameTime = Math.round(maxFrameTime * 100) / 100;
        stats.frames += frameCount;
        elapsed = 0;
        frameCount = 0;
        frameTimeSum = 0;
        minFrameTime = Infinity;
        maxFrameTime = 0;
        if (element) {
          element.textContent = `FPS ${stats.fps} · ${stats.frameTime}ms (min ${stats.minFrameTime} / max ${stats.maxFrameTime})`;
        }
      }
    };
    ticker.add(listener);
    monitors.add(listener);

    return {
      get fps() {
        return stats.fps;
      },
      get frameTime() {
        return stats.frameTime;
      },
      get minFrameTime() {
        return stats.minFrameTime;
      },
      get maxFrameTime() {
        return stats.maxFrameTime;
      },
      get frames() {
        return stats.frames;
      },
      element,
      reset() {
        elapsed = 0;
        frameCount = 0;
        frameTimeSum = 0;
        minFrameTime = Infinity;
        maxFrameTime = 0;
        stats.fps = 0;
        stats.frameTime = 0;
        stats.minFrameTime = Infinity;
        stats.maxFrameTime = 0;
      },
      destroy() {
        safeTickerCall(ticker, 'remove', listener);
        monitors.delete(listener);
        if (element) {
          element.remove();
          overlays.delete(element);
        }
      }
    };
  };

  const createCuller = (cullerOptions = {}) => {
    const getViewport =
      cullerOptions.getViewport ||
      (() => ({
        x: 0,
        y: 0,
        width: app.screen?.width ?? 0,
        height: app.screen?.height ?? 0
      }));
    const margin = Number.isFinite(cullerOptions.margin) ? cullerOptions.margin : 0;
    let targetContainer = cullerOptions.container || app.stage;
    let enabled = true;

    const update = () => {
      if (destroyed || !enabled || !targetContainer) {
        return;
      }
      const viewport = getViewport();
      if (!viewport) {
        return;
      }
      const viewLeft = viewport.x - margin;
      const viewTop = viewport.y - margin;
      const viewRight = viewport.x + viewport.width + margin;
      const viewBottom = viewport.y + viewport.height + margin;
      const children = targetContainer.children || [];
      children.forEach(child => {
        if (child.cullable === false) {
          return;
        }
        let bounds;
        if (typeof cullerOptions.getBounds === 'function') {
          bounds = cullerOptions.getBounds(child);
        } else if (typeof child.getBounds === 'function') {
          bounds = child.getBounds();
        }
        if (!bounds) {
          return;
        }
        const left = bounds.x ?? bounds.minX ?? 0;
        const top = bounds.y ?? bounds.minY ?? 0;
        const right = bounds.x !== undefined ? bounds.x + bounds.width : bounds.maxX;
        const bottom = bounds.y !== undefined ? bounds.y + bounds.height : bounds.maxY;
        const visible = right >= viewLeft && left <= viewRight && bottom >= viewTop && top <= viewBottom;
        if (child.visible !== visible) {
          child.visible = visible;
        }
      });
    };

    const listener = () => update();
    if (cullerOptions.autoUpdate !== false) {
      ticker.add(listener);
    }
    update();

    return {
      update,
      setContainer(nextContainer) {
        targetContainer = nextContainer || app.stage;
        update();
      },
      setEnabled(value) {
        enabled = Boolean(value);
        if (enabled) {
          update();
        }
      },
      destroy() {
        safeTickerCall(ticker, 'remove', listener);
        cullers.delete(listener);
      }
    };
  };

  const unload = async aliases => {
    const list = Array.isArray(aliases) ? aliases : [aliases];
    const valid = list.filter(Boolean);
    if (valid.length === 0) {
      return [];
    }
    const results = await Promise.all(
      valid.map(alias =>
        Promise.resolve()
          .then(() => Assets.unload(alias))
          .then(() => true)
          .catch(error => {
            console.warn(`[Pixi] 卸载资源 ${alias} 失败`, error);
            return false;
          })
      )
    );
    return results;
  };

  const unloadAll = async () => {
    const assets = runtime.getAssets?.() || {};
    return unload(Object.keys(assets));
  };

  return {
    setMaxDpr(value) {
      maxDpr = Number.isFinite(value) && value > 0 ? value : null;
      applyResolution();
      return maxDpr;
    },
    getMaxDpr: () => maxDpr,
    getResolution: () => app.renderer?.resolution ?? 1,
    applyResolution,
    createMonitor,
    createCuller,
    unload,
    unloadAll,
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize);
      }
      monitors.forEach(listener => safeTickerCall(ticker, 'remove', listener));
      monitors.clear();
      cullers.forEach(listener => safeTickerCall(ticker, 'remove', listener));
      cullers.clear();
      overlays.forEach(element => element.remove());
      overlays.clear();
      try {
        const width = app.screen?.width ?? app.renderer.width;
        const height = app.screen?.height ?? app.renderer.height;
        app.renderer.resize(width, height, originalResolution);
      } catch (error) {
        // 忽略恢复异常
      }
    }
  };
};
