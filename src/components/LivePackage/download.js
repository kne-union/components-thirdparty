import { LIVE_MIME } from './constants';
import { packLiveZip } from './zip';

export const downloadLivePackage = (pkg, filename) => {
  const bytes = packLiveZip(pkg.files);
  const blob = new Blob([bytes], { type: LIVE_MIME });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const name = filename || `${pkg.manifest?.name || 'component'}.live`;
  link.href = url;
  link.download = name.endsWith('.live') ? name : `${name}.live`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
