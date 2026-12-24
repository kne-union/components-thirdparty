import { insertSubjectChip, paintSubject, serializeSubject } from './subjectTokens';

const chipClass = 'subject-var';

describe('subject tokens', () => {
  test('paints variable chips and serializes them back to liquid tokens', () => {
    const root = document.createElement('div');
    paintSubject(root, '{{ companyName }}【{{ jobName }}】面试邀请函', [
      { name: 'companyName', label: '公司名称' },
      { name: 'jobName', label: '职位' }
    ], chipClass);

    const chips = [...root.querySelectorAll('[data-var]')];
    expect(chips.map(chip => chip.textContent)).toEqual(['公司名称', '职位']);
    expect(chips.every(chip => chip.contentEditable === 'false')).toBe(true);
    expect(serializeSubject(root)).toBe('{{ companyName }}【{{ jobName }}】面试邀请函');
  });

  test('unknown variables keep the token name and newlines stay on one line', () => {
    const root = document.createElement('div');
    paintSubject(root, 'Hello\n{{ missing }}', [], chipClass);
    expect(root.textContent).toBe('Hello missing');
    expect(serializeSubject(root)).toBe('Hello {{ missing }}');
  });

  test('inserts a chip at the caret', () => {
    const root = document.createElement('div');
    root.contentEditable = 'true';
    document.body.append(root);
    paintSubject(root, '邀请函', [], chipClass);
    const text = root.firstChild;
    const range = document.createRange();
    range.setStart(text, text.textContent.length);
    range.collapse(true);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    insertSubjectChip(root, 'jobName', '职位', chipClass);
    expect(serializeSubject(root)).toBe('邀请函{{ jobName }}');
    root.remove();
  });
});
