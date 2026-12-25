import { createSourceFrame, markLiveError } from './errors';
import { resolveRelativePath, withStyleExtension } from './path';
import { isDataUrl, rewriteAssetUrls } from './assets';

const STYLE_REF_REG = /@(?:use|forward|import)\s+['"]([^'"]+)['"]/g;

const resolveStyleImport = (fromFile, request, files) => {
  const candidates = [request, withStyleExtension(request)];
  if (!request.endsWith('.scss') && !request.endsWith('.css')) {
    const dir = request.includes('/') ? request.slice(0, request.lastIndexOf('/') + 1) : '';
    const base = request.slice(dir.length);
    candidates.push(`${dir}_${base}.scss`);
  }
  for (const candidate of candidates) {
    const resolved = resolveRelativePath(fromFile, candidate);
    if (resolved && Object.prototype.hasOwnProperty.call(files, resolved)) {
      return resolved;
    }
  }
  return null;
};

export const collectStyleImports = (fromFile, source, files) => {
  const imports = [];
  String(source || '').replace(STYLE_REF_REG, (_, request) => {
    imports.push({ request, resolved: resolveStyleImport(fromFile, request, files) });
    return _;
  });
  return imports;
};

export const compileComponentStyles = async (definition, files) => {
  const allow = new Set([...(definition.styles || []), ...(definition.styleDependencies || [])]);
  const cssList = [];

  for (const stylePath of definition.styles || []) {
    try {
      const source = files[stylePath];
      if (source == null) {
        throw new Error(`缺少样式文件: ${stylePath}`);
      }
      if (isDataUrl(source)) {
        throw new Error(`样式文件不是文本: ${stylePath}`);
      }

      collectStyleImports(stylePath, source, files).forEach(item => {
        if (!item.resolved || !allow.has(item.resolved)) {
          throw new Error(`样式引用超出本层白名单: ${stylePath} -> ${item.request}`);
        }
      });

      if (stylePath.endsWith('.css')) {
        cssList.push(rewriteAssetUrls(source, stylePath, files));
        continue;
      }

      const sassModule = await import('sass');
      const compileString = sassModule.compileString || sassModule.default?.compileString;
      if (typeof compileString !== 'function') {
        throw new Error('当前环境无法编译 SCSS');
      }
      const result = compileString(rewriteAssetUrls(source, stylePath, files), {
        syntax: 'scss',
        url: new URL(`file:///${stylePath}`),
        importers: [
          {
            canonicalize(url, context) {
              const fromFile = context?.containingUrl?.pathname?.replace(/^\//, '') || stylePath;
              const resolved = resolveStyleImport(fromFile, url, files);
              if (!resolved || !allow.has(resolved)) {
                return null;
              }
              return new URL(`file:///${resolved}`);
            },
            load(canonicalUrl) {
              const path = canonicalUrl.pathname.replace(/^\//, '');
              const contents = files[path] || '';
              if (isDataUrl(contents)) {
                throw new Error(`样式文件不是文本: ${path}`);
              }
              return {
                contents: rewriteAssetUrls(contents, path, files),
                syntax: path.endsWith('.css') ? 'css' : 'scss'
              };
            }
          }
        ]
      });
      cssList.push(rewriteAssetUrls(result.css, stylePath, files));
    } catch (error) {
      const span = error.span;
      const file = span?.url ? span.url.pathname.replace(/^\//, '') : stylePath;
      throw markLiveError(error, { stage: 'style', file, frame: span && createSourceFrame(files[file], span.start.line + 1, span.start.column) });
    }
  }

  return cssList.join('\n');
};

export const injectLiveStyles = (rootId, cssText) => {
  if (typeof document === 'undefined') {
    return () => {};
  }
  const style = document.createElement('style');
  style.setAttribute('data-live-style', rootId);
  style.textContent = cssText || '';
  document.head.appendChild(style);
  return () => {
    style.remove();
  };
};
