import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import { CKEditor as CKEditor5 } from '@ckeditor/ckeditor5-react';
import { ClassicEditor } from 'ckeditor5';
import { createWithRemoteLoader } from '@kne/remote-loader';
import useRefCallback from '@kne/use-ref-callback';
import { resolveNestedOverlayZIndex } from './dialogFloatingDropdown';
import {
  Alignment,
  Autoformat,
  Essentials,
  Paragraph,
  Bold,
  Italic,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  BlockQuote,
  CodeBlock,
  FontBackgroundColor,
  FontColor,
  FontSize,
  Heading,
  Highlight,
  HorizontalLine,
  HtmlEmbed,
  AutoImage,
  Image,
  ImageCaption,
  ImageResize,
  ImageStyle,
  ImageToolbar,
  ImageUpload,
  Indent,
  IndentBlock,
  AutoLink,
  Link,
  LinkImage,
  List,
  ListProperties,
  TodoList,
  MediaEmbed,
  PageBreak,
  PasteFromOffice,
  RemoveFormat,
  SourceEditing,
  SpecialCharacters,
  SpecialCharactersArrows,
  SpecialCharactersCurrency,
  SpecialCharactersEssentials,
  SpecialCharactersText,
  Table,
  TableCellProperties,
  TableColumnResize,
  TableProperties,
  TableToolbar,
  TextTransformation,
  WordCount,
  Style,
  GeneralHtmlSupport,
  SelectAll,
  Markdown
} from 'ckeditor5';
import coreTranslationsZh from 'ckeditor5/translations/zh-cn';
import coreTranslationsEn from 'ckeditor5/translations/en';
import { useGlobalValue, usePreset } from '@kne/global-context';
import 'ckeditor5/ckeditor5.css';
import classnames from 'classnames';
import OssUploadAdapterPlugin from './OssUploadAdapterPlugin';
import Model3dPlugin from './Model3dPlugin';
import VideoPlugin from './VideoPlugin';
import LiveComponentPlugin from './LiveComponentPlugin';
import EchartPlugin from './EchartPlugin';
import TemplateVariablePlugin from './TemplateVariablePlugin';
import TemplateConditionPlugin from './TemplateConditionPlugin';
import TemplateLoopPlugin from './TemplateLoopPlugin';
import { normalizeBlockLoopHtml } from './TemplateLoopPlugin/loopSyntax';
import { wrapLiquidConditionsForUpcast } from './TemplateConditionPlugin/conditionSyntax';
import FormCreatorPlugin from './FormCreatorPlugin';
import EmailStylePlugin from './emailStylePlugin';
import DialogToolbarLayoutPlugin from './dialogToolbarLayout';
import StickyContainingBlockPlugin from './stickyContainingBlockPlugin';
import MarkdownComponentsPlugin from './MarkdownComponentsPlugin';
import MarkdownComponentsView from './MarkdownComponentsPlugin/MarkdownComponentsView';

import { syncContentVideoLayout } from './VideoPlugin/utils';
import { createDefaultMediaToolbar } from './shared/mediaWidget/constants';
import whenModelViewerReady from '../../common/loadModelViewer';
import { useToolbarDropdownMaxWidth } from './toolbarDropdownMaxWidth';
import { syncModelViewerLayout } from '../../common/modelViewerMount';
import { enhanceModel3dContentPreview, teardownModel3dContentPreview } from './model3dContentPreview';
import { enhanceLiveComponentContentPreview, teardownLiveComponentContentPreview } from './LiveComponentPlugin/liveComponentContentPreview';
import { enhanceEchartContentPreview, teardownEchartContentPreview } from './echartContentPreview';
import { enhanceFormCreatorContentPreview, teardownFormCreatorContentPreview } from './FormCreatorPlugin/formCreatorContentPreview';
import { resolveLiveComponentOptions, resolveModel3dOptions, resolveFormCreatorOptions } from './mediaPreviewOptions';
import { applyModelViewerOptions } from '../../common/modelViewerOptions';
import useControlValue from '@kne/use-control-value';
import { useIntl } from '@kne/react-intl';
import merge from 'lodash/merge';
import withLocale from './withLocale';
import preset, { resolveCKEditorProps, FIELD_PRESET_KEYS, CONTENT_PRESET_KEYS } from './preset';
import buildCKEditorI18n from './buildI18n';
import style from './style.module.scss';
import './ckeditor5-content.css';
import './ckeditor.scss';

const defaultPlugins = [
  Alignment,
  AutoImage,
  AutoLink,
  Autoformat,
  BlockQuote,
  Bold,
  CodeBlock,
  Essentials,
  FontBackgroundColor,
  FontColor,
  FontSize,
  Heading,
  Highlight,
  HorizontalLine,
  HtmlEmbed,
  Image,
  ImageCaption,
  ImageResize,
  ImageStyle,
  ImageToolbar,
  ImageUpload,
  LinkImage,
  Indent,
  IndentBlock,
  Italic,
  Strikethrough,
  Link,
  List,
  ListProperties,
  MediaEmbed,
  PageBreak,
  Paragraph,
  PasteFromOffice,
  RemoveFormat,
  SourceEditing,
  SpecialCharacters,
  SpecialCharactersArrows,
  SpecialCharactersCurrency,
  SpecialCharactersEssentials,
  SpecialCharactersText,
  Subscript,
  Superscript,
  Table,
  TableCellProperties,
  TableColumnResize,
  TableProperties,
  TableToolbar,
  TextTransformation,
  TodoList,
  Underline,
  WordCount,
  GeneralHtmlSupport,
  Style,
  SelectAll,
  OssUploadAdapterPlugin,
  DialogToolbarLayoutPlugin,
  StickyContainingBlockPlugin
];

const richTextPlugins = [
  ...defaultPlugins,
  Model3dPlugin,
  VideoPlugin,
  LiveComponentPlugin,
  EchartPlugin,
  TemplateVariablePlugin,
  TemplateConditionPlugin,
  TemplateLoopPlugin,
  FormCreatorPlugin,
  EmailStylePlugin
];

const defaultConfig = {
  toolbar: {
    items: [
      'undo',
      'redo',
      '|',
      'heading',
      'style',
      '|',
      'bold',
      'italic',
      'underline',
      'strikethrough',
      'link',
      'bulletedList',
      'numberedList',
      'todoList',
      'fontBackgroundColor',
      'fontColor',
      'fontSize',
      '|',
      'alignment',
      'pageBreak',
      'outdent',
      'indent',
      '|',
      'specialCharacters',
      'subscript',
      'superscript',
      '|',
      'imageUpload',
      'model3dUpload',
      'videoUpload',
      'insertLiveComponent',
      'insertEchart',
      'insertFormCreator',
      'blockQuote',
      'insertTable',
      'codeBlock',
      'htmlEmbed',
      'highlight',
      'horizontalLine',
      '|',
      'selectAll',
      'removeFormat',
      'sourceEditing'
    ]
  },
  list: {
    properties: {
      styles: true,
      startIndex: true,
      reversed: true
    }
  },
  style: {
    definitions: [
      // ── 标题类 ──
      {
        name: 'Headings',
        element: 'h2',
        classes: ['primary-part-title']
      },
      {
        name: 'Subheadings',
        element: 'h3',
        classes: ['part-title']
      },
      {
        name: 'Section Title',
        element: 'h2',
        classes: ['section-title']
      },
      {
        name: 'Underline Title',
        element: 'h3',
        classes: ['underline-title']
      },
      // ── 段落类 ──
      {
        name: 'Paragraph',
        element: 'p',
        classes: ['part-content']
      },
      {
        name: 'Lead Paragraph',
        element: 'p',
        classes: ['lead-paragraph']
      },
      {
        name: 'Small Text',
        element: 'p',
        classes: ['small-text']
      },
      {
        name: 'Centered Text',
        element: 'p',
        classes: ['centered-text']
      },
      {
        name: 'Right Aligned',
        element: 'p',
        classes: ['right-text']
      },
      {
        name: 'Indented Paragraph',
        element: 'p',
        classes: ['indented-paragraph']
      },
      {
        name: 'Drop Cap',
        element: 'p',
        classes: ['drop-cap']
      },
      // ── 卡片类 ──
      {
        name: 'Card',
        element: 'p',
        classes: ['card']
      },
      {
        name: 'Primary Card',
        element: 'p',
        classes: ['primary-card']
      },
      {
        name: 'Info Card',
        element: 'p',
        classes: ['info-card']
      },
      {
        name: 'Warning Card',
        element: 'p',
        classes: ['warning-card']
      },
      {
        name: 'Success Card',
        element: 'p',
        classes: ['success-card']
      },
      {
        name: 'Danger Card',
        element: 'p',
        classes: ['danger-card']
      },
      // ── 按钮类（行内）──
      {
        name: 'Primary Button (Rounded)',
        element: 'span',
        classes: ['btn-rounded-primary']
      },
      {
        name: 'Default Button (Rounded)',
        element: 'span',
        classes: ['btn-rounded-default']
      },
      {
        name: 'Danger Button (Rounded)',
        element: 'span',
        classes: ['btn-rounded-danger']
      },
      {
        name: 'Primary Button (Pill)',
        element: 'span',
        classes: ['btn-pill-primary']
      },
      {
        name: 'Default Button (Pill)',
        element: 'span',
        classes: ['btn-pill-default']
      },
      {
        name: 'Danger Button (Pill)',
        element: 'span',
        classes: ['btn-pill-danger']
      },
      // ── 行内类 ──
      {
        name: 'Keywords',
        element: 'span',
        classes: ['key-word']
      },
      {
        name: 'Highlight Mark',
        element: 'span',
        classes: ['highlight-mark']
      },
      {
        name: 'Code Inline',
        element: 'span',
        classes: ['code-inline']
      },
      {
        name: 'Tag Label',
        element: 'span',
        classes: ['tag-label']
      },
      {
        name: 'Underline Accent',
        element: 'span',
        classes: ['underline-accent']
      },
      {
        name: 'Strikethrough Dim',
        element: 'span',
        classes: ['strikethrough-dim']
      },
      // ── 引用类 ──
      {
        name: 'Block Quote Styled',
        element: 'blockquote',
        classes: ['styled-quote']
      },
      {
        name: 'Large Quote',
        element: 'blockquote',
        classes: ['large-quote']
      },
      // ── 列表类 ──
      {
        name: 'Checklist Styled',
        element: 'ul',
        classes: ['checklist-styled']
      },
      {
        name: 'Inline List',
        element: 'ul',
        classes: ['inline-list']
      },
      // ── 分隔线 ──
      {
        name: 'Thick Divider',
        element: 'hr',
        classes: ['thick-divider']
      },
      {
        name: 'Dotted Divider',
        element: 'hr',
        classes: ['dotted-divider']
      },
      // ── 图片 ──
      {
        name: 'Image Frame',
        element: 'figure',
        classes: ['image-frame']
      },
      // ── 表格 ──
      {
        name: 'Striped Table',
        element: 'figure',
        classes: ['striped-table']
      }
    ]
  },
  image: {
    toolbar: [
      'imageTextAlternative',
      'toggleImageCaption',
      'imageStyle:inline',
      'imageStyle:block',
      'imageStyle:side',
      '|',
      'resizeImage:25',
      'resizeImage:50',
      'resizeImage:75',
      'resizeImage:original',
      '|',
      'linkImage'
    ]
  },
  table: {
    contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells', 'tableCellProperties', 'tableProperties']
  },
  htmlSupport: {
    allow: [
      { name: 'div', classes: true, styles: true },
      // 模版里 logo 等常用 max-height/max-width；Image 插件默认可能丢掉 style
      {
        name: 'img',
        attributes: ['src', 'alt', 'width', 'height', 'style'],
        styles: true,
        classes: true
      },
      {
        name: 'div',
        classes: ['ck-model3d'],
        styles: true,
        attributes: true
      },
      {
        name: 'figure',
        classes: ['ck-echart'],
        styles: true,
        attributes: true
      },
      {
        name: 'div',
        classes: ['ck-echart-inner', 'ck-echart-viewer'],
        styles: true,
        attributes: ['data-echart-option']
      },
      {
        name: 'model-viewer',
        attributes: true,
        styles: true,
        classes: true
      },
      {
        name: 'figure',
        classes: ['ck-video'],
        styles: true,
        attributes: true
      },
      {
        name: 'video',
        attributes: ['src', 'controls', 'playsinline', 'preload', 'title', 'width', 'height'],
        styles: true,
        classes: true
      },
      {
        name: 'section',
        classes: ['component-box', 'ck-live-component'],
        styles: true,
        attributes: ['data-live-component']
      },
      {
        name: 'section',
        classes: ['component-box', 'ck-form-creator'],
        styles: true,
        attributes: ['data-form-creator-schema']
      }
    ]
  },
  modelUpload: {},
  videoUpload: {},
  liveComponent: {},
  formCreator: {},
  model3d: {
    toolbar: createDefaultMediaToolbar({
      stylePrefix: 'model3dStyle',
      resizePrefix: 'resizeModel3d'
    }),
    viewer: {
      cameraControls: true,
      autoRotate: true,
      loading: 'lazy'
    },
    preview: {
      enableFullscreen: true
    }
  },
  mediaVideo: {
    toolbar: createDefaultMediaToolbar({
      stylePrefix: 'mediaVideoStyle',
      resizePrefix: 'resizeMediaVideo'
    })
  },
  echart: {
    toolbar: createDefaultMediaToolbar({
      stylePrefix: 'echartStyle',
      resizePrefix: 'resizeEchart'
    })
  }
};

const CKEditorFieldViewInner = withLocale(
  ({
    className,
    style: customStyle,
    isMarkdown,
    config,
    plugins: customPlugins = [],
    locale: customLocale,
    uploadAdapter,
    liveComponent: liveComponentProp,
    formCreator: formCreatorProp,
    model3d: model3dProp,
    openCompareValueModal,
    openConditionEditorModal,
    markdownOptions,
    onBlur,
    onFocus,
    readOnly = false,
    ...props
  }) => {
    const { formatMessage } = useIntl();
    const ckeditorI18n = useMemo(() => buildCKEditorI18n(formatMessage), [formatMessage]);
    const [value, onChange] = useControlValue(props);
    const wrapperRef = useRef(null);
    const markdownRenderOptionsRef = useRef({});
    markdownRenderOptionsRef.current = markdownOptions || {};
    const measuredToolbarDropdownMaxWidth = useToolbarDropdownMaxWidth(wrapperRef);
    const contextLocale = useGlobalValue('locale');
    const themeToken = useGlobalValue('themeToken');
    const { apis } = usePreset();
    const locale = customLocale || contextLocale;
    const plugins = useMemo(() => {
      const basePlugins = isMarkdown ? defaultPlugins : richTextPlugins;
      const list = [
        ...basePlugins,
        ...customPlugins.filter(
          plugin =>
            !isMarkdown ||
            (plugin !== Model3dPlugin &&
              plugin !== VideoPlugin &&
              plugin !== LiveComponentPlugin &&
              plugin !== EchartPlugin &&
              plugin !== FormCreatorPlugin)
        )
      ];

      if (isMarkdown) {
        list.push(Markdown, MarkdownComponentsPlugin);
      }

      return list;
    }, [isMarkdown, customPlugins]);

    const liveComponentConfig = useMemo(
      () => resolveLiveComponentOptions(defaultConfig.liveComponent, config?.liveComponent, liveComponentProp),
      [config?.liveComponent, liveComponentProp]
    );

    const formCreatorConfig = useMemo(
      () => resolveFormCreatorOptions(defaultConfig.formCreator, config?.formCreator, formCreatorProp),
      [config?.formCreator, formCreatorProp]
    );

    const model3dConfig = useMemo(
      () =>
        resolveModel3dOptions(defaultConfig.model3d, config?.model3d, {
          ...model3dProp,
          preview: {
            ...(model3dProp?.preview || {}),
            i18n: ckeditorI18n
          }
        }),
      [config?.model3d, model3dProp, ckeditorI18n]
    );

    const editorConfig = useMemo(() => {
      const merged = merge({}, defaultConfig, config, {
        liveComponent: liveComponentConfig,
        formCreator: formCreatorConfig,
        model3d: { ...model3dConfig, i18n: ckeditorI18n },
        ckeditorI18n,
        hostThemeToken: themeToken,
        hostLocale: locale
      });

      // lodash.merge 会按索引合并数组，导致自定义 toolbar.items 无法整体替换默认项
      if (Array.isArray(config?.toolbar?.items)) {
        merged.toolbar = {
          ...merged.toolbar,
          items: config.toolbar.items
        };
      }

      // 同上：自定义 style.definitions 需整体替换（邮件模版等场景）
      if (Array.isArray(config?.style?.definitions)) {
        merged.style = {
          ...merged.style,
          definitions: config.style.definitions
        };
      }

      if (!isMarkdown) {
        merged.templateCondition = {
          ...(merged.templateCondition || {}),
          openCompareValueModal,
          openConditionEditorModal
        };
        return merged;
      }

      const toolbarItems = (merged.toolbar?.items ?? defaultConfig.toolbar.items).filter(
        item =>
          item !== 'model3dUpload' &&
          item !== 'videoUpload' &&
          item !== 'insertLiveComponent' &&
          item !== 'insertEchart' &&
          item !== 'insertFormCreator'
      );
      if (!toolbarItems.includes('insertMarkdownComponent')) {
        const codeBlockIndex = toolbarItems.indexOf('codeBlock');
        toolbarItems.splice(codeBlockIndex === -1 ? toolbarItems.length : codeBlockIndex + 1, 0, 'insertMarkdownComponent');
      }
      const {
        model3d: _model3d,
        modelUpload: _modelUpload,
        videoUpload: _videoUpload,
        mediaVideo: _mediaVideo,
        liveComponent: _liveComponent,
        formCreator: _formCreator,
        ...rest
      } = merged;

      return {
        ...rest,
        toolbar: {
          ...merged.toolbar,
          items: toolbarItems
        },
        // 函数形式避免 lodash.merge 深拷贝组件，且能读到最新的 markdownOptions
        markdownComponents: {
          getOptions: () => markdownRenderOptionsRef.current
        }
      };
    }, [isMarkdown, config, liveComponentConfig, formCreatorConfig, model3dConfig, ckeditorI18n, openCompareValueModal, openConditionEditorModal, themeToken, locale]);

    const editorData = useMemo(() => {
      if (isMarkdown) {
        return value;
      }
      // 与 data.set 补丁双保险：表格内含 img 的 Liquid if 先包成行内条件壳再交给编辑器
      return wrapLiquidConditionsForUpcast(normalizeBlockLoopHtml(value));
    }, [isMarkdown, value]);

    const wrapperStyle = useMemo(() => {
      if (!measuredToolbarDropdownMaxWidth) {
        return customStyle || undefined;
      }

      return {
        ...(customStyle || {}),
        '--ck-toolbar-dropdown-max-width': measuredToolbarDropdownMaxWidth
      };
    }, [customStyle, measuredToolbarDropdownMaxWidth]);

    return (
      <div ref={wrapperRef} className={classnames(className, style['editor'], { [style['is-read-only']]: readOnly })} style={wrapperStyle}>
        <CKEditor5
          editor={ClassicEditor}
          disabled={readOnly}
          data={editorData}
          config={merge({}, editorConfig, {
            licenseKey: 'GPL',
            plugins,
            ckeditorI18n,
            translations: [locale === 'zh-CN' ? coreTranslationsZh : coreTranslationsEn],
            uploadAdapter: Object.assign(
              {},
              {
                upload: apis?.file?.upload,
                uploadUrl: apis?.file?.uploadUrl
              },
              uploadAdapter
            ),
            ...(isMarkdown
              ? {}
              : {
                  modelUpload: Object.assign(
                    {},
                    {
                      upload: apis?.file?.upload
                    },
                    uploadAdapter,
                    config?.modelUpload
                  ),
                  videoUpload: Object.assign(
                    {},
                    {
                      upload: apis?.file?.upload
                    },
                    uploadAdapter,
                    config?.videoUpload
                  )
                })
          })}
          onChange={(event, editor) => {
            // 只读时编辑器加载内容也会触发 change（数据规范化），不回写外部值
            if (readOnly) {
              return;
            }
            const data = editor.getData();
            onChange(data);
          }}
          // 表单项默认在失焦时校验，不透传则校验提示出现后不会再消失
          onFocus={() => onFocus?.()}
          onBlur={() => onBlur?.()}
        />
      </div>
    );
  }
);

const CKEditorFieldView = props => <CKEditorFieldViewInner {...resolveCKEditorProps(props, FIELD_PRESET_KEYS)} />;

const isNumberValueType = valueType => valueType === 'number' || valueType === 'integer';
const isNumericCompareOperator = op => ['gt', 'gte', 'lt', 'lte'].includes(String(op || '').trim());
const operatorNeedsCompareValue = op => ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'].includes(String(op || '').trim());

const CKEditorField = createWithRemoteLoader({
  modules: [
    'components-core:FormInfo',
    'components-core:FormInfo@useFormModal',
    'components-core:FormInfo@TableList',
    'components-core:FormInfo@useGroup'
  ]
})(({ remoteModules, ...props }) => {
  const [FormInfo, useFormModal, TableList, useGroup] = remoteModules;
  const formModal = useFormModal();
  const TableListComponent = TableList || FormInfo?.TableList;
  const useGroupHook = typeof useGroup === 'function' ? useGroup : () => null;

  const openCompareValueModal = useRefCallback(({ title, defaultValue, valueType, onSubmit }) => {
    const { Input, InputNumber } = FormInfo.fields;
    const numeric = isNumberValueType(valueType);
    const ValueField = numeric ? InputNumber : Input;
    const initial =
      numeric && defaultValue !== '' && defaultValue != null && !Number.isNaN(Number(defaultValue))
        ? Number(defaultValue)
        : defaultValue ?? (numeric ? undefined : '');
    const modalApi = formModal({
      title: title || '比较值',
      size: 'small',
      zIndex: resolveNestedOverlayZIndex(),
      formProps: {
        data: { value: initial },
        onSubmit: data => {
          const raw = data?.value;
          onSubmit?.(raw == null || raw === '' ? '' : String(raw));
          modalApi.close();
        }
      },
      children: (
        <FormInfo
          column={1}
          list={[
            <ValueField
              name="value"
              label={title || '比较值'}
              rule="REQ"
              {...(numeric ? { style: { width: '100%' } } : null)}
            />
          ]}
        />
      )
    });
  });

  const openConditionEditorModal = useRefCallback(
    ({ title, data, variables, operators, operatorLabels, maxClauses, i18n, onSubmit }) => {
      const { Input, InputNumber, Select } = FormInfo.fields;
      const joinerLabel = i18n?.templateConditionJoinerLabel || '连接方式';
      const clausesLabel = i18n?.templateConditionClausesLabel || '条件列表';
      const addText = i18n?.templateConditionAddClause || '添加条件';
      const variableLabel = i18n?.templateConditionClauseSubject || '变量';
      const operatorLabel = i18n?.templateConditionClauseOperator || '算子';
      const valueLabel = i18n?.templateConditionValuePrompt || '比较值';

      const variableOptions = (variables || [])
        .filter(item => item?.name)
        .map(item => ({ label: item.label || item.name, value: item.name }));
      const valueTypeBySubject = Object.fromEntries(
        (variables || []).filter(item => item?.name).map(item => [item.name, item.valueType || item.type || null])
      );
      const operatorOptions = (operators || []).map(op => ({
        label: operatorLabels?.[op] || op,
        value: op
      }));
      const joinerOptions = [
        { label: i18n?.templateConditionJoinerAnd || '且', value: 'and' },
        { label: i18n?.templateConditionJoinerOr || '或', value: 'or' }
      ];

      const toClauseValue = (value, numeric) => {
        if (value == null || value === '') {
          return numeric ? undefined : '';
        }
        if (numeric) {
          const n = Number(value);
          return Number.isNaN(n) ? undefined : n;
        }
        return String(value);
      };

      const initialClauses = Array.isArray(data?.clauses) && data.clauses.length
        ? data.clauses.map(item => {
            const subject = item.subject || variableOptions[0]?.value || '';
            const operator = item.operator || 'filled';
            return {
              subject,
              operator,
              value: toClauseValue(item.value, isNumericCompareOperator(operator))
            };
          })
        : [
            {
              subject: variableOptions[0]?.value || '',
              operator: 'filled',
              value: ''
            }
          ];

      /**
       * 比较值按算子切换：大于/小于类 InputNumber，等于/不等于 Input，其余（为真/为假/有值/空值）不显示。
       * 自己订阅 form:field:set-value，不依赖 TableList 是否重造 list。
       */
      const ClauseCompareValue = ({ name, label, namePrefix }) => {
        const group = useGroupHook();
        const formCtx = FormInfo.useFormContext() || {};
        const { openApi, emitter } = formCtx;
        const [, setTick] = useState(0);
        useEffect(() => {
          if (!emitter?.addListener) {
            return undefined;
          }
          const refresh = () => setTick(n => n + 1);
          const tokens = ['form:field:set-value', 'form:set-fields', 'form:reset'].map(eventName =>
            emitter.addListener(eventName, refresh)
          );
          return () => {
            tokens.forEach(token => token && token.remove());
          };
        }, [emitter]);

        const index = namePrefix != null ? 0 : Number.isInteger(group?.index) ? group.index : 0;
        const fromForm = openApi?.data?.clauses?.[index] || {};
        const fallback = initialClauses[index] || initialClauses[0] || {};
        const subject = fromForm.subject || fallback.subject || '';
        const operator = String(fromForm.operator || fallback.operator || '').trim();
        const valueType = valueTypeBySubject[subject];
        const needsValue = valueType !== 'boolean' && operatorNeedsCompareValue(operator);
        if (!needsValue) {
          return null;
        }
        if (isNumericCompareOperator(operator) && InputNumber) {
          return <InputNumber name={name} label={label} rule="REQ" mode="spinner" style={{ width: '100%' }} />;
        }
        return <Input name={name} label={label} rule="REQ" />;
      };

      const ConditionEditorBody = () => (
        <Fragment>
          <FormInfo
            column={1}
            list={[
              <Select name="joiner" label={joinerLabel} rule="REQ" options={joinerOptions} />
            ]}
          />
          {TableListComponent ? (
            <TableListComponent
              name="clauses"
              title={clausesLabel}
              minLength={1}
              maxLength={maxClauses || 5}
              addText={addText}
              list={[
                <Select name="subject" fieldKey="subject" label={variableLabel} rule="REQ" options={variableOptions} />,
                <Select name="operator" fieldKey="operator" label={operatorLabel} rule="REQ" options={operatorOptions} />,
                <ClauseCompareValue name="value" fieldKey="value" label={valueLabel} />
              ]}
            />
          ) : (
            <FormInfo
              title={clausesLabel}
              column={1}
              list={[
                <Select name="clauses.0.subject" label={variableLabel} rule="REQ" options={variableOptions} />,
                <Select name="clauses.0.operator" label={operatorLabel} rule="REQ" options={operatorOptions} />,
                <ClauseCompareValue name="clauses.0.value" label={valueLabel} namePrefix="clauses.0" />
              ]}
            />
          )}
        </Fragment>
      );

      const modalApi = formModal({
        title: title || i18n?.templateConditionEdit || '编辑条件',
        size: 'default',
        zIndex: resolveNestedOverlayZIndex(),
        formProps: {
          data: {
            joiner: data?.joiner === 'or' ? 'or' : 'and',
            clauses: initialClauses
          },
          onSubmit: formData => {
            const clauses = (Array.isArray(formData?.clauses) ? formData.clauses : [])
              .map(item => {
                const operator = item?.operator || 'filled';
                const subject = String(item?.subject || '').trim();
                const needsValue =
                  valueTypeBySubject[subject] !== 'boolean' && operatorNeedsCompareValue(operator);
                return {
                  subject,
                  operator,
                  needsValue,
                  value: needsValue ? (item?.value == null ? '' : String(item.value)) : ''
                };
              })
              .filter(item => item.subject);
            if (!clauses.length) {
              return false;
            }
            const missingValue = clauses.find(item => item.needsValue && !String(item.value || '').trim());
            if (missingValue) {
              message.error(i18n?.templateConditionValueRequired || '请填写比较值');
              return false;
            }
            onSubmit?.({
              joiner: formData?.joiner === 'or' ? 'or' : 'and',
              clauses: clauses.map(({ needsValue, ...item }) => item)
            });
            modalApi.close();
          }
        },
        children: <ConditionEditorBody />
      });
    }
  );

  return (
    <CKEditorFieldView
      {...props}
      openCompareValueModal={openCompareValueModal}
      openConditionEditorModal={openConditionEditorModal}
    />
  );
});

const CKEditor = createWithRemoteLoader({
  modules: ['components-core:FormInfo@hooks']
})(({ remoteModules, ...props }) => {
  const [hooks] = remoteModules;
  const { useDecorator } = hooks;
  const render = useDecorator(Object.assign({}, props));
  return render(CKEditorField);
});

CKEditor.Field = CKEditorField;

const CKContent = rawProps => {
  const {
    className,
    children,
    isMarkdown,
    markdownOptions,
    liveComponent: liveComponentProp,
    formCreator: formCreatorProp,
    model3d: model3dProp
  } = resolveCKEditorProps(rawProps, CONTENT_PRESET_KEYS);
  const ref = useRef(null);
  const themeToken = useGlobalValue('themeToken');
  const locale = useGlobalValue('locale');
  const liveComponentOptions = useMemo(
    () => Object.assign({}, resolveLiveComponentOptions(liveComponentProp), { themeToken, locale }),
    [liveComponentProp, themeToken, locale]
  );
  const formCreatorOptions = useMemo(
    () => Object.assign({}, resolveFormCreatorOptions(formCreatorProp), { themeToken, locale }),
    [formCreatorProp, themeToken, locale]
  );
  const model3dOptions = useMemo(() => resolveModel3dOptions(model3dProp), [model3dProp]);

  useLayoutEffect(() => {
    const container = ref.current;

    if (!container) {
      return;
    }

    let cancelled = false;

    container.querySelectorAll('figure.ck-video').forEach(syncContentVideoLayout);
    enhanceLiveComponentContentPreview(container, liveComponentOptions);
    enhanceEchartContentPreview(container);
    enhanceFormCreatorContentPreview(container, formCreatorOptions);

    const setupModel3dPreview = () => {
      if (cancelled) {
        return;
      }

      const liveContainer = ref.current;

      if (!liveContainer) {
        return;
      }

      liveContainer.querySelectorAll('figure.ck-model3d, .ck-model3d').forEach(figure => {
        const modelViewer = figure.querySelector('model-viewer');

        if (!modelViewer) {
          return;
        }

        const height =
          model3dOptions.height ||
          figure.style.height ||
          figure.querySelector('.ck-model3d-viewer')?.style.height ||
          figure.querySelector('.ck-model3d')?.style.height ||
          modelViewer.style.height ||
          '400px';

        const host = figure.querySelector('.ck-model3d-viewer') || figure.querySelector('.ck-model3d') || figure;

        if (typeof customElements !== 'undefined' && customElements.upgrade) {
          customElements.upgrade(modelViewer);
        }

        if (model3dOptions.viewer && Object.keys(model3dOptions.viewer).length > 0) {
          applyModelViewerOptions(modelViewer, model3dOptions.viewer);
        }

        syncModelViewerLayout(host, modelViewer, height);
      });

      enhanceModel3dContentPreview(liveContainer, model3dOptions);
    };

    if (container.querySelector('model-viewer')) {
      whenModelViewerReady().then(setupModel3dPreview);
    }

    return () => {
      cancelled = true;
      teardownModel3dContentPreview(container);
      teardownLiveComponentContentPreview(container);
      teardownEchartContentPreview(container);
      teardownFormCreatorContentPreview(container);
    };
  }, [children, liveComponentOptions, formCreatorOptions, model3dOptions]);

  if (isMarkdown) {
    return (
      <MarkdownComponentsView className={className} components={markdownOptions?.components} variables={markdownOptions?.variables}>
        {children}
      </MarkdownComponentsView>
    );
  }

  return <div ref={ref} className={classnames('ck ck-content', className)} dangerouslySetInnerHTML={{ __html: children }} />;
};

CKEditor.Content = CKContent;
CKEditor.preset = preset;

export { formatToolbarDropdownMaxWidth, getToolbarDropdownMaxWidthStyle, useToolbarDropdownMaxWidth } from './toolbarDropdownMaxWidth';
export { default as preset, getCKEditorPreset } from './preset';
export { EMAIL_STYLE_DEFINITIONS, EMAIL_TOOLBAR_ITEMS, EMAIL_STYLE_CSS } from './emailStyles';
export { toEmailHtml } from './emailExport';
export {
  resolveTemplateConditionSettings,
  unwrapTemplateConditionSpans,
  wrapLiquidConditionsForUpcast,
  findUnbalancedTemplateTags,
  validateTemplateHtml,
  buildConditionExpression,
  formatConditionBadge,
  findConditionMatches
} from './TemplateConditionPlugin/conditionSyntax';
export {
  resolveTemplateLoopSettings,
  unwrapTemplateLoopSpans,
  findForMatches
} from './TemplateLoopPlugin/loopSyntax';

export default CKEditor;
