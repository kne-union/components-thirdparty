// HUD 与按钮扩展：懒加载的 DOM 叠加层（HUD 容器、按钮、进度条与文本）
export const name = 'ui';

const resolveFlowPosition = position => (position === 'static' || position === 'relative' ? position : null);

const applyPosition = (element, position, fallback) => {
  const resolved = position === undefined ? fallback : position;
  const flow = resolveFlowPosition(resolved);
  if (flow) {
    element.style.position = flow;
    return;
  }
  if (typeof resolved === 'string') {
    const map = {
      'top-left': { left: '12px', top: '12px' },
      'top-right': { right: '12px', top: '12px' },
      'bottom-left': { left: '12px', bottom: '12px' },
      'bottom-right': { right: '12px', bottom: '12px' },
      center: { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
    };
    Object.assign(element.style, map[resolved] || map['top-left']);
  } else if (resolved && typeof resolved === 'object') {
    Object.assign(element.style, resolved);
  }
};

export const create = (runtime, options = {}) => {
  const { container } = runtime;
  const doc = typeof document !== 'undefined' ? document : null;
  const created = new Set();
  let destroyed = false;

  const ensureContainer = () => {
    if (!container || !doc) {
      return false;
    }
    try {
      if (typeof window !== 'undefined' && window.getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
    } catch (error) {
      // 忽略样式读取异常
    }
    return true;
  };

  const track = element => {
    created.add(element);
    return element;
  };

  const createLayer = (layerOptions = {}) => {
    if (!ensureContainer()) {
      return null;
    }
    const element = doc.createElement('div');
    Object.assign(
      element.style,
      {
        position: 'absolute',
        inset: layerOptions.inset ?? '0',
        pointerEvents: layerOptions.pointerEvents || 'none',
        display: layerOptions.display || 'flex',
        flexDirection: layerOptions.flexDirection || 'column',
        alignItems: layerOptions.alignItems || 'flex-start',
        justifyContent: layerOptions.justifyContent || 'flex-start',
        gap: layerOptions.gap || '8px',
        padding: layerOptions.padding || '0',
        zIndex: layerOptions.zIndex || 10
      },
      layerOptions.style || {}
    );
    applyPosition(element, layerOptions.position, { left: '0', top: '0', right: '0', bottom: '0' });
    if (layerOptions.position === 'center') {
      Object.assign(element.style, { alignItems: 'center', justifyContent: 'center' });
    }
    container.appendChild(element);
    track(element);
    return {
      element,
      add(child) {
        if (child && element) {
          element.appendChild(child);
        }
      },
      remove(child) {
        if (child && element && child.parentNode === element) {
          element.removeChild(child);
        }
      },
      destroy() {
        element.remove();
        created.delete(element);
      }
    };
  };

  const createButton = (buttonOptions = {}) => {
    if (!ensureContainer()) {
      return null;
    }
    const element = doc.createElement('button');
    element.type = 'button';
    element.textContent = buttonOptions.label || '';
    Object.assign(
      element.style,
      {
        pointerEvents: 'auto',
        padding: buttonOptions.padding || '8px 16px',
        borderRadius: buttonOptions.borderRadius || '8px',
        border: buttonOptions.border || '1px solid rgba(255, 255, 255, 0.3)',
        background: buttonOptions.background || 'rgba(15, 23, 42, 0.75)',
        color: buttonOptions.color || '#ffffff',
        fontSize: buttonOptions.fontSize || '14px',
        cursor: 'pointer',
        touchAction: 'none',
        userSelect: 'none',
        zIndex: buttonOptions.zIndex || 15
      },
      buttonOptions.style || {}
    );
    applyPosition(element, buttonOptions.position, { left: '12px', bottom: '12px' });
    if (!resolveFlowPosition(buttonOptions.position)) {
      element.style.position = buttonOptions.position === 'center' ? 'relative' : 'absolute';
    }
    const handleClick = event => buttonOptions.onClick?.(event);
    element.addEventListener('click', handleClick);
    (buttonOptions.layer?.element || container).appendChild(element);
    track(element);
    const button = {
      element,
      setLabel(text) {
        element.textContent = text;
      },
      setDisabled(value) {
        element.disabled = Boolean(value);
        element.style.opacity = value ? '0.5' : '1';
      },
      destroy() {
        element.removeEventListener('click', handleClick);
        element.remove();
        created.delete(element);
      }
    };
    if (buttonOptions.disabled) {
      button.setDisabled(true);
    }
    return button;
  };

  const createProgressBar = (barOptions = {}) => {
    if (!ensureContainer()) {
      return null;
    }
    const width = Number.isFinite(barOptions.width) ? barOptions.width : 160;
    const height = Number.isFinite(barOptions.height) ? barOptions.height : 12;
    let max = Number.isFinite(barOptions.max) && barOptions.max > 0 ? barOptions.max : 100;
    let value = Number.isFinite(barOptions.value) ? barOptions.value : 0;
    const wrapper = doc.createElement('div');
    Object.assign(wrapper.style, {
      position: 'absolute',
      width: `${width}px`,
      height: `${height}px`,
      borderRadius: barOptions.borderRadius || `${height}px`,
      background: barOptions.background || 'rgba(15, 23, 42, 0.7)',
      overflow: 'hidden',
      pointerEvents: 'none',
      zIndex: barOptions.zIndex || 15
    });
    applyPosition(wrapper, barOptions.position, { left: '12px', top: '12px' });
    if (!resolveFlowPosition(barOptions.position)) {
      wrapper.style.position = 'absolute';
    }
    const fill = doc.createElement('div');
    Object.assign(fill.style, {
      width: '0%',
      height: '100%',
      background: barOptions.color || '#38bdf8',
      transition: barOptions.transition || 'width 0.15s ease'
    });
    wrapper.appendChild(fill);
    (barOptions.layer?.element || container).appendChild(wrapper);
    track(wrapper);
    const render = () => {
      const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
      fill.style.width = `${ratio * 100}%`;
    };
    render();
    return {
      element: wrapper,
      setValue(nextValue) {
        if (Number.isFinite(nextValue)) {
          value = nextValue;
          render();
        }
      },
      setMax(nextMax) {
        if (Number.isFinite(nextMax) && nextMax > 0) {
          max = nextMax;
          render();
        }
      },
      getValue: () => value,
      getMax: () => max,
      destroy() {
        wrapper.remove();
        created.delete(wrapper);
      }
    };
  };

  const createText = (textOptions = {}) => {
    if (!ensureContainer()) {
      return null;
    }
    const element = doc.createElement('div');
    element.textContent = textOptions.text ?? '';
    Object.assign(
      element.style,
      {
        position: 'absolute',
        color: textOptions.color || '#ffffff',
        fontSize: textOptions.fontSize || '14px',
        fontWeight: textOptions.fontWeight || 'normal',
        pointerEvents: 'none',
        zIndex: textOptions.zIndex || 15,
        textShadow: textOptions.textShadow || '0 1px 2px rgba(0, 0, 0, 0.5)'
      },
      textOptions.style || {}
    );
    applyPosition(element, textOptions.position, { left: '12px', top: '12px' });
    if (!resolveFlowPosition(textOptions.position)) {
      element.style.position = 'absolute';
    }
    (textOptions.layer?.element || container).appendChild(element);
    track(element);
    return {
      element,
      setText(text) {
        element.textContent = text ?? '';
      },
      destroy() {
        element.remove();
        created.delete(element);
      }
    };
  };

  return {
    createLayer,
    createButton,
    createProgressBar,
    createText,
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      created.forEach(element => element.remove());
      created.clear();
    }
  };
};
