import '@kne/form-info/dist/index.css';
import '@kne/react-code-editor/dist/index.css';
import '@kne/live-package/dist/index.css';
import { preset, getPreset } from '@kne/live-package';
import { getGlobal, loadModule } from '@kne/remote-loader';

const getHostRemotes = () => getGlobal()?.remotes || {};

preset({
  remotes: getHostRemotes(),
  externalModules: ['components-core:FormInfo', 'components-core:Global@PureGlobal'],
  loadModule: (token, options = {}) => loadModule(token, { remotes: Object.assign({}, getHostRemotes(), options.remotes || getPreset().remotes) })
});
