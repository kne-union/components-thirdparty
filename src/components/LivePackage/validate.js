import { COMPONENT_NAME_REG, IDENT_REG, LIVE_BUILTINS, LIVE_MAX_DEPTH, LIVE_SPEC_VERSION, NAME_REG, REMOTE_TOKEN_REG } from './constants';
import { normalizeManifest, normalizeComponentDefinition } from './defaults';
import { normalizePackagePath } from './path';

const pushError = (errors, message) => {
  errors.push(message);
};

const collectLayerNames = definition => {
  const names = [];
  Object.keys(definition.scope || {}).forEach(name => names.push(name));
  (definition.libs || []).forEach(lib => {
    if (lib?.name) {
      names.push(lib.name);
    }
    (lib?.alias || []).forEach(alias => names.push(alias));
  });
  Object.keys(definition.dependencies || {}).forEach(name => names.push(name));
  Object.keys(definition.components || {}).forEach(name => names.push(name));
  return names;
};

const validateStyleList = (definition, files, errors, prefix) => {
  const styles = definition.styles || [];
  const partials = definition.styleDependencies || [];
  const seen = new Set();

  styles.forEach(item => {
    const path = normalizePackagePath(item);
    if (!path || !/\.(css|scss)$/.test(path)) {
      pushError(errors, `${prefix}styles 路径无效: ${item}`);
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(files, path)) {
      pushError(errors, `${prefix}缺少样式文件: ${path}`);
    }
    seen.add(path);
  });

  partials.forEach(item => {
    const path = normalizePackagePath(item);
    if (!path || !path.endsWith('.scss')) {
      pushError(errors, `${prefix}styleDependencies 路径无效: ${item}`);
      return;
    }
    if (seen.has(path)) {
      pushError(errors, `${prefix}styles 与 styleDependencies 重复: ${path}`);
    }
    if (!Object.prototype.hasOwnProperty.call(files, path)) {
      pushError(errors, `${prefix}缺少样式 partial: ${path}`);
    }
  });
};

const validateDefinition = (definition, files, errors, options) => {
  const { prefix, depth, entryStack, remotes } = options;
  if (depth > LIVE_MAX_DEPTH) {
    pushError(errors, `${prefix}嵌套深度超过 ${LIVE_MAX_DEPTH}`);
    return;
  }

  const entry = normalizePackagePath(definition.entry);
  if (!entry) {
    pushError(errors, `${prefix}entry 无效`);
  } else if (!/\.(jsx|js)$/.test(entry)) {
    pushError(errors, `${prefix}entry 必须是 .jsx 或 .js: ${entry}`);
  } else if (!Object.prototype.hasOwnProperty.call(files, entry)) {
    pushError(errors, `${prefix}缺少入口文件: ${entry}`);
  } else if (entryStack.includes(entry)) {
    pushError(errors, `${prefix}组件定义存在循环: ${entry}`);
  }

  Object.keys(definition.scope || {}).forEach(name => {
    const token = definition.scope[name];
    if (!IDENT_REG.test(name)) {
      pushError(errors, `${prefix}scope 名无效: ${name}`);
    }
    if (!REMOTE_TOKEN_REG.test(token || '')) {
      pushError(errors, `${prefix}scope token 无效: ${name}`);
      return;
    }
    const remoteName = String(token).split(':')[0];
    if (!remotes.has(remoteName) && remoteName !== 'components-core') {
      pushError(errors, `${prefix}scope 引用了未声明的 remote: ${remoteName}`);
    }
  });

  (definition.libs || []).forEach((lib, index) => {
    if (!lib || !IDENT_REG.test(lib.name || '')) {
      pushError(errors, `${prefix}libs[${index}].name 无效`);
    }
    (lib?.alias || []).forEach(alias => {
      if (!IDENT_REG.test(alias)) {
        pushError(errors, `${prefix}libs alias 无效: ${alias}`);
      }
    });
  });

  Object.keys(definition.dependencies || {}).forEach(name => {
    const path = normalizePackagePath(definition.dependencies[name]);
    if (!IDENT_REG.test(name)) {
      pushError(errors, `${prefix}dependencies 名无效: ${name}`);
    }
    if (!path || !Object.prototype.hasOwnProperty.call(files, path)) {
      pushError(errors, `${prefix}缺少依赖文件: ${definition.dependencies[name]}`);
    } else if (!/\.(js|jsx)$/.test(path)) {
      pushError(errors, `${prefix}dependencies 必须是 .js 或 .jsx: ${path}`);
    }
  });

  const names = collectLayerNames(definition);
  const seen = new Set();
  names.forEach(name => {
    if (LIVE_BUILTINS.includes(name)) {
      pushError(errors, `${prefix}注入名与内置名冲突: ${name}`);
    }
    if (seen.has(name)) {
      pushError(errors, `${prefix}注入名重复: ${name}`);
    }
    seen.add(name);
  });

  if (definition.props?.schema && definition.props.schema.type && definition.props.schema.type !== 'object') {
    pushError(errors, `${prefix}props.schema.type 必须为 object`);
  }

  validateStyleList(definition, files, errors, prefix);

  const nextStack = entry ? entryStack.concat(entry) : entryStack;
  Object.keys(definition.components || {}).forEach(name => {
    if (!COMPONENT_NAME_REG.test(name)) {
      pushError(errors, `${prefix}components 名无效: ${name}`);
      return;
    }
    validateDefinition(normalizeComponentDefinition(definition.components[name]), files, errors, {
      prefix: `${prefix}${name}.`,
      depth: depth + 1,
      entryStack: nextStack,
      remotes
    });
  });
};

// hostRemotes：宿主已注册的 remote 名，scope 按合并后的注册表校验
export const validateLivePackage = (pkg, { hostRemotes = [] } = {}) => {
  const errors = [];
  if (!pkg || typeof pkg !== 'object') {
    return { ok: false, errors: ['包内容无效'] };
  }

  const files = pkg.files && typeof pkg.files === 'object' ? pkg.files : {};
  const manifest = normalizeManifest(pkg.manifest);
  const remotes = new Set(
    (manifest.remotes || [])
      .map(item => item?.remote)
      .filter(Boolean)
      .concat(hostRemotes)
  );

  if (manifest.specVersion !== LIVE_SPEC_VERSION) {
    pushError(errors, `specVersion 必须为 ${LIVE_SPEC_VERSION}`);
  }
  if (!NAME_REG.test(manifest.name || '')) {
    pushError(errors, 'name 必须匹配 ^[A-Z][A-Za-z0-9]*$');
  }
  if (!String(manifest.version || '').trim()) {
    pushError(errors, 'version 不能为空');
  }

  const remoteNames = [];
  (manifest.remotes || []).forEach((item, index) => {
    if (!item?.remote) {
      pushError(errors, `remotes[${index}].remote 不能为空`);
      return;
    }
    if (remoteNames.includes(item.remote)) {
      pushError(errors, `remote 重复: ${item.remote}`);
    }
    remoteNames.push(item.remote);
  });

  Object.keys(files).forEach(path => {
    if (!normalizePackagePath(path)) {
      pushError(errors, `非法文件路径: ${path}`);
    }
  });

  validateDefinition(manifest, files, errors, {
    prefix: '',
    depth: 0,
    entryStack: [],
    remotes
  });

  return { ok: errors.length === 0, errors, manifest };
};
