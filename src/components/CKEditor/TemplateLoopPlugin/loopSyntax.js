import { wrapForEvaluate } from '@kne/message-template';
import {
  DEFAULT_LOOP_ITEM,
  LAYOUT_BLOCK,
  TEMPLATE_LOOP_CLASS,
  TEMPLATE_LOOP_COLLECTION_ATTR,
  TEMPLATE_LOOP_HAS_ELSE_ATTR,
  TEMPLATE_LOOP_ITEM_ATTR,
  TEMPLATE_LOOP_LAYOUT_ATTR
} from './constants';
import { unwrapTemplateVariableSpans } from '../TemplateVariablePlugin/templateSyntax';

export {
  LIQUID_FOR_OPEN_RE,
  parseForExpression,
  buildForExpression,
  formatForBadge,
  wrapForEvaluate,
  findForMatches,
  findUnbalancedTemplateTags,
  validateTemplateHtml
} from '@kne/message-template';

/**
 * 规范化 config.templateLoop
 */
export const resolveTemplateLoopSettings = (config = {}, variableConfig = {}) => {
  const variables = Array.isArray(config.variables) ? config.variables : Array.isArray(variableConfig.variables) ? variableConfig.variables : [];
  const allowElse = config.allowElse !== false;
  const allowNesting = config.allowNesting !== false;
  const allowBlock = config.allowBlock !== false;
  const defaultItem =
    typeof config.defaultItem === 'string' && config.defaultItem.trim() ? config.defaultItem.trim() : DEFAULT_LOOP_ITEM;

  return {
    variables,
    allowElse,
    allowNesting,
    allowBlock,
    defaultItem,
    display: 'inline',
    openLoopEditorModal: typeof config.openLoopEditorModal === 'function' ? config.openLoopEditorModal : undefined
  };
};

export const readLoopFromAttributes = getAttr => ({
  item: getAttr(TEMPLATE_LOOP_ITEM_ATTR) || DEFAULT_LOOP_ITEM,
  collection: getAttr(TEMPLATE_LOOP_COLLECTION_ATTR) || ''
});

/** model 元素 → { item, collection } */
export const readLoopFromModel = modelElement => {
  if (!modelElement) {
    return { item: DEFAULT_LOOP_ITEM, collection: '' };
  }
  return {
    item: modelElement.getAttribute('item') || DEFAULT_LOOP_ITEM,
    collection: modelElement.getAttribute('collection') || ''
  };
};

/** 写入 model 的 attributes */
export const buildLoopModelAttributes = ({ item, collection, hasElse } = {}) => {
  const nextItem = String(item != null ? item : DEFAULT_LOOP_ITEM).trim() || DEFAULT_LOOP_ITEM;
  const nextCollection = String(collection != null ? collection : '').trim();
  return {
    item: nextItem,
    collection: nextCollection,
    ...(hasElse !== undefined ? { hasElse: !!hasElse } : {})
  };
};

const getAttr = (el, name) => el.getAttribute?.(name) || '';

const VOID_TAGS = new Set(['br', 'hr', 'img', 'wbr']);

const escapeAttr = value => String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const serializeElementChildren = el => {
  if (!el) {
    return '';
  }
  let html = '';
  el.childNodes.forEach(node => {
    if (node.nodeType === 3) {
      html += node.textContent || '';
      return;
    }
    if (node.nodeType !== 1) {
      return;
    }
    const tag = node.tagName.toLowerCase();
    if (tag === 'br') {
      html += '<br>';
      return;
    }
    const attrs = [];
    Array.from(node.attributes || []).forEach(attr => {
      if (attr.name === 'contenteditable' || attr.name.startsWith('data-cke') || attr.name === 'data-branch') {
        return;
      }
      if (attr.name === 'class') {
        const classes = attr.value
          .split(/\s+/)
          .filter(name => name && !name.startsWith('ck-') && !name.startsWith(`${TEMPLATE_LOOP_CLASS}`));
        if (classes.length) {
          attrs.push(`class="${escapeAttr(classes.join(' '))}"`);
        }
        return;
      }
      attrs.push(`${attr.name}="${escapeAttr(attr.value)}"`);
    });
    const attrText = attrs.length ? ` ${attrs.join(' ')}` : '';
    if (VOID_TAGS.has(tag)) {
      html += `<${tag}${attrText}>`;
      return;
    }
    html += `<${tag}${attrText}>${serializeElementChildren(node)}</${tag}>`;
  });
  return html;
};

const readBranchText = el => {
  if (!el) {
    return '';
  }
  let html = '';
  el.childNodes.forEach(node => {
    if (node.nodeType === 3) {
      html += node.textContent || '';
      return;
    }
    if (node.nodeType === 1 && node.tagName === 'BR') {
      html += '&lt;br&gt;';
      return;
    }
    if (node.nodeType === 1) {
      html += readBranchText(node);
    }
  });
  return html;
};

/**
 * 将数据态 loop span 的内部还原为 Liquid for（供 getData）
 */
export const unwrapTemplateLoopSpans = html => {
  if (!html || typeof html !== 'string' || !html.includes(TEMPLATE_LOOP_CLASS)) {
    return html;
  }

  const withVars = unwrapTemplateVariableSpans(html);

  if (typeof DOMParser === 'undefined') {
    return withVars.replace(new RegExp(`<(?:span|div)\\b[^>]*\\b${TEMPLATE_LOOP_CLASS}\\b[^>]*>[\\s\\S]*?<\\/(?:span|div)>`, 'gi'), '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="ck-template-loop-root">${withVars}</div>`, 'text/html');
  const root = doc.getElementById('ck-template-loop-root');
  if (!root) {
    return withVars;
  }

  const replacements = [];
  const loopNodes = Array.from(root.querySelectorAll(`span.${TEMPLATE_LOOP_CLASS}, div.${TEMPLATE_LOOP_CLASS}`)).sort((a, b) => {
    let depthA = 0;
    let depthB = 0;
    for (let node = a.parentElement; node; node = node.parentElement) depthA += 1;
    for (let node = b.parentElement; node; node = node.parentElement) depthB += 1;
    return depthB - depthA;
  });

  loopNodes.forEach((span, index) => {
    const { item, collection } = readLoopFromAttributes(name => getAttr(span, name));
    const hasElse = getAttr(span, TEMPLATE_LOOP_HAS_ELSE_ATTR) === 'true';
    const layout =
      getAttr(span, TEMPLATE_LOOP_LAYOUT_ATTR) === LAYOUT_BLOCK || span.classList.contains(`${TEMPLATE_LOOP_CLASS}--block`)
        ? LAYOUT_BLOCK
        : 'inline';

    const thenEl = span.querySelector(':scope > .ck-template-loop__then');
    if (!thenEl) {
      return;
    }
    const elseEl = span.querySelector(':scope > .ck-template-loop__else');
    let thenHtml = layout === LAYOUT_BLOCK ? serializeElementChildren(thenEl) : readBranchText(thenEl);
    let elseHtml = layout === LAYOUT_BLOCK ? serializeElementChildren(elseEl) : readBranchText(elseEl);
    replacements.forEach(([marker, text]) => {
      thenHtml = thenHtml.split(marker).join(text);
      elseHtml = elseHtml.split(marker).join(text);
    });
    const text = wrapForEvaluate({
      item,
      collection,
      hasElse,
      thenHtml,
      elseHtml,
      layout
    });

    span.setAttribute(TEMPLATE_LOOP_LAYOUT_ATTR, layout);
    span.setAttribute(TEMPLATE_LOOP_ITEM_ATTR, item);
    span.setAttribute(TEMPLATE_LOOP_COLLECTION_ATTR, collection);
    span.setAttribute(TEMPLATE_LOOP_HAS_ELSE_ATTR, hasElse ? 'true' : 'false');

    while (span.firstChild) {
      span.removeChild(span.firstChild);
    }

    const marker = `%%CK-TEMPLATE-LOOP-${index}%%`;
    replacements.push([marker, text]);
    span.appendChild(doc.createTextNode(marker));
  });

  let output = root.innerHTML;
  replacements.forEach(([marker, text]) => {
    output = output.split(marker).join(text);
  });
  return output;
};