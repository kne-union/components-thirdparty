import { LIVE_SPEC_VERSION } from './constants';

export const createEmptyComponentDefinition = (entry = 'src/index.jsx') => ({
  entry,
  scope: {},
  libs: [],
  dependencies: {},
  components: {},
  styles: [],
  styleDependencies: [],
  props: {
    schema: { type: 'object', properties: {} },
    defaults: {}
  }
});

export const createEmptyManifest = () =>
  Object.assign(
    {
      specVersion: LIVE_SPEC_VERSION,
      name: 'LiveComponent',
      displayName: 'Live Component',
      version: '1.0.0',
      description: '',
      remotes: []
    },
    createEmptyComponentDefinition()
  );

/** 环境注入的工具库转为描述文件声明 */
export const toLibDeclarations = libs => Object.keys(libs || {}).map(name => ({ name }));

export const createEmptyPackage = libs => {
  const manifest = createEmptyManifest();
  manifest.libs = toLibDeclarations(libs);
  manifest.props = {
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'Live Component' }
      }
    },
    defaults: { title: 'Live Component' }
  };
  return {
    manifest,
    files: {
      'manifest.json': `${JSON.stringify(manifest, null, 2)}\n`,
      [manifest.entry]: '<Antd.Empty description={props.title} />\n'
    }
  };
};

export const normalizeComponentDefinition = value => {
  const source = value && typeof value === 'object' ? value : {};
  return {
    entry: String(source.entry || ''),
    scope: source.scope && typeof source.scope === 'object' ? source.scope : {},
    libs: Array.isArray(source.libs) ? source.libs : [],
    dependencies: source.dependencies && typeof source.dependencies === 'object' ? source.dependencies : {},
    components: source.components && typeof source.components === 'object' ? source.components : {},
    styles: Array.isArray(source.styles) ? source.styles : [],
    styleDependencies: Array.isArray(source.styleDependencies) ? source.styleDependencies : [],
    props: {
      schema: source.props?.schema && typeof source.props.schema === 'object' ? source.props.schema : { type: 'object', properties: {} },
      defaults: source.props?.defaults && typeof source.props.defaults === 'object' ? source.props.defaults : {}
    }
  };
};

export const normalizeManifest = value => {
  const source = value && typeof value === 'object' ? value : {};
  return Object.assign(
    {
      specVersion: source.specVersion || '',
      name: source.name || '',
      displayName: source.displayName || '',
      version: source.version || '',
      description: source.description || '',
      remotes: Array.isArray(source.remotes) ? source.remotes : []
    },
    normalizeComponentDefinition(source)
  );
};

export const stringifyManifest = manifest => `${JSON.stringify(manifest, null, 2)}\n`;
