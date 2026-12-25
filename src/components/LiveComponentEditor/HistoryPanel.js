import { Button, Empty, Popconfirm, Tooltip, Typography } from 'antd';
import { CloseOutlined, DeleteOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import dayjs from 'dayjs';
import { useIntl } from '@kne/react-intl';
import style from './style.module.scss';

const formatTime = value => {
  const time = dayjs(value);
  return time.format(time.isSame(dayjs(), 'day') ? 'HH:mm:ss' : 'MM-DD HH:mm');
};

/** 编辑器内右侧滑出的历史面板；top 为工具栏下沿，展开时不遮挡工具栏 */
const HistoryPanel = ({ open, top, entries, currentId, readOnly, onRestore, onRemove, onClear, onClose, getPopupContainer }) => {
  const { formatMessage } = useIntl();
  const currentIndex = entries.findIndex(entry => entry.id === currentId);
  const items = entries.map((entry, index) => ({ entry, undone: currentIndex >= 0 && index > currentIndex })).reverse();
  const closeLabel = formatMessage({ id: 'HistoryClose' });
  const removeLabel = formatMessage({ id: 'HistoryRemove' });

  return (
    <aside
      className={classnames(style['history-panel'], open && style['is-open'])}
      style={{ top }}
      aria-label={formatMessage({ id: 'History' })}
      aria-hidden={!open}
      onKeyDown={event => event.key === 'Escape' && onClose()}
    >
      <div className={style['history-panel-header']}>
        <Typography.Text strong className={style['history-panel-title']}>
          {formatMessage({ id: 'History' })}
        </Typography.Text>
        <Popconfirm
          title={formatMessage({ id: 'HistoryClearConfirm' })}
          placement="bottomRight"
          getPopupContainer={getPopupContainer}
          onConfirm={onClear}
        >
          <span>
            <Button type="text" size="small" disabled={readOnly || entries.length < 2}>
              {formatMessage({ id: 'HistoryClear' })}
            </Button>
          </span>
        </Popconfirm>
        <Tooltip title={closeLabel} getPopupContainer={getPopupContainer}>
          <Button type="text" size="small" icon={<CloseOutlined />} aria-label={closeLabel} onClick={onClose} />
        </Tooltip>
      </div>
      {items.length ? (
        <div className={style['history-list']}>
          {items.map(({ entry, undone }) => {
            const isCurrent = entry.id === currentId;
            return (
              <div key={entry.id} className={classnames(style['history-item'], isCurrent && style['is-current'], undone && style['is-undone'])}>
                <button
                  type="button"
                  className={style['history-item-main']}
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => !readOnly && onRestore(entry.id)}
                >
                  <span className={style['history-item-label']}>{entry.label || formatMessage({ id: 'HistoryEdit' })}</span>
                  <span className={style['history-item-meta']}>
                    <span>{formatTime(entry.createdAt)}</span>
                    {entry.path ? (
                      <span className={style['history-item-path']} title={entry.path}>
                        {entry.path}
                      </span>
                    ) : null}
                  </span>
                </button>
                {readOnly || isCurrent ? null : (
                  <Tooltip title={removeLabel} getPopupContainer={getPopupContainer}>
                    <Button
                      type="text"
                      size="small"
                      className={style['history-item-remove']}
                      icon={<DeleteOutlined />}
                      aria-label={removeLabel}
                      onClick={() => onRemove(entry.id)}
                    />
                  </Tooltip>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={formatMessage({ id: 'HistoryEmpty' })} />
      )}
    </aside>
  );
};

export default HistoryPanel;
