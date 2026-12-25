import { Collapse, Tooltip } from 'antd';
import classnames from 'classnames';
import { useIntl } from '@kne/react-intl';
import style from './style.module.scss';

/** 引用参考：列出当前组件可用的参数、组件和工具，点击插入编辑器。groups: [{ key, title, tokens: [{ label, text, tip, onClick }] }]，传 onClick 时不插入 */
const ReferencePanel = ({ groups, copyOnly, onInsert }) => {
  const { formatMessage } = useIntl();
  return (
    <Collapse
      size="small"
      bordered={false}
      className={style['ref-collapse']}
      items={[
        {
          key: 'refer',
          label: formatMessage({ id: 'RefLabel' }),
          children: (
            <div className={style['ref-list']}>
              {groups.map(group => (
                <div key={group.key} className={style['ref-row']}>
                  <div className={style['ref-label']}>{group.title}</div>
                  <div className={style['ref-tokens']}>
                    {group.tokens.length ? (
                      group.tokens.map(token => (
                        <Tooltip key={token.label} title={token.tip || formatMessage({ id: copyOnly ? 'RefClickCopy' : 'RefClickInsert' })}>
                          <button type="button" className={classnames(style['ref-token'], style['ref-token-action'])} onClick={token.onClick || (() => onInsert(token.text))}>
                            {token.label}
                          </button>
                        </Tooltip>
                      ))
                    ) : (
                      <span className={style['ref-empty']}>{formatMessage({ id: 'RefEmpty' })}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        }
      ]}
    />
  );
};

export default ReferencePanel;
