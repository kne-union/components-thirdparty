import { Plugin, Command, Widget, toWidget, createDropdown, addListToDropdown, Collection, ViewModel } from 'ckeditor5';
import {
  KIND_RAW,
  TEMPLATE_VARIABLE_CLASS,
  TEMPLATE_VARIABLE_KIND_ATTR,
  TEMPLATE_VARIABLE_LABEL_ATTR,
  TEMPLATE_VARIABLE_MODEL,
  TEMPLATE_VARIABLE_NAME_ATTR,
  VARIABLE_PATH_RE
} from './constants';
import templateVariableIcon from './icon';
import bindDialogFloatingDropdown from '../dialogFloatingDropdown';
import ensureTextPosition from '../shared/ensureTextPosition';
import {
  buildNestedScopedVariables,
  findEnclosingLoop,
  focusLoopThenForInsert,
  isLoopElement,
  resolveLoopScopedLabel
} from '../TemplateLoopPlugin/loopContext';
import {
  findTemplateMatches,
  normalizeVariableKind,
  resolveStyleValue,
  resolveTemplateVariableSettings,
  resolveVariableLabel,
  unwrapTemplateVariableSpans,
  wrapVariable
} from './templateSyntax';

const getSettings = editor => {
  const loopVariables = editor.config.get('templateLoop')?.variables;
  return {
    ...resolveTemplateVariableSettings(editor.config.get('templateVariable') || {}),
    loopVariables: Array.isArray(loopVariables) ? loopVariables : []
  };
};

const normalizeKind = normalizeVariableKind;

const canInsertTemplateVariableAt = (model, selection) => {
  const selected = selection.getSelectedElement();
  if (isLoopElement(selected)) {
    return true;
  }
  const parent = selection.focus?.parent;
  return !!parent && model.schema.checkChild(parent, TEMPLATE_VARIABLE_MODEL);
};

const createEditingView = (modelElement, { writer }, i18n, settings) => {
  const name = modelElement.getAttribute('name') || '';
  const storedLabel = modelElement.getAttribute('label');
  const label =
    (storedLabel && storedLabel !== name ? storedLabel : null) ||
    resolveLoopScopedLabel(modelElement, name, { variables: settings.loopVariables, i18n }) ||
    name;
  const kind = normalizeKind(modelElement.getAttribute('kind'));
  const className = `${TEMPLATE_VARIABLE_CLASS} ${TEMPLATE_VARIABLE_CLASS}--${kind}`;

  const labelView = writer.createUIElement('span', { class: `${TEMPLATE_VARIABLE_CLASS}__label` }, function (domDocument) {
    const domElement = this.toDomElement(domDocument);
    domElement.textContent = label;
    return domElement;
  });

  const span = writer.createContainerElement(
    'span',
    {
      class: className,
      [TEMPLATE_VARIABLE_NAME_ATTR]: name,
      [TEMPLATE_VARIABLE_KIND_ATTR]: kind,
      [TEMPLATE_VARIABLE_LABEL_ATTR]: label
    },
    [labelView]
  );

  return toWidget(span, writer, {
    label: i18n.templateVariableWidgetLabel || '模版变量'
  });
};

const createDataView = (modelElement, { writer }) => {
  const name = modelElement.getAttribute('name') || '';
  const label = modelElement.getAttribute('label') || name;
  const kind = normalizeKind(modelElement.getAttribute('kind'));
  const text = wrapVariable(name, kind);

  const span = writer.createContainerElement('span', {
    class: `${TEMPLATE_VARIABLE_CLASS} ${TEMPLATE_VARIABLE_CLASS}--${kind}`,
    [TEMPLATE_VARIABLE_NAME_ATTR]: name,
    [TEMPLATE_VARIABLE_KIND_ATTR]: kind,
    [TEMPLATE_VARIABLE_LABEL_ATTR]: label
  });

  writer.insert(writer.createPositionAt(span, 0), writer.createText(text));
  return span;
};

const isTemplateVariableSpan = viewElement => viewElement.is('element', 'span') && viewElement.hasClass(TEMPLATE_VARIABLE_CLASS);

class InsertTemplateVariableCommand extends Command {
  execute({ name, label, kind } = {}) {
    if (!name || !VARIABLE_PATH_RE.test(String(name).trim())) {
      return;
    }

    const editor = this.editor;
    const settings = getSettings(editor);
    const normalizedKind = normalizeKind(kind);
    const resolvedLabel = label || resolveVariableLabel(name, normalizedKind, settings.variables);

    editor.model.change(writer => {
      const selection = editor.model.document.selection;
      const selected = selection.getSelectedElement();
      // 整块选中循环时，插入点落到 then，否则变量插不进去
      if (isLoopElement(selected)) {
        focusLoopThenForInsert(writer, selected);
      }

      const element = writer.createElement(TEMPLATE_VARIABLE_MODEL, {
        name: String(name).trim(),
        label: resolvedLabel,
        kind: normalizedKind
      });
      editor.model.insertObject(element, null, null, { setSelection: 'after' });
    });
  }

  refresh() {
    const editor = this.editor;
    const model = editor.model;
    const selection = model.document.selection;
    const settings = getSettings(editor);
    const loop = findEnclosingLoop(selection);
    const hasVariables = settings.variables.some(item => item?.name) || !!loop;
    this.isEnabled = hasVariables && canInsertTemplateVariableAt(model, selection) && !editor.isReadOnly;
  }
}

class TemplateVariableEditing extends Plugin {
  static get pluginName() {
    return 'TemplateVariableEditing';
  }

  static get requires() {
    return [Widget];
  }

  init() {
    const editor = this.editor;

    editor.model.schema.register(TEMPLATE_VARIABLE_MODEL, {
      inheritAllFrom: '$inlineObject',
      allowAttributes: ['name', 'label', 'kind']
    });

    this._defineConverters();
    this._patchGetData();
    this._registerInlineObjectMatchers();
    this._resolveEditingStyleVariables();
  }

  /**
   * 样式 / 部分属性里的变量在编辑区按 previewData 显示（getData 仍保留原变量）：
   * - style：如 background-color:{{themeColor}}（非法 CSS 会被浏览器丢掉）
   * - src / href：如 img src="{{ logoUrl | raw }}"（否则编辑区裂图）
   */
  _resolveEditingStyleVariables() {
    const editor = this.editor;
    const view = editor.editing.view;
    const ATTRS = ['src', 'href'];
    view.document.registerPostFixer(writer => {
      const settings = getSettings(editor);
      let changed = false;
      for (const root of view.document.roots) {
        for (const { item } of view.createRangeIn(root)) {
          if (!item.is('element')) {
            continue;
          }
          for (const name of item.getStyleNames()) {
            const value = item.getStyle(name);
            const resolved = resolveStyleValue(value, settings);
            if (resolved !== value) {
              writer.setStyle(name, resolved, item);
              changed = true;
            }
          }
          for (const name of ATTRS) {
            if (!item.hasAttribute(name)) {
              continue;
            }
            const value = item.getAttribute(name);
            const resolved = resolveStyleValue(value, settings);
            if (resolved !== value) {
              writer.setAttribute(name, resolved, item);
              changed = true;
            }
          }
        }
      }
      return changed;
    });
  }

  _registerInlineObjectMatchers() {
    const editor = this.editor;
    const matcher = element => {
      if (element?.classList?.contains(TEMPLATE_VARIABLE_CLASS)) {
        return { name: true };
      }
      return null;
    };

    editor.data.htmlProcessor.domConverter.registerInlineObjectMatcher(matcher);
    editor.editing.view.domConverter.registerInlineObjectMatcher(matcher);
  }

  _patchGetData() {
    const data = this.editor.data;
    const originalGet = data.get.bind(data);

    data.get = options => unwrapTemplateVariableSpans(originalGet(options));
  }

  _defineConverters() {
    const editor = this.editor;

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_VARIABLE_MODEL,
      view: (modelElement, conversionApi) => {
        const i18n = editor.config.get('ckeditorI18n') || {};
        return createEditingView(modelElement, conversionApi, i18n, getSettings(editor));
      }
    });

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_VARIABLE_MODEL,
      view: (modelElement, conversionApi) => createDataView(modelElement, conversionApi)
    });

    editor.conversion.for('upcast').elementToElement({
      view: viewElement => {
        if (!isTemplateVariableSpan(viewElement)) {
          return null;
        }
        return { name: true };
      },
      model: (viewElement, { writer }) => {
        const settings = getSettings(editor);
        const name =
          viewElement.getAttribute(TEMPLATE_VARIABLE_NAME_ATTR) ||
          String(viewElement.getChild(0)?.data || '')
            .replace(/^\{\{\s*|\s*(?:\|\s*raw\s*)?\}\}$/g, '')
            .trim();
        const kind = normalizeKind(viewElement.getAttribute(TEMPLATE_VARIABLE_KIND_ATTR));
        const label = viewElement.getAttribute(TEMPLATE_VARIABLE_LABEL_ATTR) || resolveVariableLabel(name, kind, settings.variables);

        return writer.createElement(TEMPLATE_VARIABLE_MODEL, { name, label, kind });
      }
    });

    editor.conversion.for('upcast').add(dispatcher => {
      dispatcher.on(
        'text',
        (evt, data, conversionApi) => {
          const { consumable, writer, schema } = conversionApi;
          const viewItem = data.viewItem;

          if (!consumable.test(viewItem)) {
            return;
          }

          const text = viewItem.data;
          const settings = getSettings(editor);
          const matches = findTemplateMatches(text);

          if (!matches.length) {
            return;
          }

          const textPosition = schema.checkChild(data.modelCursor, '$text') || schema.checkChild(data.modelCursor, 'paragraph');
          if (!textPosition || !consumable.consume(viewItem)) {
            return;
          }

          let modelCursor = ensureTextPosition(data.modelCursor, conversionApi);
          let modelRangeStart = null;
          let lastRange = null;
          let offset = 0;

          const insertText = value => {
            if (!value) {
              return;
            }
            if (!schema.checkChild(modelCursor, '$text')) {
              return;
            }
            const node = writer.createText(value);
            writer.insert(node, modelCursor);
            const range = writer.createRange(modelCursor, modelCursor.getShiftedBy(node.offsetSize));
            modelCursor = range.end;
            if (!modelRangeStart) {
              modelRangeStart = range.start;
            }
            lastRange = range;
          };

          const insertVariable = match => {
            if (!schema.checkChild(modelCursor.parent, TEMPLATE_VARIABLE_MODEL)) {
              insertText(match.raw);
              return;
            }
            const label = resolveVariableLabel(match.name, match.kind, settings.variables);
            const element = writer.createElement(TEMPLATE_VARIABLE_MODEL, {
              name: match.name,
              label,
              kind: match.kind
            });
            writer.insert(element, modelCursor);
            const range = writer.createRangeOn(element);
            modelCursor = range.end;
            if (!modelRangeStart) {
              modelRangeStart = range.start;
            }
            lastRange = range;
          };

          for (const match of matches) {
            insertText(text.slice(offset, match.start));
            insertVariable(match);
            offset = match.end;
          }
          insertText(text.slice(offset));

          if (modelRangeStart && lastRange) {
            data.modelRange = writer.createRange(modelRangeStart, lastRange.end);
            data.modelCursor = lastRange.end;
          }

          evt.stop();
        },
        { priority: 'high' }
      );
    });
  }
}

class TemplateVariableUI extends Plugin {
  static get pluginName() {
    return 'TemplateVariableUI';
  }

  init() {
    const editor = this.editor;

    editor.commands.add('insertTemplateVariable', new InsertTemplateVariableCommand(editor));

    editor.ui.componentFactory.add('insertTemplateVariable', locale => {
      const dropdown = createDropdown(locale);
      const command = editor.commands.get('insertTemplateVariable');
      const items = new Collection();

      dropdown.class = 'ck-template-variable-dropdown';
      dropdown.buttonView.set({
        label: (editor.config.get('ckeditorI18n') || {}).templateVariableLabel || '变量',
        icon: templateVariableIcon,
        withText: true,
        tooltip: true,
        class: 'ck-template-insert-button'
      });

      dropdown.bind('isEnabled').to(command, 'isEnabled');

      const rebuildItems = () => {
        const i18n = editor.config.get('ckeditorI18n') || {};
        const settings = getSettings(editor);
        const loop = findEnclosingLoop(editor.model.document.selection);
        let index = 0;

        items.clear();

        const addEntry = ({ name, label, widgetLabel, kind }) => {
          const normalizedKind = normalizeKind(kind);
          const kindSuffix =
            normalizedKind === KIND_RAW
              ? i18n.templateVariableKindRaw || '原样HTML'
              : i18n.templateVariableKindInterpolate || '插值';
          items.add({
            type: 'button',
            model: new ViewModel({
              withText: true,
              label: `${label} (${kindSuffix})`,
              name,
              kind: normalizedKind,
              variableLabel: widgetLabel || label,
              _index: index++
            })
          });
        };

        const addDisabledLabel = text => {
          items.add({
            type: 'button',
            model: new ViewModel({
              withText: true,
              label: text,
              isEnabled: false,
              _index: index++
            })
          });
        };

        if (loop) {
          const scoped = buildNestedScopedVariables(loop, {
            variables: settings.loopVariables,
            i18n
          });
          if (scoped.length) {
            addDisabledLabel(i18n.templateLoopScopedGroup || '—— 循环内 ——');
            scoped.forEach(addEntry);
          }
          addDisabledLabel(i18n.templateVariableGlobalGroup || '—— 模版变量 ——');
        }

        settings.variables.forEach(item => {
          if (!item?.name) {
            return;
          }
          addEntry({
            name: item.name,
            label: item.label || item.name,
            kind: item.kind,
            group: 'global'
          });
        });

        if (!items.length) {
          addDisabledLabel(i18n.templateVariableEmpty || '未配置变量列表');
        }
      };

      rebuildItems();
      addListToDropdown(dropdown, items);
      bindDialogFloatingDropdown(dropdown, editor, 'ck-template-variable-panel');

      // 打开时按当前是否在循环内重算可插入项（含 item.* / forloop.*）
      this.listenTo(dropdown, 'change:isOpen', (evt, name, isOpen) => {
        if (isOpen) {
          rebuildItems();
        }
      });

      this.listenTo(dropdown, 'execute', evt => {
        const { name, kind, variableLabel, isEnabled } = evt.source;
        if (isEnabled === false || !name) {
          return;
        }
        editor.execute('insertTemplateVariable', {
          name,
          label: variableLabel,
          kind
        });
        editor.editing.view.focus();
      });

      return dropdown;
    });
  }
}

class TemplateVariablePlugin extends Plugin {
  static get pluginName() {
    return 'TemplateVariable';
  }

  static get requires() {
    return [TemplateVariableEditing, TemplateVariableUI];
  }
}

export default TemplateVariablePlugin;
export {
  InsertTemplateVariableCommand,
  TemplateVariableEditing,
  TemplateVariableUI,
  resolveTemplateVariableSettings,
  wrapVariable,
  unwrapTemplateVariableSpans
};
