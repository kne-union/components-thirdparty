import { animate as animeAnimate, createTimeline, easings, stagger } from 'animejs';

export { createTimeline, easings, stagger };

// 兼容 easeInOutQuad 一类写法，其余直接透传 animejs 原生 ease（'inOutQuad'、'outElastic'、spring 等）
const EASE_ALIASES = {
  linear: 'linear',
  easeIn: 'in',
  easeOut: 'out',
  easeInOut: 'inOut'
};

['Quad', 'Cubic', 'Quart', 'Quint', 'Sine', 'Circ', 'Expo', 'Bounce', 'Back', 'Elastic'].forEach(type => {
  EASE_ALIASES[`easeIn${type}`] = `in${type}`;
  EASE_ALIASES[`easeOut${type}`] = `out${type}`;
  EASE_ALIASES[`easeInOut${type}`] = `inOut${type}`;
});

const resolveEase = ease => {
  if (typeof ease !== 'string') {
    return ease;
  }
  const mapped = EASE_ALIASES[ease] || ease;
  const isKnown = easings.eases && Object.prototype.hasOwnProperty.call(easings.eases, mapped);
  const isExpression = mapped.includes('(') || mapped === 'spring' || mapped === 'irregular';
  if (!isKnown && !isExpression) {
    console.warn(`[Pixi] 未知的 ease "${ease}"，将按 animejs 默认缓动处理；可用名称见 animejs easings（如 "inOutQuad"、"outBounce"）`);
  }
  return mapped;
};

// PixiJS 的 ObservablePoint（scale / position / pivot / anchor / skew）需通过 set() 保持响应式更新
const OBSERVABLE_POINTS = new Set(['scale', 'position', 'pivot', 'anchor', 'skew']);

const SHARED_OPTIONS = new Set([
  'duration',
  'delay',
  'ease',
  'loop',
  'alternate',
  'reversed',
  'autoplay',
  'playbackRate',
  'speed',
  'loopDelay',
  'frameRate',
  'priority',
  'keyframes',
  'playbackEase',
  'modifier',
  'composition',
  'onBegin',
  'onBeforeUpdate',
  'onUpdate',
  'onLoop',
  'onPause',
  'onComplete',
  'onRender',
  'yoyo',
  'repeat',
  'autoPlay'
]);

const toNumber = value => {
  const numeric = Number(value);
  return Number.isNaN(numeric) ? null : numeric;
};

const normalizeTween = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  const { by, to, from, fromTo, ...options } = value;
  // 兼容 { from, by } 同时出现的写法：转成 from + to
  if (from !== undefined && by !== undefined && to === undefined) {
    const fromNumber = toNumber(from);
    const byNumber = toNumber(by);
    return Object.assign({}, options, { from, to: fromNumber !== null && byNumber !== null ? fromNumber + byNumber : `+=${by}` });
  }
  // 兼容 { by: 360 } 相对增量写法，其余直接透传 animejs 的 TweenKeyValue
  if (by !== undefined && to === undefined && from === undefined && fromTo === undefined) {
    return Object.assign({}, options, { to: `+=${by}` });
  }
  return Object.assign({}, value);
};

const pickAxisValue = (part, axis) => {
  if (part === undefined) {
    return undefined;
  }
  if (Array.isArray(part)) {
    return part[axis === 'x' ? 0 : 1];
  }
  if (part !== null && typeof part === 'object') {
    return axis in part ? part[axis] : undefined;
  }
  return part;
};

/**
 * 把 ObservablePoint 的补间配置拆成 x / y 两个独立补间：
 * - position={{ to: 300 }} / scale={{ to: 1.4 }}：两个分量使用同一目标值
 * - position={{ to: { x: 300, y: 50 } }} / position={{ to: [300, 50] }}：分别指定
 * - position={{ by: 10 }} / { from, by } / { x, y } 均支持
 */
const splitPointTween = value => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { x: normalizeTween({ to: value }), y: normalizeTween({ to: value }) };
  }
  const { to, from, by, fromTo, ...options } = value;
  const hasXY = 'x' in value || 'y' in value;
  const isPlainXY = to === undefined && from === undefined && by === undefined && fromTo === undefined && hasXY;
  const sourceTo = isPlainXY ? value : to;
  let sourceFrom = from;
  let targetTo = sourceTo;
  if (fromTo !== undefined) {
    if (Array.isArray(fromTo)) {
      sourceFrom = sourceFrom ?? fromTo[0];
      targetTo = targetTo ?? fromTo[1];
    } else if (fromTo !== null && typeof fromTo === 'object') {
      sourceFrom = sourceFrom ?? fromTo.from;
      targetTo = targetTo ?? fromTo.to;
    }
  }
  const axisTween = axis => {
    const axisFrom = pickAxisValue(sourceFrom, axis);
    const axisTo = pickAxisValue(targetTo, axis);
    const axisBy = pickAxisValue(by, axis);
    if (axisFrom === undefined && axisTo === undefined && axisBy === undefined) {
      return undefined;
    }
    const tween = Object.assign({}, options);
    if (axisFrom !== undefined) {
      tween.from = axisFrom;
    }
    if (axisTo !== undefined) {
      tween.to = axisTo;
    }
    if (axisBy !== undefined) {
      tween.by = axisBy;
    }
    return normalizeTween(tween);
  };
  return { x: axisTween('x'), y: axisTween('y') };
};

const isObservablePoint = (target, key) => {
  if (!OBSERVABLE_POINTS.has(key)) {
    return false;
  }
  const point = target?.[key];
  return Boolean(point) && typeof point.set === 'function';
};

const buildParams = (target, config = {}) => {
  const params = {};
  const proxy = {};
  const pointKeys = [];
  const plainKeys = [];
  let userOnRender = null;
  const hasPoint = Object.keys(config).some(key => !SHARED_OPTIONS.has(key) && isObservablePoint(target, key));

  Object.keys(config).forEach(key => {
    const value = config[key];
    if (SHARED_OPTIONS.has(key)) {
      if (key === 'speed') {
        params.playbackRate = value;
      } else if (key === 'yoyo') {
        params.alternate = value;
      } else if (key === 'repeat') {
        params.loop = value;
      } else if (key === 'autoPlay') {
        params.autoplay = value;
      } else if (key === 'ease') {
        params.ease = resolveEase(value);
      } else if (key === 'onRender') {
        userOnRender = value;
      } else {
        params[key] = value;
      }
      return;
    }

    if (isObservablePoint(target, key)) {
      const point = target[key];
      const xKey = `${key}.x`;
      const yKey = `${key}.y`;
      const initialX = typeof point.x === 'number' ? point.x : 1;
      proxy[xKey] = initialX;
      proxy[yKey] = typeof point.y === 'number' ? point.y : initialX;
      pointKeys.push({ key, xKey, yKey });
      const { x: xTween, y: yTween } = splitPointTween(value);
      if (xTween !== undefined) {
        params[xKey] = xTween;
      }
      if (yTween !== undefined) {
        params[yKey] = yTween;
      }
      return;
    }

    const tween = normalizeTween(value);
    if (hasPoint) {
      // 存在 ObservablePoint 时动画目标切换为扁平 proxy，普通属性需在 onRender 中同步回原对象
      proxy[key] = target?.[key];
      plainKeys.push(key);
    }
    params[key] = tween;
  });

  if (hasPoint) {
    params.onRender = self => {
      plainKeys.forEach(key => {
        target[key] = proxy[key];
      });
      pointKeys.forEach(({ key, xKey, yKey }) => {
        target[key].set(proxy[xKey], proxy[yKey]);
      });
      userOnRender?.(self);
    };
  } else if (userOnRender) {
    params.onRender = userOnRender;
  }

  return { animationTarget: hasPoint ? proxy : target, params };
};

/**
 * 基于 animejs 的薄封装：直接透传其动画参数与播放能力，
 * 额外适配 PixiJS 的 ObservablePoint（scale / position 等）与 stop() / getTarget()。
 */
export const animate = (target, config = {}) => {
  const { animationTarget, params } = buildParams(target, config);
  const instance = animeAnimate(animationTarget, params);
  instance.stop = () => instance.cancel();
  instance.getTarget = () => target;
  return instance;
};
