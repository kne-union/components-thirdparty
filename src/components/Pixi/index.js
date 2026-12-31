import { Application, extend, useApplication, useExtend, useTick } from '@pixi/react';
import {
  AnimatedSprite,
  Assets,
  Container,
  ExtensionType,
  extensions,
  Graphics,
  HtmlText,
  ImageSource,
  Sprite,
  Text,
  Texture,
  TilingSprite
} from 'pixi.js';
import classNames from 'classnames';
import { createContext, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { animate, createTimeline, easings, stagger } from './animate';
import { createPhysicsWorld, loadMatter, loadPhysics, loadRapier, normalizePhysics } from './physics';
import { loadSound } from './sound';
import { FEATURE_META, FEATURE_NAMES, loadFeatureModule, normalizeFeatureEntries } from './features/registry';
import style from './style.module.scss';

// 注册常用 PixiJS 显示对象，使 <pixiContainer />、<pixiGraphics /> 等 JSX 标签可直接用于 children
extend({ AnimatedSprite, Container, Graphics, HtmlText, Sprite, Text, TilingSprite });

const SoundContext = createContext(null);
const AssetsContext = createContext(null);
const PhysicsContext = createContext(null);
const FeaturesContext = createContext({});

/** 在 Pixi children 中获取懒加载完成的 @pixi/sound 模块，未声明 sound 或加载中返回 null */
const useSound = () => useContext(SoundContext);

/** 在 Pixi children 中获取 assets 声明加载完成的资源映射（alias -> resource） */
const useAssets = () => useContext(AssetsContext);

/** 在 Pixi children 中获取 physics 声明创建的统一物理世界适配器，未声明或加载中返回 null */
const usePhysics = () => useContext(PhysicsContext);

/** 在 Pixi children 中按名称获取已加载的功能扩展 API，未声明或加载中返回 null */
const useFeature = name => {
  const features = useContext(FeaturesContext);
  return (name && features?.[name]) || null;
};

const useInput = () => useFeature('input');
const useAudio = () => useFeature('audio');
const useScene = () => useFeature('scene');
const useCamera = () => useFeature('camera');
const useParticles = () => useFeature('particles');
const useCollision = () => useFeature('collision');
const useFrameAnimation = () => useFeature('frameAnimation');
const usePerformance = () => useFeature('performance');
const useDebug = () => useFeature('debug');
const useScreen = () => useFeature('screen');
const useUi = () => useFeature('ui');

/** 物理世界自动步进：在 Application 的 ticker 上按帧间隔推进固定步长模拟 */
const PhysicsTicker = ({ physics }) => {
  const tickRef = useRef(null);
  tickRef.current = ticker => {
    physics.step((ticker.deltaMS ?? 0) / 1000);
  };
  const onTick = useCallback(ticker => {
    tickRef.current?.(ticker);
  }, []);
  useTick(onTick);
  return null;
};

const isAnimationConfig = value =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  ['to', 'by', 'from', 'duration', 'delay', 'ease', 'loop', 'repeat', 'yoyo'].some(key => key in value);

// animejs 共享配置不透传给 pixiContainer
const ANIMATION_OPTION_KEYS = new Set([
  'duration',
  'delay',
  'ease',
  'loop',
  'alternate',
  'reversed',
  'autoplay',
  'playbackRate',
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
  'repeat'
]);

const ANIMATION_CALLBACK_KEYS = ['onBegin', 'onBeforeUpdate', 'onUpdate', 'onLoop', 'onPause', 'onComplete', 'onRender'];

// 稳定的配置序列化：忽略函数、排序 key、处理 Infinity 等特殊数值，避免无关变化导致动画重建
const serializeAnimationConfig = value => {
  const seen = new WeakSet();
  const normalize = item => {
    if (typeof item === 'function') {
      return undefined;
    }
    if (typeof item === 'number') {
      return Number.isFinite(item) ? item : String(item);
    }
    if (Array.isArray(item)) {
      return item.map(normalize);
    }
    if (item !== null && typeof item === 'object') {
      if (seen.has(item)) {
        return undefined;
      }
      seen.add(item);
      const result = {};
      Object.keys(item)
        .sort()
        .forEach(key => {
          const normalized = normalize(item[key]);
          if (normalized !== undefined) {
            result[key] = normalized;
          }
        });
      return result;
    }
    return item;
  };
  return JSON.stringify(normalize(value));
};

// 回调始终读取最新的 config，避免配置 key 不变时保留旧闭包
const wrapAnimationCallbacks = (config, getLatest) => {
  const result = {};
  Object.keys(config).forEach(key => {
    const value = config[key];
    if (ANIMATION_CALLBACK_KEYS.includes(key) && typeof value === 'function') {
      result[key] = (...args) => getLatest()?.[key]?.(...args);
    } else {
      result[key] = value;
    }
  });
  return result;
};

/**
 * 声明式动画容器：对象值属性作为补间动画配置，其余属性透传给内部 pixiContainer。
 * 动画参数与 animejs 一致，例：<Animate rotation={{ by: 360 }} duration={3000} loop ease="linear" />
 */
const Animate = forwardRef(({ children, ...props }, ref) => {
  const containerRef = useRef(null);
  const controllerRef = useRef(null);
  const unregisterSceneRef = useRef(null);
  const scene = useScene();
  const { speed, autoPlay = true, ...rest } = props;

  const staticProps = {};
  const animationProps = {};
  Object.keys(rest).forEach(key => {
    if (ANIMATION_OPTION_KEYS.has(key) || isAnimationConfig(rest[key])) {
      animationProps[key] = rest[key];
    } else {
      staticProps[key] = rest[key];
    }
  });

  const configKey = serializeAnimationConfig({ animationProps, autoPlay });
  const configRef = useRef(null);
  const speedRef = useRef(speed);
  configRef.current = Object.assign({ autoplay: autoPlay }, animationProps);
  speedRef.current = speed;

  useEffect(() => {
    const target = containerRef.current;
    if (!target) {
      return undefined;
    }
    const controller = animate(
      target,
      wrapAnimationCallbacks(configRef.current, () => configRef.current)
    );
    if (speedRef.current !== undefined) {
      controller.speed = speedRef.current;
    }
    controllerRef.current = controller;
    unregisterSceneRef.current = scene?.registerAnimation ? scene.registerAnimation(controller, speedRef.current ?? 1) : null;
    return () => {
      unregisterSceneRef.current?.();
      unregisterSceneRef.current = null;
      controller.stop();
      controllerRef.current = null;
    };
  }, [configKey, scene]);

  useEffect(() => {
    if (controllerRef.current && speed !== undefined) {
      controllerRef.current.speed = speed;
    }
  }, [speed]);

  useImperativeHandle(
    ref,
    () => ({
      play: () => controllerRef.current?.play(),
      pause: () => controllerRef.current?.pause(),
      stop: () => controllerRef.current?.stop(),
      restart: () => controllerRef.current?.restart(),
      getTarget: () => containerRef.current,
      getAnimation: () => controllerRef.current
    }),
    []
  );

  return (
    <pixiContainer ref={containerRef} {...staticProps}>
      {children}
    </pixiContainer>
  );
});

Animate.displayName = 'Animate';

/** 给已有显示对象 ref 添加 animejs 动画，需在 Pixi children 内调用，返回动画控制器 ref */
const useAnimate = (targetRef, config) => {
  const controllerRef = useRef(null);
  const unregisterSceneRef = useRef(null);
  const configRef = useRef(config);
  const targetRefRef = useRef(targetRef);
  const scene = useScene();
  configRef.current = config;
  targetRefRef.current = targetRef;
  const configKey = serializeAnimationConfig(config);
  // 内联函数形式每次渲染都会是新引用，不参与依赖，避免动画被反复重建
  const stableTargetRef = typeof targetRef === 'function' ? null : targetRef;

  useEffect(() => {
    const currentTargetRef = targetRefRef.current;
    const target = typeof currentTargetRef === 'function' ? currentTargetRef() : currentTargetRef?.current;
    if (!target) {
      return undefined;
    }
    const currentConfig = configRef.current || {};
    const controller = animate(
      target,
      wrapAnimationCallbacks(currentConfig, () => configRef.current)
    );
    if (currentConfig.speed !== undefined) {
      controller.speed = currentConfig.speed;
    }
    controllerRef.current = controller;
    unregisterSceneRef.current = scene?.registerAnimation ? scene.registerAnimation(controller, currentConfig.speed ?? 1) : null;
    return () => {
      unregisterSceneRef.current?.();
      unregisterSceneRef.current = null;
      controller.stop();
      controllerRef.current = null;
    };
  }, [configKey, stableTargetRef, scene]);

  useEffect(() => {
    if (controllerRef.current && config?.speed !== undefined) {
      controllerRef.current.speed = config.speed;
    }
  }, [config?.speed]);

  return controllerRef;
};

const shallowEqual = (a, b) => {
  if (a === b) {
    return true;
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) {
    return false;
  }
  return aKeys.every(key => Object.prototype.hasOwnProperty.call(b, key) && a[key] === b[key]);
};

/** 浅比较稳定对象引用，避免内联 options / 透传 props 每次渲染都触发 Application 重渲染 */
const useStableValue = value => {
  const ref = useRef(value);
  if (!shallowEqual(ref.current, value)) {
    ref.current = value;
  }
  return ref.current;
};

/** 将 assets 声明规范化为 Assets.load 可接受的数组，统一返回 alias -> resource 映射 */
const isAssetDescriptor = value => value !== null && typeof value === 'object' && !Array.isArray(value) && 'src' in value;

const normalizeAssets = assets => {
  if (!assets) {
    return null;
  }
  if (typeof assets === 'string') {
    return assets ? [assets] : null;
  }
  if (Array.isArray(assets)) {
    return assets.length ? assets : null;
  }
  if (typeof assets === 'object') {
    if (isAssetDescriptor(assets)) {
      return [assets];
    }
    const entries = Object.entries(assets);
    return entries.length
      ? entries.map(([alias, value]) => (typeof value === 'string' ? { alias, src: value } : Object.assign({}, value, { alias })))
      : null;
  }
  return null;
};

/** 将 background / backgroundAlpha 同步到渲染器背景系统，支持运行时动态切换背景色 */
const applyBackground = (app, background, backgroundAlpha) => {
  const backgroundSystem = app?.renderer?.background;
  if (!backgroundSystem) {
    return;
  }
  // Color 赋值会重置 alpha，因此先设置颜色再设置透明度
  if (background !== undefined && background !== null) {
    backgroundSystem.color = background;
  }
  if (typeof backgroundAlpha === 'number') {
    backgroundSystem.alpha = backgroundAlpha;
  }
};

/** 默认加载进度 / 错误重试：显示位置由 Pixi 容器内部上下左右居中控制 */
const DefaultLoading = ({ percent, soundLoading, assetsLoading, physicsLoading, featuresLoading, loadingFeatures, error, onRetry }) => {
  if (error) {
    return (
      <div className={style['pixi-error']} role="alert">
        <div className={style['pixi-error__title']}>资源加载失败</div>
        <div className={style['pixi-error__message']}>{error?.message || '请稍后重试'}</div>
        {typeof onRetry === 'function' ? (
          <button type="button" className={style['pixi-error__retry']} onClick={onRetry}>
            重试
          </button>
        ) : null}
      </div>
    );
  }
  if (assetsLoading && (percent > 0 || (!soundLoading && !physicsLoading))) {
    return (
      <>
        <div className={style['pixi-loading__track']} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <div className={style['pixi-loading__bar']} style={{ width: `${percent}%` }} />
        </div>
        <div className={style['pixi-loading__percent']}>{percent}%</div>
      </>
    );
  }
  const loadingLabels = [];
  if (physicsLoading) {
    loadingLabels.push('物理引擎');
  }
  if (featuresLoading) {
    loadingLabels.push(loadingFeatures?.length ? `扩展（${loadingFeatures.join('、')}）` : '扩展');
  }
  if (soundLoading) {
    loadingLabels.push('音效');
  }
  if (assetsLoading) {
    loadingLabels.push('资源');
  }
  return <div className={style['pixi-loading__text']}>{`正在加载${loadingLabels.join('、') || '资源'}…`}</div>;
};

/**
 * 基于 @pixi/react 的 PixiJS v8 组件，默认自适应外层容器尺寸。
 * 支持声明式 assets / sound 自动加载、children 与命令式 onInit / ref 两种用法。
 */
const Pixi = forwardRef(
  (
    {
      className,
      style: containerStyle,
      width,
      height,
      autoResize = true,
      options,
      assets,
      sound = false,
      physics,
      physicsOptions,
      features,
      featureOptions,
      renderLoading,
      onInit,
      onAssetsLoaded,
      onAssetsProgress,
      onAssetsError,
      onSoundReady,
      onSoundError,
      onPhysicsReady,
      onPhysicsError,
      onFeatureReady,
      onFeatureError,
      children,
      ...props
    },
    ref
  ) => {
    const containerRef = useRef(null);
    const applicationRef = useRef(null);
    const soundModuleRef = useRef(null);
    const loadedAssetsRef = useRef(null);
    const loadedAssetsKeyRef = useRef('');
    const physicsRef = useRef(null);
    const featuresRef = useRef({});
    const callbacksRef = useRef({});
    const [appReady, setAppReady] = useState(false);
    const [soundModule, setSoundModule] = useState(null);
    const [soundError, setSoundError] = useState(null);
    const [loadedAssets, setLoadedAssets] = useState(null);
    const [assetsProgress, setAssetsProgress] = useState(0);
    const [assetsError, setAssetsError] = useState(null);
    const [physicsState, setPhysicsState] = useState(null);
    const [physicsError, setPhysicsError] = useState(null);
    const [featuresState, setFeaturesState] = useState({ key: '', apis: {}, loading: false, error: null });
    const [retryKey, setRetryKey] = useState(0);

    const physicsEngine = useMemo(() => normalizePhysics(physics), [physics]);
    const physicsOptionsRef = useRef(physicsOptions);
    physicsOptionsRef.current = physicsOptions;
    const autoStep = physicsOptions?.autoStep !== false;

    const featureEntries = useMemo(() => normalizeFeatureEntries(features, featureOptions), [features, featureOptions]);
    const featuresKey = useMemo(() => featureEntries.map(entry => entry.name).join(','), [featureEntries]);
    const featureEntriesRef = useRef(featureEntries);
    featureEntriesRef.current = featureEntries;
    const hasFeatures = featureEntries.length > 0;
    const needsAudioSound = featureEntries.some(entry => entry.name === 'audio');
    const needsSound = Boolean(sound) || needsAudioSound;

    useEffect(() => {
      callbacksRef.current = {
        onAssetsLoaded,
        onAssetsProgress,
        onAssetsError,
        onSoundReady,
        onSoundError,
        onPhysicsReady,
        onPhysicsError,
        onFeatureReady,
        onFeatureError
      };
    }, [onAssetsLoaded, onAssetsProgress, onAssetsError, onSoundReady, onSoundError, onPhysicsReady, onPhysicsError, onFeatureReady, onFeatureError]);

    const retry = useCallback(() => {
      setSoundError(null);
      setAssetsError(null);
      setPhysicsError(null);
      setRetryKey(value => value + 1);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        getApplication: () => applicationRef.current,
        getCanvas: () => applicationRef.current?.canvas || null,
        getContainer: () => containerRef.current,
        getSound: () => soundModuleRef.current,
        getAssets: () => loadedAssetsRef.current,
        getPhysics: () => physicsRef.current,
        getFeature: featureName => featuresRef.current[featureName] || null,
        getFeatures: () => featuresRef.current,
        hasFeature: featureName => Boolean(featuresRef.current[featureName]),
        resize: (nextWidth, nextHeight) => {
          const app = applicationRef.current;
          if (!app?.renderer) {
            return;
          }
          const targetWidth = nextWidth ?? containerRef.current?.clientWidth;
          const targetHeight = nextHeight ?? containerRef.current?.clientHeight;
          if (targetWidth > 0 && targetHeight > 0) {
            app.renderer.resize(targetWidth, targetHeight);
          }
        }
      }),
      []
    );

    // 按内容序列化，避免内联声明每次渲染都触发重复加载
    const assetsKey = useMemo(() => {
      const normalized = normalizeAssets(assets);
      return normalized ? JSON.stringify(normalized) : '';
    }, [assets]);
    const normalizedAssets = useMemo(() => (assetsKey ? JSON.parse(assetsKey) : null), [assetsKey]);

    useEffect(() => {
      let active = true;
      if (!needsSound) {
        soundModuleRef.current = null;
        setSoundModule(null);
        setSoundError(null);
        return undefined;
      }
      // 已成功加载过则跳过（例如资源失败重试时无需重复加载音效包）
      if (soundModuleRef.current) {
        return undefined;
      }
      setSoundError(null);
      loadSound()
        .then(module => {
          if (!active) {
            return;
          }
          soundModuleRef.current = module;
          setSoundModule(module);
          callbacksRef.current.onSoundReady?.(module);
        })
        .catch(error => {
          if (!active) {
            return;
          }
          soundModuleRef.current = null;
          setSoundError(error);
          callbacksRef.current.onSoundError?.(error);
        });
      return () => {
        active = false;
      };
    }, [needsSound, retryKey]);

    useEffect(() => {
      let active = true;
      if (!normalizedAssets) {
        loadedAssetsRef.current = null;
        loadedAssetsKeyRef.current = '';
        setLoadedAssets(null);
        setAssetsProgress(0);
        setAssetsError(null);
        return undefined;
      }
      // 声明未变化且已加载完成，跳过（例如 sound 切换 / 重试触发的重跑）
      if (loadedAssetsKeyRef.current === assetsKey) {
        return undefined;
      }
      // 声明 sound 或 audio 扩展时先等 @pixi/sound 注册 Assets 音频 loader，再加载资源；音效失败后不再阻塞资源
      if (needsSound && !soundModule && !soundError) {
        loadedAssetsRef.current = null;
        loadedAssetsKeyRef.current = '';
        setLoadedAssets(null);
        setAssetsProgress(0);
        return undefined;
      }
      // 重置旧资源，避免切换 assets 期间继续渲染旧资源
      loadedAssetsRef.current = null;
      loadedAssetsKeyRef.current = '';
      setLoadedAssets(null);
      setAssetsProgress(0);
      setAssetsError(null);
      Assets.load(normalizedAssets, progress => {
        if (active) {
          setAssetsProgress(progress);
          callbacksRef.current.onAssetsProgress?.(progress);
        }
      })
        .then(result => {
          if (!active) {
            return;
          }
          loadedAssetsRef.current = result;
          loadedAssetsKeyRef.current = assetsKey;
          setLoadedAssets(result);
          callbacksRef.current.onAssetsLoaded?.(result);
        })
        .catch(error => {
          if (!active) {
            return;
          }
          setAssetsError(error);
          callbacksRef.current.onAssetsError?.(error);
        });
      return () => {
        active = false;
      };
    }, [normalizedAssets, assetsKey, needsSound, soundModule, soundError, retryKey]);

    // 引擎切换或组件卸载时销毁旧物理世界；单独拆出，避免资源重试时误销毁
    useEffect(() => {
      return () => {
        if (physicsRef.current) {
          physicsRef.current.destroy();
          physicsRef.current = null;
        }
      };
    }, [physicsEngine]);

    // 按 physics 声明懒加载对应物理引擎并创建统一世界适配器
    useEffect(() => {
      let active = true;
      if (!physicsEngine) {
        physicsRef.current = null;
        setPhysicsState(null);
        setPhysicsError(null);
        return undefined;
      }
      // 已加载且引擎一致时跳过（例如资源失败重试无需重建物理世界）
      if (physicsRef.current && physicsRef.current.engine === physicsEngine) {
        return undefined;
      }
      setPhysicsState(null);
      setPhysicsError(null);
      loadPhysics(physicsEngine)
        .then(module => {
          if (!active) {
            return;
          }
          const api = createPhysicsWorld(physicsEngine, module, physicsOptionsRef.current);
          physicsRef.current = api;
          setPhysicsState({ engine: physicsEngine, api });
          callbacksRef.current.onPhysicsReady?.(api);
        })
        .catch(error => {
          if (!active) {
            return;
          }
          physicsRef.current = null;
          setPhysicsError(error);
          callbacksRef.current.onPhysicsError?.(error);
        });
      return () => {
        active = false;
      };
    }, [physicsEngine, retryKey]);

    // 按 features 声明动态懒加载对应扩展模块，全部就绪后再创建实例；切换声明或卸载时销毁旧实例
    useEffect(() => {
      if (!hasFeatures) {
        featuresRef.current = {};
        setFeaturesState({ key: '', apis: {}, loading: false, error: null });
        return undefined;
      }
      if (!appReady || !applicationRef.current) {
        setFeaturesState({ key: featuresKey, apis: {}, loading: true, error: null });
        return undefined;
      }
      // audio 扩展依赖 @pixi/sound，等音效模块加载完成（或失败）后再创建，避免拿到 null
      if (needsAudioSound && !soundModule && !soundError) {
        setFeaturesState({ key: featuresKey, apis: {}, loading: true, error: null });
        return undefined;
      }
      let active = true;
      const entries = featureEntriesRef.current;
      setFeaturesState({ key: featuresKey, apis: {}, loading: true, error: null });
      const runtime = {
        app: applicationRef.current,
        container: containerRef.current,
        canvas: applicationRef.current?.canvas || null,
        getPhysics: () => physicsRef.current,
        getSound: () => soundModuleRef.current,
        getAssets: () => loadedAssetsRef.current,
        getFeatures: () => featuresRef.current
      };
      const destroyApis = apis => {
        Object.keys(apis)
          .reverse()
          .forEach(featureName => {
            try {
              apis[featureName]?.destroy?.();
            } catch (error) {
              console.error(`[Pixi] 销毁扩展 ${featureName} 失败`, error);
            }
          });
      };
      Promise.all(entries.map(entry => loadFeatureModule(entry.name).then(module => ({ entry, module }))))
        .then(loaded => {
          if (!active) {
            return;
          }
          const apis = {};
          try {
            loaded.forEach(({ entry, module }) => {
              const createFeature = module.create || module.default;
              if (typeof createFeature !== 'function') {
                throw new Error(`[Pixi] 扩展 ${entry.name} 缺少 create 方法`);
              }
              apis[entry.name] = createFeature(runtime, entry.options || {});
              featuresRef.current = Object.assign({}, featuresRef.current, { [entry.name]: apis[entry.name] });
              callbacksRef.current.onFeatureReady?.(entry.name, apis[entry.name]);
            });
          } catch (error) {
            destroyApis(apis);
            featuresRef.current = {};
            if (active) {
              setFeaturesState({ key: featuresKey, apis: {}, loading: false, error });
              callbacksRef.current.onFeatureError?.(error);
            }
            return;
          }
          if (!active) {
            destroyApis(apis);
            return;
          }
          featuresRef.current = apis;
          setFeaturesState({ key: featuresKey, apis, loading: false, error: null });
        })
        .catch(error => {
          if (!active) {
            return;
          }
          featuresRef.current = {};
          setFeaturesState({ key: featuresKey, apis: {}, loading: false, error });
          callbacksRef.current.onFeatureError?.(error);
        });
      return () => {
        active = false;
        destroyApis(featuresRef.current || {});
        featuresRef.current = {};
      };
    }, [hasFeatures, featuresKey, appReady, needsAudioSound, soundModule, soundError, retryKey]);

    // 默认按设备像素比渲染（Retina 为 2），autoDensity 保证画布 CSS 尺寸仍等于容器
    const performanceMaxDpr = featureEntries.find(entry => entry.name === 'performance')?.options?.maxDpr;
    const defaultOptions = useMemo(() => {
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      const resolution = Number.isFinite(performanceMaxDpr) && performanceMaxDpr > 0 ? Math.min(dpr, performanceMaxDpr) : dpr;
      return {
        resolution,
        autoDensity: true
      };
    }, [performanceMaxDpr]);
    const stableOptions = useStableValue(options);
    const stableProps = useStableValue(props);
    const { applicationProps, resizeTo } = useMemo(() => {
      const merged = Object.assign({}, defaultOptions, stableOptions, stableProps);
      // 组件 width / height 为数值时同步为渲染器固定尺寸，避免仍绑定容器 resize 造成误解
      if (!Number.isFinite(merged.width) && Number.isFinite(width)) {
        merged.width = width;
      }
      if (!Number.isFinite(merged.height) && Number.isFinite(height)) {
        merged.height = height;
      }
      const explicitResizeTo = merged.resizeTo;
      delete merged.resizeTo;
      const hasFixedSize = Number.isFinite(merged.width) && Number.isFinite(merged.height);
      const nextResizeTo = explicitResizeTo !== undefined ? explicitResizeTo : autoResize && !hasFixedSize ? containerRef : undefined;
      return { applicationProps: merged, resizeTo: nextResizeTo };
    }, [defaultOptions, stableOptions, stableProps, width, height, autoResize]);

    // @pixi/react 只在初始化时读取 background，运行时需手动同步到 renderer.background
    const background = applicationProps.background ?? applicationProps.backgroundColor;
    const backgroundAlpha = applicationProps.backgroundAlpha;
    const backgroundRef = useRef({ background, backgroundAlpha });
    backgroundRef.current = { background, backgroundAlpha };
    const onInitRef = useRef(onInit);
    onInitRef.current = onInit;

    useEffect(() => {
      applyBackground(applicationRef.current, background, backgroundAlpha);
    }, [background, backgroundAlpha]);

    // 稳定 onInit 引用，避免父组件每次渲染都触发 @pixi/react 重新 render，同时始终调用最新回调
    const handleInit = useCallback(app => {
      applicationRef.current = app;
      applyBackground(app, backgroundRef.current.background, backgroundRef.current.backgroundAlpha);
      setAppReady(true);
      onInitRef.current?.(app);
    }, []);

    const physicsApi = physicsState?.api || null;
    const featureApis = featuresState.key === featuresKey ? featuresState.apis : {};
    const featuresError = hasFeatures && featuresState.key === featuresKey ? featuresState.error : null;
    const featuresLoading = hasFeatures && (featuresState.key !== featuresKey || featuresState.loading || !featuresState.key);
    const loadingFeatures = featureEntries.filter(entry => !featureApis[entry.name]).map(entry => entry.name);
    const featuresReady = !hasFeatures || (!featuresLoading && !featuresError && featureEntries.every(entry => Boolean(featureApis[entry.name])));
    const error = soundError || assetsError || physicsError || featuresError || null;
    const soundReady = !needsSound || Boolean(soundModule);
    const assetsReady = !normalizedAssets || loadedAssets !== null;
    const physicsReady = !physicsEngine || Boolean(physicsApi && physicsApi.engine === physicsEngine);
    const soundLoading = !soundReady;
    const assetsLoading = !assetsReady;
    const physicsLoading = !physicsReady;
    const ready = soundReady && assetsReady && physicsReady && featuresReady;
    const progress = assetsLoading ? assetsProgress : soundLoading || physicsLoading || featuresLoading ? 0 : 1;
    const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);
    const renderState = {
      progress,
      percent,
      soundLoading,
      assetsLoading,
      physicsLoading,
      featuresLoading,
      loadingFeatures,
      error,
      retry
    };
    const loadingContent = !ready ? (
      typeof renderLoading === 'function' ? (
        renderLoading(renderState)
      ) : (
        <DefaultLoading
          percent={percent}
          soundLoading={soundLoading}
          assetsLoading={assetsLoading}
          physicsLoading={physicsLoading}
          featuresLoading={featuresLoading}
          loadingFeatures={loadingFeatures}
          error={error}
          onRetry={retry}
        />
      )
    ) : null;

    return (
      <SoundContext.Provider value={soundModule}>
        <AssetsContext.Provider value={loadedAssets}>
          <PhysicsContext.Provider value={physicsApi}>
            <FeaturesContext.Provider value={featureApis}>
              <div
                ref={containerRef}
                className={classNames(style['pixi-container'], className)}
                style={Object.assign(
                  {},
                  width !== undefined && width !== null ? { width } : null,
                  height !== undefined && height !== null ? { height } : null,
                  containerStyle
                )}
              >
                <Application {...applicationProps} resizeTo={resizeTo} onInit={handleInit}>
                  {ready && physicsApi && autoStep ? <PhysicsTicker physics={physicsApi} /> : null}
                  {ready ? children : null}
                </Application>
                {loadingContent ? <div className={style['pixi-loading']}>{loadingContent}</div> : null}
              </div>
            </FeaturesContext.Provider>
          </PhysicsContext.Provider>
        </AssetsContext.Provider>
      </SoundContext.Provider>
    );
  }
);

Pixi.displayName = 'Pixi';

Pixi.Application = Application;
Pixi.extend = extend;
Pixi.useApplication = useApplication;
Pixi.useTick = useTick;
Pixi.useExtend = useExtend;
Pixi.useSound = useSound;
Pixi.useAssets = useAssets;
Pixi.usePhysics = usePhysics;
Pixi.useFeature = useFeature;
Pixi.useInput = useInput;
Pixi.useAudio = useAudio;
Pixi.useScene = useScene;
Pixi.useCamera = useCamera;
Pixi.useParticles = useParticles;
Pixi.useCollision = useCollision;
Pixi.useFrameAnimation = useFrameAnimation;
Pixi.usePerformance = usePerformance;
Pixi.useDebug = useDebug;
Pixi.useScreen = useScreen;
Pixi.useUi = useUi;
Pixi.loadSound = loadSound;
Pixi.loadPhysics = loadPhysics;
Pixi.loadMatter = loadMatter;
Pixi.loadRapier = loadRapier;
Pixi.createPhysicsWorld = createPhysicsWorld;
Pixi.loadFeature = loadFeatureModule;
Pixi.FEATURES = FEATURE_META;
Pixi.featureNames = FEATURE_NAMES;
Pixi.Animate = Animate;
Pixi.useAnimate = useAnimate;
Pixi.animate = animate;
Pixi.createTimeline = createTimeline;
Pixi.stagger = stagger;
Pixi.easings = easings;

export { Application, extend, useApplication, useExtend, useTick, useSound, useAssets, usePhysics, loadSound };
export { loadPhysics, loadMatter, loadRapier, createPhysicsWorld };
export {
  useFeature,
  useInput,
  useAudio,
  useScene,
  useCamera,
  useParticles,
  useCollision,
  useFrameAnimation,
  usePerformance,
  useDebug,
  useScreen,
  useUi
};
export { loadFeatureModule, FEATURE_META, FEATURE_NAMES };
export { Animate, useAnimate, animate, createTimeline, stagger, easings };
export { AnimatedSprite, Assets, Container, ExtensionType, extensions, Graphics, HtmlText, ImageSource, Sprite, Text, Texture, TilingSprite };
export default Pixi;
