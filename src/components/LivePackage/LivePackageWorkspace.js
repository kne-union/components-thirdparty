import { useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, Empty, Input, Select, Space, Splitter, Tooltip, Typography } from 'antd';
import {
  ArrowUpOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  FileAddOutlined,
  LinkOutlined,
  LockOutlined,
  SelectOutlined,
  SettingOutlined,
  UploadOutlined
} from '@ant-design/icons';
import FileSystemView from '@kne/file-system-view';
import '@kne/file-system-view/dist/index.css';
import { debounce, throttle } from 'lodash';
import { useIntl } from '@kne/react-intl';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIsMobile } from '@kne/responsive-utils';
import useRefCallback from '@kne/use-ref-callback';
import CodeEditor from '@components/CodeEditor';
import ReferencePanel from '@components/LiveComponentEditor/ReferencePanel';
import {
  HIGHLIGHT_DURATION_MS,
  findParentLiveSourceElement,
  findSameSourceElements,
  measureHighlightRects,
  rectsRelativeTo,
  resolveElementsFromEditorPosition,
  resolveSourceFromPoint,
  revealEditorPosition,
  scrollElementsIntoView,
  unionRects
} from '@components/LiveComponentEditor/previewLocate';
import LivePackageView from './LivePackageView';
import { pathsToTree } from './fileTree';
import { syncManifestFile } from './parse';
import { declareSourceFile, removeDeclaredPaths, renameDeclaredPath } from './declareSource';
import { addStyleImports, findNewErrors, getLayer, layerLabel, listLayers, listStyleOwners, listUsableStyles, updateScss } from './manifestForm';
import ComponentConfigPane from './ComponentConfigPane';
import useManifestForm from './useManifestForm';
import { normalizePackagePath } from './path';
import { assetUrl, isBinaryAssetPath, isDataUrl, isStaticAssetPath } from './assets';
import style from './workspace.module.scss';

const MANIFEST = 'manifest.json';

// jsx 是子组件入口，js 是工具依赖，内容都必须是单个表达式
const NEW_FILE = {
  jsx: { content: '<></>\n', placeholder: 'Header' },
  js: { content: 'value => value\n', placeholder: 'formatName' },
  css: { content: '', placeholder: 'index' },
  scss: { content: '', placeholder: 'index' },
  json: { content: '{}\n', placeholder: 'data' },
  svg: { content: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"></svg>\n', placeholder: 'icon' }
};

const SOURCE_EXT = ['jsx', 'js', 'css', 'scss'];
const UPLOAD_ACCEPT = '.json,.svg,.txt,.md,.png,.jpg,.jpeg,.gif,.webp,.avif,.bmp,.ico';

const parentDir = path => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');

const readUpload = file =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    if (isBinaryAssetPath(file.name)) {
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
      return;
    }
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsText(file);
  });

const READONLY_OPTIONS = { readOnly: true, domReadOnly: true, minimap: { enabled: false }, renderLineHighlight: 'none' };

const isScss = path => path.endsWith('.scss');

const languageOf = path => {
  if (path.endsWith('.json')) {
    return 'json';
  }
  if (path.endsWith('.scss')) {
    return 'scss';
  }
  if (path.endsWith('.css')) {
    return 'css';
  }
  if (path.endsWith('.svg')) {
    return 'xml';
  }
  if (path.endsWith('.md')) {
    return 'markdown';
  }
  if (path.endsWith('.txt')) {
    return 'plaintext';
  }
  return 'javascript';
};

const LivePackageWorkspace = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:FormInfo@useFormModal']
})(({ remoteModules, pkg, packageInfo, libs, onChange, mod = 'mix', onModChange, enableSourceLocate = true, readOnly = false }) => {
  const { formatMessage } = useIntl();
  const { modal, message } = App.useApp();
  const [FormInfo, useFormModal] = remoteModules;
  const { openInfo, openStyleImports } = useManifestForm({ FormInfo, useFormModal, pkg, packageInfo, onChange });
  const isMobile = useIsMobile();
  const files = pkg?.files || {};
  const pathsKey = Object.keys(files).sort().join('\0');
  // 仅文件增删时重建目录树，编辑内容不影响展开状态
  const tree = useMemo(() => pathsToTree(pathsKey ? pathsKey.split('\0') : []), [pathsKey]);
  const [activePath, setActivePath] = useState(MANIFEST);
  // 新建：{ dir, name, ext, error }；重命名：{ source, value, error }
  const [draft, setDraft] = useState(null);
  const startCreate = (dir, from) => {
    setDraft({ dir, from, name: '', ext: dir === 'src' || dir.startsWith('src/') ? 'jsx' : 'json' });
  };
  const uploadRef = useRef(null);
  const uploadDirRef = useRef('src');
  const startUpload = dir => {
    uploadDirRef.current = dir || '';
    uploadRef.current?.click();
  };
  const hasFile = path => Object.prototype.hasOwnProperty.call(files, path);
  const currentPath = hasFile(activePath) ? activePath : MANIFEST;
  const [configState, setConfigState] = useState(null);
  // 切换文件后回到代码
  const configTab = configState?.path === currentPath ? configState.key : 'content';
  const sourceLocateActive = !!enableSourceLocate && mod === 'mix';

  const codeEditorRef = useRef(null);
  const previewPanelRef = useRef(null);
  const previewRootRef = useRef(null);
  const hoverElementsRef = useRef([]);
  const cursorElementsRef = useRef([]);
  const locateFromPreviewRef = useRef(false);
  const flashTimerRef = useRef(null);
  const cursorDisposableRef = useRef(null);
  const pendingLocateRef = useRef(null);
  const keepLocateRef = useRef(false);
  const currentPathRef = useRef(currentPath);
  currentPathRef.current = currentPath;
  const [hoverRects, setHoverRects] = useState([]);
  const [cursorRects, setCursorRects] = useState([]);
  const [flashRects, setFlashRects] = useState([]);
  const [selectedSource, setSelectedSource] = useState(null);

  const toPanelRects = useRefCallback(clientRects => rectsRelativeTo(clientRects, previewPanelRef.current));

  const clearLocateOverlays = useRefCallback(() => {
    hoverElementsRef.current = [];
    cursorElementsRef.current = [];
    setHoverRects([]);
    setCursorRects([]);
    setFlashRects([]);
    if (flashTimerRef.current) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
  });

  const remountLocateOverlays = useRefCallback(() => {
    if (hoverElementsRef.current.length) {
      setHoverRects(toPanelRects(measureHighlightRects(hoverElementsRef.current)));
    }
    if (cursorElementsRef.current.length) {
      setCursorRects(toPanelRects(measureHighlightRects(cursorElementsRef.current)));
    }
  });

  const flashLocate = useRefCallback((elements, line, column, file) => {
    locateFromPreviewRef.current = true;
    window.setTimeout(() => {
      locateFromPreviewRef.current = false;
    }, 200);
    cursorElementsRef.current = elements || [];
    const panelRects = toPanelRects(measureHighlightRects(cursorElementsRef.current));
    setCursorRects(panelRects);
    setFlashRects(panelRects);
    if (flashTimerRef.current) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashRects([]);
      flashTimerRef.current = null;
    }, HIGHLIGHT_DURATION_MS);
    if (line) {
      setSelectedSource({ file, line, column: column || 1 });
    }
  });

  const syncCursorHighlight = useRefCallback((line, column) => {
    if (!sourceLocateActive || locateFromPreviewRef.current) {
      return;
    }
    const els = resolveElementsFromEditorPosition(previewRootRef.current, line, column, currentPathRef.current);
    cursorElementsRef.current = els;
    if (els.length) {
      scrollElementsIntoView(els, { block: 'nearest', behavior: 'smooth' });
      window.requestAnimationFrame(remountLocateOverlays);
      window.setTimeout(remountLocateOverlays, 320);
    }
    setCursorRects(toPanelRects(measureHighlightRects(els)));
    if (line) {
      setSelectedSource({ file: currentPathRef.current, line, column: column || 1 });
    }
  });

  // 参数或组件域标签下编辑器不可见，先切回代码，等布局完成再定位
  const revealSource = useRefCallback((line, column) => {
    if (configTab === 'content') {
      revealEditorPosition(codeEditorRef.current, line, column);
      return;
    }
    setConfigState(null);
    window.setTimeout(() => revealEditorPosition(codeEditorRef.current, line, column), 100);
  });

  const applyLocate = useRefCallback(({ file, line, column, elements }) => {
    const targetFile = file && hasFile(file) ? file : currentPathRef.current;
    const sameElements = elements?.length ? elements : findSameSourceElements(previewRootRef.current, line, column, targetFile);
    if (targetFile !== currentPathRef.current) {
      pendingLocateRef.current = { file: targetFile, line, column, elements: sameElements };
      keepLocateRef.current = true;
      setActivePath(targetFile);
      flashLocate(sameElements, line, column, targetFile);
      return;
    }
    revealSource(line, column);
    flashLocate(sameElements, line, column, targetFile);
  });

  const handlePreviewMouseMove = useMemo(
    () =>
      throttle(event => {
        if (!sourceLocateActive) {
          return;
        }
        const resolved = resolveSourceFromPoint(event.clientX, event.clientY, previewRootRef.current);
        if (!resolved) {
          hoverElementsRef.current = [];
          setHoverRects([]);
          return;
        }
        let els = findSameSourceElements(previewRootRef.current, resolved.line, resolved.column, resolved.file);
        if (!els.length) {
          els = [resolved.element];
        }
        hoverElementsRef.current = els;
        setHoverRects(toPanelRects(measureHighlightRects(els)));
      }, 50),
    [sourceLocateActive, toPanelRects]
  );

  const handlePreviewMouseLeave = useRefCallback(() => {
    handlePreviewMouseMove.cancel?.();
    hoverElementsRef.current = [];
    setHoverRects([]);
  });

  const handlePreviewDoubleClick = useRefCallback(event => {
    if (!sourceLocateActive) {
      return;
    }
    const resolved = resolveSourceFromPoint(event.clientX, event.clientY, previewRootRef.current);
    if (!resolved) {
      const hasMarkers = !!previewRootRef.current?.querySelector('[data-live-line]');
      message.info(formatMessage({ id: hasMarkers ? 'MsgLocateNoSource' : 'MsgLocatePreviewNotReady' }));
      return;
    }
    let elements = findSameSourceElements(previewRootRef.current, resolved.line, resolved.column, resolved.file);
    if (!elements.length) {
      elements = [resolved.element];
    }
    applyLocate({ file: resolved.file, line: resolved.line, column: resolved.column, elements });
  });

  const handleSelectParent = useRefCallback(event => {
    event?.stopPropagation?.();
    event?.preventDefault?.();
    const parent = findParentLiveSourceElement(cursorElementsRef.current?.[0], previewRootRef.current);
    if (!parent) {
      message.info(formatMessage({ id: 'MsgNoParentSelection' }));
      return;
    }
    let elements = findSameSourceElements(previewRootRef.current, parent.line, parent.column, parent.file);
    if (!elements.length) {
      elements = [parent.element];
    }
    applyLocate({ file: parent.file, line: parent.line, column: parent.column, elements });
  });

  const handleSelectInEditor = useRefCallback(event => {
    event?.stopPropagation?.();
    event?.preventDefault?.();
    if (!selectedSource?.line) {
      return;
    }
    if (selectedSource.file && selectedSource.file !== currentPathRef.current && hasFile(selectedSource.file)) {
      pendingLocateRef.current = selectedSource;
      keepLocateRef.current = true;
      setActivePath(selectedSource.file);
      return;
    }
    revealSource(selectedSource.line, selectedSource.column);
  });

  const handleCodeEditorMount = useRefCallback(({ editor }) => {
    cursorDisposableRef.current?.dispose?.();
    const pending = pendingLocateRef.current;
    if (pending && pending.file === currentPathRef.current) {
      pendingLocateRef.current = null;
      revealEditorPosition(editor, pending.line, pending.column);
    }
    if (!editor?.onDidChangeCursorPosition) {
      return;
    }
    const onCursor = debounce(e => {
      syncCursorHighlight(e.position.lineNumber, e.position.column);
    }, 150);
    const disposable = editor.onDidChangeCursorPosition(onCursor);
    cursorDisposableRef.current = {
      dispose: () => {
        onCursor.cancel?.();
        disposable?.dispose?.();
      }
    };
    if (sourceLocateActive) {
      const pos = editor.getPosition?.();
      if (pos) {
        syncCursorHighlight(pos.lineNumber, pos.column);
      }
    }
  });

  const handlePreviewRendered = useRefCallback(() => {
    if (!sourceLocateActive) {
      return;
    }
    const editor = codeEditorRef.current?.getEditor?.();
    const pos = editor?.getPosition?.();
    if (pos) {
      syncCursorHighlight(pos.lineNumber, pos.column);
    } else {
      remountLocateOverlays();
    }
  });

  useEffect(() => {
    if (!sourceLocateActive) {
      clearLocateOverlays();
      return undefined;
    }
    const onScrollOrResize = () => remountLocateOverlays();
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [sourceLocateActive, clearLocateOverlays, remountLocateOverlays]);

  useEffect(() => {
    if (keepLocateRef.current) {
      keepLocateRef.current = false;
      return;
    }
    clearLocateOverlays();
    setSelectedSource(null);
  }, [currentPath, clearLocateOverlays]);

  useEffect(() => {
    return () => {
      cursorDisposableRef.current?.dispose?.();
      handlePreviewMouseMove.cancel?.();
      if (flashTimerRef.current) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, [handlePreviewMouseMove]);

  if (!pkg) {
    return <Empty />;
  }

  // 仅预览时看不到源码，从报错打开文件需切回混合模式
  const handleOpenErrorFile = path => {
    setActivePath(path);
    setConfigState(null);
    if (mod === 'preview') {
      onModChange?.('mix');
    }
  };

  const handleInsertReference = text => {
    const editor = !readOnly && codeEditorRef.current?.getEditor?.();
    if (!editor) {
      return;
    }
    editor.executeEdits('insert-reference', [{ range: editor.getSelection(), text, forceMoveMarkers: true }]);
    editor.focus();
  };

  const updateFiles = nextFiles => onChange({ manifest: pkg.manifest, files: nextFiles });

  const handleFileChange = (value = '') => {
    // 描述文件只读，忽略编辑器同步内容时触发的变更
    if (readOnly || currentPath === MANIFEST || isDataUrl(files[currentPath])) {
      return;
    }
    if (isScss(currentPath)) {
      onChange(updateScss(pkg, currentPath, value));
      return;
    }
    updateFiles(Object.assign({}, files, { [currentPath]: value }));
  };

  const pathTaken = (path, source) =>
    Object.keys(files).some(item => item === path || item.startsWith(`${path}/`) || (item !== source && path.startsWith(`${item}/`)));

  const handleDraftSubmit = () => {
    if (!draft.source) {
      const name = draft.name.trim();
      const path = normalizePackagePath(draft.dir ? `${draft.dir}/${name}.${draft.ext}` : `${name}.${draft.ext}`);
      if (!name || name.includes('/') || name.includes('.') || !path) {
        setDraft(Object.assign({}, draft, { error: formatMessage({ id: 'LiveFileNameInvalid' }) }));
        return;
      }
      if (pathTaken(path)) {
        setDraft(Object.assign({}, draft, { error: formatMessage({ id: 'LiveFilePathExists' }) }));
        return;
      }
      if (SOURCE_EXT.includes(draft.ext) && draft.dir !== 'src' && !String(draft.dir).startsWith('src/')) {
        setDraft(Object.assign({}, draft, { error: formatMessage({ id: 'LiveFileSrcOnly' }) }));
        return;
      }
      if (!SOURCE_EXT.includes(draft.ext)) {
        const next = syncManifestFile({
          manifest: pkg.manifest,
          files: Object.assign({}, files, { [path]: NEW_FILE[draft.ext].content })
        });
        onChange(next);
        setActivePath(path);
        setDraft(null);
        return;
      }
      const declared = declareSourceFile(pkg.manifest, path, libs, draft.from);
      if (declared.error) {
        setDraft(Object.assign({}, draft, { error: formatMessage({ id: declared.error }, { name: declared.name || name }) }));
        return;
      }
      const next = syncManifestFile({
        manifest: declared.manifest,
        files: Object.assign({}, files, {
          [path]: NEW_FILE[draft.ext].content
        })
      });
      onChange(next);
      setActivePath(path);
      setDraft(null);
      return;
    }

    const { source, value } = draft;
    const path = normalizePackagePath(value.trim());
    if (path === source) {
      setDraft(null);
      return;
    }
    if (!path || path.split('/').includes('')) {
      setDraft({ source, value, error: formatMessage({ id: 'LiveFilePathInvalid' }) });
      return;
    }
    // 文件与文件夹同名也无法共存
    if (pathTaken(path, source)) {
      setDraft({ source, value, error: formatMessage({ id: 'LiveFilePathExists' }) });
      return;
    }
    const nextFiles = Object.assign({}, files, { [path]: files[source] });
    delete nextFiles[source];
    const next = syncManifestFile({ manifest: renameDeclaredPath(pkg.manifest, source, path), files: nextFiles });
    const errors = findNewErrors(pkg, next);
    if (errors.length) {
      setDraft({ source, value, error: errors.join('；') });
      return;
    }
    onChange(next);
    if (source === currentPath) {
      setActivePath(path);
    }
    setDraft(null);
  };

  const handleRemove = path => {
    modal.confirm({
      title: formatMessage({ id: 'ConfirmRemoveTitle' }),
      content: formatMessage({ id: 'ConfirmRemoveContent' }, { name: path }),
      okButtonProps: { danger: true },
      onOk: () => {
        const nextFiles = Object.assign({}, files);
        const removed = Object.keys(nextFiles).filter(item => item === path || item.startsWith(`${path}/`));
        removed.forEach(item => delete nextFiles[item]);
        onChange(syncManifestFile({ manifest: removeDeclaredPaths(pkg.manifest, removed), files: nextFiles }));
      }
    });
  };

  const handleUploadFiles = async event => {
    const list = Array.from(event.target.files || []);
    event.target.value = '';
    if (!list.length) {
      return;
    }
    const dir = uploadDirRef.current;
    const nextFiles = Object.assign({}, files);
    let last = '';
    for (const file of list) {
      const name = file.name;
      const path = normalizePackagePath(dir ? `${dir}/${name}` : name);
      if (!isStaticAssetPath(name)) {
        message.error(formatMessage({ id: 'LiveFileUploadType' }));
        continue;
      }
      if (!path || pathTaken(path) || Object.prototype.hasOwnProperty.call(nextFiles, path)) {
        message.error(formatMessage({ id: 'LiveFilePathExists' }));
        continue;
      }
      try {
        nextFiles[path] = await readUpload(file);
        last = path;
      } catch {
        message.error(formatMessage({ id: 'LiveFileUploadFail' }));
      }
    }
    if (last) {
      onChange(syncManifestFile({ manifest: pkg.manifest, files: nextFiles }));
      setActivePath(last);
      setDraft(null);
    }
  };

  const menuItems = readOnly
    ? []
    : [
        {
          label: formatMessage({ id: 'MenuNewFile' }),
          icon: <FileAddOutlined />,
          onClick: (data, key) => (data.type === 'directory' ? startCreate(key) : startCreate(parentDir(key), key))
        },
        {
          label: formatMessage({ id: 'MenuUploadAsset' }),
          icon: <UploadOutlined />,
          disabled: (data, key) => data.type !== 'directory' && key === MANIFEST,
          onClick: (data, key) => startUpload(data.type === 'directory' ? key : parentDir(key))
        },
        {
          label: formatMessage({ id: 'LiveStyleOwnersMenu' }),
          icon: <LinkOutlined />,
          // 只有 scss 能引用其他文件
          disabled: (data, key) => data.type === 'directory' || !isScss(key),
          onClick: (data, key) => openStyleImports(key)
        },
        {
          label: formatMessage({ id: 'MenuRename' }),
          icon: <EditOutlined />,
          disabled: (data, key) => key === MANIFEST || data.type === 'directory',
          onClick: (data, key) => setDraft({ source: key, value: key })
        },
        {
          label: formatMessage({ id: 'MenuRemove' }),
          icon: <DeleteOutlined />,
          danger: true,
          // 根入口必须存在，连同所在目录都不能删除
          disabled: (data, key) => key === MANIFEST || key === pkg.manifest.entry || pkg.manifest.entry.startsWith(`${key}/`),
          onClick: (data, key) => handleRemove(key)
        }
      ];

  const orientation = isMobile ? 'vertical' : 'horizontal';
  const submitLabel = formatMessage({ id: draft?.source ? 'MenuRename' : 'LiveFileCreate' });
  const cancelLabel = formatMessage({ id: 'LiveFileCancel' });
  const infoLabel = formatMessage({ id: 'LiveManifestInfo' });
  const newFileLabel = formatMessage({ id: 'MenuNewFile' });
  const selectionUnionRect = unionRects(cursorRects);
  const canSelectParent = !!(selectionUnionRect && findParentLiveSourceElement(cursorElementsRef.current?.[0], previewRootRef.current));
  const renderLocateOverlays = (rects, className) =>
    rects.map((rect, index) => (
      <div
        key={`${className}-${index}`}
        className={className}
        style={{
          top: rect.top,
          left: rect.left,
          width: Math.max(rect.width, 2),
          height: Math.max(rect.height, 2)
        }}
      />
    ));

  // 当前文件是某个组件的入口时，在代码上方显示该组件的参数和组件域
  const layer = listLayers(pkg.manifest).find(item => getLayer(pkg.manifest, item).entry === currentPath);

  const binaryFile = isDataUrl(files[currentPath]) || isBinaryAssetPath(currentPath);
  const fileLocked = readOnly || currentPath === MANIFEST;
  const codeEditor = binaryFile ? (
    <div className={style['asset']}>
      {String(files[currentPath] || '').startsWith('data:image/') ? <img src={assetUrl(files, currentPath)} alt="" /> : null}
      <Typography.Text type="secondary">{currentPath}</Typography.Text>
    </div>
  ) : (
    <CodeEditor
      key={currentPath}
      ref={codeEditorRef}
      height="100%"
      language={languageOf(currentPath)}
      value={files[currentPath] || ''}
      onMount={handleCodeEditorMount}
      onChange={handleFileChange}
      options={fileLocked ? READONLY_OPTIONS : undefined}
    />
  );
  // 只读文件与描述文件同一套标识：灰底、文字减淡、右上角「只读」
  const fileView = fileLocked ? (
    <div className={style['readonly']}>
      {codeEditor}
      <span className={style['readonly-badge']}>
        <LockOutlined />
        {formatMessage({ id: 'LiveFileReadonly' })}
      </span>
    </div>
  ) : (
    codeEditor
  );

  const styleReferenceGroups = isScss(currentPath)
    ? [
        {
          key: 'owners',
          title: formatMessage({ id: 'RefStyleOwners' }),
          tokens: listStyleOwners(pkg.manifest, currentPath).map(item => ({
            label: layerLabel(pkg.manifest, item),
            tip: formatMessage({ id: 'RefClickOpen' }),
            onClick: () => setActivePath(getLayer(pkg.manifest, item).entry)
          }))
        },
        {
          key: 'styles',
          title: formatMessage({ id: 'RefAvailableStyles' }),
          tokens: listUsableStyles(files, currentPath).map(path => ({ label: path, tip: formatMessage({ id: 'RefClickUse' }), text: path }))
        }
      ]
    : null;

  const codePane = (
    <div className={style['code']}>
      {layer ? (
        <ComponentConfigPane
          key={currentPath}
          pkg={pkg}
          layer={layer}
          activeKey={configTab}
          onActiveKeyChange={key => setConfigState({ path: currentPath, key })}
          onChange={onChange}
          readOnly={readOnly}
          onInsertReference={handleInsertReference}
        >
          {fileView}
        </ComponentConfigPane>
      ) : styleReferenceGroups ? (
        <div className={style['config']}>
          <div className={style['config-content']}>
            <ReferencePanel
              groups={styleReferenceGroups}
              copyOnly={readOnly}
              onInsert={path => onChange(addStyleImports(pkg, currentPath, [path]))}
            />
            <div className={style['config-editor']}>{fileView}</div>
          </div>
        </div>
      ) : (
        fileView
      )}
    </div>
  );

  const previewPane = (
    <div
      ref={previewPanelRef}
      className={style['preview-panel']}
      onMouseMove={sourceLocateActive ? handlePreviewMouseMove : undefined}
      onMouseLeave={sourceLocateActive ? handlePreviewMouseLeave : undefined}
    >
      <div className={style['preview']}>
        <div ref={previewRootRef} className={style['preview-inner']} onDoubleClick={sourceLocateActive ? handlePreviewDoubleClick : undefined}>
          <LivePackageView
            pkg={pkg}
            libs={libs}
            enableSourceLocate={sourceLocateActive}
            onOpenFile={handleOpenErrorFile}
            onRendered={handlePreviewRendered}
          />
        </div>
      </div>
      {sourceLocateActive ? (
        <div className={style['preview-locate-layer']} aria-hidden={!selectionUnionRect}>
          {renderLocateOverlays(hoverRects, style['preview-locate-hover'])}
          {renderLocateOverlays(cursorRects, style['preview-locate-cursor'])}
          {renderLocateOverlays(flashRects, style['preview-locate-flash'])}
          {selectionUnionRect ? (
            <div
              className={style['preview-locate-selection']}
              style={{
                top: selectionUnionRect.top,
                left: selectionUnionRect.left,
                width: Math.max(selectionUnionRect.width, 2),
                height: Math.max(selectionUnionRect.height, 2)
              }}
            >
              <div className={style['preview-locate-actions']}>
                <Space.Compact size="small">
                  <Tooltip title={formatMessage({ id: 'SelectParent' })}>
                    <span>
                      <Button
                        type="primary"
                        size="small"
                        icon={<ArrowUpOutlined />}
                        disabled={!canSelectParent}
                        aria-label={formatMessage({ id: 'SelectParent' })}
                        onClick={handleSelectParent}
                      />
                    </span>
                  </Tooltip>
                  <Tooltip title={formatMessage({ id: 'SelectInEditor' })}>
                    <Button
                      type="primary"
                      size="small"
                      icon={<SelectOutlined />}
                      aria-label={formatMessage({ id: 'SelectInEditor' })}
                      onClick={handleSelectInEditor}
                    />
                  </Tooltip>
                </Space.Compact>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  if (mod === 'preview') {
    return <div className={style['workspace']}>{previewPane}</div>;
  }

  return (
    <Splitter className={style['workspace']} orientation={orientation}>
      <Splitter.Panel defaultSize={isMobile ? 200 : 220} min={isMobile ? 120 : 160} max="50%">
        <div className={style['files']}>
          <div className={style['files-header']}>
            <Typography.Text strong ellipsis className={style['files-title']}>
              {pkg.manifest?.displayName || pkg.manifest?.name}
            </Typography.Text>
            <span className={style['files-version']}>{pkg.manifest?.version}</span>
            {readOnly ? null : (
              <>
                <Tooltip title={infoLabel}>
                  <Button type="text" size="small" icon={<SettingOutlined />} aria-label={infoLabel} onClick={openInfo} />
                </Tooltip>
                <Tooltip title={newFileLabel}>
                  <Button type="text" size="small" icon={<FileAddOutlined />} aria-label={newFileLabel} onClick={() => startCreate('src')} />
                </Tooltip>
              </>
            )}
            <input ref={uploadRef} type="file" accept={UPLOAD_ACCEPT} multiple hidden onChange={handleUploadFiles} />
          </div>
          {draft && !readOnly ? (
            <div className={style['draft']}>
              <div className={style['draft-header']}>
                <Typography.Text type="secondary" ellipsis className={style['draft-title']}>
                  {draft.source
                    ? formatMessage({ id: 'MenuRename' })
                    : draft.dir
                      ? formatMessage({ id: 'LiveFileCreateIn' }, { dir: draft.dir })
                      : formatMessage({ id: 'LiveFileCreateInRoot' })}
                </Typography.Text>
                <Tooltip title={cancelLabel}>
                  <Button
                    type="text"
                    size="small"
                    className={style['draft-cancel']}
                    icon={<CloseOutlined />}
                    aria-label={cancelLabel}
                    onClick={() => setDraft(null)}
                  />
                </Tooltip>
                <Tooltip title={submitLabel}>
                  <Button color="primary" variant="text" size="small" icon={<CheckOutlined />} aria-label={submitLabel} onClick={handleDraftSubmit} />
                </Tooltip>
              </div>
              {draft.source ? (
                <Input
                  autoFocus
                  variant="filled"
                  value={draft.value}
                  status={draft.error ? 'error' : undefined}
                  aria-label={formatMessage({ id: 'LiveFilePath' })}
                  onChange={event => setDraft({ source: draft.source, value: event.target.value })}
                  onPressEnter={handleDraftSubmit}
                  onKeyDown={event => event.key === 'Escape' && setDraft(null)}
                />
              ) : (
                <Space.Compact block>
                  <Input
                    autoFocus
                    variant="filled"
                    value={draft.name}
                    status={draft.error ? 'error' : undefined}
                    placeholder={NEW_FILE[draft.ext].placeholder}
                    aria-label={formatMessage({ id: 'LiveFileName' })}
                    onChange={event => setDraft(Object.assign({}, draft, { name: event.target.value, error: null }))}
                    onPressEnter={handleDraftSubmit}
                    onKeyDown={event => event.key === 'Escape' && setDraft(null)}
                  />
                  <Select
                    variant="filled"
                    className={style['draft-ext']}
                    value={draft.ext}
                    aria-label={formatMessage({ id: 'LiveFileExt' })}
                    options={Object.keys(NEW_FILE).map(ext => ({ value: ext, label: `.${ext}` }))}
                    onChange={ext => setDraft(Object.assign({}, draft, { ext, error: null }))}
                  />
                </Space.Compact>
              )}
              {draft.source ? null : (
                <Button
                  block
                  type="dashed"
                  size="small"
                  className={style['draft-upload']}
                  icon={<UploadOutlined />}
                  onClick={() => startUpload(draft.dir)}
                >
                  {formatMessage({ id: 'LiveFileUploadDraft' })}
                </Button>
              )}
              {draft.error ? (
                <div className={style['draft-error']} role="alert">
                  {draft.error}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className={style['files-tree']}>
            <FileSystemView
              data={tree}
              menuItems={menuItems}
              defaultExpandAll
              selectedPath={currentPath}
              onFileClick={(data, key) => setActivePath(key)}
            />
          </div>
        </div>
      </Splitter.Panel>
      <Splitter.Panel className={mod === 'mix' ? undefined : style['pane-end']}>
        {mod === 'mix' ? (
          <Splitter orientation={orientation}>
            <Splitter.Panel className={style['pane-code']}>{codePane}</Splitter.Panel>
            <Splitter.Panel className={style['pane-end']}>{previewPane}</Splitter.Panel>
          </Splitter>
        ) : (
          codePane
        )}
      </Splitter.Panel>
    </Splitter>
  );
});

export default LivePackageWorkspace;
