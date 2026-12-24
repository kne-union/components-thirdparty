export const SUBJECT_TOKEN = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g;

export const labelOf = (variables, name) => (variables || []).find(item => item.name === name)?.label || name;

const appendText = (root, text) => {
  const plain = String(text || '').replace(/\s+/g, ' ');
  if (plain) {
    root.append(plain);
  }
};

export const serializeSubject = root => {
  let text = '';
  const walk = node => {
    node.childNodes.forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) {
        return;
      }
      if (child.dataset?.var) {
        text += `{{ ${child.dataset.var} }}`;
        return;
      }
      if (child.tagName === 'BR') {
        return;
      }
      walk(child);
    });
  };
  walk(root);
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
};

export const paintSubject = (root, value, variables, chipClassName) => {
  root.replaceChildren();
  const source = String(value || '').replace(/\s+/g, ' ');
  let last = 0;
  source.replace(SUBJECT_TOKEN, (match, name, index) => {
    if (index > last) {
      appendText(root, source.slice(last, index));
    }
    const chip = root.ownerDocument.createElement('span');
    chip.className = chipClassName;
    chip.dataset.var = name;
    chip.contentEditable = 'false';
    chip.textContent = labelOf(variables, name);
    root.append(chip);
    last = index + match.length;
    return match;
  });
  if (last < source.length) {
    appendText(root, source.slice(last));
  }
};

export const insertSubjectChip = (root, name, label, chipClassName) => {
  const chip = root.ownerDocument.createElement('span');
  chip.className = chipClassName;
  chip.dataset.var = name;
  chip.contentEditable = 'false';
  chip.textContent = label;
  const selection = root.ownerDocument.defaultView.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  if (range && root.contains(range.commonAncestorContainer)) {
    range.deleteContents();
    range.insertNode(chip);
    range.setStartAfter(chip);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  root.append(chip);
};
