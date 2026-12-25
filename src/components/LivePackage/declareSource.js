import { COMPONENT_NAME_REG, IDENT_REG, LIVE_BUILTINS } from './constants';
import { createEmptyComponentDefinition, toLibDeclarations } from './defaults';

const SOURCE_FILE = /^src\/(?:[^/]+\/)*[^/]+\.(js|jsx|css|scss)$/;
const STYLE_FILE = /([^/]+)\.(css|scss)$/;

// 下划线开头的 scss 是只被引用的 partial，不单独注入
export const styleField = path => (/(^|\/)_[^/]*\.scss$/.test(path) ? 'styleDependencies' : 'styles');

export const isDeclarableSource = path => SOURCE_FILE.test(path);

// index.js / index.jsx 用所在目录名，其余用文件名
export const declarationName = path => {
  const parts = path.split('/');
  const base = parts[parts.length - 1].replace(/\.(js|jsx)$/, '');
  return base === 'index' ? parts[parts.length - 2] || '' : base;
};

const layerNames = definition => {
  const names = new Set(LIVE_BUILTINS);
  Object.keys(definition.scope || {}).forEach(name => names.add(name));
  (definition.libs || []).forEach(lib => {
    if (lib?.name) {
      names.add(lib.name);
    }
    (lib?.alias || []).forEach(alias => names.add(alias));
  });
  Object.keys(definition.dependencies || {}).forEach(name => names.add(name));
  Object.keys(definition.components || {}).forEach(name => names.add(name));
  return names;
};

// 文件落在某子组件入口所在目录内时，声明到该子组件；否则声明到根
const findOwner = (definition, path) => {
  const names = Object.keys(definition.components || {});
  for (let i = 0; i < names.length; i += 1) {
    const child = definition.components[names[i]];
    const entry = String(child?.entry || '');
    const slash = entry.lastIndexOf('/');
    const base = slash < 0 ? entry : entry.slice(slash + 1);
    // 只有入口是目录下的 index 时，同目录文件才归这个子组件；src/Header.jsx 不接管整个 src
    const dir = slash > 0 && /^index\.(js|jsx)$/.test(base) ? entry.slice(0, slash) : '';
    if (dir && path.startsWith(`${dir}/`)) {
      return findOwner(child, path);
    }
  }
  return definition;
};

const findByEntry = (definition, entry) => {
  if (definition.entry === entry) {
    return definition;
  }
  return Object.values(definition.components || {}).reduce((found, child) => found || findByEntry(child, entry), null);
};

/** 样式自动由组件引用：同名组件优先，其次是发起新建的组件 from，最后按目录归属 */
export const declareSourceFile = (manifest, path, libs, from) => {
  if (!isDeclarableSource(path)) {
    return { error: 'LiveFileSrcOnly' };
  }
  const next = JSON.parse(JSON.stringify(manifest));
  const owner = findOwner(next, path);
  const styleMatch = path.match(STYLE_FILE);
  if (styleMatch) {
    const base = styleMatch[1];
    if (!/^[\w-]+$/.test(base)) {
      return { error: 'LiveFileStyleName' };
    }
    const target = findByEntry(next, path.replace(STYLE_FILE, '$1.jsx')) || (from && findByEntry(next, from)) || owner;
    const key = styleField(path);
    target[key] = (target[key] || []).concat(path);
    return { manifest: next, name: base };
  }
  const name = declarationName(path);
  const component = path.endsWith('.jsx');
  if (component ? !COMPONENT_NAME_REG.test(name) : !IDENT_REG.test(name)) {
    return { error: component ? 'LiveFileComponentName' : 'LiveFileDependencyName' };
  }
  if (layerNames(owner).has(name)) {
    return { error: 'LiveFileNameUsed', name };
  }
  if (component) {
    owner.components = Object.assign({}, owner.components, {
      [name]: Object.assign(createEmptyComponentDefinition(path), { libs: toLibDeclarations(libs) })
    });
  } else {
    owner.dependencies = Object.assign({}, owner.dependencies, { [name]: path });
  }
  return { manifest: next, name };
};

const mapDefinition = (definition, update) => {
  const next = update(definition);
  const components = {};
  Object.keys(next.components || {}).forEach(name => {
    components[name] = mapDefinition(next.components[name], update);
  });
  return Object.assign({}, next, { components });
};

/** 文件改路径后更新各层引用；注入名不变，已有源码无需修改 */
export const renameDeclaredPath = (manifest, source, target) => {
  const rename = path => (path === source ? target : path);
  return mapDefinition(manifest, definition =>
    Object.assign({}, definition, {
      entry: rename(definition.entry),
      dependencies: Object.keys(definition.dependencies || {}).reduce(
        (result, name) => Object.assign(result, { [name]: rename(definition.dependencies[name]) }),
        {}
      ),
      styles: (definition.styles || []).map(rename),
      styleDependencies: (definition.styleDependencies || []).map(rename)
    })
  );
};

/** 删除文件后移除各层对它的声明；子组件入口被删时移除整个子组件 */
export const removeDeclaredPaths = (manifest, paths) => {
  const removed = new Set(paths);
  const keep = path => !removed.has(path);
  const pick = (source, test) =>
    Object.keys(source || {})
      .filter(name => test(source[name]))
      .reduce((result, name) => Object.assign(result, { [name]: source[name] }), {});
  return mapDefinition(manifest, definition =>
    Object.assign({}, definition, {
      dependencies: pick(definition.dependencies, keep),
      components: pick(definition.components, child => keep(child.entry)),
      styles: (definition.styles || []).filter(keep),
      styleDependencies: (definition.styleDependencies || []).filter(keep)
    })
  );
};
