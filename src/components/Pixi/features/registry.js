// 功能扩展懒加载注册表：每个扩展通过动态 import 单独分包，调用方按需声明 features 才会加载
export const FEATURE_META = {
  input: {
    title: '输入管理',
    description: '键盘状态、指针/多点触控、拖拽/长按/缩放/点击手势、虚拟摇杆与屏幕按钮'
  },
  audio: {
    title: '音频管理',
    description: '基于 @pixi/sound 的 BGM / 音效播放、循环、音量、静音与手势解锁'
  },
  scene: {
    title: '场景状态',
    description: '暂停/恢复、时间缩放、页面隐藏自动暂停、重启事件与动画联动'
  },
  camera: {
    title: '摄像机',
    description: '跟随、边界限制、缩放、屏幕震动与坐标转换'
  },
  particles: {
    title: '粒子与对象池',
    description: '轻量粒子发射器（爆发/持续发射）与通用对象池'
  },
  collision: {
    title: '碰撞与空间分区',
    description: 'AABB/圆形/像素碰撞检测、空间哈希与四叉树查询'
  },
  frameAnimation: {
    title: '帧动画',
    description: 'spritesheet 帧动画播放控制：播放/暂停/跳帧/速度/循环与回调'
  },
  performance: {
    title: '性能与资源',
    description: 'DPR 上限、FPS 统计面板、手动裁剪与资源卸载'
  },
  debug: {
    title: '调试工具',
    description: '物理碰撞体调试绘制、网格与 FPS 面板'
  },
  screen: {
    title: '屏幕与设备',
    description: '全屏切换、横竖屏提示、触屏行为锁定与 WebFont 预加载'
  },
  ui: {
    title: 'HUD 与按钮',
    description: '懒加载的 DOM 叠加层：HUD 容器、按钮、进度条与文本'
  }
};

const FEATURE_LOADERS = {
  input: () => import('./input'),
  audio: () => import('./audio'),
  scene: () => import('./scene'),
  camera: () => import('./camera'),
  particles: () => import('./particles'),
  collision: () => import('./collision'),
  frameAnimation: () => import('./frameAnimation'),
  performance: () => import('./performance'),
  debug: () => import('./debug'),
  screen: () => import('./screen'),
  ui: () => import('./ui')
};

export const FEATURE_NAMES = Object.keys(FEATURE_LOADERS);

const moduleCache = new Map();

/** 懒加载指定扩展模块（模块级 Promise 缓存，失败后清空缓存以便重试） */
export const loadFeatureModule = name => {
  if (!FEATURE_LOADERS[name]) {
    return Promise.reject(new Error(`[Pixi] 不支持的扩展：${String(name)}`));
  }
  if (!moduleCache.has(name)) {
    const promise = FEATURE_LOADERS[name]().catch(error => {
      moduleCache.delete(name);
      throw error;
    });
    moduleCache.set(name, promise);
  }
  return moduleCache.get(name);
};

/** 测试或特殊场景重置扩展模块缓存 */
export const resetFeatureModuleCache = () => {
  moduleCache.clear();
};

/**
 * 规范化 features 声明：支持字符串、数组，元素可为字符串或 { name, options }。
 * 返回按声明顺序去重后的 [{ name, options }]，options 合并 featureOptions[name] 与内联 options。
 */
export const normalizeFeatureEntries = (features, featureOptions = {}) => {
  if (!features) {
    return [];
  }
  const list = Array.isArray(features) ? features : [features];
  const entries = [];
  const seen = new Map();
  list.forEach(item => {
    if (!item) {
      return;
    }
    const name = typeof item === 'string' ? item : item.name;
    if (!name) {
      return;
    }
    const inlineOptions = typeof item === 'object' ? item.options || {} : {};
    const mergedOptions = Object.assign({}, featureOptions?.[name] || {}, inlineOptions);
    if (seen.has(name)) {
      const existing = seen.get(name);
      existing.options = Object.assign({}, existing.options, mergedOptions);
      return;
    }
    const entry = { name, options: mergedOptions };
    seen.set(name, entry);
    entries.push(entry);
  });
  return entries;
};

// Application 销毁后 ticker 会先于扩展实例被销毁（如组件卸载），清理阶段直接调用 ticker.remove / stop 会触发 null.next 异常
export const safeTickerCall = (ticker, method, ...args) => {
  if (!ticker || typeof ticker[method] !== 'function') {
    return;
  }
  try {
    ticker[method](...args);
  } catch (error) {
    // 忽略已销毁 ticker 的清理异常
  }
};
