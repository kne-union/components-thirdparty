/**
 * 静态引入，避免 Module Federation 下动态 import 触发 shareKey 未注册错误
 */
import { getPublicPath } from '@kne/remote-loader';
import '@google/model-viewer';

const MESHOPT_DECODER_PATH = '/decoders/meshopt_decoder.js';
// meshoptimizer 1.x 不再发布 classic meshopt_decoder.js，固定到仍提供该文件的版本
const MESHOPT_DECODER_CDN = 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.25.0/meshopt_decoder.js';

const trimTrailingSlash = value => String(value || '').replace(/\/+$/, '');

const resolveMeshoptDecoderLocation = () => {
  const configured = typeof window !== 'undefined' && window.ModelViewerElement && window.ModelViewerElement.meshoptDecoderLocation;
  if (configured) {
    return configured;
  }

  try {
    const publicPath = trimTrailingSlash(getPublicPath('components-thirdparty'));
    if (publicPath) {
      return `${publicPath}${MESHOPT_DECODER_PATH}`;
    }
  } catch (error) {
    // 远程容器尚未注册时回退到 CDN
  }

  return MESHOPT_DECODER_CDN;
};

const ensureMeshoptDecoder = () => {
  if (typeof window === 'undefined') {
    return;
  }

  const location = resolveMeshoptDecoderLocation();
  window.ModelViewerElement = window.ModelViewerElement || {};
  if (!window.ModelViewerElement.meshoptDecoderLocation) {
    window.ModelViewerElement.meshoptDecoderLocation = location;
  }

  if (typeof customElements === 'undefined') {
    return;
  }

  const ModelViewerElement = customElements.get('model-viewer');
  if (ModelViewerElement && !ModelViewerElement.meshoptDecoderLocation) {
    ModelViewerElement.meshoptDecoderLocation = location;
  }
};

ensureMeshoptDecoder();

let readyPromise = null;

/**
 * 等待 model-viewer 自定义元素注册完成（远程加载场景下尤为重要）
 */
const whenModelViewerReady = () => {
  ensureMeshoptDecoder();

  if (typeof customElements === 'undefined') {
    return Promise.resolve();
  }

  if (!readyPromise) {
    readyPromise = (customElements.get('model-viewer') ? Promise.resolve() : customElements.whenDefined('model-viewer')).then(() => {
      ensureMeshoptDecoder();
    });
  }

  return readyPromise;
};

export default whenModelViewerReady;
