// 屏幕与设备扩展：全屏切换、横竖屏提示、触屏行为锁定与 WebFont 预加载
export const name = 'screen';

export const create = (runtime, options = {}) => {
  const { container, app } = runtime;
  const targetElement = container || runtime.canvas || app?.canvas || null;
  const win = typeof window !== 'undefined' ? window : null;
  const doc = typeof document !== 'undefined' ? document : null;
  const cleanups = [];
  let orientationOverlay = null;
  let orientationMode = options.orientation || null;
  let destroyed = false;

  const applyTouchStyles = () => {
    if (!targetElement || options.touchAction === false) {
      return;
    }
    targetElement.style.touchAction = options.touchAction || 'none';
    targetElement.style.userSelect = 'none';
    targetElement.style.webkitUserSelect = 'none';
    targetElement.style.webkitTouchCallout = 'none';
  };
  applyTouchStyles();

  const preventContextMenu = event => event.preventDefault();
  const preventGesture = event => event.preventDefault();
  if (targetElement && options.preventContextMenu !== false) {
    targetElement.addEventListener('contextmenu', preventContextMenu);
    cleanups.push(() => targetElement.removeEventListener('contextmenu', preventContextMenu));
  }
  if (targetElement && options.preventGesture !== false) {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(type => {
      targetElement.addEventListener(type, preventGesture);
      cleanups.push(() => targetElement.removeEventListener(type, preventGesture));
    });
  }

  const getOrientation = () => {
    if (!win) {
      return 'landscape';
    }
    return win.innerWidth >= win.innerHeight ? 'landscape' : 'portrait';
  };

  const destroyOrientationOverlay = () => {
    if (orientationOverlay) {
      orientationOverlay.remove();
      orientationOverlay = null;
    }
  };

  const updateOrientationOverlay = () => {
    if (!doc || !orientationMode) {
      destroyOrientationOverlay();
      return;
    }
    const current = getOrientation();
    const mismatch = orientationMode === 'landscape' ? current === 'portrait' : current === 'landscape';
    if (!mismatch) {
      destroyOrientationOverlay();
      return;
    }
    if (orientationOverlay) {
      return;
    }
    orientationOverlay = doc.createElement('div');
    orientationOverlay.textContent = options.orientationMessage || (orientationMode === 'landscape' ? '请横屏使用' : '请竖屏使用');
    Object.assign(orientationOverlay.style, {
      position: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(15, 23, 42, 0.9)',
      color: '#ffffff',
      fontSize: '16px',
      zIndex: 50,
      textAlign: 'center',
      padding: '16px'
    });
    if (targetElement) {
      try {
        if (win && win.getComputedStyle && win.getComputedStyle(targetElement).position === 'static') {
          targetElement.style.position = 'relative';
        }
      } catch (error) {
        // 忽略样式读取异常
      }
      targetElement.appendChild(orientationOverlay);
    } else if (doc.body) {
      doc.body.appendChild(orientationOverlay);
    }
  };

  const handleOrientationEvent = () => updateOrientationOverlay();
  if (win) {
    win.addEventListener('resize', handleOrientationEvent);
    win.addEventListener('orientationchange', handleOrientationEvent);
    cleanups.push(() => {
      win.removeEventListener('resize', handleOrientationEvent);
      win.removeEventListener('orientationchange', handleOrientationEvent);
    });
  }
  updateOrientationOverlay();

  const isFullscreen = () => Boolean(doc && doc.fullscreenElement);
  const enterFullscreen = async element => {
    const el = element || targetElement;
    if (!el || typeof el.requestFullscreen !== 'function') {
      return false;
    }
    try {
      await el.requestFullscreen();
      applyFullscreenLayout();
      return true;
    } catch (error) {
      console.warn('[Pixi] 进入全屏失败', error);
      return false;
    }
  };
  const exitFullscreen = async () => {
    if (!doc || typeof doc.exitFullscreen !== 'function' || !doc.fullscreenElement) {
      return false;
    }
    try {
      await doc.exitFullscreen();
      applyFullscreenLayout();
      return true;
    } catch (error) {
      console.warn('[Pixi] 退出全屏失败', error);
      return false;
    }
  };
  const toggleFullscreen = async element => (isFullscreen() ? exitFullscreen() : enterFullscreen(element));

  // 全屏时容器与渲染器自动铺满屏幕：组件固定 width / height 时，容器内联尺寸会阻止全屏元素拉伸，canvas 也保持旧尺寸
  let fullscreenInlineSize = null;
  let fullscreenResizeHandler = null;
  const isTargetFullscreen = () => Boolean(doc && targetElement && doc.fullscreenElement === targetElement);

  const resizeRendererToContainer = () => {
    if (!targetElement || !app?.renderer) {
      return;
    }
    const width = targetElement.clientWidth;
    const height = targetElement.clientHeight;
    if (width > 0 && height > 0) {
      try {
        app.renderer.resize(width, height, app.renderer.resolution || 1);
      } catch (error) {
        console.warn('[Pixi] 全屏调整渲染尺寸失败', error);
      }
    }
  };

  const restoreFullscreenStyle = () => {
    if (!fullscreenInlineSize || !targetElement) {
      return;
    }
    targetElement.style.width = fullscreenInlineSize.width;
    targetElement.style.height = fullscreenInlineSize.height;
    fullscreenInlineSize = null;
  };

  const applyFullscreenLayout = () => {
    if (!targetElement || options.resizeOnFullscreen === false) {
      return;
    }
    if (isTargetFullscreen()) {
      if (!fullscreenInlineSize) {
        fullscreenInlineSize = { width: targetElement.style.width, height: targetElement.style.height };
        targetElement.style.width = '100%';
        targetElement.style.height = '100%';
      }
      resizeRendererToContainer();
      if (win && !fullscreenResizeHandler) {
        fullscreenResizeHandler = () => resizeRendererToContainer();
        win.addEventListener('resize', fullscreenResizeHandler);
      }
      // 部分浏览器 fullscreenchange 触发时布局尚未更新，下一帧再同步一次
      if (win && typeof win.requestAnimationFrame === 'function') {
        win.requestAnimationFrame(() => {
          if (!destroyed && isTargetFullscreen()) {
            resizeRendererToContainer();
          }
        });
      }
      return;
    }
    if (fullscreenInlineSize) {
      restoreFullscreenStyle();
      if (win && fullscreenResizeHandler) {
        win.removeEventListener('resize', fullscreenResizeHandler);
        fullscreenResizeHandler = null;
      }
      resizeRendererToContainer();
    }
  };

  if (doc) {
    doc.addEventListener('fullscreenchange', applyFullscreenLayout);
    cleanups.push(() => {
      doc.removeEventListener('fullscreenchange', applyFullscreenLayout);
      if (win && fullscreenResizeHandler) {
        win.removeEventListener('resize', fullscreenResizeHandler);
        fullscreenResizeHandler = null;
      }
      if (fullscreenInlineSize) {
        restoreFullscreenStyle();
        resizeRendererToContainer();
      }
    });
  }

  const loadFonts = async fonts => {
    const list = Array.isArray(fonts) ? fonts : fonts ? [fonts] : [];
    if (!doc || !doc.fonts || typeof FontFace === 'undefined') {
      return list.map(() => false);
    }
    const results = [];
    for (let index = 0; index < list.length; index += 1) {
      const font = list[index];
      const family = typeof font === 'string' ? font : font.family;
      const url = typeof font === 'string' ? font : font.url || font.src;
      if (!family || !url) {
        results.push(false);
        continue;
      }
      try {
        const face = new FontFace(family, `url(${url})`, font.descriptors || {});
        await face.load();
        doc.fonts.add(face);
        results.push(true);
      } catch (error) {
        console.warn(`[Pixi] 字体 ${family} 加载失败`, error);
        results.push(false);
      }
    }
    return results;
  };

  const onOrientationChange = handler => {
    if (!win || typeof handler !== 'function') {
      return () => {};
    }
    const listener = () => handler(getOrientation());
    win.addEventListener('resize', listener);
    win.addEventListener('orientationchange', listener);
    return () => {
      win.removeEventListener('resize', listener);
      win.removeEventListener('orientationchange', listener);
    };
  };

  return {
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
    loadFonts,
    getOrientation,
    onOrientationChange,
    setOrientationMode(mode) {
      orientationMode = mode || null;
      updateOrientationOverlay();
    },
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      cleanups.forEach(cleanup => cleanup());
      cleanups.length = 0;
      destroyOrientationOverlay();
      if (targetElement) {
        targetElement.style.touchAction = '';
        targetElement.style.userSelect = '';
        targetElement.style.webkitUserSelect = '';
        targetElement.style.webkitTouchCallout = '';
      }
    }
  };
};
