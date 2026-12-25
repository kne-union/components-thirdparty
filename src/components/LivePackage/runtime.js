import React from 'react';
import * as Antd from 'antd';
import { getGlobal, loadModule } from '@kne/remote-loader';
import { LIVE_MAX_DEPTH, PURE_GLOBAL_TOKEN } from './constants';
import { normalizeComponentDefinition } from './defaults';
import { markLiveError } from './errors';
import { evaluateEntry, evaluateExpression } from './evaluate';
import { mergeComponentProps } from './props';
import { compileComponentStyles } from './styles';
import { createAssets } from './assets';
import { validateLivePackage } from './validate';

const remoteModuleCache = new Map();
const libScriptCache = new Map();

const mergeRemotes = packageRemotes => {
  const merged = Object.assign({}, getGlobal()?.remotes || {});
  (packageRemotes || []).forEach(item => {
    if (!item?.remote) {
      return;
    }
    const next = Object.assign({}, merged[item.remote] || {}, { remote: item.remote });
    ['url', 'tpl', 'defaultVersion', 'configUrl'].forEach(key => {
      if (item[key] != null && item[key] !== '') {
        next[key] = item[key];
      }
    });
    merged[item.remote] = next;
  });
  return merged;
};

const loadRemoteModule = async (token, remotes) => {
  const cacheKey = `${token}::${JSON.stringify(remotes[token.split(':')[0]] || {})}`;
  if (!remoteModuleCache.has(cacheKey)) {
    remoteModuleCache.set(
      cacheKey,
      loadModule(token, { remotes }).then(result => (result && Object.prototype.hasOwnProperty.call(result, 'default') ? result.default : result))
    );
  }
  return remoteModuleCache.get(cacheKey);
};

const loadLibFromUrl = lib => {
  if (!lib?.url) {
    return Promise.resolve(undefined);
  }
  if (!libScriptCache.has(lib.url)) {
    libScriptCache.set(
      lib.url,
      new Promise((resolve, reject) => {
        if (typeof document === 'undefined') {
          reject(new Error(`无法加载 lib: ${lib.name}`));
          return;
        }
        const script = document.createElement('script');
        script.src = lib.url;
        script.async = true;
        script.onload = () => resolve(window[lib.global || lib.name]);
        script.onerror = () => reject(new Error(`lib 脚本加载失败: ${lib.name}`));
        document.head.appendChild(script);
      })
    );
  }
  return libScriptCache.get(lib.url);
};

const resolveLibs = async (definition, hostLibs) => {
  const resolved = Object.assign({}, hostLibs || {});
  for (const lib of definition.libs || []) {
    if (resolved[lib.name] == null) {
      resolved[lib.name] = await loadLibFromUrl(lib);
    }
    if (resolved[lib.name] == null) {
      throw new Error(`缺少 lib: ${lib.name}`);
    }
    (lib.alias || []).forEach(alias => {
      if (resolved[alias] == null) {
        resolved[alias] = resolved[lib.name];
      }
    });
  }
  return resolved;
};

const createBindings = ({ props, libs, scopeModules, dependencies, components, definition, assets }) => {
  const bindings = {
    React,
    Antd,
    props,
    assets
  };
  (definition.libs || []).forEach(lib => {
    bindings[lib.name] = libs[lib.name];
    (lib.alias || []).forEach(alias => {
      bindings[alias] = libs[lib.name];
    });
  });
  Object.keys(scopeModules).forEach(name => {
    bindings[name] = scopeModules[name];
  });
  Object.keys(dependencies).forEach(name => {
    bindings[name] = dependencies[name];
  });
  Object.keys(components).forEach(name => {
    bindings[name] = components[name];
  });
  return bindings;
};

const loadScopeModules = async (definition, remotes) => {
  const scopeModules = {
    PureGlobal: await loadRemoteModule(PURE_GLOBAL_TOKEN, remotes)
  };
  for (const name of Object.keys(definition.scope || {})) {
    scopeModules[name] = await loadRemoteModule(definition.scope[name], remotes);
  }
  return scopeModules;
};

export const loadComponentLayer = async (definitionInput, context) => {
  const definition = normalizeComponentDefinition(definitionInput);
  if (context.depth > LIVE_MAX_DEPTH) {
    throw new Error(`嵌套深度超过 ${LIVE_MAX_DEPTH}`);
  }

  const remotes = context.remotes;
  const scopeModules = await loadScopeModules(definition, remotes);
  const libs = await resolveLibs(definition, context.hostLibs);
  const assets = context.assets || createAssets(context.files);
  const dependencies = {};
  const baseBindings = createBindings({
    props: {},
    libs,
    scopeModules,
    dependencies: {},
    components: {},
    definition,
    assets
  });

  Object.keys(definition.dependencies || {}).forEach(name => {
    const file = definition.dependencies[name];
    try {
      dependencies[name] = evaluateExpression(context.files[file], baseBindings, {
        enableSourceLocate: context.enableSourceLocate,
        file
      });
    } catch (error) {
      throw markLiveError(error, { stage: 'runtime', file });
    }
  });

  const components = {};
  let nestedCss = '';
  for (const name of Object.keys(definition.components || {})) {
    const childLayer = await loadComponentLayer(definition.components[name], {
      files: context.files,
      remotes,
      hostLibs: context.hostLibs,
      assets,
      depth: context.depth + 1,
      enableSourceLocate: context.enableSourceLocate
    });
    components[name] = childLayer.createComponent();
    nestedCss += `${childLayer.cssText || ''}\n`;
  }

  const cssText = `${nestedCss}${await compileComponentStyles(definition, context.files)}`;

  const renderEntry = propsValue => {
    const bindings = createBindings({
      props: propsValue,
      libs,
      scopeModules,
      dependencies,
      components,
      definition,
      assets
    });
    try {
      return evaluateEntry(context.files[definition.entry], bindings, {
        enableSourceLocate: context.enableSourceLocate,
        file: definition.entry
      });
    } catch (error) {
      throw markLiveError(error, { stage: 'runtime', file: definition.entry });
    }
  };

  return {
    definition,
    cssText,
    createComponent() {
      const Child = incomingProps => {
        const merged = mergeComponentProps(definition.props, incomingProps);
        return renderEntry(merged);
      };
      Child.displayName = definition.entry;
      Child.__liveCss = cssText;
      return Child;
    },
    renderRoot(incomingProps) {
      return renderEntry(mergeComponentProps(definition.props, incomingProps));
    }
  };
};

export const prepareLivePackage = async (pkg, options = {}) => {
  const validated = validateLivePackage(pkg, { hostRemotes: Object.keys(getGlobal()?.remotes || {}) });
  if (!validated.ok) {
    const error = new Error(validated.errors.join('\n'));
    error.details = validated.errors;
    throw error;
  }

  const remotes = mergeRemotes(validated.manifest.remotes);
  const layer = await loadComponentLayer(validated.manifest, {
    files: pkg.files,
    remotes,
    hostLibs: options.libs || {},
    depth: 0,
    enableSourceLocate: !!options.enableSourceLocate
  });

  return {
    manifest: validated.manifest,
    layer
  };
};
