import { isEqual } from 'lodash';
import { parseLivePackage } from '@components/LivePackage/parse';
import { decodeLiveComponentConfig } from '@components/LiveComponentView/decodeConfig';

const MANIFEST = 'manifest.json';

const describePackage = (prev, next) => {
  const prevPaths = Object.keys(prev);
  const nextPaths = Object.keys(next);
  const added = nextPaths.filter(path => !(path in prev));
  const removed = prevPaths.filter(path => !(path in next));
  const changed = nextPaths.filter(path => path !== MANIFEST && path in prev && prev[path] !== next[path]);

  if (added.length === 1 && removed.length === 1 && prev[removed[0]] === next[added[0]]) {
    return { action: 'rename', labelId: 'HistoryRename', paths: added };
  }
  if (added.length && removed.length) {
    return { action: 'edit', labelId: 'HistoryReplace', paths: [] };
  }
  if (added.length) {
    return { action: 'create', labelId: 'HistoryCreate', paths: added };
  }
  if (removed.length) {
    return { action: 'remove', labelId: 'HistoryDelete', paths: removed };
  }
  if (changed.length) {
    return { action: 'edit', labelId: 'HistoryModify', paths: changed };
  }
  return { action: 'manifest', labelId: 'HistoryManifest', paths: [] };
};

/** 对比前后两份内容，得出这一步做了什么 */
export const describeChange = async (prevContent, nextContent) => {
  const fallback = { action: 'edit', labelId: 'HistoryEdit', paths: [] };
  if (!prevContent) {
    return fallback;
  }
  try {
    const [prevPackage, nextPackage] = await Promise.all([parseLivePackage(prevContent), parseLivePackage(nextContent)]);
    if (prevPackage && nextPackage) {
      return describePackage(prevPackage.files, nextPackage.files);
    }
    if (prevPackage || nextPackage) {
      return { action: 'edit', labelId: 'HistoryReplace', paths: [] };
    }
    const prev = decodeLiveComponentConfig(prevContent) || {};
    const next = decodeLiveComponentConfig(nextContent) || {};
    if (prev.content === next.content && !isEqual(prev.props, next.props)) {
      return { action: 'props', labelId: 'HistoryProps', paths: [] };
    }
    if (prev.content === next.content && !isEqual(prev.scope, next.scope)) {
      return { action: 'scope', labelId: 'HistoryScope', paths: [] };
    }
    return fallback;
  } catch {
    return fallback;
  }
};
