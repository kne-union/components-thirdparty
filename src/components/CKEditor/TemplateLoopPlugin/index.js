import {
  Plugin,
  Command,
  Widget,
  toWidget,
  toWidgetEditable,
  WidgetToolbarRepository,
  createDropdown,
  addListToDropdown,
  Collection,
  ViewModel,
  ButtonView
} from 'ckeditor5';
import bindDialogFloatingDropdown, { bindDialogBalloonToolbar } from '../dialogFloatingDropdown';
import {
  DEFAULT_LOOP_ITEM,
  ELSE_SEP_TEXT,
  LAYOUT_BLOCK,
  LAYOUT_INLINE,
  TEMPLATE_LOOP_BADGE_MODEL,
  TEMPLATE_LOOP_BLOCK_MODEL,
  TEMPLATE_LOOP_CLASS,
  TEMPLATE_LOOP_COLLECTION_ATTR,
  TEMPLATE_LOOP_ELSE_MODEL,
  TEMPLATE_LOOP_ELSE_SEP_MODEL,
  TEMPLATE_LOOP_HAS_ELSE_ATTR,
  TEMPLATE_LOOP_ITEM_ATTR,
  TEMPLATE_LOOP_LAYOUT_ATTR,
  TEMPLATE_LOOP_MODEL,
  TEMPLATE_LOOP_THEN_MODEL
} from './constants';
import templateLoopIcon from './icon';
import {
  buildLoopModelAttributes,
  findForMatches,
  formatForBadge,
  LIQUID_FOR_OPEN_RE,
  readLoopFromAttributes,
  readLoopFromModel,
  resolveTemplateLoopSettings,
  unwrapTemplateLoopSpans
} from './loopSyntax';
import { findTemplateMatches, normalizeVariableKind, resolveTemplateVariableSettings, resolveVariableLabel } from '../TemplateVariablePlugin/templateSyntax';
import { TEMPLATE_VARIABLE_MODEL } from '../TemplateVariablePlugin/constants';
import ensureTextPosition from '../shared/ensureTextPosition';

const getLoopSettings = editor =>
  resolveTemplateLoopSettings(editor.config.get('templateLoop') || {}, editor.config.get('templateVariable') || {});

const getVariableSettings = editor => resolveTemplateVariableSettings(editor.config.get('templateVariable') || {});

const boolAttr = value => (value === true || value === 'true' ? 'true' : 'false');

const isLoopElement = node => node?.is?.('element', TEMPLATE_LOOP_MODEL) || node?.is?.('element', TEMPLATE_LOOP_BLOCK_MODEL);

const loopShellAttributes = modelElement => {
  const layout = modelElement.is('element', TEMPLATE_LOOP_BLOCK_MODEL) || modelElement.getAttribute('layout') === LAYOUT_BLOCK ? LAYOUT_BLOCK : LAYOUT_INLINE;
  const className = layout === LAYOUT_BLOCK ? `${TEMPLATE_LOOP_CLASS} ${TEMPLATE_LOOP_CLASS}--block` : TEMPLATE_LOOP_CLASS;
  const item = modelElement.getAttribute('item') || DEFAULT_LOOP_ITEM;
  const collection = modelElement.getAttribute('collection') || '';
  return {
    class: className,
    [TEMPLATE_LOOP_ITEM_ATTR]: item,
    [TEMPLATE_LOOP_COLLECTION_ATTR]: collection,
    [TEMPLATE_LOOP_HAS_ELSE_ATTR]: boolAttr(modelElement.getAttribute('hasElse')),
    [TEMPLATE_LOOP_LAYOUT_ATTR]: layout
  };
};

const bindLoopLayoutAttribute = (editor, conversionType) => {
  editor.conversion.for(conversionType).add(dispatcher => {
    dispatcher.on(`attribute:layout:${TEMPLATE_LOOP_MODEL}`, (evt, data, conversionApi) => {
      const viewElement = conversionApi.mapper.toViewElement(data.item);
      if (!viewElement) {
        return;
      }
      const writer = conversionApi.writer;
      const block = data.attributeNewValue === LAYOUT_BLOCK;
      if (block) {
        writer.addClass(`${TEMPLATE_LOOP_CLASS}--block`, viewElement);
      } else {
        writer.removeClass(`${TEMPLATE_LOOP_CLASS}--block`, viewElement);
      }
      writer.setAttribute(TEMPLATE_LOOP_LAYOUT_ATTR, block ? LAYOUT_BLOCK : LAYOUT_INLINE, viewElement);
    });
  });
};

const requestLoopEditor = (editor, loop) => {
  const i18n = editor.config.get('ckeditorI18n') || {};
  const settings = getLoopSettings(editor);
  const open = settings.openLoopEditorModal;
  if (!loop) {
    return;
  }

  const data = readLoopFromModel(loop);

  if (typeof open !== 'function') {
    if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
      const next = window.prompt(i18n.templateLoopCollectionPrompt || '集合变量', data.collection);
      if (next != null) {
        editor.execute('updateTemplateLoop', { collection: String(next).trim() });
        editor.editing.view.focus();
      }
    }
    return;
  }

  open({
    title: i18n.templateLoopEdit || '编辑循环',
    data: { item: data.item, collection: data.collection },
    variables: settings.variables,
    i18n,
    onSubmit: next => {
      editor.execute('updateTemplateLoop', next);
      editor.editing.view.focus();
    }
  });
};

const syncLoopBadge = (writer, badge, loopState, variables = []) => {
  writer.remove(writer.createRangeIn(badge));
  const text = formatForBadge({ item: loopState.item, collection: loopState.collection }, variables);
  writer.insert(writer.createText(text), badge);
};

const readBadgeSignature = badge =>
  Array.from(badge.getChildren())
    .map(child => (child.is('$text') ? child.data : ''))
    .join('');

const expectedBadgeSignature = (loopState, variables = []) => formatForBadge(loopState, variables);

const createLoopElement = (writer, { item, collection, hasElse, layout, thenNodes, elseNodes, elseSepText, variables }) => {
  const attrs = buildLoopModelAttributes({ item, collection, hasElse: !!hasElse });
  if (layout === LAYOUT_BLOCK) {
    attrs.layout = LAYOUT_BLOCK;
  }
  const loop = writer.createElement(layout === LAYOUT_BLOCK ? TEMPLATE_LOOP_BLOCK_MODEL : TEMPLATE_LOOP_MODEL, attrs);

  const badge = writer.createElement(TEMPLATE_LOOP_BADGE_MODEL);
  syncLoopBadge(writer, badge, attrs, variables || []);
  writer.append(badge, loop);

  const thenEl = writer.createElement(TEMPLATE_LOOP_THEN_MODEL);
  if (layout === LAYOUT_BLOCK) {
    const paragraph = writer.createElement('paragraph');
    if (thenNodes?.length) {
      thenNodes.forEach(node => writer.append(node, paragraph));
    }
    writer.append(paragraph, thenEl);
  } else if (thenNodes?.length) {
    thenNodes.forEach(node => writer.append(node, thenEl));
  } else {
    writer.insert(writer.createText(''), thenEl);
  }
  writer.append(thenEl, loop);

  if (hasElse) {
    const sep = writer.createElement(TEMPLATE_LOOP_ELSE_SEP_MODEL);
    writer.insert(writer.createText(elseSepText || ELSE_SEP_TEXT), sep);
    writer.append(sep, loop);

    const elseEl = writer.createElement(TEMPLATE_LOOP_ELSE_MODEL);
    if (layout === LAYOUT_BLOCK) {
      const paragraph = writer.createElement('paragraph');
      if (elseNodes?.length) {
        elseNodes.forEach(node => writer.append(node, paragraph));
      }
      writer.append(paragraph, elseEl);
    } else if (elseNodes?.length) {
      elseNodes.forEach(node => writer.append(node, elseEl));
    }
    writer.append(elseEl, loop);
  }

  return loop;
};

const ELSE_TOKEN = '{% else %}';
const CLOSE_TOKEN = '{% endfor %}';

const collectLoopBranchNodes = viewElement => {
  const thenNodes = [];
  const elseNodes = [];
  let phase = 'pre';

  const pushText = (bucket, text) => {
    if (text && text.trim()) {
      bucket.push(text);
    }
  };

  for (const child of Array.from(viewElement.getChildren())) {
    if (child.is?.('element') && (child.hasClass(`${TEMPLATE_LOOP_CLASS}__badge`) || child.hasClass(`${TEMPLATE_LOOP_CLASS}__else-sep`))) {
      continue;
    }
    if (child.is?.('element') && child.hasClass(`${TEMPLATE_LOOP_CLASS}__then`)) {
      Array.from(child.getChildren()).forEach(node => thenNodes.push(node));
      phase = 'then';
      continue;
    }
    if (child.is?.('element') && child.hasClass(`${TEMPLATE_LOOP_CLASS}__else`)) {
      Array.from(child.getChildren()).forEach(node => elseNodes.push(node));
      phase = 'else';
      continue;
    }

    if (child.is?.('$text')) {
      let data = child.data || '';
      if (phase === 'pre') {
        const matched = data.match(LIQUID_FOR_OPEN_RE);
        if (!matched) {
          continue;
        }
        data = data.slice(matched.index + matched[0].length);
        phase = 'then';
      }
      if (phase === 'then' && data.includes(ELSE_TOKEN)) {
        const index = data.indexOf(ELSE_TOKEN);
        pushText(thenNodes, data.slice(0, index));
        data = data.slice(index + ELSE_TOKEN.length);
        phase = 'else';
      }
      if ((phase === 'then' || phase === 'else') && data.includes(CLOSE_TOKEN)) {
        const index = data.indexOf(CLOSE_TOKEN);
        pushText(phase === 'then' ? thenNodes : elseNodes, data.slice(0, index));
        phase = 'done';
        continue;
      }
      if (phase === 'then') {
        pushText(thenNodes, data);
      } else if (phase === 'else') {
        pushText(elseNodes, data);
      }
      continue;
    }

    if (phase === 'then') {
      thenNodes.push(child);
    } else if (phase === 'else') {
      elseNodes.push(child);
    }
  }

  return { thenNodes, elseNodes };
};

const fillBlockBranch = (editor, conversionApi, branch, nodes) => {
  if (!branch) {
    return;
  }
  const writer = conversionApi.writer;
  const variableSettings = getVariableSettings(editor);
  writer.remove(writer.createRangeIn(branch));
  let cursor = writer.createPositionAt(branch, 0);

  const insertText = (paragraph, value) => {
    const matches = findTemplateMatches(value);
    if (!matches.length) {
      writer.insert(writer.createText(value), paragraph, 0);
      return;
    }
    let offset = 0;
    let position = writer.createPositionAt(paragraph, 0);
    matches.forEach(match => {
      const before = value.slice(offset, match.start);
      if (before) {
        writer.insert(writer.createText(before), position);
        position = writer.createPositionAt(paragraph, 'end');
      }
      const kind = normalizeVariableKind(match.kind);
      const variable = writer.createElement(TEMPLATE_VARIABLE_MODEL, {
        name: match.name,
        label: resolveVariableLabel(match.name, kind, variableSettings.variables),
        kind
      });
      writer.insert(variable, position);
      position = writer.createPositionAfter(variable);
      offset = match.end;
    });
    const after = value.slice(offset);
    if (after) {
      writer.insert(writer.createText(after), position);
    }
  };

  nodes.forEach(node => {
    if (typeof node === 'string') {
      const paragraph = writer.createElement('paragraph');
      writer.insert(paragraph, cursor);
      insertText(paragraph, node);
      cursor = writer.createPositionAfter(paragraph);
      return;
    }
    const result = conversionApi.convertItem(node, cursor);
    if (result?.modelCursor) {
      cursor = result.modelCursor;
    }
  });

  if (!branch.childCount) {
    writer.append(writer.createElement('paragraph'), branch);
  }
};

const appendNodeCopy = (writer, node, parent) => {
  if (node.is('$text')) {
    writer.append(writer.createText(node.data, Object.fromEntries(node.getAttributes())), parent);
    return;
  }
  if (node.is('element')) {
    writer.append(writer.cloneElement(node, true), parent);
  }
};

const ensureBlockBranch = (writer, schema, branch) => {
  if (!branch) {
    return false;
  }
  const children = Array.from(branch.getChildren());
  if (children.some(child => schema.isBlock(child))) {
    return false;
  }
  const paragraph = writer.createElement('paragraph');
  writer.append(paragraph, branch);
  children.forEach(child => {
    writer.move(writer.createRangeOn(child), writer.createPositionAt(paragraph, 'end'));
  });
  return true;
};

const copyLoopAttributes = loop => {
  const attrs = {};
  for (const [key, value] of loop.getAttributes()) {
    if (key !== 'layout') {
      attrs[key] = value;
    }
  }
  return attrs;
};

const findNearestLoopHost = branchNames => {
  const branchAt = Math.max(branchNames.lastIndexOf(TEMPLATE_LOOP_THEN_MODEL), branchNames.lastIndexOf(TEMPLATE_LOOP_ELSE_MODEL));
  if (branchAt < 1) {
    return null;
  }
  return { branchAt, loopName: branchNames[branchAt - 1] };
};

const flattenBranchToInline = (writer, source, target) => {
  const absorb = node => {
    if (node.is('element') && node.name === 'softBreak') {
      return;
    }
    if (node.is('$text') || (node.is('element') && node.name === TEMPLATE_VARIABLE_MODEL)) {
      appendNodeCopy(writer, node, target);
      return;
    }
    if (!node.is('element')) {
      return;
    }
    if (node.name === TEMPLATE_LOOP_MODEL) {
      appendNodeCopy(writer, node, target);
      return;
    }
    if (node.name === TEMPLATE_LOOP_BLOCK_MODEL) {
      const thenEl = Array.from(node.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
      const elseEl = Array.from(node.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_ELSE_MODEL));
      if (thenEl) {
        Array.from(thenEl.getChildren()).forEach(absorb);
      }
      if (elseEl) {
        Array.from(elseEl.getChildren()).forEach(absorb);
      }
      return;
    }
    Array.from(node.getChildren()).forEach(absorb);
  };

  Array.from(source.getChildren()).forEach(absorb);
};

const replaceLoopElement = (writer, editor, schema, loop, next) => {
  const parent = loop.parent;
  const nextName = next.name;

  if (parent && !schema.checkChild(parent, nextName)) {
    if (nextName === TEMPLATE_LOOP_BLOCK_MODEL) {
      const liftFrom = parent;
      const insertPos = writer.createPositionBefore(liftFrom);
      editor.model.insertContent(next, insertPos);
      writer.remove(loop);
      if (liftFrom.is('element') && liftFrom.childCount === 0) {
        writer.remove(liftFrom);
      }
      return;
    }
    if (nextName === TEMPLATE_LOOP_MODEL) {
      const paragraph = writer.createElement('paragraph');
      writer.append(next, paragraph);
      const insertPos = writer.createPositionBefore(loop);
      editor.model.insertContent(paragraph, insertPos);
      writer.remove(loop);
      return;
    }
  }

  const position = writer.createPositionBefore(loop);
  editor.model.insertContent(next, position);
  writer.remove(loop);
};

const wrapBranchAsBlock = (writer, source, target) => {
  const paragraph = writer.createElement('paragraph');
  Array.from(source.getChildren()).forEach(child => appendNodeCopy(writer, child, paragraph));
  writer.append(paragraph, target);
};

const findSelectedLoop = selection => {
  const selected = selection.getSelectedElement();
  if (isLoopElement(selected)) {
    return selected;
  }

  const position = selection.getFirstPosition();
  if (!position) {
    return null;
  }

  let node = position.parent;
  while (node) {
    if (isLoopElement(node)) {
      return node;
    }
    node = node.parent;
  }
  return null;
};

class InsertTemplateLoopCommand extends Command {
  execute({ collection, item, hasElse } = {}) {
    const editor = this.editor;
    const settings = getLoopSettings(editor);
    const variables = settings.variables;
    const i18n = editor.config.get('ckeditorI18n') || {};

    const resolvedCollection = collection || variables.find(entry => entry?.name)?.name;
    if (!resolvedCollection) {
      return;
    }

    const resolvedItem = String(item != null ? item : settings.defaultItem).trim() || DEFAULT_LOOP_ITEM;
    const resolvedHasElse = settings.allowElse ? !!hasElse : false;
    const placeholder = i18n.templateLoopPlaceholder || '循环内容';

    editor.model.change(writer => {
      const selection = editor.model.document.selection;
      let thenNodes = null;

      if (!selection.isCollapsed) {
        const content = editor.model.getSelectedContent(selection);
        editor.model.deleteContent(selection, { leaveUnmerged: true });
        thenNodes = Array.from(content.getChildren());
      }

      if (!thenNodes?.length) {
        thenNodes = [writer.createText(placeholder)];
      }

      const loop = createLoopElement(writer, {
        item: resolvedItem,
        collection: resolvedCollection,
        hasElse: resolvedHasElse,
        thenNodes,
        variables,
        elseSepText: i18n.templateLoopElseSep || ELSE_SEP_TEXT
      });

      editor.model.insertObject(loop, null, null, { setSelection: 'on' });
    });
  }

  refresh() {
    const editor = this.editor;
    const model = editor.model;
    const selection = model.document.selection;
    const settings = getLoopSettings(editor);
    const hasVariables = settings.variables.some(item => item?.name);
    const parent = selection.focus?.parent;

    let nestingBlocked = false;
    let node = parent;
    while (node) {
      if (node.is?.('element', TEMPLATE_LOOP_BADGE_MODEL) || node.is?.('element', TEMPLATE_LOOP_ELSE_SEP_MODEL)) {
        nestingBlocked = true;
        break;
      }
      if (node.is?.('element', TEMPLATE_LOOP_THEN_MODEL) || node.is?.('element', TEMPLATE_LOOP_ELSE_MODEL)) {
        const host = node.parent;
        if (host?.is?.('element', TEMPLATE_LOOP_MODEL)) {
          nestingBlocked = true;
          break;
        }
        if (host?.is?.('element', TEMPLATE_LOOP_BLOCK_MODEL)) {
          nestingBlocked = !settings.allowNesting;
          break;
        }
      }
      if (isLoopElement(node)) {
        nestingBlocked = true;
        break;
      }
      node = node.parent;
    }

    this.isEnabled =
      hasVariables && !editor.isReadOnly && !nestingBlocked && !!parent && model.schema.checkChild(parent, TEMPLATE_LOOP_MODEL);
  }
}

class ToggleTemplateLoopElseCommand extends Command {
  execute() {
    const editor = this.editor;
    const settings = getLoopSettings(editor);
    if (!settings.allowElse) {
      return;
    }

    const i18n = editor.config.get('ckeditorI18n') || {};

    editor.model.change(writer => {
      const loop = findSelectedLoop(editor.model.document.selection);
      if (!loop) {
        return;
      }

      const nextHasElse = !loop.getAttribute('hasElse');
      writer.setAttribute('hasElse', nextHasElse, loop);

      const elseSep = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_ELSE_SEP_MODEL));
      const elseEl = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_ELSE_MODEL));

      if (nextHasElse) {
        if (!elseSep) {
          const sep = writer.createElement(TEMPLATE_LOOP_ELSE_SEP_MODEL);
          writer.insert(writer.createText(i18n.templateLoopElseSep || ELSE_SEP_TEXT), sep);
          writer.append(sep, loop);
        }
        if (!elseEl) {
          const next = writer.createElement(TEMPLATE_LOOP_ELSE_MODEL);
          writer.append(next, loop);
        }
      } else {
        if (elseSep) {
          writer.remove(elseSep);
        }
        if (elseEl) {
          writer.remove(elseEl);
        }
      }
    });
  }

  refresh() {
    const editor = this.editor;
    const settings = getLoopSettings(editor);
    const loop = findSelectedLoop(editor.model.document.selection);
    this.isEnabled = !!loop && settings.allowElse && !editor.isReadOnly;
    this.value = !!loop?.getAttribute('hasElse');
  }
}

class UpdateTemplateLoopCommand extends Command {
  execute({ item, collection } = {}) {
    const editor = this.editor;

    editor.model.change(writer => {
      const loop = findSelectedLoop(editor.model.document.selection);
      if (!loop) {
        return;
      }

      const current = readLoopFromModel(loop);
      const nextAttrs = buildLoopModelAttributes({
        item: item !== undefined ? item : current.item,
        collection: collection !== undefined ? collection : current.collection,
        hasElse: loop.getAttribute('hasElse')
      });

      writer.setAttribute('item', nextAttrs.item, loop);
      writer.setAttribute('collection', nextAttrs.collection, loop);

      const badge = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_BADGE_MODEL));
      if (badge) {
        syncLoopBadge(writer, badge, nextAttrs, getLoopSettings(editor).variables);
      }
    });
  }

  refresh() {
    const loop = findSelectedLoop(this.editor.model.document.selection);
    this.isEnabled = !!loop && !this.editor.isReadOnly;
  }
}

class ToggleTemplateLoopLayoutCommand extends Command {
  execute() {
    const editor = this.editor;
    const schema = editor.model.schema;

    editor.model.change(writer => {
      const loop = findSelectedLoop(editor.model.document.selection);
      if (!loop) {
        return;
      }

      const toInline = loop.is('element', TEMPLATE_LOOP_BLOCK_MODEL);
      const next = writer.createElement(toInline ? TEMPLATE_LOOP_MODEL : TEMPLATE_LOOP_BLOCK_MODEL, copyLoopAttributes(loop));

      for (const child of Array.from(loop.getChildren())) {
        if (child.is('element', TEMPLATE_LOOP_THEN_MODEL) || child.is('element', TEMPLATE_LOOP_ELSE_MODEL)) {
          const branch = writer.createElement(child.name);
          if (toInline) {
            flattenBranchToInline(writer, child, branch);
          } else {
            wrapBranchAsBlock(writer, child, branch);
          }
          writer.append(branch, next);
          continue;
        }
        writer.append(writer.cloneElement(child, true), next);
      }

      replaceLoopElement(writer, editor, schema, loop, next);

      const thenEl = Array.from(next.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
      const anchor = toInline ? thenEl : thenEl?.getChild(0);
      if (anchor) {
        writer.setSelection(anchor, 0);
      }
    });
  }

  refresh() {
    const loop = findSelectedLoop(this.editor.model.document.selection);
    const isBlock = !!loop?.is('element', TEMPLATE_LOOP_BLOCK_MODEL);
    this.isEnabled = !!loop && !this.editor.isReadOnly && (isBlock || getLoopSettings(this.editor).allowBlock);
    this.value = isBlock;
  }
}

class TemplateLoopEditing extends Plugin {
  static get pluginName() {
    return 'TemplateLoopEditing';
  }

  static get requires() {
    return [Widget];
  }

  init() {
    this._defineSchema();
    this._defineConverters();
    this._patchGetData();
    this._registerPostFixer();
    this._registerInlineObjectMatchers();
  }

  _defineSchema() {
    const schema = this.editor.model.schema;
    const parents = [TEMPLATE_LOOP_MODEL, TEMPLATE_LOOP_BLOCK_MODEL];

    schema.register(TEMPLATE_LOOP_MODEL, {
      allowWhere: '$text',
      isInline: true,
      isObject: true,
      isSelectable: true,
      allowAttributes: ['item', 'collection', 'hasElse', 'layout']
    });

    schema.register(TEMPLATE_LOOP_BLOCK_MODEL, {
      allowWhere: '$block',
      isBlock: true,
      isObject: true,
      isSelectable: true,
      allowAttributes: ['item', 'collection', 'hasElse']
    });

    schema.register(TEMPLATE_LOOP_BADGE_MODEL, {
      allowIn: parents,
      isLimit: true,
      allowChildren: ['$text']
    });

    schema.register(TEMPLATE_LOOP_THEN_MODEL, {
      allowIn: parents,
      isLimit: true,
      allowContentOf: '$root',
      allowChildren: ['$text', TEMPLATE_VARIABLE_MODEL]
    });

    schema.register(TEMPLATE_LOOP_ELSE_SEP_MODEL, {
      allowIn: parents,
      isLimit: true,
      allowChildren: ['$text']
    });

    schema.register(TEMPLATE_LOOP_ELSE_MODEL, {
      allowIn: parents,
      isLimit: true,
      allowContentOf: '$root',
      allowChildren: ['$text', TEMPLATE_VARIABLE_MODEL]
    });

    schema.extend('$text', {
      allowIn: [TEMPLATE_LOOP_BADGE_MODEL, TEMPLATE_LOOP_THEN_MODEL, TEMPLATE_LOOP_ELSE_SEP_MODEL, TEMPLATE_LOOP_ELSE_MODEL]
    });

    if (schema.isRegistered(TEMPLATE_VARIABLE_MODEL)) {
      schema.extend(TEMPLATE_VARIABLE_MODEL, {
        allowIn: [TEMPLATE_LOOP_THEN_MODEL, TEMPLATE_LOOP_ELSE_MODEL]
      });
    }

    const inlineBranchChildren = new Set(['$text', TEMPLATE_VARIABLE_MODEL, 'softBreak']);
    schema.addChildCheck((context, childDefinition) => {
      const names = Array.from(context.getNames());
      const childName = childDefinition.name;
      const host = findNearestLoopHost(names);
      const isLoopChild = childName === TEMPLATE_LOOP_MODEL || childName === TEMPLATE_LOOP_BLOCK_MODEL;

      if (host && isLoopChild) {
        if (host.loopName === TEMPLATE_LOOP_MODEL) {
          return false;
        }
        if (host.loopName === TEMPLATE_LOOP_BLOCK_MODEL && !getLoopSettings(this.editor).allowNesting) {
          return false;
        }
      }

      if (!host || host.branchAt !== names.length - 1) {
        return;
      }
      if (host.loopName === TEMPLATE_LOOP_MODEL && !inlineBranchChildren.has(childName)) {
        return false;
      }
      if (host.loopName === TEMPLATE_LOOP_BLOCK_MODEL && inlineBranchChildren.has(childName)) {
        return false;
      }
    });
  }

  afterInit() {
    const schema = this.editor.model.schema;
    if (schema.isRegistered('softBreak')) {
      schema.extend('softBreak', {
        allowIn: [TEMPLATE_LOOP_THEN_MODEL, TEMPLATE_LOOP_ELSE_MODEL]
      });
    }
  }

  _registerPostFixer() {
    const editor = this.editor;
    const i18n = () => editor.config.get('ckeditorI18n') || {};

    editor.model.document.registerPostFixer(writer => {
      let changed = false;
      const settings = getLoopSettings(editor);

      for (const root of editor.model.document.getRoots()) {
        for (const item of writer.createRangeIn(root).getItems()) {
          if (!isLoopElement(item)) {
            continue;
          }

          const blockLayout = item.is('element', TEMPLATE_LOOP_BLOCK_MODEL);
          const loopState = readLoopFromModel(item);
          const hasElse = !!item.getAttribute('hasElse');
          const children = Array.from(item.getChildren());

          if (!item.getAttribute('item')) {
            writer.setAttribute('item', loopState.item, item);
            changed = true;
          }
          if (item.getAttribute('collection') == null) {
            writer.setAttribute('collection', loopState.collection, item);
            changed = true;
          }

          let badge = children.find(child => child.is('element', TEMPLATE_LOOP_BADGE_MODEL));
          let thenEl = children.find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
          let elseSep = children.find(child => child.is('element', TEMPLATE_LOOP_ELSE_SEP_MODEL));
          let elseEl = children.find(child => child.is('element', TEMPLATE_LOOP_ELSE_MODEL));

          if (!badge) {
            badge = writer.createElement(TEMPLATE_LOOP_BADGE_MODEL);
            syncLoopBadge(writer, badge, loopState, settings.variables);
            writer.insert(badge, item, 0);
            changed = true;
          } else if (readBadgeSignature(badge) !== expectedBadgeSignature(loopState, settings.variables)) {
            syncLoopBadge(writer, badge, loopState, settings.variables);
            changed = true;
          }

          if (!thenEl) {
            thenEl = writer.createElement(TEMPLATE_LOOP_THEN_MODEL);
            if (!blockLayout) {
              writer.insert(writer.createText(''), thenEl);
            }
            writer.append(thenEl, item);
            changed = true;
          }

          if (hasElse && settings.allowElse) {
            if (!elseSep) {
              elseSep = writer.createElement(TEMPLATE_LOOP_ELSE_SEP_MODEL);
              writer.insert(writer.createText(i18n().templateLoopElseSep || ELSE_SEP_TEXT), elseSep);
              writer.append(elseSep, item);
              changed = true;
            }
            if (!elseEl) {
              elseEl = writer.createElement(TEMPLATE_LOOP_ELSE_MODEL);
              writer.append(elseEl, item);
              changed = true;
            }
          } else {
            if (elseSep) {
              writer.remove(elseSep);
              changed = true;
            }
            if (elseEl) {
              writer.remove(elseEl);
              changed = true;
            }
            if (item.getAttribute('hasElse')) {
              writer.setAttribute('hasElse', false, item);
              changed = true;
            }
          }

          if (blockLayout) {
            if (ensureBlockBranch(writer, editor.model.schema, thenEl)) {
              changed = true;
            }
            if (hasElse && settings.allowElse && ensureBlockBranch(writer, editor.model.schema, elseEl)) {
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
      if (element?.tagName === 'SPAN' && element.classList?.contains(TEMPLATE_LOOP_CLASS)) {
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

    data.get = options => unwrapTemplateLoopSpans(originalGet(options));
  }

  _defineConverters() {
    const editor = this.editor;

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_LOOP_MODEL,
      view: (modelElement, { writer }) => {
        const i18n = editor.config.get('ckeditorI18n') || {};
        const span = writer.createContainerElement('span', loopShellAttributes(modelElement));
        return toWidget(span, writer, {
          label: i18n.templateLoopWidgetLabel || '模版循环',
          hasSelectionHandle: false
        });
      }
    });

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_LOOP_BLOCK_MODEL,
      view: (modelElement, { writer }) => {
        const i18n = editor.config.get('ckeditorI18n') || {};
        const div = writer.createContainerElement('div', loopShellAttributes(modelElement));
        return toWidget(div, writer, {
          label: i18n.templateLoopWidgetLabel || '模版循环',
          hasSelectionHandle: false
        });
      }
    });

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_LOOP_BADGE_MODEL,
      view: (modelElement, { writer }) =>
        writer.createContainerElement('span', {
          class: `${TEMPLATE_LOOP_CLASS}__badge`,
          contenteditable: 'false'
        })
    });

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_LOOP_THEN_MODEL,
      view: (modelElement, { writer }) => {
        const block = modelElement.parent?.is?.('element', TEMPLATE_LOOP_BLOCK_MODEL);
        const editable = writer.createEditableElement(block ? 'div' : 'span', {
          class: `${TEMPLATE_LOOP_CLASS}__then`
        });
        return toWidgetEditable(editable, writer);
      }
    });

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_LOOP_ELSE_SEP_MODEL,
      view: (modelElement, { writer }) =>
        writer.createContainerElement('span', {
          class: `${TEMPLATE_LOOP_CLASS}__else-sep`,
          contenteditable: 'false'
        })
    });

    editor.conversion.for('editingDowncast').elementToElement({
      model: TEMPLATE_LOOP_ELSE_MODEL,
      view: (modelElement, { writer }) => {
        const i18n = editor.config.get('ckeditorI18n') || {};
        const block = modelElement.parent?.is?.('element', TEMPLATE_LOOP_BLOCK_MODEL);
        const editable = writer.createEditableElement(block ? 'div' : 'span', {
          class: `${TEMPLATE_LOOP_CLASS}__else`
        });
        editable.placeholder = i18n.templateLoopElsePlaceholder || '输入空集合内容';
        return toWidgetEditable(editable, writer);
      }
    });

    bindLoopLayoutAttribute(editor, 'editingDowncast');

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_LOOP_MODEL,
      view: (modelElement, { writer }) => writer.createContainerElement('span', loopShellAttributes(modelElement))
    });

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_LOOP_BLOCK_MODEL,
      view: (modelElement, { writer }) => writer.createContainerElement('div', loopShellAttributes(modelElement))
    });

    bindLoopLayoutAttribute(editor, 'dataDowncast');

    const branchTag = modelElement => (modelElement.parent?.is?.('element', TEMPLATE_LOOP_BLOCK_MODEL) ? 'div' : 'span');

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_LOOP_THEN_MODEL,
      view: (modelElement, { writer }) =>
        writer.createContainerElement(branchTag(modelElement), {
          class: `${TEMPLATE_LOOP_CLASS}__then`,
          'data-branch': 'then'
        })
    });

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_LOOP_ELSE_MODEL,
      view: (modelElement, { writer }) =>
        writer.createContainerElement(branchTag(modelElement), {
          class: `${TEMPLATE_LOOP_CLASS}__else`,
          'data-branch': 'else'
        })
    });

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_LOOP_BADGE_MODEL,
      view: (modelElement, { writer }) =>
        writer.createContainerElement('span', {
          class: `${TEMPLATE_LOOP_CLASS}__badge`
        })
    });

    editor.conversion.for('dataDowncast').elementToElement({
      model: TEMPLATE_LOOP_ELSE_SEP_MODEL,
      view: (modelElement, { writer }) =>
        writer.createContainerElement('span', {
          class: `${TEMPLATE_LOOP_CLASS}__else-sep`
        })
    });

    editor.conversion.for('upcast').elementToElement({
      view: viewElement => {
        if (!(viewElement.is('element', 'span') && viewElement.hasClass(TEMPLATE_LOOP_CLASS))) {
          return null;
        }
        return { name: true };
      },
      model: (viewElement, { writer }) => {
        const { item, collection } = readLoopFromAttributes(name => viewElement.getAttribute(name) || '');
        const hasElse = viewElement.getAttribute(TEMPLATE_LOOP_HAS_ELSE_ATTR) === 'true';
        const settings = getLoopSettings(editor);

        return createLoopElement(writer, {
          item,
          collection,
          hasElse,
          thenNodes: [],
          variables: settings.variables
        });
      }
    });

    editor.conversion.for('upcast').add(dispatcher => {
      dispatcher.on(
        'element:div',
        (evt, data, conversionApi) => {
          const viewElement = data.viewItem;
          if (!viewElement.hasClass?.(TEMPLATE_LOOP_CLASS)) {
            return;
          }
          if (!conversionApi.consumable.test(viewElement, { name: true })) {
            return;
          }

          const { item, collection } = readLoopFromAttributes(name => viewElement.getAttribute(name) || '');
          const hasElse = viewElement.getAttribute(TEMPLATE_LOOP_HAS_ELSE_ATTR) === 'true';
          const settings = getLoopSettings(editor);
          const writer = conversionApi.writer;
          const loop = createLoopElement(writer, {
            item,
            collection,
            hasElse,
            layout: LAYOUT_BLOCK,
            thenNodes: [],
            variables: settings.variables
          });

          if (!conversionApi.safeInsert(loop, data.modelCursor)) {
            return;
          }
          conversionApi.consumable.consume(viewElement, { name: true });

          const { thenNodes, elseNodes } = collectLoopBranchNodes(viewElement);
          const thenEl = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
          const elseEl = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_ELSE_MODEL));
          fillBlockBranch(editor, conversionApi, thenEl, thenNodes);
          if (elseEl) {
            fillBlockBranch(editor, conversionApi, elseEl, elseNodes);
          }

          conversionApi.updateConversionResult(loop, data);
          evt.stop();
        },
        { priority: 'high' }
      );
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
          const matches = findForMatches(text);
          if (!matches.length) {
            return;
          }

          if (!consumable.consume(viewItem)) {
            return;
          }

          const settings = getLoopSettings(editor);
          const variableSettings = getVariableSettings(editor);
          let modelCursor = data.modelCursor;
          const hostLoop = modelCursor.parent?.is?.('element', TEMPLATE_LOOP_MODEL) ? modelCursor.parent : null;
          if (!hostLoop && !schema.checkChild(modelCursor.parent, '$text')) {
            modelCursor = ensureTextPosition(modelCursor, conversionApi) || modelCursor;
          }
          let modelRangeStart = null;
          let lastRange = null;
          let offset = 0;

          const insertFragmentAt = (targetParentOrCursor, value, asCursor) => {
            if (!value) {
              return asCursor ? targetParentOrCursor : null;
            }
            if (/<br\s*\/?>/i.test(value)) {
              const parts = value.split(/<br\s*\/?>/i);
              let cursor = asCursor ? targetParentOrCursor : writer.createPositionAt(targetParentOrCursor, 'end');
              parts.forEach((part, index) => {
                if (index > 0 && schema.checkChild(cursor.parent, 'softBreak')) {
                  const lineBreak = writer.createElement('softBreak');
                  writer.insert(lineBreak, cursor);
                  cursor = writer.createPositionAfter(lineBreak);
                }
                cursor = insertFragmentAt(cursor, part, true) || cursor;
              });
              return cursor;
            }
            let cursor = asCursor ? targetParentOrCursor : writer.createPositionAt(targetParentOrCursor, 'end');
            const varMatches = findTemplateMatches(value);

            const writeText = chunk => {
              if (!chunk) {
                return;
              }
              if (!schema.checkChild(cursor, '$text') && !schema.checkChild(cursor.parent, '$text')) {
                return;
              }
              const node = writer.createText(chunk);
              writer.insert(node, cursor);
              const range = writer.createRange(cursor, cursor.getShiftedBy(node.offsetSize));
              cursor = range.end;
              if (!modelRangeStart) {
                modelRangeStart = range.start;
              }
              lastRange = range;
            };

            if (!varMatches.length) {
              writeText(value);
              return cursor;
            }

            let localOffset = 0;
            for (const match of varMatches) {
              writeText(value.slice(localOffset, match.start));
              if (schema.checkChild(cursor.parent, TEMPLATE_VARIABLE_MODEL)) {
                const kind = normalizeVariableKind(match.kind);
                const element = writer.createElement(TEMPLATE_VARIABLE_MODEL, {
                  name: match.name,
                  label: resolveVariableLabel(match.name, kind, variableSettings.variables),
                  kind
                });
                writer.insert(element, cursor);
                const range = writer.createRangeOn(element);
                cursor = range.end;
                if (!modelRangeStart) {
                  modelRangeStart = range.start;
                }
                lastRange = range;
              } else {
                writeText(match.raw);
              }
              localOffset = match.end;
            }
            writeText(value.slice(localOffset));
            return cursor;
          };

          if (hostLoop) {
            const match = matches[0];
            const thenEl = Array.from(hostLoop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
            const elseEl = Array.from(hostLoop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_ELSE_MODEL));
            if (thenEl) {
              writer.remove(writer.createRangeIn(thenEl));
              insertFragmentAt(thenEl, match.thenHtml, false);
            }
            if (elseEl) {
              writer.remove(writer.createRangeIn(elseEl));
              insertFragmentAt(elseEl, match.elseHtml, false);
            }
            if (match.layout === LAYOUT_BLOCK && hostLoop.getAttribute('layout') !== LAYOUT_BLOCK) {
              writer.setAttribute('layout', LAYOUT_BLOCK, hostLoop);
            }
            writer.setAttribute('item', match.item, hostLoop);
            writer.setAttribute('collection', match.collection, hostLoop);
            if (match.hasElse) {
              writer.setAttribute('hasElse', true, hostLoop);
            }
            evt.stop();
            return;
          }

          for (const match of matches) {
            modelCursor = insertFragmentAt(modelCursor, text.slice(offset, match.start), true) || modelCursor;

            if (!schema.checkChild(modelCursor.parent, TEMPLATE_LOOP_MODEL)) {
              modelCursor = insertFragmentAt(modelCursor, match.raw, true) || modelCursor;
              offset = match.end;
              continue;
            }

            const loop = createLoopElement(writer, {
              item: match.item,
              collection: match.collection,
              hasElse: match.hasElse,
              layout: match.layout,
              thenNodes: [],
              variables: settings.variables
            });
            writer.insert(loop, modelCursor);

            const thenEl = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
            const elseEl = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_ELSE_MODEL));
            if (thenEl) {
              writer.remove(writer.createRangeIn(thenEl));
              insertFragmentAt(thenEl, match.thenHtml, false);
            }
            if (elseEl) {
              writer.remove(writer.createRangeIn(elseEl));
              insertFragmentAt(elseEl, match.elseHtml, false);
            }

            const range = writer.createRangeOn(loop);
            modelCursor = range.end;
            if (!modelRangeStart) {
              modelRangeStart = range.start;
            }
            lastRange = range;
            offset = match.end;
          }

          modelCursor = insertFragmentAt(modelCursor, text.slice(offset), true) || modelCursor;

          if (modelRangeStart && lastRange) {
            data.modelRange = writer.createRange(modelRangeStart, lastRange.end);
            data.modelCursor = lastRange.end;
          }

          evt.stop();
        },
        { priority: 'highest' }
      );
    });
  }
}

class TemplateLoopUI extends Plugin {
  static get pluginName() {
    return 'TemplateLoopUI';
  }

  static get requires() {
    return [WidgetToolbarRepository];
  }

  init() {
    const editor = this.editor;

    editor.commands.add('insertTemplateLoop', new InsertTemplateLoopCommand(editor));
    editor.commands.add('toggleTemplateLoopElse', new ToggleTemplateLoopElseCommand(editor));
    editor.commands.add('toggleTemplateLoopLayout', new ToggleTemplateLoopLayoutCommand(editor));
    editor.commands.add('updateTemplateLoop', new UpdateTemplateLoopCommand(editor));

    this._registerInsertDropdown();
    this._registerToolbarButtons();
    this._registerWidgetToolbar();

    bindDialogBalloonToolbar(editor);
  }

  _registerInsertDropdown() {
    const editor = this.editor;

    editor.ui.componentFactory.add('insertTemplateLoop', locale => {
      const i18n = editor.config.get('ckeditorI18n') || {};
      const dropdown = createDropdown(locale);
      const command = editor.commands.get('insertTemplateLoop');

      dropdown.buttonView.set({
        label: i18n.templateLoopLabel || '循环',
        icon: templateLoopIcon,
        withText: true,
        tooltip: true,
        class: 'ck-template-insert-button'
      });
      dropdown.bind('isEnabled').to(command, 'isEnabled');

      const items = new Collection();
      const settings = getLoopSettings(editor);

      settings.variables.forEach(variable => {
        if (!variable?.name) {
          return;
        }
        items.add({
          type: 'button',
          model: new ViewModel({
            withText: true,
            label: variable.label || variable.name,
            collection: variable.name
          })
        });
      });

      if (!items.length) {
        items.add({
          type: 'button',
          model: new ViewModel({
            withText: true,
            label: i18n.templateLoopEmpty || '未配置变量列表',
            isEnabled: false
          })
        });
      }

      addListToDropdown(dropdown, items);
      bindDialogFloatingDropdown(dropdown, editor, 'ck-template-loop-panel');

      this.listenTo(dropdown, 'execute', evt => {
        const { collection, isEnabled } = evt.source;
        if (isEnabled === false || !collection) {
          return;
        }
        editor.execute('insertTemplateLoop', { collection, hasElse: false });
        editor.editing.view.focus();
      });

      return dropdown;
    });
  }

  _registerToolbarButtons() {
    const editor = this.editor;

    editor.ui.componentFactory.add('toggleTemplateLoopElse', locale => {
      const i18n = editor.config.get('ckeditorI18n') || {};
      const button = new ButtonView(locale);
      const command = editor.commands.get('toggleTemplateLoopElse');

      button.set({
        label: i18n.templateLoopToggleElse || '空集合',
        tooltip: true,
        withText: true
      });
      button.bind('isEnabled').to(command, 'isEnabled');
      button.bind('isOn').to(command, 'value');

      this.listenTo(button, 'execute', () => {
        editor.execute('toggleTemplateLoopElse');
        editor.editing.view.focus();
      });

      return button;
    });

    editor.ui.componentFactory.add('toggleTemplateLoopLayout', locale => {
      const i18n = editor.config.get('ckeditorI18n') || {};
      const button = new ButtonView(locale);
      const command = editor.commands.get('toggleTemplateLoopLayout');

      button.set({
        label: i18n.templateLoopLayoutBlock || '块级',
        tooltip: i18n.templateLoopLayoutTooltip || '循环内容在行内和块级之间切换',
        withText: true
      });
      button.bind('isEnabled').to(command, 'isEnabled');
      button.bind('isOn').to(command, 'value');

      this.listenTo(button, 'execute', () => {
        editor.execute('toggleTemplateLoopLayout');
        editor.editing.view.focus();
      });

      return button;
    });

    editor.ui.componentFactory.add('editTemplateLoop', locale => {
      const i18n = editor.config.get('ckeditorI18n') || {};
      const button = new ButtonView(locale);
      const command = editor.commands.get('updateTemplateLoop');

      button.set({
        label: i18n.templateLoopEdit || '编辑循环',
        withText: true,
        tooltip: true
      });
      button.bind('isEnabled').to(command, 'isEnabled');

      this.listenTo(button, 'execute', () => {
        const loop = findSelectedLoop(editor.model.document.selection);
        requestLoopEditor(editor, loop);
      });

      return button;
    });
  }

  _registerWidgetToolbar() {
    const editor = this.editor;
    const widgetToolbarRepository = editor.plugins.get(WidgetToolbarRepository);
    const i18n = editor.config.get('ckeditorI18n') || {};

    widgetToolbarRepository.register('templateLoop', {
      ariaLabel: i18n.templateLoopToolbarAria || '模版循环工具栏',
      items: ['editTemplateLoop', 'toggleTemplateLoopElse'].concat(getLoopSettings(editor).allowBlock ? ['toggleTemplateLoopLayout'] : []),
      getRelatedElement: viewSelection => {
        const selection = editor.model.document.selection;
        const modelElement = findSelectedLoop(selection);
        if (!modelElement) {
          return null;
        }
        return editor.editing.mapper.toViewElement(modelElement);
      }
    });
  }
}

class TemplateLoopPlugin extends Plugin {
  static get pluginName() {
    return 'TemplateLoop';
  }

  static get requires() {
    return ['TemplateVariable', TemplateLoopEditing, TemplateLoopUI];
  }
}

export default TemplateLoopPlugin;
export { resolveTemplateLoopSettings, unwrapTemplateLoopSpans, findForMatches } from './loopSyntax';