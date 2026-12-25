import { isLocalStorageHost } from './siteApi';

export const HISTORY_STORAGE_KEY = 'live-component-editor:history';
export const HISTORY_MAX_ENTRIES = 50;
export const HISTORY_MAX_BYTES = 8 * 1024 * 1024;

const siteHistoryMissing = new Set();

const scopeStorageKey = ({ siteHost, fileId }) => `${HISTORY_STORAGE_KEY}:${siteHost || 'draft'}:${fileId || 'session'}`;

const summaryOf = entry => ({
  id: entry.id,
  createdAt: entry.createdAt,
  action: entry.action,
  label: entry.label,
  path: entry.path || ''
});

const readLocal = key => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null');
    if (parsed && Array.isArray(parsed.entries)) {
      return parsed;
    }
  } catch {
    // 损坏的本地历史按空记录处理
  }
  return { entries: [] };
};

const trimEntries = entries => {
  let next = entries.slice(-HISTORY_MAX_ENTRIES);
  while (next.length > 1 && JSON.stringify(next).length > HISTORY_MAX_BYTES) {
    next = next.slice(1);
  }
  return next;
};

const writeLocal = (key, entries) => {
  let next = trimEntries(entries);
  while (next.length) {
    try {
      localStorage.setItem(key, JSON.stringify({ entries: next }));
      return next;
    } catch (error) {
      if (next.length === 1) {
        throw error;
      }
      next = next.slice(1);
    }
  }
  localStorage.removeItem(key);
  return next;
};

export const createLocalHistoryStore = () => ({
  async list(scope) {
    return { entries: readLocal(scopeStorageKey(scope)).entries.map(summaryOf) };
  },
  async get(scope, id) {
    return readLocal(scopeStorageKey(scope)).entries.find(entry => entry.id === id) || null;
  },
  async append(scope, record) {
    const key = scopeStorageKey(scope);
    const current = readLocal(key).entries;
    const afterIndex = record.afterId ? current.findIndex(entry => entry.id === record.afterId) : current.length - 1;
    const kept = afterIndex >= 0 ? current.slice(0, afterIndex + 1) : [];
    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      action: record.action || 'edit',
      label: record.label || '',
      path: record.path || '',
      content: record.content || ''
    };
    writeLocal(key, kept.concat(entry));
    return summaryOf(entry);
  },
  async remove(scope, id) {
    const key = scopeStorageKey(scope);
    writeLocal(
      key,
      readLocal(key).entries.filter(entry => entry.id !== id)
    );
  },
  async clear(scope) {
    localStorage.removeItem(scopeStorageKey(scope));
  }
});

const joinUrl = (host, path) => `${String(host).replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

const siteRequest = async (host, method, path, { query, body } = {}) => {
  let url = joinUrl(host, path);
  if (query) {
    url = `${url}?${new URLSearchParams(query).toString()}`;
  }
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  if (response.status === 404) {
    const error = new Error('HISTORY_UNSUPPORTED');
    error.code = 'HISTORY_UNSUPPORTED';
    throw error;
  }
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  if (!text) {
    return null;
  }
  const payload = JSON.parse(text);
  return payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload;
};

const createRemoteHistoryStore = host => {
  const local = createLocalHistoryStore();
  const call = async (method, path, options, fallback) => {
    if (siteHistoryMissing.has(host)) {
      return fallback();
    }
    try {
      return await siteRequest(host, method, path, options);
    } catch (error) {
      if (error.code === 'HISTORY_UNSUPPORTED') {
        siteHistoryMissing.add(host);
        return fallback();
      }
      throw error;
    }
  };

  return {
    list: scope => call('GET', 'history/list', { query: { id: scope.fileId } }, () => local.list(scope)),
    get: (scope, id) => call('GET', 'history/get', { query: { id: scope.fileId, historyId: id } }, () => local.get(scope, id)),
    append: (scope, record) =>
      call(
        'POST',
        'history/append',
        { body: Object.assign({ id: scope.fileId, maxEntries: HISTORY_MAX_ENTRIES, maxBytes: HISTORY_MAX_BYTES }, record) },
        () => local.append(scope, record)
      ),
    remove: (scope, id) => call('POST', 'history/remove', { body: { id: scope.fileId, historyId: id } }, () => local.remove(scope, id)),
    clear: scope => call('POST', 'history/clear', { body: { id: scope.fileId } }, () => local.clear(scope))
  };
};

/** history 为 false 时关闭；对象视为自定义存储；其余情况按当前文件所在站点选择存储 */
export const resolveHistoryStore = (history, siteHost) => {
  if (history === false) {
    return null;
  }
  if (history && typeof history === 'object') {
    return history;
  }
  if (siteHost && !isLocalStorageHost(siteHost)) {
    return createRemoteHistoryStore(siteHost);
  }
  return createLocalHistoryStore();
};

export const historyScopeOf = (currentFile, draftId) => ({
  siteHost: currentFile?.siteHost || 'draft',
  fileId: currentFile?.id || draftId
});
