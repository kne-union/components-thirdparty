const readSchemaDefault = property => {
  if (!property || typeof property !== 'object' || !Object.prototype.hasOwnProperty.call(property, 'default')) {
    return undefined;
  }
  return property.default;
};

export const mergeComponentProps = (propsDecl = {}, incoming = {}) => {
  const schema = propsDecl.schema && typeof propsDecl.schema === 'object' ? propsDecl.schema : {};
  const properties = schema.properties && typeof schema.properties === 'object' ? schema.properties : {};
  const defaults = propsDecl.defaults && typeof propsDecl.defaults === 'object' ? propsDecl.defaults : {};
  const result = {};

  Object.keys(properties).forEach(name => {
    const property = properties[name] || {};
    if (property['x-live-type'] === 'function') {
      result[name] = () => null;
      return;
    }
    const schemaDefault = readSchemaDefault(property);
    if (schemaDefault !== undefined) {
      result[name] = schemaDefault;
    }
  });

  Object.assign(result, defaults, incoming || {});

  Object.keys(properties).forEach(name => {
    if (properties[name]?.['x-live-type'] === 'function' && typeof result[name] !== 'function') {
      result[name] = () => null;
    }
  });

  return result;
};
