import {
  decodeLiquidTagEntities as pkgDecodeLiquidTagEntities,
  findForMatches,
  wrapForEvaluate
} from '@kne/message-template';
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
import { TEMPLATE_CONDITION_CLASS } from '../TemplateConditionPlugin/constants';

const decodeLiquidTagEntities =
  typeof pkgDecodeLiquidTagEntities === 'function'
    ? pkgDecodeLiquidTagEntities
    : html =>
        String(html ?? '').replace(/(\{\{|\{%)([\s\S]*?)(\}\}|%\})/g, (full, open, body, close) => {
          if ((open === '{{' && close !== '}}') || (open === '{%' && close !== '%}')) {
            return full;
          }
          const decoded = String(body)
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/&quot;/gi, '"')
            .replace(/&#0*39;/g, "'")
            .replace(/&#x0*3[eE];/g, '>')
            .replace(/&#0*62;/g, '>');
          return `${open}${decoded}${close}`;
        });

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
export { decodeLiquidTagEntities };

export const formatLoopVariableOptionLabel = variable => {
  const name = variable?.name || '';
  const label = variable?.label || name;
  return label === name ? name : `${label}（${name}）`;
};

/**
 * 集合下拉选项：只来自循环变量（数组）；已有循环引用的集合不在列表里时也保留，避免编辑时丢值
 */
export const buildLoopCollectionOptions = (variables = [], { currentCollection } = {}) => {
  const list = (Array.isArray(variables) ? variables : []).filter(item => item?.name);
  const options = list.map(variable => ({
    label: formatLoopVariableOptionLabel(variable),
    value: variable.name
  }));

  const current = String(currentCollection || '').trim();
  if (current && !options.some(item => item.value === current)) {
    options.unshift({ label: current, value: current });
  }

  return options;
};

/**
 * 规范化 config.templateLoop；循环变量（数组）与普通模版变量分开配置，只读 templateLoop.variables
 */
export const resolveTemplateLoopSettings = (config = {}, variableConfig = {}) => {
  const variables = Array.isArray(config.variables) ? config.variables : [];
  const allowElse = config.allowElse !== false;
  const allowNesting = config.allowNesting !== false;
  const allowBlock = config.allowBlock !== false;
  const defaultItem =
    typeof config.defaultItem === 'string' && config.defaultItem.trim() ? config.defaultItem.trim() : DEFAULT_LOOP_ITEM;
  const previewData =
    config.previewData !== undefined
      ? config.previewData
      : variableConfig.previewData !== undefined
        ? variableConfig.previewData
        : null;

  return {
    variables,
    previewData,
    allowElse,
    allowNesting,
    allowBlock,
    defaultItem,
    display: 'inline'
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
    // 嵌套的条件已由条件插件的 getData 出口还原，保留外壳供 upcast 识别块级布局
    if (node.classList.contains(TEMPLATE_CONDITION_CLASS)) {
      html += node.outerHTML;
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

  return replaceTemplateNodes(root, `span.${TEMPLATE_LOOP_CLASS}, div.${TEMPLATE_LOOP_CLASS}`, () => unwrapLoopNode);
};

/**
 * 由深到浅把模版壳的内部替换成 Liquid 文本：内层先换成占位符，外层分支序列化后再填回，
 * 嵌套的条件 / 循环都按这一个顺序处理。resolveHandler 按节点返回处理函数。
 */
export const replaceTemplateNodes = (root, selector, resolveHandler) => {
  const doc = root.ownerDocument;
  const replacements = [];
  const applyMarkers = html => replacements.reduce((output, [marker, text]) => output.split(marker).join(text), html);
  const depthOf = node => {
    let depth = 0;
    for (let current = node.parentElement; current; current = current.parentElement) depth += 1;
    return depth;
  };
  Array.from(root.querySelectorAll(selector))
    .sort((a, b) => depthOf(b) - depthOf(a))
    .forEach(node => {
      const text = resolveHandler(node)(node, applyMarkers);
      if (text == null) {
        return;
      }
      while (node.firstChild) {
        node.removeChild(node.firstChild);
      }
      const marker = `%%CK-TEMPLATE-BLOCK-${replacements.length}%%`;
      replacements.push([marker, text]);
      node.appendChild(doc.createTextNode(marker));
    });
  // innerHTML 会把已还原的 Liquid 里的 >/< 编成 &gt;/&lt;，导出前解码回来
  return decodeLiquidTagEntities(applyMarkers(root.innerHTML));
};

/** 单个数据态循环壳 → Liquid for 文本；没有分支结构（已还原过）返回 null */
export const unwrapLoopNode = (span, applyMarkers) => {
  const { item, collection } = readLoopFromAttributes(name => getAttr(span, name));
  const hasElse = getAttr(span, TEMPLATE_LOOP_HAS_ELSE_ATTR) === 'true';
  const layout =
    getAttr(span, TEMPLATE_LOOP_LAYOUT_ATTR) === LAYOUT_BLOCK || span.classList.contains(`${TEMPLATE_LOOP_CLASS}--block`) ? LAYOUT_BLOCK : 'inline';

  const thenEl = span.querySelector(':scope > .ck-template-loop__then');
  if (!thenEl) {
    return null;
  }
  const elseEl = span.querySelector(':scope > .ck-template-loop__else');
  const thenHtml = applyMarkers(layout === LAYOUT_BLOCK ? serializeElementChildren(thenEl) : readBranchText(thenEl));
  const elseHtml = applyMarkers(layout === LAYOUT_BLOCK ? serializeElementChildren(elseEl) : readBranchText(elseEl));

  span.setAttribute(TEMPLATE_LOOP_LAYOUT_ATTR, layout);
  span.setAttribute(TEMPLATE_LOOP_ITEM_ATTR, item);
  span.setAttribute(TEMPLATE_LOOP_COLLECTION_ATTR, collection);
  span.setAttribute(TEMPLATE_LOOP_HAS_ELSE_ATTR, hasElse ? 'true' : 'false');

  return wrapForEvaluate({ item, collection, hasElse, thenHtml, elseHtml, layout });
};

const BLOCK_TAG_RE = /<(?:p|h[1-6]|div|ul|ol|li|table|blockquote|figure|pre|hr)\b/i;
const OPEN_P_TAIL_RE = /<p\b[^>]*>\s*$/i;
const CLOSE_P_HEAD_RE = /^\s*<\/p>/i;

const trimParagraphShell = html => String(html || '').replace(CLOSE_P_HEAD_RE, '').replace(OPEN_P_TAIL_RE, '');

/**
 * 手写的块级 Liquid for（标签独占段落、循环体是段落）补成编辑器可识别的 loop 块；
 * 已带 loop-block 标记或行内循环原样保留。
 */
export const normalizeBlockLoopHtml = html => {
  if (!html || typeof html !== 'string' || !/\{%\s*for\s/.test(html)) {
    return html;
  }
  const matches = findForMatches(html);
  if (!matches.length) {
    return html;
  }
  let output = '';
  let cursor = 0;
  matches.forEach(match => {
    if (match.layout === LAYOUT_BLOCK) {
      return;
    }
    const thenHtml = trimParagraphShell(match.thenHtml);
    const elseHtml = match.hasElse ? trimParagraphShell(match.elseHtml) : '';
    if (!BLOCK_TAG_RE.test(thenHtml) && !BLOCK_TAG_RE.test(elseHtml)) {
      return;
    }
    let start = match.start;
    let end = match.end;
    const before = html.slice(cursor, start);
    const openShell = before.match(OPEN_P_TAIL_RE);
    if (openShell) {
      start -= openShell[0].length;
      const closeShell = html.slice(end).match(CLOSE_P_HEAD_RE);
      if (closeShell) {
        end += closeShell[0].length;
      }
    }
    const loopHtml = wrapForEvaluate({
      item: match.item,
      collection: match.collection,
      hasElse: match.hasElse,
      thenHtml: normalizeBlockLoopHtml(thenHtml),
      elseHtml: normalizeBlockLoopHtml(elseHtml),
      layout: LAYOUT_BLOCK
    });
    output +=
      html.slice(cursor, start) +
      `<div class="${TEMPLATE_LOOP_CLASS} ${TEMPLATE_LOOP_CLASS}--block" ${TEMPLATE_LOOP_ITEM_ATTR}="${escapeAttr(match.item)}" ` +
      `${TEMPLATE_LOOP_COLLECTION_ATTR}="${escapeAttr(match.collection)}" ${TEMPLATE_LOOP_HAS_ELSE_ATTR}="${match.hasElse ? 'true' : 'false'}" ` +
      `${TEMPLATE_LOOP_LAYOUT_ATTR}="${LAYOUT_BLOCK}">${loopHtml}</div>`;
    cursor = end;
  });
  return cursor === 0 ? html : output + html.slice(cursor);
};