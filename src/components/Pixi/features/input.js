// 输入管理扩展：键盘状态、指针/多点触控、手势识别、虚拟摇杆与屏幕按钮
export const name = 'input';

const DEFAULT_PREVENT_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

export const create = (runtime, options = {}) => {
  const { app, container } = runtime;
  const canvas = runtime.canvas || app?.canvas || null;
  const win = typeof window !== 'undefined' ? window : null;
  const doc = typeof document !== 'undefined' ? document : null;
  const listeners = new Map();
  const keysDown = new Set();
  const keysPressed = new Set();
  const pointerMap = new Map();
  const overlays = new Set();
  const joysticks = [];
  const buttons = [];
  const longPressTimers = new Map();
  let primaryPointerId = null;
  let pinchDistance = null;
  let destroyed = false;

  const emit = (event, payload) => {
    const handlers = listeners.get(event);
    if (!handlers) {
      return;
    }
    handlers.forEach(handler => {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[Pixi] input 事件 ${event} 回调执行失败`, error);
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

  const preventKeys = new Set(Array.isArray(options.preventDefaultKeys) ? options.preventDefaultKeys : DEFAULT_PREVENT_KEYS);
  const moveThreshold = Number.isFinite(options.moveThreshold) ? options.moveThreshold : 6;
  const dragThreshold = Number.isFinite(options.dragThreshold) ? options.dragThreshold : 6;
  const tapMaxDuration = Number.isFinite(options.tapMaxDuration) ? options.tapMaxDuration : 250;
  const longPressDelay = Number.isFinite(options.longPressDelay) ? options.longPressDelay : 500;

  const clearLongPress = pointerId => {
    const timer = longPressTimers.get(pointerId);
    if (timer) {
      clearTimeout(timer);
      longPressTimers.delete(pointerId);
    }
  };

  const handleKeyDown = event => {
    if (options.preventDefault !== false && preventKeys.has(event.code)) {
      event.preventDefault();
    }
    if (!keysDown.has(event.code)) {
      keysDown.add(event.code);
      keysPressed.add(event.code);
      emit('keydown', { code: event.code, key: event.key, event });
    }
  };

  const handleKeyUp = event => {
    keysDown.delete(event.code);
    emit('keyup', { code: event.code, key: event.key, event });
  };

  const clearKeyboard = () => {
    keysDown.clear();
    keysPressed.clear();
  };

  const toCanvasPoint = event => {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') {
      return { x: event.clientX ?? 0, y: event.clientY ?? 0 };
    }
    const rect = canvas.getBoundingClientRect();
    const logicalWidth = app?.screen?.width || canvas.width || rect.width || 1;
    const logicalHeight = app?.screen?.height || canvas.height || rect.height || 1;
    const scaleX = rect.width ? logicalWidth / rect.width : 1;
    const scaleY = rect.height ? logicalHeight / rect.height : 1;
    return {
      x: ((event.clientX ?? 0) - rect.left) * scaleX,
      y: ((event.clientY ?? 0) - rect.top) * scaleY
    };
  };

  const createPointerState = (event, point) => ({
    id: event.pointerId,
    pointerType: event.pointerType || 'mouse',
    x: point.x,
    y: point.y,
    startX: point.x,
    startY: point.y,
    prevX: point.x,
    prevY: point.y,
    startTime: Date.now(),
    down: true,
    dragging: false
  });

  const handlePointerDown = event => {
    if (!canvas) {
      return;
    }
    if (options.preventDefault !== false && event.pointerType === 'touch') {
      event.preventDefault();
    }
    const point = toCanvasPoint(event);
    const pointer = createPointerState(event, point);
    pointerMap.set(pointer.id, pointer);
    if (primaryPointerId === null) {
      primaryPointerId = pointer.id;
    }
    emit('pointerdown', { pointer, event });

    clearLongPress(pointer.id);
    longPressTimers.set(
      pointer.id,
      setTimeout(() => {
        const current = pointerMap.get(pointer.id);
        if (!current || !current.down) {
          return;
        }
        if (Math.hypot(current.x - current.startX, current.y - current.startY) <= moveThreshold) {
          emit('longpress', { pointer: current, event });
        }
      }, longPressDelay)
    );

    if (pointerMap.size === 2) {
      const [first, second] = Array.from(pointerMap.values());
      pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
    }
  };

  const handlePointerMove = event => {
    const pointer = pointerMap.get(event.pointerId);
    if (!pointer) {
      return;
    }
    const point = toCanvasPoint(event);
    const dx = point.x - pointer.prevX;
    const dy = point.y - pointer.prevY;
    pointer.prevX = point.x;
    pointer.prevY = point.y;
    pointer.x = point.x;
    pointer.y = point.y;
    emit('pointermove', { pointer, dx, dy, event });

    const movedFromStart = Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY);
    if (movedFromStart > moveThreshold) {
      clearLongPress(pointer.id);
    }
    if (pointer.down && !pointer.dragging && movedFromStart > dragThreshold) {
      pointer.dragging = true;
      emit('dragstart', { pointer, event });
    }
    if (pointer.dragging) {
      emit('dragmove', { pointer, dx, dy, event });
    }

    if (pointerMap.size >= 2) {
      const pointers = Array.from(pointerMap.values()).filter(item => item.down);
      if (pointers.length >= 2) {
        const [first, second] = pointers;
        const distance = Math.hypot(first.x - second.x, first.y - second.y) || 1;
        if (pinchDistance !== null && pinchDistance > 0) {
          const deltaScale = distance / pinchDistance;
          emit('pinch', {
            scale: distance / pinchDistance,
            deltaScale,
            centerX: (first.x + second.x) / 2,
            centerY: (first.y + second.y) / 2,
            event
          });
        }
        pinchDistance = distance;
      }
    }
  };

  const handlePointerUp = (event, canceled = false) => {
    const pointer = pointerMap.get(event.pointerId);
    if (!pointer) {
      return;
    }
    const point = toCanvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    clearLongPress(pointer.id);
    const duration = Date.now() - pointer.startTime;
    const distance = Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY);
    pointer.down = false;
    pointerMap.delete(pointer.id);
    if (primaryPointerId === pointer.id) {
      const nextId = pointerMap.keys().next();
      primaryPointerId = nextId.done ? null : nextId.value;
    }
    emit(canceled ? 'pointercancel' : 'pointerup', { pointer, event });
    if (!canceled) {
      if (pointer.dragging) {
        emit('dragend', { pointer, event });
      } else if (duration <= tapMaxDuration && distance <= moveThreshold) {
        emit('tap', { pointer, event });
      }
    }
    if (pointerMap.size < 2) {
      pinchDistance = null;
    }
  };

  const handlePointerCancel = event => handlePointerUp(event, true);

  const handleBlur = () => {
    clearKeyboard();
    pointerMap.forEach((pointer, id) => {
      clearLongPress(id);
      emit('pointercancel', { pointer });
    });
    pointerMap.clear();
    primaryPointerId = null;
    pinchDistance = null;
  };

  const handleVisibility = () => {
    if (doc?.hidden) {
      handleBlur();
    }
  };

  if (win && options.keyboard !== false) {
    win.addEventListener('keydown', handleKeyDown);
    win.addEventListener('keyup', handleKeyUp);
    win.addEventListener('blur', handleBlur);
  }
  if (doc) {
    doc.addEventListener('visibilitychange', handleVisibility);
  }
  if (canvas && options.pointer !== false) {
    if (options.touchAction !== false) {
      canvas.style.touchAction = 'none';
    }
    canvas.addEventListener('pointerdown', handlePointerDown);
  }
  if (win) {
    win.addEventListener('pointermove', handlePointerMove);
    win.addEventListener('pointerup', handlePointerUp);
    win.addEventListener('pointercancel', handlePointerCancel);
  }

  const isDown = code => keysDown.has(code);
  const wasPressed = code => {
    const pressed = keysPressed.has(code);
    if (pressed) {
      keysPressed.delete(code);
    }
    return pressed;
  };
  const getKeys = () => Array.from(keysDown);
  const getPointer = id => {
    if (id === undefined || id === null) {
      return primaryPointerId === null ? null : pointerMap.get(primaryPointerId) || null;
    }
    return pointerMap.get(id) || null;
  };
  const getPointers = () => Array.from(pointerMap.values());
  const isPointerDown = id => Boolean(getPointer(id)?.down);

  const ensureContainerPosition = () => {
    if (!container) {
      return;
    }
    try {
      if (win && win.getComputedStyle && win.getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
    } catch (error) {
      // 忽略样式读取异常
    }
  };

  const applyPosition = (element, position, fallback) => {
    const resolved = position === undefined ? fallback : position;
    if (typeof resolved === 'string') {
      const map = {
        'top-left': { left: '20px', top: '20px' },
        'top-right': { right: '20px', top: '20px' },
        'bottom-left': { left: '20px', bottom: '20px' },
        'bottom-right': { right: '20px', bottom: '20px' }
      };
      Object.assign(element.style, map[resolved] || map['bottom-left']);
    } else if (resolved && typeof resolved === 'object') {
      Object.assign(element.style, resolved);
    }
  };

  const createVirtualJoystick = (joystickOptions = {}) => {
    if (!doc || !container) {
      return null;
    }
    ensureContainerPosition();
    const size = Number.isFinite(joystickOptions.size) ? joystickOptions.size : 120;
    const knobSize = Number.isFinite(joystickOptions.knobSize) ? joystickOptions.knobSize : size * 0.45;
    const deadzone = Number.isFinite(joystickOptions.deadzone) ? joystickOptions.deadzone : 0.15;
    const base = doc.createElement('div');
    const knob = doc.createElement('div');
    Object.assign(base.style, {
      position: 'absolute',
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      background: joystickOptions.background || 'rgba(15, 23, 42, 0.35)',
      border: '2px solid rgba(255, 255, 255, 0.35)',
      touchAction: 'none',
      userSelect: 'none',
      zIndex: 10,
      opacity: joystickOptions.opacity ?? 0.9
    });
    applyPosition(base, joystickOptions.position, { left: '20px', bottom: '20px' });
    Object.assign(knob.style, {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: `${knobSize}px`,
      height: `${knobSize}px`,
      borderRadius: '50%',
      background: joystickOptions.knobColor || 'rgba(255, 255, 255, 0.75)',
      transform: 'translate(-50%, -50%)',
      pointerEvents: 'none'
    });
    base.appendChild(knob);
    container.appendChild(base);
    overlays.add(base);

    let activePointerId = null;
    let vector = { x: 0, y: 0, active: false, angle: 0, magnitude: 0 };

    const resetKnob = () => {
      knob.style.transform = 'translate(-50%, -50%)';
    };

    const updateFromEvent = event => {
      const rect = base.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const maxRadius = rect.width / 2 || size / 2;
      const distance = Math.hypot(dx, dy);
      const magnitude = Math.min(1, distance / maxRadius);
      const angle = Math.atan2(dy, dx);
      const normalized = magnitude < deadzone ? 0 : (magnitude - deadzone) / (1 - deadzone);
      const clampedDistance = Math.min(distance, maxRadius);
      const knobX = distance > 0 ? (dx / distance) * clampedDistance : 0;
      const knobY = distance > 0 ? (dy / distance) * clampedDistance : 0;
      knob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;
      vector = {
        x: normalized === 0 ? 0 : Math.cos(angle) * normalized,
        y: normalized === 0 ? 0 : Math.sin(angle) * normalized,
        active: true,
        angle,
        magnitude: normalized
      };
      joystickOptions.onChange?.(vector);
    };

    const handleMove = event => {
      if (event.pointerId !== activePointerId) {
        return;
      }
      event.preventDefault();
      updateFromEvent(event);
    };

    const handleEnd = event => {
      if (event.pointerId !== activePointerId) {
        return;
      }
      activePointerId = null;
      vector = { x: 0, y: 0, active: false, angle: 0, magnitude: 0 };
      resetKnob();
      win?.removeEventListener('pointermove', handleMove);
      win?.removeEventListener('pointerup', handleEnd);
      win?.removeEventListener('pointercancel', handleEnd);
      joystickOptions.onChange?.(vector);
      joystickOptions.onEnd?.(vector);
    };

    const handleStart = event => {
      if (activePointerId !== null) {
        return;
      }
      event.preventDefault();
      activePointerId = event.pointerId;
      try {
        base.setPointerCapture?.(event.pointerId);
      } catch (error) {
        // 忽略指针捕获异常
      }
      win?.addEventListener('pointermove', handleMove);
      win?.addEventListener('pointerup', handleEnd);
      win?.addEventListener('pointercancel', handleEnd);
      updateFromEvent(event);
    };

    base.addEventListener('pointerdown', handleStart);

    const joystick = {
      element: base,
      knob,
      get vector() {
        return vector;
      },
      getVector: () => vector,
      reset() {
        activePointerId = null;
        vector = { x: 0, y: 0, active: false, angle: 0, magnitude: 0 };
        resetKnob();
        win?.removeEventListener('pointermove', handleMove);
        win?.removeEventListener('pointerup', handleEnd);
        win?.removeEventListener('pointercancel', handleEnd);
        joystickOptions.onChange?.(vector);
      },
      destroy() {
        joystick.reset();
        base.removeEventListener('pointerdown', handleStart);
        base.remove();
        overlays.delete(base);
        const index = joysticks.indexOf(joystick);
        if (index >= 0) {
          joysticks.splice(index, 1);
        }
      }
    };
    joysticks.push(joystick);
    return joystick;
  };

  const createButton = (buttonOptions = {}) => {
    if (!doc || !container) {
      return null;
    }
    ensureContainerPosition();
    const size = Number.isFinite(buttonOptions.size) ? buttonOptions.size : 56;
    const element = doc.createElement('button');
    element.type = 'button';
    element.textContent = buttonOptions.label || '';
    Object.assign(
      element.style,
      {
        position: 'absolute',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(15, 23, 42, 0.45)',
        color: '#ffffff',
        fontSize: '14px',
        touchAction: 'none',
        userSelect: 'none',
        zIndex: 10,
        cursor: 'pointer'
      },
      buttonOptions.style || {}
    );
    applyPosition(element, buttonOptions.position, { right: '20px', bottom: '20px' });
    container.appendChild(element);
    overlays.add(element);

    let pressed = false;
    const setPressed = value => {
      const next = Boolean(value);
      if (next === pressed) {
        return;
      }
      pressed = next;
      element.style.opacity = pressed ? '0.65' : '1';
      if (pressed) {
        buttonOptions.onDown?.();
      } else {
        buttonOptions.onUp?.();
      }
      buttonOptions.onChange?.(pressed);
    };

    const handleDown = event => {
      event.preventDefault();
      try {
        element.setPointerCapture?.(event.pointerId);
      } catch (error) {
        // 忽略指针捕获异常
      }
      setPressed(true);
    };
    const handleUp = () => setPressed(false);
    const handleClick = event => buttonOptions.onClick?.(event);

    element.addEventListener('pointerdown', handleDown);
    element.addEventListener('pointerup', handleUp);
    element.addEventListener('pointercancel', handleUp);
    element.addEventListener('pointerleave', handleUp);
    element.addEventListener('click', handleClick);

    const button = {
      element,
      isPressed: () => pressed,
      setPressed,
      setLabel(text) {
        element.textContent = text;
      },
      destroy() {
        element.removeEventListener('pointerdown', handleDown);
        element.removeEventListener('pointerup', handleUp);
        element.removeEventListener('pointercancel', handleUp);
        element.removeEventListener('pointerleave', handleUp);
        element.removeEventListener('click', handleClick);
        element.remove();
        overlays.delete(element);
        const index = buttons.indexOf(button);
        if (index >= 0) {
          buttons.splice(index, 1);
        }
      }
    };
    buttons.push(button);
    return button;
  };

  return {
    isDown,
    wasPressed,
    clearPressed: () => keysPressed.clear(),
    getKeys,
    getPointer,
    getPointers,
    isPointerDown,
    getJoysticks: () => joysticks.slice(),
    getButtons: () => buttons.slice(),
    createVirtualJoystick,
    createButton,
    on,
    off,
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      if (win) {
        win.removeEventListener('keydown', handleKeyDown);
        win.removeEventListener('keyup', handleKeyUp);
        win.removeEventListener('blur', handleBlur);
        win.removeEventListener('pointermove', handlePointerMove);
        win.removeEventListener('pointerup', handlePointerUp);
        win.removeEventListener('pointercancel', handlePointerCancel);
      }
      if (doc) {
        doc.removeEventListener('visibilitychange', handleVisibility);
      }
      if (canvas) {
        canvas.removeEventListener('pointerdown', handlePointerDown);
      }
      longPressTimers.forEach(timer => clearTimeout(timer));
      longPressTimers.clear();
      joysticks.slice().forEach(joystick => joystick.destroy());
      buttons.slice().forEach(button => button.destroy());
      overlays.forEach(element => element.remove());
      overlays.clear();
      pointerMap.clear();
      clearKeyboard();
      listeners.clear();
    }
  };
};
