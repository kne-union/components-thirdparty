import { normalizePackagePath, resolveRelativePath } from './path';

const MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  svg: 'image/svg+xml',
  json: 'application/json',
  txt: 'text/plain',
  md: 'text/markdown'
};

const BINARY_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|ico)$/i;
const STATIC_EXT = /\.(json|svg|txt|md|png|jpe?g|gif|webp|avif|bmp|ico)$/i;
const DATA_URL = /^data:([^;,]+)?(;base64)?,(.*)$/s;
const CSS_URL = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;

export const isBinaryAssetPath = path => BINARY_EXT.test(path || '');

export const isStaticAssetPath = path => STATIC_EXT.test(path || '');

export const isDataUrl = value => typeof value === 'string' && DATA_URL.test(value);

export const mimeOf = path => {
  const ext = String(path || '')
    .split('.')
    .pop()
    .toLowerCase();
  return MIME[ext] || 'application/octet-stream';
};

const bytesToBase64 = bytes => {
  let binary = '';
  bytes.forEach(value => {
    binary += String.fromCharCode(value);
  });
  const encode = typeof btoa === 'function' ? btoa : value => Buffer.from(value, 'binary').toString('base64');
  return encode(binary);
};

const base64ToBytes = value => {
  const decode = typeof atob === 'function' ? atob : text => Buffer.from(text, 'base64').toString('binary');
  const binary = decode(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const utf8Bytes = value => {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(String(value ?? ''));
  }
  return Uint8Array.from(Buffer.from(String(value ?? ''), 'utf8'));
};

export const bytesToDataUrl = (bytes, mime) => `data:${mime || 'application/octet-stream'};base64,${bytesToBase64(bytes)}`;

export const dataUrlToBytes = value => {
  const match = String(value || '').match(DATA_URL);
  if (!match) {
    return utf8Bytes(String(value ?? ''));
  }
  if (match[2]) {
    return base64ToBytes(match[3]);
  }
  return utf8Bytes(decodeURIComponent(match[3]));
};

const decodeUtf8Bytes = bytes => {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(bytes).toString('utf8');
};

export const isUtf8Bytes = bytes => {
  if (typeof TextDecoder !== 'undefined') {
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return true;
    } catch (error) {
      if (error instanceof TypeError) {
        // 当前环境不支持 fatal，改用重新编码核对
      } else {
        return false;
      }
    }
  }
  const encoded = utf8Bytes(decodeUtf8Bytes(bytes));
  if (encoded.length !== bytes.length) {
    return false;
  }
  for (let i = 0; i < bytes.length; i += 1) {
    if (encoded[i] !== bytes[i]) {
      return false;
    }
  }
  return true;
};

const readAsset = (files, path) => {
  const normalized = normalizePackagePath(path);
  if (!normalized || !Object.prototype.hasOwnProperty.call(files || {}, normalized)) {
    throw new Error(`缺少静态资源: ${path}`);
  }
  return { path: normalized, value: files[normalized] };
};

export const assetText = (files, path) => {
  const { value } = readAsset(files, path);
  if (!isDataUrl(value)) {
    return String(value ?? '');
  }
  return decodeUtf8Bytes(dataUrlToBytes(value));
};

export const assetUrl = (files, path) => {
  const { path: normalized, value } = readAsset(files, path);
  if (isDataUrl(value)) {
    return value;
  }
  return bytesToDataUrl(utf8Bytes(String(value ?? '')), mimeOf(normalized));
};

export const createAssets = files => ({
  url: path => assetUrl(files, path),
  text: path => assetText(files, path),
  json: path => JSON.parse(assetText(files, path))
});

/** 把样式里指向包内文件的相对 url 换成可直接显示的地址 */
export const rewriteAssetUrls = (css, fromFile, files) =>
  String(css || '').replace(CSS_URL, (all, quote, raw) => {
    const ref = String(raw || '').trim();
    if (!ref || /^(data:|https?:|blob:|\/\/|#)/i.test(ref)) {
      return all;
    }
    const resolved = resolveRelativePath(fromFile, ref.split(/[?#]/)[0]);
    if (!resolved || !Object.prototype.hasOwnProperty.call(files || {}, resolved)) {
      return all;
    }
    return `url("${assetUrl(files, resolved)}")`;
  });
