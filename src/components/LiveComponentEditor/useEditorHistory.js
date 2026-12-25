import { useEffect, useRef, useState } from 'react';
import { debounce } from 'lodash';
import useRefCallback from '@kne/use-ref-callback';
import { historyScopeOf, resolveHistoryStore } from './historyStore';
import { describeChange } from './historyLabel';

export const useEditorHistory = ({ history, currentFile, outputContent, applyContent, formatMessage, onPersistFail }) => {
  const enabled = history !== false;
  const draftIdRef = useRef(`draft-${Date.now().toString(36)}`);
  const scope = historyScopeOf(currentFile, draftIdRef.current);
  const store = enabled ? resolveHistoryStore(history, currentFile?.siteHost) : null;
  const [entries, setEntries] = useState([]);
  const [currentId, setCurrentId] = useState(null);
  const [open, setOpen] = useState(false);
  const entriesRef = useRef([]);
  const currentIdRef = useRef(null);
  const scopeRef = useRef(scope);
  const storeRef = useRef(store);
  const applyingRef = useRef(false);
  const readyRef = useRef(false);
  const contentRef = useRef(outputContent);
  // 另存为：内容不变、文件变化，草稿历史随之转到新文件
  const savedAsRef = useRef(false);

  entriesRef.current = entries;
  currentIdRef.current = currentId;
  scopeRef.current = scope;
  storeRef.current = store;
  contentRef.current = outputContent;

  const replaceEntries = next => {
    entriesRef.current = next;
    setEntries(next);
  };

  const persistFail = useRefCallback(error => {
    console.error(error);
    onPersistFail?.();
  });

  const appendSnapshot = useRefCallback(async (content, baseline) => {
    if (!storeRef.current || !content) {
      return;
    }
    const current = entriesRef.current.find(entry => entry.id === currentIdRef.current);
    if (current?.content === content) {
      return;
    }
    try {
      const change = baseline ? { action: 'baseline', labelId: 'HistoryBaseline', paths: [] } : await describeChange(current?.content, content);
      const [path = ''] = change.paths;
      const saved = await storeRef.current.append(scopeRef.current, {
        afterId: currentIdRef.current,
        action: change.action,
        label: formatMessage({ id: change.labelId }, { name: path.split('/').pop(), count: change.paths.length }),
        path: change.paths.join(', '),
        content
      });
      const index = entriesRef.current.findIndex(entry => entry.id === currentIdRef.current);
      const kept = index >= 0 ? entriesRef.current.slice(0, index + 1) : [];
      const next = kept.concat(Object.assign({}, saved, { content }));
      replaceEntries(next);
      currentIdRef.current = saved.id;
      setCurrentId(saved.id);
    } catch (error) {
      persistFail(error);
    }
  });

  const recordingRef = useRef(Promise.resolve());
  const recordDebouncedRef = useRef(null);
  if (!recordDebouncedRef.current) {
    recordDebouncedRef.current = debounce(() => {
      recordingRef.current = appendSnapshot(contentRef.current);
    }, 800);
  }

  const flush = useRefCallback(async () => {
    recordDebouncedRef.current?.flush();
    await recordingRef.current;
  });

  const loadScope = useRefCallback(async () => {
    readyRef.current = false;
    recordDebouncedRef.current?.cancel();
    if (!storeRef.current) {
      replaceEntries([]);
      setCurrentId(null);
      return;
    }
    try {
      const listed = await storeRef.current.list(scopeRef.current);
      const summaries = listed?.entries || [];
      const loaded = [];
      for (const item of summaries) {
        const full = item.content != null ? item : await storeRef.current.get(scopeRef.current, item.id);
        if (full) {
          loaded.push(full);
        }
      }
      replaceEntries(loaded);
      const matched = [...loaded].reverse().find(entry => entry.content === contentRef.current);
      const nextId = matched?.id || loaded[loaded.length - 1]?.id || null;
      currentIdRef.current = nextId;
      setCurrentId(nextId);
      readyRef.current = true;
      if (contentRef.current && (!matched || matched.content !== contentRef.current)) {
        await appendSnapshot(contentRef.current, true);
      }
    } catch (error) {
      persistFail(error);
      readyRef.current = true;
    }
  });

  const loadedKeyRef = useRef('');
  const seenKeyRef = useRef('');
  const seenContentRef = useRef('');
  const waitingKeyRef = useRef('');
  const prevScopeRef = useRef(scope);

  useEffect(() => {
    if (!enabled) {
      replaceEntries([]);
      setCurrentId(null);
      loadedKeyRef.current = '';
      seenKeyRef.current = '';
      waitingKeyRef.current = '';
      return undefined;
    }
    // 打开文件后要等新内容编码完成，再按这份内容对齐历史
    if (!outputContent) {
      const key = `${scope.siteHost}:${scope.fileId}`;
      if (seenKeyRef.current !== key) {
        seenKeyRef.current = key;
        waitingKeyRef.current = key;
      }
      return undefined;
    }
    const key = `${scope.siteHost}:${scope.fileId}`;
    const prevKey = seenKeyRef.current;
    const prevContent = seenContentRef.current;
    seenKeyRef.current = key;
    seenContentRef.current = outputContent;
    if (loadedKeyRef.current === key) {
      return undefined;
    }
    // 首次进入直接加载。之后切换文件时，.live 内容要等异步编码完成
    const savedAs = savedAsRef.current;
    savedAsRef.current = false;
    if (!savedAs && prevKey && prevKey !== key && outputContent === prevContent) {
      waitingKeyRef.current = key;
      return undefined;
    }
    if (waitingKeyRef.current && waitingKeyRef.current !== key) {
      return undefined;
    }
    if (!savedAs && waitingKeyRef.current === key && outputContent === prevContent) {
      return undefined;
    }
    waitingKeyRef.current = '';
    const prev = prevScopeRef.current;
    prevScopeRef.current = scope;
    loadedKeyRef.current = key;
    const migrateDraft = savedAs && prev?.siteHost === 'draft' && scope.siteHost !== 'draft';
    (async () => {
      if (migrateDraft) {
        const draftStore = resolveHistoryStore(history, null);
        const draftScope = prev;
        const listed = await draftStore.list(draftScope);
        const existing = await resolveHistoryStore(history, scope.siteHost).list(scope);
        if (!(existing?.entries || []).length) {
          for (const item of listed?.entries || []) {
            const full = item.content != null ? item : await draftStore.get(draftScope, item.id);
            if (full?.content) {
              await resolveHistoryStore(history, scope.siteHost).append(scope, {
                action: full.action,
                label: full.label,
                path: full.path,
                content: full.content
              });
            }
          }
        }
        await draftStore.clear(draftScope);
      }
      await loadScope();
    })().catch(persistFail);
    return () => recordDebouncedRef.current?.cancel();
  }, [enabled, scope.siteHost, scope.fileId, outputContent, history, loadScope, persistFail]);

  useEffect(() => {
    if (!enabled || !readyRef.current || !outputContent) {
      return;
    }
    if (loadedKeyRef.current !== `${scope.siteHost}:${scope.fileId}`) {
      return;
    }
    const current = entriesRef.current.find(entry => entry.id === currentIdRef.current);
    // 恢复后重新编码的内容可能与快照不完全相同，以编码结果为准，不算新的修改
    if (applyingRef.current) {
      applyingRef.current = false;
      if (current) {
        current.content = outputContent;
      }
      return;
    }
    if (current?.content === outputContent) {
      return;
    }
    recordDebouncedRef.current();
  }, [enabled, outputContent, scope.siteHost, scope.fileId]);

  const restore = useRefCallback(async id => {
    await flush();
    const entry = entriesRef.current.find(item => item.id === id) || (storeRef.current ? await storeRef.current.get(scopeRef.current, id) : null);
    if (!entry?.content) {
      return;
    }
    applyingRef.current = entry.content !== contentRef.current;
    currentIdRef.current = entry.id;
    setCurrentId(entry.id);
    await applyContent(entry.content);
  });

  const undo = useRefCallback(async () => {
    await flush();
    const index = entriesRef.current.findIndex(entry => entry.id === currentIdRef.current);
    if (index > 0) {
      await restore(entriesRef.current[index - 1].id);
    }
  });

  const redo = useRefCallback(async () => {
    await flush();
    const index = entriesRef.current.findIndex(entry => entry.id === currentIdRef.current);
    if (index >= 0 && index < entriesRef.current.length - 1) {
      await restore(entriesRef.current[index + 1].id);
    }
  });

  const clear = useRefCallback(async () => {
    recordDebouncedRef.current?.cancel();
    try {
      await storeRef.current?.clear(scopeRef.current);
    } catch (error) {
      persistFail(error);
    }
    replaceEntries([]);
    currentIdRef.current = null;
    setCurrentId(null);
    if (contentRef.current) {
      await appendSnapshot(contentRef.current, true);
    }
  });

  const remove = useRefCallback(async id => {
    try {
      await storeRef.current?.remove(scopeRef.current, id);
    } catch (error) {
      persistFail(error);
    }
    const next = entriesRef.current.filter(entry => entry.id !== id);
    replaceEntries(next);
    if (currentIdRef.current === id) {
      const fallback = next[next.length - 1] || null;
      currentIdRef.current = fallback?.id || null;
      setCurrentId(fallback?.id || null);
    }
  });

  const currentIndex = entries.findIndex(entry => entry.id === currentId);

  return {
    enabled,
    open,
    setOpen,
    entries,
    currentId,
    canUndo: currentIndex > 0,
    canRedo: currentIndex >= 0 && currentIndex < entries.length - 1,
    undo,
    redo,
    restore,
    clear,
    remove,
    flush,
    markSavedAs: () => {
      savedAsRef.current = true;
    }
  };
};
