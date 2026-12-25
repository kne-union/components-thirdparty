import { createRowId, getEmptyDefaultValue } from '@components/LiveComponentEditor/paramRows';

const TYPES = ['string', 'number', 'boolean', 'array', 'object'];
const has = (source, name) => Object.prototype.hasOwnProperty.call(source || {}, name);

const rowType = (property, value) => {
  if (property?.['x-live-type'] === 'function') {
    return 'function';
  }
  if (property?.type === 'integer') {
    return 'number';
  }
  if (TYPES.includes(property?.type)) {
    return property.type;
  }
  const valueType = Array.isArray(value) ? 'array' : typeof value;
  return value != null && TYPES.includes(valueType) ? valueType : 'string';
};

const toRowValue = (type, value) => {
  if (value == null) {
    return getEmptyDefaultValue(type);
  }
  return type === 'array' || type === 'object' ? JSON.stringify(value, null, 2) : value;
};

const fromRowValue = (type, value) => {
  if (type === 'array' || type === 'object') {
    const text = String(value ?? '').trim();
    return text ? JSON.parse(text) : undefined;
  }
  return value === '' || value == null ? undefined : value;
};

/** 描述文件 props → 参数行；origin 记录原始声明，未改动的参数原样写回 */
export const propsToRows = (props = {}) => {
  const properties = props.schema?.properties || {};
  const defaults = props.defaults || {};
  const names = Array.from(new Set(Object.keys(properties).concat(Object.keys(defaults))));
  return names.map(name => {
    const value = has(defaults, name) ? defaults[name] : properties[name]?.default;
    const type = rowType(properties[name], value);
    const defaultValue = toRowValue(type, value);
    return { id: createRowId(), name, type, defaultValue, origin: { name, type, defaultValue } };
  });
};

/** 参数行 → 描述文件 props；base 为载入时的声明，用于保留 description、enum 等表单不展示的信息 */
export const rowsToProps = (rows, base = {}) => {
  const baseSchema = base.schema || {};
  const properties = {};
  const defaults = {};
  const renamed = {};
  rows.forEach(({ name, type, defaultValue, origin }) => {
    if (!name) {
      return;
    }
    const source = origin && baseSchema.properties?.[origin.name];
    if (origin) {
      renamed[origin.name] = name;
    }
    if (origin && origin.type === type && origin.defaultValue === defaultValue) {
      if (source) {
        properties[name] = source;
      }
      if (has(base.defaults, origin.name)) {
        defaults[name] = base.defaults[origin.name];
      }
      return;
    }
    const property =
      origin?.type === type && source
        ? Object.assign({}, source)
        : Object.assign({}, source?.description ? { description: source.description } : {}, type === 'function' ? { 'x-live-type': 'function' } : { type });
    delete property.default;
    const value = type === 'function' ? undefined : fromRowValue(type, defaultValue);
    if (value !== undefined) {
      property.default = value;
      defaults[name] = value;
    }
    properties[name] = property;
  });
  const schema = Object.assign({ type: 'object' }, baseSchema, { properties });
  if (Array.isArray(baseSchema.required)) {
    schema.required = baseSchema.required.filter(name => renamed[name]).map(name => renamed[name]);
  }
  return { schema, defaults };
};

export const scopeToRows = (scope = {}) => Object.keys(scope).map(name => ({ id: createRowId(), name, token: scope[name] }));

export const rowsToScope = rows =>
  rows.reduce((result, row) => (row.name && row.token ? Object.assign(result, { [row.name]: row.token }) : result), {});
