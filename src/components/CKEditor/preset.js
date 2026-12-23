const GLOBAL_KEY = '__KNE_COMPONENTS_THIRDPARTY_CKEDITOR_PRESET__';

export const FIELD_PRESET_KEYS = [
  'className',
  'style',
  'isMarkdown',
  'config',
  'plugins',
  'locale',
  'uploadAdapter',
  'liveComponent',
  'formCreator',
  'model3d',
  'markdownOptions'
];

export const CONTENT_PRESET_KEYS = ['className', 'isMarkdown', 'markdownOptions', 'liveComponent', 'formCreator', 'model3d'];

const isPlainObject = value => Object.prototype.toString.call(value) === '[object Object]';

const mergeValues = (base, override) => {
  if (override === undefined) {
    return base;
  }
  if (!isPlainObject(override) || !isPlainObject(base)) {
    return override;
  }
  const next = { ...base };
  Object.keys(override).forEach(key => {
    next[key] = key in base ? mergeValues(base[key], override[key]) : override[key];
  });
  return next;
};

const getStore = () => {
  if (!window[GLOBAL_KEY] || !isPlainObject(window[GLOBAL_KEY])) {
    window[GLOBAL_KEY] = {};
  }
  return window[GLOBAL_KEY];
};

export const getCKEditorPreset = () => getStore();

export const resetCKEditorPreset = () => {
  window[GLOBAL_KEY] = {};
  return window[GLOBAL_KEY];
};

/**
 * 全局设置 CKEditor 默认参数。多次调用会深合并；数组与函数整体替换。
 * 状态挂在 window，CKEditor / TemplateEditor / FormCreator 各自打包时仍共用同一份。
 */
const preset = (options = {}) => {
  const store = getStore();
  if (!isPlainObject(options)) {
    return store;
  }
  Object.keys(options).forEach(key => {
    if (options[key] === undefined) {
      return;
    }
    store[key] = key in store ? mergeValues(store[key], options[key]) : options[key];
  });
  return store;
};

export const resolveCKEditorProps = (props = {}, keys = FIELD_PRESET_KEYS) => {
  const defaults = getStore();
  const next = { ...props };
  keys.forEach(key => {
    if (!(key in defaults) || defaults[key] === undefined) {
      return;
    }
    if (next[key] === undefined) {
      next[key] = defaults[key];
      return;
    }
    if (isPlainObject(defaults[key]) && isPlainObject(next[key])) {
      next[key] = mergeValues(defaults[key], next[key]);
    }
  });
  return next;
};

export default preset;
