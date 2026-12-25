import { normalizeManifest, stringifyManifest } from './defaults';
import { decodeLiveStorage, isZipBytes, unpackLiveZip } from './zip';

const readBlobBytes = async blob => {
  if (blob.arrayBuffer) {
    return new Uint8Array(await blob.arrayBuffer());
  }
  throw new Error('无法读取文件内容');
};

const packageFromFiles = files => {
  const manifestText = files['manifest.json'];
  if (!manifestText) {
    throw new Error('包内缺少 manifest.json');
  }
  let manifest;
  try {
    manifest = JSON.parse(manifestText);
  } catch {
    throw new Error('manifest.json 无法解析');
  }
  return {
    manifest: normalizeManifest(manifest),
    files: Object.assign({}, files)
  };
};

export const parseLivePackage = async input => {
  if (!input) {
    return null;
  }

  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    return packageFromFiles(await unpackLiveZip(await readBlobBytes(input)));
  }

  if (input instanceof ArrayBuffer || ArrayBuffer.isView(input) || isZipBytes(input)) {
    return packageFromFiles(await unpackLiveZip(input));
  }

  if (typeof input === 'object' && input.manifest && input.files) {
    const files = Object.assign({}, input.files);
    if (!files['manifest.json']) {
      files['manifest.json'] = stringifyManifest(normalizeManifest(input.manifest));
    }
    return {
      manifest: normalizeManifest(input.manifest),
      files
    };
  }

  if (typeof input === 'string') {
    const text = input.trim();
    if (!text) {
      return null;
    }
    if (text.startsWith('LIVEPKG1:')) {
      return packageFromFiles(await decodeLiveStorage(text));
    }
    if (text.startsWith('{')) {
      try {
        const parsed = JSON.parse(text);
        if (parsed && parsed.manifest && parsed.files) {
          return parseLivePackage(parsed);
        }
        if (parsed && parsed.specVersion && parsed.entry) {
          return null;
        }
      } catch {
        return null;
      }
    }
  }

  return null;
};

export const syncManifestFile = pkg => {
  const manifest = normalizeManifest(pkg.manifest);
  return {
    manifest,
    files: Object.assign({}, pkg.files, {
      'manifest.json': stringifyManifest(manifest)
    })
  };
};

export const applyManifestText = (pkg, text) => {
  const manifest = normalizeManifest(JSON.parse(text));
  return {
    manifest,
    files: Object.assign({}, pkg.files, {
      'manifest.json': text.endsWith('\n') ? text : `${text}\n`
    })
  };
};
