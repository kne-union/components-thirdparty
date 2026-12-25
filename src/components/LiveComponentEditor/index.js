import { createWithRemoteLoader } from '@kne/remote-loader';
import { encode } from 'plantuml-encoder';
import { decodeLiveComponentConfig } from '@components/LiveComponentView/decodeConfig';
import { App, Tabs, Flex, Segmented, Splitter, Button, Dropdown, Space, Empty, Tooltip, Popover } from 'antd';
import { useIsMobile, usePopupContainer } from '@kne/responsive-utils';
import {
  CodeOutlined,
  SplitCellsOutlined,
  EyeOutlined,
  CopyOutlined,
  LinkOutlined,
  ImportOutlined,
  SaveOutlined,
  FormOutlined,
  MenuUnfoldOutlined,
  ArrowUpOutlined,
  SelectOutlined,
  EllipsisOutlined,
  DownloadOutlined,
  DownOutlined,
  FolderOpenOutlined,
  FileAddOutlined,
  UndoOutlined,
  RedoOutlined,
  HistoryOutlined,
  LockOutlined
} from '@ant-design/icons';
import CodeEditor from '@components/CodeEditor';
import LiveComponentView from '@components/LiveComponentView';
import useRefCallback from '@kne/use-ref-callback';
import lodash from 'lodash';
import { transform, debounce, throttle, isEqual } from 'lodash';
import dayjs from 'dayjs';
import { useState, useRef, useEffect, useLayoutEffect, useMemo, useImperativeHandle, forwardRef } from 'react';
import classnames from 'classnames';
import { createRoot } from 'react-dom/client';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';
import SiteFilePanel, { SaveAsModal } from './SiteFilePanel';
import ContentShareModal from './ContentShareModal';
import AiAssistPanel from './AiAssistPanel';
import AiIcon from './AiIcon';
import ReferencePanel from './ReferencePanel';
import { createSiteApi, DEFAULT_USER_SITES_STORAGE_KEY, isLocalStorageHost, mergeSites, readUserSites, writeEditorSelection } from './siteApi';
import { extractSelectionFromContent, applySelectionToContent, mergeSuggestedProps } from './aiSelection';
import { installAiSiteMock, uninstallAiSiteMock, AI_MOCK_HOST } from './aiSiteMock';
import { getLibs } from '@components/LiveComponentView';
import {
  HIGHLIGHT_DURATION_MS,
  handlePreviewLocate,
  measureHighlightRects,
  rectsRelativeTo,
  resolveElementsFromEditorPosition,
  resolveSourceFromPoint,
  findSameSourceElements,
  findParentLiveSourceElement,
  unionRects,
  revealEditorPosition,
  scrollElementsIntoView
} from './previewLocate';
import { PropsEditor, ScopeEditor, validatePropsRows, validateScopeRows } from './ParamsEditor';
import { createRowId, getEmptyDefaultValue } from './paramRows';
import LivePackageWorkspace from '@components/LivePackage/LivePackageWorkspace';
import { parseLivePackage } from '@components/LivePackage/parse';
import { encodeLiveStorage } from '@components/LivePackage/zip';
import { downloadLivePackage } from '@components/LivePackage/download';
import { packageFromLegacyConfig } from '@components/LivePackage/legacy';
import { createEmptyPackage } from '@components/LivePackage/defaults';
import { injectPackageInfo } from '@components/LivePackage/manifestForm';
import workspaceStyle from '@components/LivePackage/workspace.module.scss';
import HistoryPanel from './HistoryPanel';
import { useEditorHistory } from './useEditorHistory';
import style from './style.module.scss';

// 标签区宽度低于该值时，桌面版单行工具栏放不下
const COMPACT_TOOLBAR_WIDTH = 640;

/** @deprecated 使用 decodeLiveComponentConfig */
export const decodeLiveComponentValue = decodeLiveComponentConfig;

const mergeParams = value => Object.assign({ content: '', props: {}, scope: {} }, decodeLiveComponentConfig(value) || {});

// 默认值统一以字符串存储（运行时按 type JSON.parse），表单内按类型转成控件需要的值
const toFormDefaultValue = (type, value) => {
  if (type === 'number') {
    const num = value === '' || value == null ? NaN : Number(value);
    return Number.isNaN(num) ? undefined : num;
  }
  if (type === 'boolean') {
    return value === true || value === 'true';
  }
  return value;
};

const toStoredDefaultValue = (type, value) => {
  if (type === 'function') {
    return '()=>null';
  }
  if (type === 'number') {
    return value === '' || value == null ? '' : String(value);
  }
  if (type === 'boolean') {
    return value === true || value === 'true' ? 'true' : 'false';
  }
  return value ?? '';
};

const buildPropsRows = props =>
  Object.keys(props).map(name => {
    const item = Object.assign({}, props[name]);
    const type = item.type || 'string';
    return {
      id: createRowId(),
      name,
      type,
      defaultValue: toFormDefaultValue(type, item.defaultValue) ?? getEmptyDefaultValue(type)
    };
  });

const buildScopeRows = scope =>
  Object.keys(scope).map(name => ({
    id: createRowId(),
    name,
    token: scope[name]
  }));

const normalizePropsRows = rows =>
  transform(
    rows,
    (result, row) => {
      if (!row.name) {
        return;
      }
      result[row.name] = {
        defaultValue: toStoredDefaultValue(row.type, row.defaultValue),
        type: row.type
      };
    },
    {}
  );

const normalizeScopeRows = rows =>
  transform(
    rows,
    (result, row) => {
      if (!row.name || !row.token) {
        return;
      }
      result[row.name] = row.token;
    },
    {}
  );

const SafeRender = createWithRemoteLoader({
  modules: ['components-core:Global@useGlobalContext', 'components-core:Global@PureGlobal', 'components-core:Global@usePreset']
})(({ remoteModules, children }) => {
  const [useGlobalContext, PureGlobal, usePreset] = remoteModules;
  const { global } = useGlobalContext();
  const preset = usePreset();
  const containerRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!rootRef.current) {
      const dom = document.createElement('div');
      container.appendChild(dom);
      rootRef.current = createRoot(dom);
    }

    rootRef.current.render(
      <PureGlobal preset={Object.assign({}, preset, { locale: global.locale })} themeToken={global.themeToken}>
        {children}
      </PureGlobal>
    );
  }, [children, global.locale, global.themeToken, PureGlobal]);

  useEffect(() => {
    return () => {
      if (rootRef.current) {
        rootRef.current.unmount();
        rootRef.current = null;
      }
    };
  }, []);

  return <div ref={containerRef} />;
});

const LiveComponentEditorCore = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Common@SimpleBar', 'components-core:Drawer']
})(
  withLocale(
    forwardRef(
      (
        {
          remoteModules,
          defaultValue,
          defaultMod = 'mix',
          height = 500,
          width = 260,
          aiWidth = 360,
          libs = { lodash, dayjs },
          onChange,
          toolbarExtra,
          sites,
          onSitesChange,
          siteActionsOpen = true,
          userSitesStorageKey = DEFAULT_USER_SITES_STORAGE_KEY,
          transformContentUrl = null,
          enableSourceLocate = true,
          packageInfo,
          history = true,
          readOnly = false
        },
        ref
      ) => {
        const { formatMessage } = useIntl();
        const { message } = App.useApp();
        const [FormInfo, SimpleBar, Drawer] = remoteModules;
        const { Form } = FormInfo;
        const codeEditorRef = useRef(null);
        const skipEditorChangeRef = useRef(false);
        const updateContentDebouncedRef = useRef(null);
        if (!updateContentDebouncedRef.current) {
          updateContentDebouncedRef.current = debounce((newContent, setParams) => {
            setParams(prev => ({ ...prev, content: newContent }));
          }, 300);
        }
        const [params, setParams] = useState(() => mergeParams(defaultValue));
        const [packageState, setLivePackage] = useState(null);
        const packageInfoKey = JSON.stringify(packageInfo);
        // 按内容比较，避免宿主每次渲染传入新对象时重复生成
        // 环境注入的工具库：全局预设加 libs 属性
        const envLibsRef = useRef(null);
        envLibsRef.current = Object.assign({}, getLibs(), libs);
        const livePackage = useMemo(
          () => packageState && injectPackageInfo(packageState, packageInfoKey && JSON.parse(packageInfoKey)),
          [packageState, packageInfoKey]
        );
        const [packageStorage, setPackageStorage] = useState('');
        const liveFileInputRef = useRef(null);
        const [propsRows, setPropsRows] = useState(() => buildPropsRows(params.props));
        const [scopeRows, setScopeRows] = useState(() => buildScopeRows(params.scope));
        const propsErrors = useMemo(() => validatePropsRows(propsRows), [propsRows]);
        const scopeErrors = useMemo(() => validateScopeRows(scopeRows), [scopeRows]);

        const submitPropsDebouncedRef = useRef(null);
        const submitScopeDebouncedRef = useRef(null);

        // 存在校验错误时保留上一次合法的配置
        if (!submitPropsDebouncedRef.current) {
          submitPropsDebouncedRef.current = debounce(rows => {
            if (Object.keys(validatePropsRows(rows)).length) {
              return;
            }
            const nextProps = normalizePropsRows(rows);
            setParams(currentParams =>
              isEqual(currentParams.props, nextProps) ? currentParams : Object.assign({}, currentParams, { props: nextProps })
            );
          }, 300);
        }

        if (!submitScopeDebouncedRef.current) {
          submitScopeDebouncedRef.current = debounce(rows => {
            if (Object.keys(validateScopeRows(rows)).length) {
              return;
            }
            const nextScope = normalizeScopeRows(rows);
            setParams(currentParams =>
              isEqual(currentParams.scope, nextScope) ? currentParams : Object.assign({}, currentParams, { scope: nextScope })
            );
          }, 300);
        }

        const handlePropsRowsChange = useRefCallback(rows => {
          setPropsRows(rows);
          submitPropsDebouncedRef.current(rows);
        });

        const handleScopeRowsChange = useRefCallback(rows => {
          setScopeRows(rows);
          submitScopeDebouncedRef.current(rows);
        });

        const resetParamRows = useRefCallback(nextParams => {
          submitPropsDebouncedRef.current?.cancel();
          submitScopeDebouncedRef.current?.cancel();
          setPropsRows(buildPropsRows(nextParams.props || {}));
          setScopeRows(buildScopeRows(nextParams.scope || {}));
        });

        const enableSites = Array.isArray(sites);
        const [currentFile, setCurrentFile] = useState(null);
        const [saveAsOpen, setSaveAsOpen] = useState(false);
        const [contentShareOpen, setContentShareOpen] = useState(false);
        const [treeRefreshToken, setTreeRefreshToken] = useState(0);
        const [sitesCollapsed, setSitesCollapsed] = useState(false);
        const [aiCollapsed, setAiCollapsed] = useState(false);
        const isMobile = useIsMobile();
        // 移动端侧栏改为抽屉，默认关闭，与桌面端折叠状态互不影响
        const [mobileSitesOpen, setMobileSitesOpen] = useState(false);
        const [mobileAiOpen, setMobileAiOpen] = useState(false);
        const getPopupContainer = usePopupContainer();
        // 编辑区本身过窄（如两侧面板同时展开）时也使用紧凑工具栏
        const editorRootRef = useRef(null);
        const [narrowEditor, setNarrowEditor] = useState(false);
        useEffect(() => {
          // 量编辑区容器而非标签页：打开 .live 包后标签页会卸载
          const root = editorRootRef.current;
          const mainEl = root?.querySelector(`.${CSS.escape(style['sites-main'])}`) || root;
          if (!mainEl) {
            return;
          }
          const observer = new ResizeObserver(([entry]) => {
            setNarrowEditor(entry.contentRect.width < COMPACT_TOOLBAR_WIDTH);
          });
          observer.observe(mainEl);
          return () => observer.disconnect();
        }, [isMobile, enableSites]);
        const compactToolbar = isMobile || narrowEditor;
        // 移动端工具栏不换行：toolbarExtra 放不下时收进「更多」按钮
        const toolbarRef = useRef(null);
        const extraSlotRef = useRef(null);
        const extraMoreRef = useRef(null);
        const extraWidthRef = useRef(0);
        const [extraCollapsed, setExtraCollapsed] = useState(false);
        const hasToolbarExtra = !!toolbarExtra;
        useEffect(() => {
          const container = toolbarRef.current;
          const space = container?.firstElementChild;
          if (!compactToolbar || !hasToolbarExtra || !container || !space) {
            setExtraCollapsed(false);
            return;
          }
          // 按钮组铺满整行（模式切换贴右），需累加各项宽度而非用 scrollWidth
          const getContentWidth = () => {
            const items = Array.from(space.children);
            const gap = parseFloat(getComputedStyle(space).columnGap) || 0;
            return items.reduce((sum, item) => sum + item.offsetWidth, 0) + gap * Math.max(items.length - 1, 0);
          };
          const check = () => {
            if (extraSlotRef.current) {
              extraWidthRef.current = extraSlotRef.current.offsetWidth;
              if (getContentWidth() > container.clientWidth) {
                setExtraCollapsed(true);
              }
              return;
            }
            const moreWidth = extraMoreRef.current?.offsetWidth || 0;
            if (getContentWidth() - moreWidth + extraWidthRef.current <= container.clientWidth) {
              setExtraCollapsed(false);
            }
          };
          check();
          const observer = new ResizeObserver(check);
          observer.observe(container);
          Array.from(space.children).forEach(item => observer.observe(item));
          return () => observer.disconnect();
        }, [compactToolbar, hasToolbarExtra, extraCollapsed]);
        const [aiEnabled, setAiEnabled] = useState(false);
        const [activeSiteHost, setActiveSiteHost] = useState(null);
        const [selectedSource, setSelectedSource] = useState(null);
        const [limitToSelection, setLimitToSelection] = useState(false);
        const resolvedUserSitesKey = String(userSitesStorageKey || '').trim() || DEFAULT_USER_SITES_STORAGE_KEY;
        // 合并后的站点列表（props.sites 在前 + 用户本地添加的站点），由 SiteFilePanel 维护并回调
        const [mergedSites, setMergedSites] = useState(() => (Array.isArray(sites) ? mergeSites(sites, readUserSites(resolvedUserSitesKey)) : []));
        const sitesPanelWidth = Number(width) > 0 ? Number(width) : 260;
        const aiPanelWidth = Number(aiWidth) > 0 ? Number(aiWidth) : 360;

        const handleSitesChange = useRefCallback(next => {
          setMergedSites(next);
          onSitesChange?.(next);
        });

        const applyParams = useRefCallback(nextParams => {
          const merged = Object.assign({}, { content: '', props: {}, scope: {} }, nextParams);

          // 避免 AI/外部写入后，编辑器 onChange 的 debounce 用旧值盖回 content
          updateContentDebouncedRef.current?.cancel?.();
          skipEditorChangeRef.current = true;
          setParams(merged);
          resetParamRows(merged);
          codeEditorRef.current?.setValue(merged.content || '');
          updateContentDebouncedRef.current?.cancel?.();
          Promise.resolve().then(() => {
            updateContentDebouncedRef.current?.cancel?.();
            skipEditorChangeRef.current = false;
          });
        });
        const defaultValueRef = useRef(defaultValue);
        const outputContent = useMemo(() => {
          if (livePackage) {
            return packageStorage;
          }
          if (!String(params.content || '').trim()) {
            return '';
          }
          return encode(JSON.stringify(params));
        }, [livePackage, packageStorage, params]);

        useEffect(() => {
          let cancelled = false;
          if (!livePackage) {
            setPackageStorage('');
            return undefined;
          }
          encodeLiveStorage(livePackage).then(value => {
            if (!cancelled) {
              setPackageStorage(value);
            }
          });
          return () => {
            cancelled = true;
          };
        }, [livePackage]);

        const [activeKey, setActiveKey] = useState('content');

        const handleChange = useRefCallback(onChange);

        useImperativeHandle(
          ref,
          () => ({
            getValue: () => outputContent,
            setValue: value => {
              parseLivePackage(value).then(parsed => {
                if (parsed) {
                  setLivePackage(parsed);
                  return;
                }
                setLivePackage(null);
                const newParams = mergeParams(value);
                setParams(newParams);
                resetParamRows(newParams);
                codeEditorRef.current?.setValue(newParams.content || '');
              });
            }
          }),
          [outputContent, resetParamRows]
        );

        useEffect(() => {
          if (!String(defaultValue || '').trim()) {
            return;
          }
          parseLivePackage(defaultValue).then(parsed => {
            if (parsed) {
              setLivePackage(parsed);
              return;
            }
            setLivePackage(null);
            const merged = mergeParams(defaultValue);
            setParams(merged);
            resetParamRows(merged);
            codeEditorRef.current?.setValue(merged.content || '');
          });
        }, [defaultValue, resetParamRows]);
        useEffect(() => {
          if (livePackage && !packageStorage) {
            return;
          }
          if (defaultValueRef.current !== outputContent) {
            defaultValueRef.current = outputContent;
            handleChange && handleChange(outputContent);
          }
        }, [outputContent, handleChange, livePackage, packageStorage]);
        const [mod, setMod] = useState(defaultMod);

        const { content, props, scope } = Object.assign({}, { content: '', props: {}, scope: {} }, params);
        const handleInsertReference = useRefCallback(async text => {
          const editor = !readOnly && mod !== 'preview' && codeEditorRef.current?.getEditor?.();
          if (editor) {
            editor.executeEdits('insert-reference', [{ range: editor.getSelection(), text, forceMoveMarkers: true }]);
            editor.focus();
            return;
          }
          try {
            await navigator.clipboard.writeText(text);
            message.success(formatMessage({ id: 'RefCopied' }));
          } catch (e) {
            message.warning(text);
          }
        });

        const flushFormSaves = useRefCallback(() => {
          submitPropsDebouncedRef.current?.flush();
          submitScopeDebouncedRef.current?.flush();
        });

        useEffect(() => {
          return () => {
            submitPropsDebouncedRef.current?.cancel();
            submitScopeDebouncedRef.current?.cancel();
            updateContentDebouncedRef.current?.cancel();
          };
        }, []);

        const handleCopy = useRefCallback(async () => {
          if (!outputContent) {
            message.warning(formatMessage({ id: 'MsgNoCopyContent' }));
            return;
          }

          try {
            await navigator.clipboard.writeText(outputContent);
            message.success(formatMessage({ id: 'MsgCopySuccess' }));
          } catch (error) {
            console.error(error);
            message.error(formatMessage({ id: 'MsgCopyFail' }));
          }
        });

        const handleCopyContentUrl = useRefCallback(() => {
          if (!currentFile?.id || !currentFile?.siteHost || isLocalStorageHost(currentFile.siteHost)) {
            message.warning(formatMessage({ id: 'MsgNoContentUrl' }));
            return;
          }
          setContentShareOpen(true);
        });

        const handleImportFromClipboard = useRefCallback(async () => {
          if (readOnly) {
            return;
          }
          if (!navigator.clipboard?.readText) {
            message.error(formatMessage({ id: 'MsgClipboardUnsupported' }));
            return;
          }

          try {
            const text = await navigator.clipboard.readText();
            const parsedPackage = await parseLivePackage(text);
            if (parsedPackage) {
              if (!livePackage) {
                setCurrentFile(null);
              }
              setLivePackage(parsedPackage);
              message.success(formatMessage({ id: 'MsgImportSuccess' }));
              return;
            }

            const parsed = decodeLiveComponentValue(text);

            if (!parsed) {
              message.error(formatMessage({ id: 'MsgInvalidConfig' }));
              return;
            }

            if (livePackage) {
              setCurrentFile(null);
            }
            setLivePackage(null);
            applyParams(parsed);
            message.success(formatMessage({ id: 'MsgImportSuccess' }));
          } catch (error) {
            console.error(error);
            message.error(formatMessage({ id: 'MsgClipboardReadFail' }));
          }
        });

        const handleCreateLivePackage = useRefCallback(() => {
          if (readOnly) {
            return;
          }
          setLivePackage(createEmptyPackage(envLibsRef.current));
          // 与原文件脱钩，避免把包内容保存进单文件
          setCurrentFile(null);
          message.success(formatMessage({ id: 'MsgLivePackageCreated' }));
        });

        const handleOpenLiveFile = useRefCallback(async event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (readOnly || !file) {
            return;
          }
          try {
            const parsed = await parseLivePackage(file);
            if (!parsed) {
              message.error(formatMessage({ id: 'MsgInvalidLivePackage' }));
              return;
            }
            setLivePackage(parsed);
            setCurrentFile(null);
            message.success(formatMessage({ id: 'MsgLivePackageOpened' }));
          } catch (error) {
            console.error(error);
            message.error(error.message || formatMessage({ id: 'MsgInvalidLivePackage' }));
          }
        });

        const handleDownloadLivePackage = useRefCallback(() => {
          try {
            const pkg = livePackage || injectPackageInfo(packageFromLegacyConfig(params, libs), packageInfo);
            downloadLivePackage(pkg);
            message.success(formatMessage({ id: 'MsgLivePackageDownloaded' }));
          } catch (error) {
            console.error(error);
            message.error(formatMessage({ id: 'MsgLivePackageDownloadFail' }));
          }
        });

        const handleOpenFile = useRefCallback(async ({ siteHost, id, name, permission, content: fileContent }) => {
          // 空的 .live 文件按空白包打开
          const parsedPackage = !fileContent && /\.live$/i.test(name) ? createEmptyPackage(envLibsRef.current) : await parseLivePackage(fileContent);
          if (parsedPackage) {
            setLivePackage(parsedPackage);
          } else {
            setLivePackage(null);
            const parsed = decodeLiveComponentConfig(fileContent);
            if (parsed) {
              applyParams(parsed);
            } else {
              applyParams({ content: String(fileContent || ''), props: {}, scope: {} });
            }
          }
          setCurrentFile({ siteHost, id, name, permission });
          setSelectedSource(null);
          setLimitToSelection(false);
        });

        const handleSave = useRefCallback(async () => {
          if (readOnly) {
            return;
          }
          if (!currentFile) {
            message.warning(formatMessage({ id: 'MsgNoCurrentFile' }));
            return;
          }
          if (currentFile.permission !== 'rw') {
            message.warning(formatMessage({ id: 'MsgReadOnly' }));
            return;
          }
          if (!outputContent) {
            message.warning(formatMessage({ id: 'MsgNoCopyContent' }));
            return;
          }
          try {
            const api = createSiteApi(currentFile.siteHost);
            await editorHistory.flush();
            await api.save({ id: currentFile.id, content: outputContent });
            message.success(formatMessage({ id: 'MsgSaveSuccess' }));
            setTreeRefreshToken(token => token + 1);
          } catch (error) {
            console.error(error);
            message.error(error.message || formatMessage({ id: 'MsgSaveFail' }));
          }
        });

        const fileExtension = livePackage ? '.live' : '.jsx';

        const siteFileTypes = useMemo(
          () => [
            { key: 'single', label: formatMessage({ id: 'FileTypeSingle' }), extension: '.jsx' },
            {
              key: 'package',
              label: formatMessage({ id: 'FileTypePackage' }),
              extension: '.live',
              getContent: () => encodeLiveStorage(injectPackageInfo(createEmptyPackage(envLibsRef.current), packageInfo))
            }
          ],
          [formatMessage, packageInfo]
        );

        const handleSaveAs = useRefCallback(async ({ host, parentId, name: inputName }) => {
          const name = `${inputName.replace(/\.(live|jsx)$/i, '')}${fileExtension}`;
          try {
            const api = createSiteApi(host);
            await editorHistory.flush();
            const file = await api.create({ parentId, name, content: outputContent || '' });
            editorHistory.markSavedAs();
            setCurrentFile({
              siteHost: host,
              id: file.id,
              name: file.name || name,
              permission: file.permission || 'rw'
            });
            writeEditorSelection(
              {
                activeHost: host,
                file: { siteHost: host, id: file.id, name: file.name || name }
              },
              resolvedUserSitesKey
            );
            setActiveSiteHost(host);
            setSaveAsOpen(false);
            setTreeRefreshToken(token => token + 1);
            message.success(formatMessage({ id: 'MsgSaveSuccess' }));
          } catch (error) {
            console.error(error);
            message.error(
              error.message === 'DUPLICATE_NAME' ? formatMessage({ id: 'MsgDuplicateName' }) : error.message || formatMessage({ id: 'MsgSaveFail' })
            );
          }
        });

        const applyHistoryContent = useRefCallback(async value => {
          if (readOnly) {
            return;
          }
          const parsedPackage = await parseLivePackage(value);
          if (parsedPackage) {
            setLivePackage(parsedPackage);
            return;
          }
          setLivePackage(null);
          const parsed = decodeLiveComponentConfig(value);
          applyParams(parsed || { content: String(value || ''), props: {}, scope: {} });
        });

        const historyWarnedRef = useRef(false);
        const editorHistory = useEditorHistory({
          history,
          currentFile,
          outputContent,
          applyContent: applyHistoryContent,
          formatMessage,
          onPersistFail: () => {
            if (!historyWarnedRef.current) {
              historyWarnedRef.current = true;
              message.warning(formatMessage({ id: 'HistorySaveFail' }));
            }
          }
        });

        // 历史面板从工具栏下方展开，保留撤销、重做等按钮可用
        const [historyTop, setHistoryTop] = useState(0);
        const historyOpen = editorHistory.open && !readOnly;
        useEffect(() => {
          if (readOnly) {
            editorHistory.setOpen(false);
          }
        }, [readOnly, editorHistory.setOpen]);
        const isPackage = !!livePackage;
        useLayoutEffect(() => {
          if (historyOpen && toolbarRef.current && editorRootRef.current) {
            const rootTop = editorRootRef.current.getBoundingClientRect().top;
            setHistoryTop(Math.max(toolbarRef.current.getBoundingClientRect().bottom - rootTop + 8, 0));
          }
        }, [historyOpen, isPackage, compactToolbar]);

        const handleHistoryKeyDown = useRefCallback(event => {
          if (readOnly || !editorHistory.enabled || !(event.metaKey || event.ctrlKey)) {
            return;
          }
          // 普通输入框保留自己的撤销，只接管代码编辑器和其他区域
          if (event.target.closest?.('input, textarea, [contenteditable="true"]') && !event.target.closest('.monaco-editor, .cm-editor')) {
            return;
          }
          const key = String(event.key || '').toLowerCase();
          if (key === 'z' && event.shiftKey) {
            event.preventDefault();
            event.stopPropagation();
            editorHistory.redo();
            return;
          }
          if (key === 'z' || key === 'y') {
            event.preventDefault();
            event.stopPropagation();
            if (key === 'y' || event.shiftKey) {
              editorHistory.redo();
            } else {
              editorHistory.undo();
            }
          }
        });

        const sourceLocateActive = enableSourceLocate && mod === 'mix';
        const sourceLocateActiveRef = useRef(sourceLocateActive);
        sourceLocateActiveRef.current = sourceLocateActive;

        const previewPanelRef = useRef(null);
        const previewRootRef = useRef(null);
        const hoverElementsRef = useRef([]);
        const cursorElementsRef = useRef([]);
        const locateFromPreviewRef = useRef(false);
        const flashTimerRef = useRef(null);
        const cursorDisposableRef = useRef(null);
        const [hoverRects, setHoverRects] = useState([]);
        const [cursorRects, setCursorRects] = useState([]);
        const [flashRects, setFlashRects] = useState([]);

        const toPanelRects = useRefCallback(clientRects => {
          return rectsRelativeTo(clientRects, previewPanelRef.current);
        });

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

        const syncCursorHighlight = useRefCallback((line, column) => {
          if (!sourceLocateActiveRef.current || locateFromPreviewRef.current) {
            return;
          }
          const els = resolveElementsFromEditorPosition(previewRootRef.current, line, column);
          cursorElementsRef.current = els;
          if (els.length) {
            scrollElementsIntoView(els, { block: 'nearest', behavior: 'smooth' });
            window.requestAnimationFrame(() => {
              remountLocateOverlays();
            });
            // smooth 滚动过程中再对齐一次 overlay
            window.setTimeout(() => {
              remountLocateOverlays();
            }, 320);
          }
          setCursorRects(toPanelRects(measureHighlightRects(els)));
          if (line) {
            setSelectedSource({ line, column: column || 1 });
          }
        });

        const handlePreviewMouseMove = useMemo(
          () =>
            throttle(event => {
              if (!sourceLocateActiveRef.current) {
                return;
              }
              const resolved = resolveSourceFromPoint(event.clientX, event.clientY, previewRootRef.current);
              if (!resolved) {
                hoverElementsRef.current = [];
                setHoverRects([]);
                return;
              }
              let els = findSameSourceElements(previewRootRef.current, resolved.line, resolved.column);
              if (!els.length) {
                els = [resolved.element];
              }
              hoverElementsRef.current = els;
              setHoverRects(toPanelRects(measureHighlightRects(els)));
            }, 50),
          [toPanelRects]
        );

        const handlePreviewMouseLeave = useRefCallback(() => {
          handlePreviewMouseMove.cancel?.();
          hoverElementsRef.current = [];
          setHoverRects([]);
        });

        const handlePreviewDoubleClick = useRefCallback(event => {
          if (!sourceLocateActiveRef.current) {
            return;
          }
          const result = handlePreviewLocate(event, {
            codeEditorRef,
            previewRoot: previewRootRef.current
          });
          if (!result.ok) {
            if (!String(content || '').trim()) {
              return;
            }
            const hasMarkers = !!previewRootRef.current?.querySelector('[data-live-line]');
            message.info(
              formatMessage({
                id: hasMarkers ? 'MsgLocateNoSource' : 'MsgLocatePreviewNotReady'
              })
            );
            return;
          }
          locateFromPreviewRef.current = true;
          window.setTimeout(() => {
            locateFromPreviewRef.current = false;
          }, 200);
          cursorElementsRef.current = result.elements || [];
          const panelRects = toPanelRects(result.rects || []);
          setCursorRects(panelRects);
          setFlashRects(panelRects);
          if (flashTimerRef.current) {
            window.clearTimeout(flashTimerRef.current);
          }
          flashTimerRef.current = window.setTimeout(() => {
            setFlashRects([]);
            flashTimerRef.current = null;
          }, HIGHLIGHT_DURATION_MS);
          if (result.line) {
            setSelectedSource({ line: result.line, column: result.column || 1 });
          }
        });

        const applySelectionHighlight = useRefCallback(({ line, column, elements }) => {
          locateFromPreviewRef.current = true;
          window.setTimeout(() => {
            locateFromPreviewRef.current = false;
          }, 200);
          const els = elements?.length ? elements : [];
          cursorElementsRef.current = els;
          const panelRects = toPanelRects(measureHighlightRects(els));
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
            setSelectedSource({ line, column: column || 1 });
          }
        });

        const handleSelectParent = useRefCallback(event => {
          event?.stopPropagation?.();
          event?.preventDefault?.();
          const current = cursorElementsRef.current?.[0];
          const parent = findParentLiveSourceElement(current, previewRootRef.current);
          if (!parent) {
            message.info(formatMessage({ id: 'MsgNoParentSelection' }));
            return;
          }
          revealEditorPosition(codeEditorRef.current, parent.line, parent.column);
          let elements = findSameSourceElements(previewRootRef.current, parent.line, parent.column);
          if (!elements.length) {
            elements = [parent.element];
          }
          applySelectionHighlight({
            line: parent.line,
            column: parent.column,
            elements
          });
        });

        const handleSelectInEditor = useRefCallback(event => {
          event?.stopPropagation?.();
          event?.preventDefault?.();
          if (!selectedSource?.line) {
            return;
          }
          const sel = extractSelectionFromContent(content, selectedSource.line, selectedSource.column);
          if (!sel?.code) {
            message.info(formatMessage({ id: 'MsgLocateNoSource' }));
            return;
          }
          const editor = codeEditorRef.current?.getEditor?.() || codeEditorRef.current;
          if (!editor?.setSelection) {
            return;
          }
          const range = {
            startLineNumber: sel.startLine,
            startColumn: sel.column || 1,
            endLineNumber: sel.endLine,
            endColumn: sel.endColumn || 1
          };
          locateFromPreviewRef.current = true;
          window.setTimeout(() => {
            locateFromPreviewRef.current = false;
          }, 200);
          editor.setSelection(range);
          if (editor.revealRangeInCenter) {
            editor.revealRangeInCenter(range);
          } else if (editor.revealLineInCenter) {
            editor.revealLineInCenter(range.startLineNumber);
          }
          editor.focus?.();
        });

        const handleCodeEditorMount = useRefCallback(({ editor }) => {
          cursorDisposableRef.current?.dispose?.();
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
          if (sourceLocateActiveRef.current) {
            const pos = editor.getPosition?.();
            if (pos) {
              syncCursorHighlight(pos.lineNumber, pos.column);
            }
          }
        });

        useEffect(() => {
          if (!sourceLocateActive) {
            clearLocateOverlays();
            return undefined;
          }
          const onScrollOrResize = () => {
            remountLocateOverlays();
          };
          window.addEventListener('resize', onScrollOrResize);
          document.addEventListener('scroll', onScrollOrResize, true);
          return () => {
            window.removeEventListener('resize', onScrollOrResize);
            document.removeEventListener('scroll', onScrollOrResize, true);
          };
        }, [sourceLocateActive, clearLocateOverlays, remountLocateOverlays]);

        useEffect(() => {
          if (!sourceLocateActive) {
            return undefined;
          }
          const editor = codeEditorRef.current?.getEditor?.();
          const pos = editor?.getPosition?.();
          if (!pos) {
            return undefined;
          }
          const timer = window.setTimeout(() => {
            syncCursorHighlight(pos.lineNumber, pos.column);
          }, 120);
          return () => window.clearTimeout(timer);
        }, [outputContent, sourceLocateActive, syncCursorHighlight]);

        useEffect(() => {
          return () => {
            cursorDisposableRef.current?.dispose?.();
            handlePreviewMouseMove.cancel?.();
            if (flashTimerRef.current) {
              window.clearTimeout(flashTimerRef.current);
            }
          };
        }, [handlePreviewMouseMove]);

        const canSaveCurrent = !readOnly && !!(currentFile && currentFile.permission === 'rw');
        const canCopyContentUrl = !!(currentFile?.id && currentFile?.siteHost && !isLocalStorageHost(currentFile.siteHost));

        const selection = useMemo(() => {
          if (!selectedSource?.line) {
            return null;
          }
          return extractSelectionFromContent(content, selectedSource.line, selectedSource.column);
        }, [content, selectedSource]);

        const aiSiteHost = useMemo(() => {
          if (!activeSiteHost || isLocalStorageHost(activeSiteHost)) {
            return null;
          }
          return activeSiteHost;
        }, [activeSiteHost]);

        const showAiPanel = enableSites && !!aiSiteHost && aiEnabled;

        useEffect(() => {
          let cancelled = false;
          if (!aiSiteHost) {
            setAiEnabled(false);
            return undefined;
          }
          setAiEnabled(false);
          createSiteApi(aiSiteHost)
            .getInfo()
            .then(info => {
              if (!cancelled) {
                setAiEnabled(!!info?.aiEnabled);
              }
            })
            .catch(() => {
              if (!cancelled) {
                setAiEnabled(false);
              }
            });
          return () => {
            cancelled = true;
          };
        }, [aiSiteHost]);

        const handleAiApplyGenerate = useRefCallback(({ content: nextCode, suggestedScope, suggestedProps } = {}) => {
          if (readOnly) {
            return;
          }
          const next = Object.assign({}, params);
          let contentChanged = false;
          if (typeof nextCode === 'string' && nextCode.trim()) {
            if (limitToSelection && selection?.code) {
              next.content = applySelectionToContent(params.content, selection, nextCode);
            } else {
              next.content = nextCode;
            }
            contentChanged = true;
          }
          if (suggestedScope && typeof suggestedScope === 'object') {
            const nextScope = Object.assign({}, params.scope);
            Object.keys(suggestedScope).forEach(key => {
              if (!nextScope[key]) {
                nextScope[key] = suggestedScope[key];
              }
            });
            next.scope = nextScope;
          }
          // 再扫一遍最终 content，确保写入代码里用到的 props 都进「组件参数」
          const codeForProps = typeof next.content === 'string' ? next.content : '';
          const mergedPropsSuggest = mergeSuggestedProps(codeForProps, suggestedProps, params.props);
          if (mergedPropsSuggest && Object.keys(mergedPropsSuggest).length) {
            const nextProps = Object.assign({}, params.props);
            Object.keys(mergedPropsSuggest).forEach(key => {
              if (nextProps[key]) {
                return;
              }
              const item = mergedPropsSuggest[key] && typeof mergedPropsSuggest[key] === 'object' ? mergedPropsSuggest[key] : {};
              const type = item.type || 'string';
              nextProps[key] = {
                type,
                defaultValue: type === 'function' ? '()=>null' : (item.defaultValue ?? '')
              };
            });
            next.props = nextProps;
          }
          applyParams(next);
          // 生成后切到 content，避免仍停在 props/scope 或纯预览时看不到写入
          if (contentChanged) {
            setActiveKey('content');
            if (mod === 'preview') {
              setMod('mix');
            }
          }
          return contentChanged;
        });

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

        const selectionUnionRect = useMemo(() => unionRects(cursorRects), [cursorRects]);
        const canSelectParent = !!(selectionUnionRect && findParentLiveSourceElement(cursorElementsRef.current?.[0], previewRootRef.current));

        const editor = (
          <div className={readOnly ? workspaceStyle['readonly'] : style['code-editor']}>
            <CodeEditor
              ref={codeEditorRef}
              height="100%"
              defaultValue={content}
              defaultLanguage="javascript"
              onMount={handleCodeEditorMount}
              options={readOnly ? { readOnly: true, domReadOnly: true } : undefined}
              onChange={value => {
                if (readOnly || skipEditorChangeRef.current) {
                  return;
                }
                updateContentDebouncedRef.current(value, setParams);
              }}
            />
            {readOnly ? (
              <span className={workspaceStyle['readonly-badge']}>
                <LockOutlined />
                {formatMessage({ id: 'LiveFileReadonly' })}
              </span>
            ) : null}
          </div>
        );

        const preview = (
          <div
            ref={previewPanelRef}
            className={style['preview-panel']}
            style={{ height: '100%' }}
            onMouseMove={sourceLocateActive ? handlePreviewMouseMove : undefined}
            onMouseLeave={sourceLocateActive ? handlePreviewMouseLeave : undefined}
          >
            <div className={style['preview']}>
              <SimpleBar
                style={{
                  maxHeight: '100%',
                  height: '100%'
                }}
              >
                <div
                  ref={previewRootRef}
                  className={style['preview-inner']}
                  onDoubleClick={sourceLocateActive ? handlePreviewDoubleClick : undefined}
                >
                  {!content ? (
                    <Empty description={formatMessage({ id: 'EmptyContent' })} />
                  ) : (
                    <SafeRender>
                      <Form>
                        <LiveComponentView content={outputContent} libs={libs} enableSourceLocate={enableSourceLocate} />
                      </Form>
                    </SafeRender>
                  )}
                </div>
              </SimpleBar>
            </div>
            {sourceLocateActive && (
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
                        <Tooltip title={formatMessage({ id: 'SelectParent' })} getPopupContainer={getPopupContainer}>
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
                        <Tooltip title={formatMessage({ id: 'SelectInEditor' })} getPopupContainer={getPopupContainer}>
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
            )}
          </div>
        );

        const renderToolButton = (id, icon, onClick, disabled, active) => (
          <Tooltip title={formatMessage({ id })} getPopupContainer={getPopupContainer}>
            <span>
              <Button
                type="text"
                className={active ? style['toolbar-active'] : undefined}
                icon={icon}
                aria-label={formatMessage({ id })}
                aria-pressed={active}
                disabled={disabled}
                onClick={onClick}
              />
            </span>
          </Tooltip>
        );

        const toolbar = (
          <div ref={toolbarRef} className={style['toolbar-extra']}>
            <Space size={compactToolbar ? 4 : 8} align="center">
              {enableSites && isMobile ? (
                <Tooltip title={formatMessage({ id: 'SitesExpand' })} getPopupContainer={getPopupContainer}>
                  <Button
                    type="text"
                    icon={<MenuUnfoldOutlined />}
                    aria-label={formatMessage({ id: 'SitesExpand' })}
                    onClick={() => setMobileSitesOpen(true)}
                  />
                </Tooltip>
              ) : null}
              {enableSites && (
                <div className={style['toolbar-group']}>
                  {renderToolButton('Save', <SaveOutlined />, handleSave, !canSaveCurrent)}
                  {renderToolButton('SaveAs', <FormOutlined />, () => setSaveAsOpen(true), readOnly || !mergedSites.length)}
                  {renderToolButton('CopyContentUrl', <LinkOutlined />, handleCopyContentUrl, !canCopyContentUrl)}
                </div>
              )}
              {enableSites && <span className={style['toolbar-divider']} />}
              {editorHistory.enabled && !readOnly ? (
                <div className={style['toolbar-group']}>
                  {renderToolButton('Undo', <UndoOutlined />, editorHistory.undo, !editorHistory.canUndo)}
                  {renderToolButton('Redo', <RedoOutlined />, editorHistory.redo, !editorHistory.canRedo)}
                  {renderToolButton('History', <HistoryOutlined />, () => editorHistory.setOpen(!editorHistory.open), false, editorHistory.open)}
                </div>
              ) : null}
              {editorHistory.enabled && !readOnly ? <span className={style['toolbar-divider']} /> : null}
              <div className={style['toolbar-group']}>
                {renderToolButton('Copy', <CopyOutlined />, handleCopy)}
                {renderToolButton('ImportFromClipboard', <ImportOutlined />, handleImportFromClipboard, readOnly)}
              </div>
              <span className={style['toolbar-divider']} />
              <Dropdown
                trigger={['click']}
                getPopupContainer={getPopupContainer}
                menu={{
                  items: [
                    {
                      key: 'new',
                      icon: <FileAddOutlined />,
                      label: formatMessage({ id: 'NewLivePackage' }),
                      disabled: readOnly,
                      onClick: handleCreateLivePackage
                    },
                    {
                      key: 'open',
                      icon: <FolderOpenOutlined />,
                      label: formatMessage({ id: 'OpenLivePackage' }),
                      disabled: readOnly,
                      onClick: () => liveFileInputRef.current?.click()
                    },
                    {
                      key: 'download',
                      icon: <DownloadOutlined />,
                      label: formatMessage({ id: 'DownloadLivePackage' }),
                      onClick: handleDownloadLivePackage
                    }
                  ]
                }}
              >
                <span>
                  <Tooltip title={formatMessage({ id: 'LivePackageMenu' })} getPopupContainer={getPopupContainer}>
                    <Button type="text" className={style['toolbar-live']} aria-label={formatMessage({ id: 'LivePackageMenu' })}>
                      .live
                      <DownOutlined />
                    </Button>
                  </Tooltip>
                </span>
              </Dropdown>
              {hasToolbarExtra && compactToolbar && extraCollapsed ? (
                <Popover
                  trigger="click"
                  placement="bottomRight"
                  getPopupContainer={getPopupContainer}
                  content={<Space size={8}>{toolbarExtra}</Space>}
                >
                  <span ref={extraMoreRef} className={style['toolbar-extra-slot']}>
                    <Tooltip title={formatMessage({ id: 'ToolbarMore' })} getPopupContainer={getPopupContainer}>
                      <Button type="text" icon={<EllipsisOutlined />} aria-label={formatMessage({ id: 'ToolbarMore' })} />
                    </Tooltip>
                  </span>
                </Popover>
              ) : hasToolbarExtra ? (
                <span ref={extraSlotRef} className={style['toolbar-extra-slot']}>
                  {toolbarExtra}
                </span>
              ) : null}
              {(livePackage || activeKey === 'content') && (
                <Segmented
                  className={style['view-mode-segmented']}
                  value={mod}
                  onChange={setMod}
                  options={[
                    {
                      label: compactToolbar ? null : formatMessage({ id: 'ModeEditor' }),
                      title: formatMessage({ id: 'ModeEditor' }),
                      value: 'editor',
                      icon: <CodeOutlined />
                    },
                    {
                      label: compactToolbar ? null : formatMessage({ id: 'ModeMix' }),
                      title: formatMessage({ id: 'ModeMix' }),
                      value: 'mix',
                      icon: <SplitCellsOutlined />
                    },
                    {
                      label: compactToolbar ? null : formatMessage({ id: 'ModePreview' }),
                      title: formatMessage({ id: 'ModePreview' }),
                      value: 'preview',
                      icon: <EyeOutlined />
                    }
                  ]}
                />
              )}
              {showAiPanel && (isMobile || aiCollapsed) ? (
                <Tooltip title={formatMessage({ id: 'AiExpand' })} getPopupContainer={getPopupContainer}>
                  <Button
                    type="text"
                    className={style['ai-toolbar-toggle']}
                    icon={<AiIcon />}
                    aria-label={formatMessage({ id: 'AiExpand' })}
                    onClick={() => (isMobile ? setMobileAiOpen(true) : setAiCollapsed(false))}
                  />
                </Tooltip>
              ) : null}
            </Space>
            <input
              ref={liveFileInputRef}
              type="file"
              accept=".live,application/zip,application/vnd.kne.live+zip"
              style={{ display: 'none' }}
              onChange={handleOpenLiveFile}
            />
          </div>
        );

        const editorTabs = (
          <Tabs
            className={style['editor-tabs']}
            activeKey={activeKey}
            onChange={nextKey => {
              flushFormSaves();
              setActiveKey(nextKey);
            }}
            tabBarExtraContent={compactToolbar ? null : toolbar}
            renderTabBar={
              compactToolbar
                ? (tabBarProps, DefaultTabBar) => (
                    <>
                      <DefaultTabBar {...tabBarProps} />
                      <div className={style['toolbar-row']}>{toolbar}</div>
                    </>
                  )
                : undefined
            }
            items={[
              {
                key: 'props',
                label: formatMessage({ id: 'TabProps' }),
                children: <PropsEditor rows={propsRows} errors={propsErrors} readOnly={readOnly} onChange={handlePropsRowsChange} />
              },
              {
                key: 'scope',
                label: formatMessage({ id: 'TabScope' }),
                children: (
                  <ScopeEditor
                    rows={scopeRows}
                    errors={scopeErrors}
                    builtins={['Antd', ...Object.keys(libs || {})]}
                    readOnly={readOnly}
                    onChange={handleScopeRowsChange}
                  />
                )
              },
              {
                key: 'content',
                label: formatMessage({ id: 'TabContent' }),
                children: (
                  <Flex vertical gap={12} className={classnames(style['content-body'], workspaceStyle['workspace'])}>
                    <ReferencePanel
                      copyOnly={readOnly || mod === 'preview'}
                      onInsert={handleInsertReference}
                      groups={[
                        {
                          key: 'props',
                          title: formatMessage({ id: 'RefAvailableProps' }),
                          tokens: Object.keys(props || {}).map(str => ({ label: `props.${str}`, text: `props.${str}` }))
                        },
                        {
                          key: 'scope',
                          title: formatMessage({ id: 'RefAvailableComponents' }),
                          tokens: [{ label: 'Antd', text: 'Antd' }, ...Object.keys(scope || {}).map(str => ({ label: str, text: `<${str} />` }))]
                        },
                        {
                          key: 'lib',
                          title: formatMessage({ id: 'RefAvailableLibs' }),
                          tokens: Object.keys(libs || {}).map(str => ({ label: str, text: str }))
                        }
                      ]}
                    />
                    <div className={style['content-stage']}>
                      {mod === 'editor' && editor}
                      {mod === 'mix' && (
                        <Splitter layout={isMobile ? 'vertical' : 'horizontal'} style={{ height: '100%' }}>
                          <Splitter.Panel className={workspaceStyle['pane-start']}>{editor}</Splitter.Panel>
                          <Splitter.Panel className={workspaceStyle['pane-end']}>{preview}</Splitter.Panel>
                        </Splitter>
                      )}
                      {mod === 'preview' && preview}
                    </div>
                  </Flex>
                )
              }
            ]}
          />
        );

        const editorRootClassName = classnames(style['live-component-editor'], enableSites && style['editor-with-sites']);

        const renderSitePanel = ({ onOpenFile, onCollapse }) => (
          <SiteFilePanel
            sites={sites}
            fileTypes={siteFileTypes}
            onSitesChange={handleSitesChange}
            siteActionsOpen={siteActionsOpen}
            userSitesStorageKey={resolvedUserSitesKey}
            transformContentUrl={transformContentUrl}
            currentFile={currentFile}
            onOpenFile={onOpenFile}
            onCurrentFileChange={setCurrentFile}
            onActiveHostChange={setActiveSiteHost}
            refreshToken={treeRefreshToken}
            onCollapse={onCollapse}
            readOnly={readOnly}
          />
        );

        const renderAiPanel = ({ onCollapse }) => (
          <AiAssistPanel
            siteHost={aiSiteHost}
            content={content}
            scope={scope}
            props={props}
            libs={envLibsRef.current}
            selection={selection}
            limitToSelection={limitToSelection}
            onLimitToSelectionChange={setLimitToSelection}
            onApplyGenerate={handleAiApplyGenerate}
            onCollapse={onCollapse}
            formatMessage={formatMessage}
          />
        );

        const packageWorkspace = (
          <Flex vertical className={`${style['content-body']} ${style['package-body']}`} style={{ height: '100%', minHeight: 0 }}>
            <div className={style['toolbar-row']}>{toolbar}</div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <LivePackageWorkspace
                pkg={livePackage}
                packageInfo={packageInfo}
                mod={mod}
                onModChange={setMod}
                libs={envLibsRef.current}
                enableSourceLocate={enableSourceLocate}
                readOnly={readOnly}
                onChange={setLivePackage}
              />
            </div>
          </Flex>
        );

        return (
          <>
            <div ref={editorRootRef} className={editorRootClassName} onKeyDownCapture={handleHistoryKeyDown}>
              {enableSites && isMobile ? (
                <>
                  <div className={style['sites-main']}>{livePackage ? packageWorkspace : editorTabs}</div>
                  <Drawer
                    placement="left"
                    forceRender
                    closable={false}
                    footer={null}
                    bodyScroll={false}
                    open={mobileSitesOpen}
                    onClose={() => setMobileSitesOpen(false)}
                  >
                    <div className={style['sites-aside-body']}>
                      {renderSitePanel({
                        onOpenFile: (...args) => {
                          setMobileSitesOpen(false);
                          return handleOpenFile(...args);
                        },
                        onCollapse: () => setMobileSitesOpen(false)
                      })}
                    </div>
                  </Drawer>
                  {showAiPanel ? (
                    <Drawer
                      placement="right"
                      closable={false}
                      footer={null}
                      bodyScroll={false}
                      open={mobileAiOpen}
                      onClose={() => setMobileAiOpen(false)}
                    >
                      <div className={style['ai-drawer-body']}>{renderAiPanel({ onCollapse: () => setMobileAiOpen(false) })}</div>
                    </Drawer>
                  ) : null}
                </>
              ) : enableSites ? (
                <>
                  <aside
                    className={`${style['sites-aside']}${sitesCollapsed ? ` ${style['sites-aside-collapsed']}` : ''}`}
                    style={sitesCollapsed ? undefined : { width: sitesPanelWidth }}
                  >
                    {!sitesCollapsed ? (
                      <div className={style['sites-aside-body']}>
                        {renderSitePanel({ onOpenFile: handleOpenFile, onCollapse: () => setSitesCollapsed(true) })}
                      </div>
                    ) : (
                      <Tooltip title={formatMessage({ id: 'SitesExpand' })} getPopupContainer={getPopupContainer}>
                        <Button
                          type="text"
                          size="small"
                          className={style['sites-toggle']}
                          icon={<MenuUnfoldOutlined />}
                          aria-label={formatMessage({ id: 'SitesExpand' })}
                          onClick={() => setSitesCollapsed(false)}
                        />
                      </Tooltip>
                    )}
                  </aside>
                  <div className={style['sites-main']}>{livePackage ? packageWorkspace : editorTabs}</div>
                  {showAiPanel && !aiCollapsed ? (
                    <aside className={style['ai-aside']} style={{ width: aiPanelWidth }}>
                      {renderAiPanel({ onCollapse: () => setAiCollapsed(true) })}
                    </aside>
                  ) : null}
                </>
              ) : livePackage ? (
                packageWorkspace
              ) : (
                editorTabs
              )}
              {editorHistory.enabled && !readOnly ? (
                <HistoryPanel
                  open={editorHistory.open}
                  top={historyTop}
                  entries={editorHistory.entries}
                  currentId={editorHistory.currentId}
                  readOnly={readOnly}
                  onRestore={editorHistory.restore}
                  onRemove={editorHistory.remove}
                  onClear={editorHistory.clear}
                  onClose={() => editorHistory.setOpen(false)}
                  getPopupContainer={getPopupContainer}
                />
              ) : null}
            </div>
            {enableSites && (
              <SaveAsModal
                open={saveAsOpen}
                defaultName={`untitled${fileExtension}`}
                sites={mergedSites}
                defaultHost={currentFile?.siteHost || mergedSites[0]?.host}
                onCancel={() => setSaveAsOpen(false)}
                onOk={handleSaveAs}
              />
            )}
            {enableSites && (
              <ContentShareModal
                open={contentShareOpen}
                siteHost={currentFile?.siteHost}
                fileId={currentFile?.id}
                fileName={currentFile?.name}
                transformContentUrl={transformContentUrl}
                onCancel={() => setContentShareOpen(false)}
              />
            )}
          </>
        );
      }
    )
  )
);

const LiveComponentEditor = forwardRef(({ className, style: styleProp, height = 500, ...props }, ref) => (
  <div
    className={classnames(style['live-component-editor-host'], className)}
    style={className ? styleProp : { height: `${Number(height) + 120}px`, ...styleProp }}
  >
    <App>
      <LiveComponentEditorCore ref={ref} height={height} {...props} />
    </App>
  </div>
));

LiveComponentEditor.installAiSiteMock = installAiSiteMock;
LiveComponentEditor.uninstallAiSiteMock = uninstallAiSiteMock;
LiveComponentEditor.AI_MOCK_HOST = AI_MOCK_HOST;

export { installAiSiteMock, uninstallAiSiteMock, AI_MOCK_HOST };
export default LiveComponentEditor;
