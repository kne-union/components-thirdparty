import {
  normalizeConditionClauses as pkgNormalizeConditionClauses,
  LIQUID_IF_OPEN_RE,
  normalizeOperator as pkgNormalizeOperator,
  normalizeJoiner,
  resolveSubjectLabel,
  formatClauseBadge as pkgFormatClauseBadge,
  formatJoinerLabel,
  buildClauseExpression as pkgBuildClauseExpression,
  parseSingleClauseExpression as pkgParseSingleClauseExpression,
  parseConditionExpression as pkgParseConditionExpression,
  findConditionMatches,
  findUnbalancedTemplateTags,
  validateTemplateHtml as pkgValidateTemplateHtml,
  decodeLiquidTagEntities as pkgDecodeLiquidTagEntities
} from '@kne/message-template';
import {
  DEFAULT_MAX_CLAUSES,
  DEFAULT_OPERATORS,
  OPERATOR_FILLED,
  OPERATOR_GT,
  OPERATOR_GTE,
  OPERATOR_LT,
  OPERATOR_LTE,
  JOINER_OR,
  TEMPLATE_CONDITION_CLASS,
  LAYOUT_BLOCK,
  LAYOUT_INLINE,
  TEMPLATE_CONDITION_CLAUSES_ATTR,
  TEMPLATE_CONDITION_HAS_ELSE_ATTR,
  TEMPLATE_CONDITION_JOINER_ATTR,
  TEMPLATE_CONDITION_LAYOUT_ATTR,
  TEMPLATE_CONDITION_OPERATOR_ATTR,
  TEMPLATE_CONDITION_SUBJECT_ATTR,
  TEMPLATE_CONDITION_VALUE_ATTR
} from './constants';
import { unwrapTemplateVariableSpans } from '../TemplateVariablePlugin/templateSyntax';
import { TEMPLATE_LOOP_CLASS } from '../TemplateLoopPlugin/constants';
import { replaceTemplateNodes, unwrapLoopNode } from '../TemplateLoopPlugin/loopSyntax';

/** 兼容未发版 message-template：还原 {% if a &gt; 1 %} 一类实体 */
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

/** 始终用含比较算子的本地 DEFAULT，避免旧版 @kne/message-template 把 gt 归一成 filled */
export const normalizeOperator = (operator, allowed = DEFAULT_OPERATORS) =>
  pkgNormalizeOperator(operator, allowed);

export const normalizeConditionClauses = (input = {}, operators = DEFAULT_OPERATORS) =>
  pkgNormalizeConditionClauses(input, operators);

const quoteLiteral = value => {
  if (value === null || value === undefined) {
    return "''";
  }
  const raw = String(value);
  if (/^-?\d+(\.\d+)?$/.test(raw)) {
    return raw;
  }
  return `'${raw.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
};

/** 徽章文案：本地处理比较算子（旧包 formatClauseBadge 会先 normalize 掉 gt） */
export const formatClauseBadge = (clause = {}, variables = []) => {
  const op = normalizeOperator(clause.operator);
  const label = resolveSubjectLabel(clause.subject, variables);
  if (op === OPERATOR_GT) {
    return `${label}>${clause.value ?? ''}`;
  }
  if (op === OPERATOR_GTE) {
    return `${label}≥${clause.value ?? ''}`;
  }
  if (op === OPERATOR_LT) {
    return `${label}<${clause.value ?? ''}`;
  }
  if (op === OPERATOR_LTE) {
    return `${label}≤${clause.value ?? ''}`;
  }
  return pkgFormatClauseBadge({ ...clause, operator: op }, variables);
};

export const formatConditionBadge = (input, variables = []) => {
  const { clauses, joiner } = normalizeConditionClauses(input);
  const joinerLabel = formatJoinerLabel(joiner);
  if (clauses.length <= 1) {
    return formatClauseBadge(clauses[0] || {}, variables);
  }
  return clauses.map(clause => formatClauseBadge(clause, variables)).join(` ${joinerLabel} `);
};

export const buildClauseExpression = ({ subject, operator, value } = {}) => {
  const name = String(subject ?? '').trim();
  if (!name) {
    return pkgBuildClauseExpression({ subject, operator, value });
  }
  const op = normalizeOperator(operator);
  if (op === OPERATOR_GT) {
    return `${name} > ${quoteLiteral(value)}`;
  }
  if (op === OPERATOR_GTE) {
    return `${name} >= ${quoteLiteral(value)}`;
  }
  if (op === OPERATOR_LT) {
    return `${name} < ${quoteLiteral(value)}`;
  }
  if (op === OPERATOR_LTE) {
    return `${name} <= ${quoteLiteral(value)}`;
  }
  return pkgBuildClauseExpression({ subject: name, operator: op, value });
};

export const buildConditionExpression = (input = {}) => {
  const { clauses, joiner } = normalizeConditionClauses(input);
  const token = joiner === JOINER_OR ? 'or' : 'and';
  return clauses.map(clause => buildClauseExpression(clause)).join(` ${token} `);
};

export const parseSingleClauseExpression = expr => {
  const text = String(expr ?? '').trim();
  const compare = text.match(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*(>=|<=|>|<)\s*(.+)$/);
  if (compare) {
    const [, subject, token, raw] = compare;
    const operator =
      token === '>=' ? OPERATOR_GTE : token === '<=' ? OPERATOR_LTE : token === '>' ? OPERATOR_GT : OPERATOR_LT;
    let value = raw.trim();
    if (
      (value.startsWith("'") && value.endsWith("'")) ||
      (value.startsWith('"') && value.endsWith('"'))
    ) {
      value = value.slice(1, -1).replace(/\\(.)/g, '$1');
    }
    return { subject, operator, value };
  }
  return pkgParseSingleClauseExpression(expr);
};

export const parseConditionExpression = expr => {
  const parsed = pkgParseConditionExpression(expr);
  if (parsed?.clauses?.length) {
    return normalizeConditionClauses(parsed);
  }
  // 旧包解析不到比较式时，尝试单条比较
  const single = parseSingleClauseExpression(expr);
  if (single) {
    return normalizeConditionClauses({ clauses: [single] });
  }
  return parsed;
};

/** 从数据态元素属性读取 clauses（用本地 DEFAULT，保留 gt/gte/lt/lte） */
export const readClausesFromAttributes = getAttr => {
  const read = name => (typeof getAttr === 'function' ? getAttr(name) : '');
  const rawClauses = read(TEMPLATE_CONDITION_CLAUSES_ATTR);
  const joiner = normalizeJoiner(read(TEMPLATE_CONDITION_JOINER_ATTR));

  if (rawClauses) {
    try {
      const parsed = JSON.parse(rawClauses);
      if (Array.isArray(parsed) && parsed.length) {
        return normalizeConditionClauses({ clauses: parsed, joiner });
      }
    } catch (e) {
      // fall through
    }
  }

  return normalizeConditionClauses({
    subject: read(TEMPLATE_CONDITION_SUBJECT_ATTR),
    operator: typeof getAttr === 'function' ? getAttr(TEMPLATE_CONDITION_OPERATOR_ATTR) : OPERATOR_FILLED,
    value: read(TEMPLATE_CONDITION_VALUE_ATTR),
    joiner
  });
};

/** 用 then/else 内容拼 Liquid if（走本地 buildConditionExpression，保证比较算子） */
export const wrapConditionEvaluate = ({ subject, operator, value, clauses, joiner, hasElse, thenHtml, elseHtml }) => {
  const expr = buildConditionExpression({ subject, operator, value, clauses, joiner });
  const thenPart = thenHtml ?? '';
  if (hasElse) {
    return `{% if ${expr} %}${thenPart}{% else %}${elseHtml ?? ''}{% endif %}`;
  }
  return `{% if ${expr} %}${thenPart}{% endif %}`;
};

const containsHtmlTag = html => /<[a-zA-Z]/.test(String(html || ''));

/** then/else 是否只含行内容（img/span/a…）；含 p/div/table 等则需块级壳 */
const isInlineOnlyHtml = html => {
  const source = String(html || '');
  if (!source.trim()) {
    return true;
  }
  return !/<(p|h[1-6]|div|ul|ol|li|figure|table|thead|tbody|tr|td|th|blockquote|section|article|header|footer|pre)\b/i.test(source);
};

const escapeAttr = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** then/else 含块级标签时包一层，便于 block 条件槽接收 */
const ensureBlockFragment = html => {
  const trimmed = String(html || '').trim();
  if (!trimmed) {
    return '<p></p>';
  }
  if (/^<(p|h[1-6]|div|ul|ol|figure|table|blockquote)\b/i.test(trimmed)) {
    return trimmed;
  }
  return `<p>${trimmed}</p>`;
};

/** 粗判 match 是否落在未闭合的 td/th 内（表格单元格无法安全插入块级 widget） */
const isInsideTableCell = (html, offset) => {
  const before = String(html || '').slice(0, offset);
  const opens = (before.match(/<t[dh]\b[^>]*>/gi) || []).length;
  const closes = (before.match(/<\/t[dh]>/gi) || []).length;
  return opens > closes;
};

/**
 * setData 前处理：then/else 里带 HTML（如 img）时，浏览器会把 `{% if %}` 拆成多个文本节点，
 * 纯 text upcast 无法匹配完整条件。预先包成带 data-* 的条件壳：
 * - 仅行内容 / 位于 td|th 内 → 行内 span（表格单元格不能插块级 object）
 * - 含块级标签且不在单元格 → 块级 div
 * 已是条件壳的片段先占位，避免重复包装。
 */
export const wrapLiquidConditionsForUpcast = html => {
  if (!html || typeof html !== 'string' || !html.includes('{%')) {
    return html;
  }
  const source = decodeLiquidTagEntities(html);
  const shellRe = new RegExp(`<(span|div)\\b[^>]*\\b${TEMPLATE_CONDITION_CLASS}\\b[^>]*>[\\s\\S]*?<\\/\\1>`, 'gi');
  const shells = [];
  let work = source.replace(shellRe, full => {
    const marker = `%%CK_COND_SHELL_${shells.length}%%`;
    shells.push(full);
    return marker;
  });

  const matches = findConditionMatches(work);
  if (!matches.length) {
    return source;
  }

  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const match = matches[i];
    if (!containsHtmlTag(match.thenHtml) && !containsHtmlTag(match.elseHtml)) {
      continue;
    }
    const { clauses, joiner } = normalizeConditionClauses(match);
    const first = clauses[0] || {};
    const preferInline =
      isInsideTableCell(work, match.start) || (isInlineOnlyHtml(match.thenHtml) && isInlineOnlyHtml(match.elseHtml));
    const layout = preferInline ? LAYOUT_INLINE : LAYOUT_BLOCK;
    const tag = layout === LAYOUT_BLOCK ? 'div' : 'span';
    const className =
      layout === LAYOUT_BLOCK ? `${TEMPLATE_CONDITION_CLASS} ${TEMPLATE_CONDITION_CLASS}--block` : TEMPLATE_CONDITION_CLASS;
    const attrs = [
      `class="${className}"`,
      `${TEMPLATE_CONDITION_LAYOUT_ATTR}="${layout}"`,
      `${TEMPLATE_CONDITION_HAS_ELSE_ATTR}="${match.hasElse ? 'true' : 'false'}"`,
      `${TEMPLATE_CONDITION_CLAUSES_ATTR}="${escapeAttr(JSON.stringify(clauses))}"`,
      `${TEMPLATE_CONDITION_JOINER_ATTR}="${escapeAttr(joiner)}"`,
      `${TEMPLATE_CONDITION_SUBJECT_ATTR}="${escapeAttr(first.subject || '')}"`,
      `${TEMPLATE_CONDITION_OPERATOR_ATTR}="${escapeAttr(first.operator || OPERATOR_FILLED)}"`,
      `${TEMPLATE_CONDITION_VALUE_ATTR}="${escapeAttr(first.value || '')}"`
    ].join(' ');
    const thenBody = layout === LAYOUT_BLOCK ? ensureBlockFragment(match.thenHtml) : String(match.thenHtml || '');
    const elseBody = layout === LAYOUT_BLOCK ? ensureBlockFragment(match.elseHtml) : String(match.elseHtml || '');
    const thenPart = `<${tag} class="${TEMPLATE_CONDITION_CLASS}__then" data-branch="then">${thenBody}</${tag}>`;
    const elsePart = match.hasElse
      ? `<${tag} class="${TEMPLATE_CONDITION_CLASS}__else" data-branch="else">${elseBody}</${tag}>`
      : '';
    const wrapped = `<${tag} ${attrs}>${thenPart}${elsePart}</${tag}>`;
    work = `${work.slice(0, match.start)}${wrapped}${work.slice(match.end)}`;
  }

  shells.forEach((shellHtml, index) => {
    work = work.split(`%%CK_COND_SHELL_${index}%%`).join(shellHtml);
  });
  return work;
};

/**
 * 模版校验：解码 Liquid 标签内 HTML 实体；旧版包拒绝比较算子时用本地 parse 占位。
 */
export const validateTemplateHtml = html => {
  const source = decodeLiquidTagEntities(html);
  const rewritten = source.replace(/\{%\s*if\s+([\s\S]*?)\s*%\}/g, (full, args) => {
    const expr = String(args).trim();
    if (!expr) {
      return full;
    }
    if (parseConditionExpression(expr)) {
      return '{% if __ck_condition_ok %}';
    }
    return full;
  });
  return pkgValidateTemplateHtml(rewritten);
};

export {
  LIQUID_IF_OPEN_RE,
  normalizeJoiner,
  resolveSubjectLabel,
  formatJoinerLabel,
  findConditionMatches,
  findUnbalancedTemplateTags
};

/**
 * 规范化 config.templateCondition
 */
export const resolveTemplateConditionSettings = (config = {}, variableConfig = {}) => {
  const variables = Array.isArray(config.variables) ? config.variables : Array.isArray(variableConfig.variables) ? variableConfig.variables : [];
  const operators = Array.isArray(config.operators) && config.operators.length ? config.operators : DEFAULT_OPERATORS;
  const allowElse = config.allowElse !== false;
  const allowNesting = config.allowNesting !== false;
  const allowBlock = config.allowBlock !== false;
  const maxClauses = Number.isFinite(config.maxClauses) && config.maxClauses > 0 ? Math.floor(config.maxClauses) : DEFAULT_MAX_CLAUSES;

  return {
    variables,
    operators,
    allowElse,
    allowNesting,
    allowBlock,
    maxClauses,
    display: 'inline',
    openCompareValueModal: typeof config.openCompareValueModal === 'function' ? config.openCompareValueModal : undefined,
    openConditionEditorModal: typeof config.openConditionEditorModal === 'function' ? config.openConditionEditorModal : undefined
  };
};

/** model 元素 → { clauses, joiner } */
export const readClausesFromModel = modelElement => {
  if (!modelElement) {
    return normalizeConditionClauses({});
  }
  const stored = modelElement.getAttribute('clauses');
  if (Array.isArray(stored) && stored.length) {
    return normalizeConditionClauses({
      clauses: stored,
      joiner: modelElement.getAttribute('joiner')
    });
  }
  return normalizeConditionClauses({
    subject: modelElement.getAttribute('subject'),
    operator: modelElement.getAttribute('operator'),
    value: modelElement.getAttribute('value'),
    joiner: modelElement.getAttribute('joiner')
  });
};

/** 写入 model 的 attributes（含兼容首条三属性） */
export const buildConditionModelAttributes = (input = {}, { hasElse, operators } = {}) => {
  const { clauses, joiner } = normalizeConditionClauses(input, operators || DEFAULT_OPERATORS);
  const first = clauses[0];
  return {
    subject: first.subject,
    operator: first.operator,
    value: first.value,
    clauses,
    joiner,
    ...(hasElse !== undefined ? { hasElse: !!hasElse } : {})
  };
};

const getAttr = (el, name) => el.getAttribute?.(name) || '';

const VOID_TAGS = new Set(['br', 'hr', 'img', 'wbr']);

/** 块级分支保留标题、段落和样式 class；文本用 textContent，避免把模版标签里的字符编成实体 */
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
    // 嵌套的循环由循环插件的 getData 出口还原，这里原样保留
    if (node.classList.contains(TEMPLATE_LOOP_CLASS)) {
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
          .filter(name => name && !name.startsWith('ck-') && !name.startsWith(`${TEMPLATE_CONDITION_CLASS}`));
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

/** 槽内只允许文本和变量芯片；用 textContent 取出，避免 innerHTML 把模版标签里的字符编成实体。换行存成 &lt;br&gt;，避免真实 br 把 if 拆成多段文本。 */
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
 * 将数据态 condition span 的内部还原为 Liquid if（供 getData）
 * 外层 span 及其 data-template-condition-* 属性保留；badge / 否则分隔不进入导出文本。
 * 循环壳在同一遍里按深度一起还原，条件与循环互相嵌套时内层总是先成文本。
 */
export const unwrapTemplateConditionSpans = html => {
  if (!html || typeof html !== 'string' || !html.includes(TEMPLATE_CONDITION_CLASS)) {
    return html;
  }

  const withVars = unwrapTemplateVariableSpans(html);

  if (typeof DOMParser === 'undefined') {
    return withVars.replace(new RegExp(`<span\\b[^>]*\\b${TEMPLATE_CONDITION_CLASS}\\b[^>]*>[\\s\\S]*?<\\/span>`, 'gi'), '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="ck-template-condition-root">${withVars}</div>`, 'text/html');
  const root = doc.getElementById('ck-template-condition-root');
  if (!root) {
    return withVars;
  }

  return replaceTemplateNodes(
    root,
    `span.${TEMPLATE_CONDITION_CLASS}, div.${TEMPLATE_CONDITION_CLASS}, span.${TEMPLATE_LOOP_CLASS}, div.${TEMPLATE_LOOP_CLASS}`,
    node => (node.classList.contains(TEMPLATE_LOOP_CLASS) ? unwrapLoopNode : unwrapConditionNode)
  );
};

/** 单个数据态条件壳 → Liquid if 文本；没有分支结构（已还原过）返回 null */
const unwrapConditionNode = (span, applyMarkers) => {
  const { clauses, joiner } = readClausesFromAttributes(name => getAttr(span, name));
  const hasElse = getAttr(span, TEMPLATE_CONDITION_HAS_ELSE_ATTR) === 'true';
  const layout =
    getAttr(span, TEMPLATE_CONDITION_LAYOUT_ATTR) === LAYOUT_BLOCK || span.classList.contains(`${TEMPLATE_CONDITION_CLASS}--block`)
      ? LAYOUT_BLOCK
      : 'inline';

  const thenEl = span.querySelector(':scope > .ck-template-condition__then');
  if (!thenEl) {
    return null;
  }
  const elseEl = span.querySelector(':scope > .ck-template-condition__else');
  // 行内壳若含 img 等元素，不能只用 textContent，否则 getData 会丢掉图片
  const readBranch = el => {
    if (!el) {
      return '';
    }
    if (layout === LAYOUT_BLOCK) {
      return serializeElementChildren(el);
    }
    const hasElementChild = Array.from(el.childNodes || []).some(node => node.nodeType === 1 && node.tagName !== 'BR');
    return hasElementChild ? serializeElementChildren(el) : readBranchText(el);
  };
  const thenHtml = applyMarkers(readBranch(thenEl));
  const elseHtml = applyMarkers(readBranch(elseEl));

  span.setAttribute(TEMPLATE_CONDITION_LAYOUT_ATTR, layout);
  span.setAttribute(TEMPLATE_CONDITION_CLAUSES_ATTR, JSON.stringify(clauses));
  span.setAttribute(TEMPLATE_CONDITION_JOINER_ATTR, joiner);
  const first = clauses[0] || {};
  span.setAttribute(TEMPLATE_CONDITION_SUBJECT_ATTR, first.subject || '');
  span.setAttribute(TEMPLATE_CONDITION_OPERATOR_ATTR, first.operator || OPERATOR_FILLED);
  span.setAttribute(TEMPLATE_CONDITION_VALUE_ATTR, first.value || '');

  return wrapConditionEvaluate({ clauses, joiner, hasElse, thenHtml, elseHtml });
};

export { ELSE_SEP_TEXT, JOINER_AND, JOINER_OR } from './constants';
