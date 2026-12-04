import {
  DEFAULT_LOOP_ITEM,
  TEMPLATE_LOOP_BLOCK_MODEL,
  TEMPLATE_LOOP_ELSE_MODEL,
  TEMPLATE_LOOP_MODEL,
  TEMPLATE_LOOP_THEN_MODEL
} from './constants';

export const isLoopElement = node =>
  node?.is?.('element', TEMPLATE_LOOP_MODEL) || node?.is?.('element', TEMPLATE_LOOP_BLOCK_MODEL);

/** 从选区向上找到包围的循环壳（含 then/else 内光标、整块选中） */
export const findEnclosingLoop = selection => {
  if (!selection) {
    return null;
  }

  const selected = selection.getSelectedElement?.();
  if (isLoopElement(selected)) {
    return selected;
  }

  const position = selection.getFirstPosition?.() || selection.focus;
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

const IDENTIFIER_RE = /^[A-Za-z_]\w*$/;

const isObjectSchema = schema => !!schema && (schema.type === 'object' || (!schema.type && !!schema.properties));

/** 按 itemSchema 展开可插值的字段路径（嵌套对象展开为 a.b；数组字段不能直接插值，跳过） */
const collectSchemaFields = (schema, path = [], titles = []) => {
  if (!isObjectSchema(schema) || !schema.properties) {
    return [];
  }
  return Object.entries(schema.properties).flatMap(([key, child]) => {
    if (!IDENTIFIER_RE.test(key) || !child || child.type === 'array') {
      return [];
    }
    const nextPath = [...path, key];
    const nextTitles = [...titles, child.title || key];
    if (isObjectSchema(child)) {
      return collectSchemaFields(child, nextPath, nextTitles);
    }
    return [{ name: nextPath.join('.'), label: nextTitles.join('.'), hasTitle: !!child.title, valueType: child.type || null }];
  });
};

/** itemSchema 里的数组字段（可作为内层循环的集合），嵌套对象展开为 a.b */
const collectSchemaArrays = (schema, path = [], titles = []) => {
  if (!isObjectSchema(schema) || !schema.properties) {
    return [];
  }
  return Object.entries(schema.properties).flatMap(([key, child]) => {
    if (!IDENTIFIER_RE.test(key) || !child) {
      return [];
    }
    const nextPath = [...path, key];
    const nextTitles = [...titles, child.title || key];
    if (child.type === 'array') {
      return [{ name: nextPath.join('.'), label: nextTitles.join('.'), hasTitle: !!child.title, itemSchema: child.items }];
    }
    return isObjectSchema(child) ? collectSchemaArrays(child, nextPath, nextTitles) : [];
  });
};

const readLoopItem = loop => String(loop.getAttribute('item') || DEFAULT_LOOP_ITEM).trim() || DEFAULT_LOOP_ITEM;

const findParentLoop = node => {
  for (let current = node?.parent; current; current = current.parent) {
    if (isLoopElement(current)) {
      return current;
    }
  }
  return null;
};

/** 循环元素的 itemSchema：顶层集合取循环变量声明，item.xxx 这类集合沿外层循环的 itemSchema 找到数组字段的 items */
export const resolveLoopItemSchema = (loop, variables = []) => {
  if (!isLoopElement(loop)) {
    return null;
  }
  const collection = String(loop.getAttribute('collection') || '').trim();
  const declared = (variables || []).find(entry => entry?.name === collection);
  if (declared) {
    return declared.itemSchema || null;
  }
  for (let outer = findParentLoop(loop); outer; outer = findParentLoop(outer)) {
    const alias = readLoopItem(outer);
    if (!collection.startsWith(`${alias}.`)) {
      continue;
    }
    let schema = resolveLoopItemSchema(outer, variables);
    for (const key of collection.slice(alias.length + 1).split('.')) {
      schema = isObjectSchema(schema) ? schema.properties?.[key] : null;
    }
    return schema?.type === 'array' ? schema.items || null : null;
  }
  return null;
};

/** 光标所在位置外层所有循环（内层优先） */
const collectEnclosingLoops = node => {
  const loops = [];
  for (let current = node; current; current = current.parent) {
    if (isLoopElement(current)) {
      loops.push(current);
    }
  }
  return loops;
};

/** 外层循环 item 里的数组字段，可作为当前位置内层循环的集合 */
export const buildLoopScopedCollections = (node, { variables = [] } = {}) => {
  const collections = [];
  collectEnclosingLoops(node).forEach(loop => {
    const item = readLoopItem(loop);
    collectSchemaArrays(resolveLoopItemSchema(loop, variables)).forEach(field => {
      const name = `${item}.${field.name}`;
      if (collections.some(entry => entry.name === name)) {
        return;
      }
      collections.push({
        name,
        label: field.hasTitle ? `${field.label}（${name}）` : name,
        widgetLabel: field.hasTitle ? field.label : name,
        itemSchema: field.itemSchema
      });
    });
  });
  return collections;
};

/** 外层所有循环的局部变量（内层优先，同名只取内层，forloop.* 指向最内层） */
export const buildNestedScopedVariables = (node, options) => {
  const scoped = [];
  collectEnclosingLoops(node).forEach(loop => {
    buildLoopScopedVariables(loop, options).forEach(entry => {
      if (!scoped.some(item => item.name === entry.name)) {
        scoped.push(entry);
      }
    });
  });
  return scoped;
};

/** 嵌套循环的单项别名不能遮住外层的 item，依次取 item2、item3… */
export const pickLoopItemAlias = (node, defaultItem = DEFAULT_LOOP_ITEM) => {
  const used = new Set(collectEnclosingLoops(node).map(readLoopItem));
  if (!used.has(defaultItem)) {
    return defaultItem;
  }
  let index = 2;
  while (used.has(`${defaultItem}${index}`)) {
    index += 1;
  }
  return `${defaultItem}${index}`;
};

/**
 * 光标在循环内时可插入的局部变量：由循环变量的 itemSchema 推导 item.字段，另加 forloop.*；
 * item 本身只有元素是标量时才可直接插值
 */
export const buildLoopScopedVariables = (loop, { variables = [], i18n = {} } = {}) => {
  if (!isLoopElement(loop)) {
    return [];
  }

  const item = readLoopItem(loop);
  const itemSchema = resolveLoopItemSchema(loop, variables);
  const fields = collectSchemaFields(itemSchema);

  const scoped = [];

  fields.forEach(field => {
    scoped.push({
      name: `${item}.${field.name}`,
      label: field.hasTitle ? `${field.label}（${item}.${field.name}）` : `${item}.${field.name}`,
      widgetLabel: field.hasTitle ? field.label : `${item}.${field.name}`,
      kind: 'interpolate',
      group: 'loop',
      valueType: field.valueType || null
    });
  });

  if (itemSchema && !isObjectSchema(itemSchema)) {
    const itemLabel = itemSchema.title || i18n.templateLoopItemVarLabel || '当前项';
    scoped.push({
      name: item,
      label: `${itemLabel}（${item}）`,
      widgetLabel: itemLabel,
      kind: 'interpolate',
      group: 'loop',
      valueType: itemSchema.type || null
    });
  }

  [
    { name: 'forloop.index', label: i18n.templateLoopForloopIndex || '循环序号（从 1）', widgetLabel: i18n.templateLoopForloopIndexShort || '序号', valueType: 'number' },
    { name: 'forloop.index0', label: i18n.templateLoopForloopIndex0 || '循环序号（从 0）', widgetLabel: i18n.templateLoopForloopIndex0Short || '序号(0起)', valueType: 'number' },
    { name: 'forloop.first', label: i18n.templateLoopForloopFirst || '是否首项', valueType: 'boolean' },
    { name: 'forloop.last', label: i18n.templateLoopForloopLast || '是否末项', valueType: 'boolean' },
    { name: 'forloop.length', label: i18n.templateLoopForloopLength || '列表长度', valueType: 'number' }
  ].forEach(entry => {
    scoped.push({
      widgetLabel: entry.label,
      ...entry,
      kind: 'interpolate',
      group: 'loop'
    });
  });

  return scoped;
};

/** 已在循环内的变量（如载入的 item.name）按所属循环解析出简短显示名 */
export const resolveLoopScopedLabel = (modelElement, name, options) => {
  let node = modelElement?.parent;
  while (node) {
    if (isLoopElement(node)) {
      const hit = buildLoopScopedVariables(node, options).find(entry => entry.name === name);
      if (hit) {
        return hit.widgetLabel;
      }
    }
    node = node.parent;
  }
  return null;
};

/** 整块选中循环时，把插入点落到 then 分支可写位置 */
export const focusLoopThenForInsert = (writer, loop) => {
  if (!isLoopElement(loop)) {
    return null;
  }

  const thenEl = Array.from(loop.getChildren()).find(child => child.is('element', TEMPLATE_LOOP_THEN_MODEL));
  if (!thenEl) {
    return null;
  }

  if (loop.is('element', TEMPLATE_LOOP_BLOCK_MODEL)) {
    let paragraph = Array.from(thenEl.getChildren()).find(child => child.is('element', 'paragraph'));
    if (!paragraph) {
      paragraph = writer.createElement('paragraph');
      writer.append(paragraph, thenEl);
    }
    writer.setSelection(paragraph, 'end');
    return paragraph;
  }

  writer.setSelection(thenEl, 'end');
  return thenEl;
};

export const isInsideLoopBranch = selection => {
  const position = selection?.getFirstPosition?.() || selection?.focus;
  let node = position?.parent;
  while (node) {
    if (node.is?.('element', TEMPLATE_LOOP_THEN_MODEL) || node.is?.('element', TEMPLATE_LOOP_ELSE_MODEL)) {
      return true;
    }
    if (isLoopElement(node)) {
      return false;
    }
    node = node.parent;
  }
  return false;
};
