import { isEqual, pick } from 'lodash';
import { getGlobal } from '@kne/remote-loader';
import { syncManifestFile } from './parse';
import { relativeImport } from './path';
import { collectStyleImports } from './styles';
import { validateLivePackage } from './validate';

const clone = value => JSON.parse(JSON.stringify(value));

const trimText = value => String(value ?? '').trim();

// 去掉空字段，避免把表单里没填的项写进描述文件
const compact = source =>
  Object.keys(source).reduce((result, key) => {
    const value = typeof source[key] === 'string' ? source[key].trim() : source[key];
    if (value != null && value !== '') {
      result[key] = value;
    }
    return result;
  }, {});

export const getLayer = (manifest, layer) => layer.reduce((definition, name) => definition.components[name], manifest);

/** 根组件和全部子组件的层级路径，根为 [] */
export const listLayers = (definition, parent = []) =>
  [parent].concat(...Object.keys(definition.components || {}).map(name => listLayers(definition.components[name], parent.concat(name))));

export const layerLabel = (manifest, layer) => (layer.length ? layer.join(' / ') : manifest.displayName || manifest.name);

const INFO_KEYS = ['name', 'displayName', 'version', 'description', 'remotes'];

/** 宿主传入的包信息覆盖描述文件同名字段，未传的字段保持原值 */
export const injectPackageInfo = (pkg, info) => {
  const changed = INFO_KEYS.filter(key => info?.[key] != null && !isEqual(info[key], pkg.manifest[key]));
  if (!changed.length) {
    return pkg;
  }
  return syncManifestFile({ manifest: Object.assign({}, pkg.manifest, pick(info, changed)), files: pkg.files });
};

export const toInfoValues = manifest => Object.assign(pick(manifest, INFO_KEYS), { remotes: clone(manifest.remotes || []) });

export const updateInfo = (pkg, values) => {
  const info = { remotes: (values.remotes || []).map(compact) };
  ['name', 'displayName', 'version', 'description'].forEach(key => {
    info[key] = trimText(values[key]);
  });
  return syncManifestFile({ manifest: Object.assign({}, pkg.manifest, info), files: pkg.files });
};

/** 更新某一层组件定义的部分字段 */
export const updateLayer = (pkg, layer, patch) => {
  const manifest = clone(pkg.manifest);
  Object.assign(getLayer(manifest, layer), patch);
  return syncManifestFile({ manifest, files: pkg.files });
};

const layerStyles = definition => (definition.styles || []).concat(definition.styleDependencies || []);

/** 引用了该样式文件的组件层级 */
export const listStyleOwners = (manifest, path) => listLayers(manifest).filter(layer => layerStyles(getLayer(manifest, layer)).includes(path));

// 样式直接和间接引用的包内文件
const importClosure = (files, path, seen = new Set()) => {
  collectStyleImports(path, files[path], files).forEach(({ resolved }) => {
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved);
      importClosure(files, resolved, seen);
    }
  });
  return seen;
};

// 组件的样式引用了哪些 scss，就把它们声明到该组件，否则编译时会被拒绝
const completeStyleDependencies = (files, definition) => {
  const used = new Set(layerStyles(definition));
  const missing = new Set();
  used.forEach(path =>
    importClosure(files, path).forEach(item => {
      if (!used.has(item) && item.endsWith('.scss')) {
        missing.add(item);
      }
    })
  );
  return (definition.styleDependencies || []).concat(...missing);
};

/** 该 scss 可以新引用的 scss：排除自身、已引用的和会形成循环的 */
export const listUsableStyles = (files, path) => {
  const imported = collectStyleImports(path, files[path], files).map(item => item.resolved);
  return Object.keys(files).filter(
    item => item !== path && item.endsWith('.scss') && !imported.includes(item) && !importClosure(files, item).has(path)
  );
};

/** 修改 scss 内容，并把其中 @use 的文件同步声明到引用它的组件 */
export const updateScss = (pkg, path, content) => {
  const files = Object.assign({}, pkg.files, { [path]: content });
  const manifest = clone(pkg.manifest);
  listStyleOwners(manifest, path).forEach(layer => {
    const definition = getLayer(manifest, layer);
    definition.styleDependencies = completeStyleDependencies(files, definition);
  });
  return syncManifestFile({ manifest, files });
};

/** 在 scss 开头写入 @use */
export const addStyleImports = (pkg, path, targets) =>
  updateScss(pkg, path, `${targets.map(target => `@use '${relativeImport(path, target)}';\n`).join('')}${pkg.files[path] || ''}`);

/** 只返回本次修改新引入的校验错误，包里原有的问题不阻止编辑 */
export const findNewErrors = (previous, next) => {
  const hostRemotes = Object.keys(getGlobal()?.remotes || {});
  const known = new Set(validateLivePackage(previous, { hostRemotes }).errors);
  return validateLivePackage(next, { hostRemotes }).errors.filter(error => !known.has(error));
};
