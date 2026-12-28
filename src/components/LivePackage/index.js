import './setup';
import { LivePackageWorkspace as BaseLivePackageWorkspace } from '@kne/live-package';
import withCoreModal from './withCoreModal';

export * from '@kne/live-package';
export const LivePackageWorkspace = withCoreModal(BaseLivePackageWorkspace);
