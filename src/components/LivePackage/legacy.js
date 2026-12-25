import { createEmptyManifest, stringifyManifest } from './defaults';

const schemaTypeFromLegacy = type => {
  if (type === 'function') {
    return { 'x-live-type': 'function' };
  }
  if (['string', 'number', 'boolean', 'array', 'object'].includes(type)) {
    return { type };
  }
  return { type: 'string' };
};

const parseLegacyDefault = (type, defaultValue) => {
  if (type === 'function') {
    return undefined;
  }
  if (type === 'string' || defaultValue == null) {
    return defaultValue == null ? '' : defaultValue;
  }
  if (typeof defaultValue !== 'string') {
    return defaultValue;
  }
  try {
    return JSON.parse(defaultValue);
  } catch {
    return defaultValue;
  }
};

export const packageFromLegacyConfig = (config = {}, libs = {}) => {
  const manifest = createEmptyManifest();
  const properties = {};
  const defaults = {};
  Object.keys(config.props || {}).forEach(name => {
    const item = config.props[name] || {};
    const type = item.type || 'string';
    properties[name] = Object.assign({ title: name }, schemaTypeFromLegacy(type));
    const parsed = parseLegacyDefault(type, item.defaultValue);
    if (parsed !== undefined) {
      properties[name].default = parsed;
      defaults[name] = parsed;
    }
  });

  manifest.scope = config.scope && typeof config.scope === 'object' ? Object.assign({}, config.scope) : {};
  manifest.libs = Object.keys(libs || {}).map(name => ({ name }));
  manifest.props = {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties
    },
    defaults
  };

  return {
    manifest,
    files: {
      'manifest.json': stringifyManifest(manifest),
      [manifest.entry]: `${String(config.content || '').trim()}\n`
    }
  };
};
