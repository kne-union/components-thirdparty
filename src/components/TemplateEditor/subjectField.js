import { useEffect, useRef } from 'react';
import { Dropdown } from 'antd';
import { useIntl } from '@kne/react-intl';
import classnames from 'classnames';
import withLocale from './withLocale';
import { insertSubjectChip, labelOf, paintSubject, serializeSubject } from './subjectTokens';
import style from './style.module.scss';

const EMPTY_VARIABLES = [];

const TemplateSubjectField = withLocale(({ value, onChange, onBlur, onFocus, variables = EMPTY_VARIABLES, readOnly = false, disabled = false, className }) => {
  const { formatMessage } = useIntl();
  const ref = useRef(null);
  const composing = useRef(false);
  const locked = readOnly || disabled;

  useEffect(() => {
    const root = ref.current;
    if (!root || composing.current || serializeSubject(root) === String(value || '').replace(/\s+/g, ' ')) {
      return;
    }
    paintSubject(root, value, variables, style['subject-var']);
  }, [value, variables]);

  const emit = () => {
    const root = ref.current;
    if (!root) {
      return;
    }
    onChange?.(serializeSubject(root));
  };

  return (
    <div className={classnames(className, style['subject'], { [style['is-readonly']]: locked })}>
      <div
        ref={ref}
        className={style['subject-input']}
        contentEditable={!locked}
        role="textbox"
        aria-label={formatMessage({ id: 'TemplateEditorSubject' })}
        aria-multiline="false"
        aria-readonly={locked}
        suppressContentEditableWarning
        onFocus={onFocus}
        onInput={() => {
          if (!composing.current) {
            emit();
          }
        }}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
          emit();
        }}
        onBlur={onBlur}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.preventDefault();
          }
        }}
        onPaste={event => {
          event.preventDefault();
          const text = String(event.clipboardData?.getData('text/plain') || '').replace(/\s+/g, ' ');
          document.execCommand('insertText', false, text);
        }}
      />
      {locked || variables.length === 0 ? null : (
        <Dropdown
          trigger={['click']}
          menu={{
            items: variables.map(item => ({ key: item.name, label: item.label || item.name })),
            onClick: ({ key }) => {
              const root = ref.current;
              if (!root) {
                return;
              }
              root.focus();
              insertSubjectChip(root, key, labelOf(variables, key), style['subject-var']);
              emit();
            }
          }}>
          <button type="button" className={style['subject-insert']} onMouseDown={event => event.preventDefault()}>
            {formatMessage({ id: 'TemplateEditorInsertVariable' })}
          </button>
        </Dropdown>
      )}
    </div>
  );
});

export default TemplateSubjectField;
