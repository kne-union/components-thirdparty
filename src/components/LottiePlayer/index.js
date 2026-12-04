import lottie from 'lottie-web';
import { DotLottie } from '@lottiefiles/dotlottie-web';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Spin } from 'antd';
import style from './style.module.scss';

/** 判断 path / filename 查询参数是否为 .lottie（file-url 本地链会带 ?filename=） */
const isDotLottieSrc = src => {
  if (!src || typeof src !== 'string') {
    return false;
  }
  try {
    const url = new URL(src, typeof window !== 'undefined' ? window.location.href : 'http://localhost');
    if (/\.lottie$/i.test(url.pathname)) {
      return true;
    }
    const filename = url.searchParams.get('filename');
    return !!(filename && /\.lottie$/i.test(filename));
  } catch (e) {
    return /\.lottie(\?|#|$)/i.test(src);
  }
};

const shouldUseDotLottie = ({ path, animationData, format }) => {
  if (animationData) {
    return false;
  }
  if (format === 'dotlottie' || format === 'lottie') {
    return true;
  }
  if (format === 'json') {
    return false;
  }
  return isDotLottieSrc(path);
};

/**
 * @param {object} props
 * @param {string} [props.path] 动画 URL（.json / .lottie；blob URL 无扩展名时请传 format）
 * @param {object} [props.animationData] JSON 动画数据
 * @param {'auto'|'json'|'dotlottie'|'lottie'} [props.format='auto'] 强制引擎；本地上传 blob 用 format
 * @param {boolean} [props.loop=true]
 * @param {string} [props.renderer='canvas'] 仅 JSON / animationData
 * @param {string} [props.className]
 */
const LottiePlayer = ({ path, animationData, format = 'auto', loop = true, renderer = 'canvas', className, ...props }) => {
  const ref = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleComplete = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  useEffect(() => {
    const container = ref.current;
    if (!container) {
      return;
    }

    setIsLoading(true);
    setHasError(false);
    container.replaceChildren();

    // .lottie 需 DotLottie（WASM + canvas）；JSON / animationData 仍走 lottie-web
    if (shouldUseDotLottie({ path, animationData, format })) {
      const canvas = document.createElement('canvas');
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.appendChild(canvas);

      let player;
      try {
        player = new DotLottie({
          canvas,
          src: path,
          loop,
          autoplay: true,
          layout: { fit: 'contain', align: [0.5, 0.5] },
          renderConfig: { autoResize: true }
        });
        // load 可能在绑监听前已触发；play 作为兜底，避免 Spin 卡住
        player.addEventListener('load', handleComplete);
        player.addEventListener('play', handleComplete);
        player.addEventListener('loadError', handleError);
        if (player.isLoaded) {
          setIsLoading(false);
        }
      } catch (e) {
        setIsLoading(false);
        setHasError(true);
        return undefined;
      }

      return () => {
        try {
          player?.removeEventListener?.('load', handleComplete);
          player?.removeEventListener?.('play', handleComplete);
          player?.removeEventListener?.('loadError', handleError);
          player?.destroy?.();
        } catch (e) {
          // ignore destroy errors
        }
        container.replaceChildren();
      };
    }

    try {
      const animation = lottie.loadAnimation({
        container,
        renderer,
        loop,
        autoplay: true,
        path,
        animationData
      });

      // path 缓存命中时 dataReady 会在 loadAnimation 同步期间触发，监听器绑晚了会永远转圈
      if (animationData || animation.isLoaded) {
        setIsLoading(false);
      } else {
        animation.addEventListener('dataReady', handleComplete);
        animation.addEventListener('DOMLoaded', handleComplete);
        animation.addEventListener('dataFailed', handleError);
      }

      return () => {
        animation.removeEventListener('dataReady', handleComplete);
        animation.removeEventListener('DOMLoaded', handleComplete);
        animation.removeEventListener('dataFailed', handleError);
        animation.destroy();
        container.replaceChildren();
      };
    } catch (e) {
      setIsLoading(false);
      setHasError(true);
    }
  }, [path, animationData, format, renderer, loop, handleComplete, handleError]);

  return (
    <div className={className} style={{ position: 'relative' }}>
      {isLoading && (
        <div className={style['lottie-loading']}>
          <Spin />
        </div>
      )}
      {hasError && <div className={style['lottie-error']}>Failed to load animation</div>}
      <div ref={ref} className={style['lottie-container']} {...props} />
    </div>
  );
};

export default LottiePlayer;
