/**
 * CKEditor 吸顶把工具栏设为 position:fixed，并把 top 写成相对视口的坐标。
 * 祖先一旦成为 fixed 的包含块（transform、filter、container-type、contain 等），
 * 浏览器会从该祖先的 padding edge 起算 top，视口坐标会被多加一次祖先偏移。
 * 弹窗入场动画的 transform、布局上的 container-type 都会触发这个问题。
 */

const WILL_CHANGE_CONTAINING_BLOCK = /(?:^|,)\s*(?:transform|translate|rotate|scale|perspective|filter|backdrop-filter|contain)\s*(?:,|$)/;

const isSet = value => !!value && value !== 'none';

export const createsFixedContainingBlock = style => {
  if (!style) {
    return false;
  }

  if (
    isSet(style.transform) ||
    isSet(style.translate) ||
    isSet(style.rotate) ||
    isSet(style.scale) ||
    isSet(style.perspective) ||
    isSet(style.filter) ||
    isSet(style.backdropFilter) ||
    isSet(style.webkitBackdropFilter) ||
    isSet(style.offsetPath)
  ) {
    return true;
  }

  if (/\b(?:layout|paint|strict|content)\b/.test(style.contain || '')) {
    return true;
  }

  // container-type 非 normal 会带上 layout / size containment，从而成为 fixed 包含块
  if (style.containerType && style.containerType !== 'normal') {
    return true;
  }

  return WILL_CHANGE_CONTAINING_BLOCK.test(style.willChange || '');
};

export const findFixedContainingBlock = element => {
  let node = element?.parentElement || null;

  while (node && node !== document.documentElement) {
    if (createsFixedContainingBlock(window.getComputedStyle(node))) {
      return node;
    }
    node = node.parentElement;
  }

  if (node && createsFixedContainingBlock(window.getComputedStyle(node))) {
    return node;
  }

  return null;
};

export const toContainingBlockTop = (viewportTop, containingBlock) => {
  if (!containingBlock || typeof viewportTop !== 'number' || Number.isNaN(viewportTop)) {
    return viewportTop;
  }

  const rect = containingBlock.getBoundingClientRect();
  const borderTop = parseFloat(window.getComputedStyle(containingBlock).borderTopWidth) || 0;

  return viewportTop - rect.top - borderTop;
};

export const correctStickyContainingBlock = panel => {
  const element = panel?.contentPanelElement;

  if (!element || !panel.isSticky || panel._isStickyToTheBottomOfLimiter) {
    return;
  }

  const containingBlock = findFixedContainingBlock(element);

  if (!containingBlock) {
    return;
  }

  const nextTop = toContainingBlockTop(panel._stickyTopOffset, containingBlock);

  if (typeof nextTop !== 'number' || Number.isNaN(nextTop)) {
    return;
  }

  element.style.top = `${nextTop}px`;
};

export const bindStickyContainingBlock = (panel, editor) => {
  if (!panel || panel._kneStickyContainingBlockBound) {
    return;
  }

  panel._kneStickyContainingBlockBound = true;

  const original = panel.checkIfShouldBeSticky.bind(panel);

  panel.checkIfShouldBeSticky = () => {
    original();
    correctStickyContainingBlock(panel);
  };

  const refresh = () => {
    panel.checkIfShouldBeSticky();
  };

  // 弹窗动画结束后包含块可能变化，而动画本身不触发 scroll
  document.addEventListener('animationend', refresh, true);
  document.addEventListener('transitionend', refresh, true);
  window.addEventListener('resize', refresh);

  editor.on('destroy', () => {
    document.removeEventListener('animationend', refresh, true);
    document.removeEventListener('transitionend', refresh, true);
    window.removeEventListener('resize', refresh);
    panel.checkIfShouldBeSticky = original;
    panel._kneStickyContainingBlockBound = false;
  });
};
