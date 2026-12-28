import '@kne/markdown-components-render/dist/index.css';
import '@kne/live-component-view/dist/index.css';
import '@kne/live-component-editor/dist/index.css';
import BaseLiveComponentEditor, { SiteFilePanel as BaseSiteFilePanel, SaveAsModal as BaseSaveAsModal } from '@kne/live-component-editor';
import withCoreModal from '@components/LivePackage/withCoreModal';

export {
  decodeLiveComponentValue,
  installAiSiteMock,
  uninstallAiSiteMock,
  AI_MOCK_HOST,
  createSiteApi,
  isLocalStorageHost,
  writeEditorSelection
} from '@kne/live-component-editor';

export const SiteFilePanel = withCoreModal(BaseSiteFilePanel);
export const SaveAsModal = withCoreModal(BaseSaveAsModal);

const LiveComponentEditor = withCoreModal(BaseLiveComponentEditor);

LiveComponentEditor.installAiSiteMock = BaseLiveComponentEditor.installAiSiteMock;
LiveComponentEditor.uninstallAiSiteMock = BaseLiveComponentEditor.uninstallAiSiteMock;
LiveComponentEditor.AI_MOCK_HOST = BaseLiveComponentEditor.AI_MOCK_HOST;

export default LiveComponentEditor;
