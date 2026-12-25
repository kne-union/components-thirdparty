import { memo } from 'react';
import { Flex, Typography } from 'antd';
import { CloseCircleFilled } from '@ant-design/icons';
import { useIntl } from '@kne/react-intl';
import classnames from 'classnames';
import withLocale from '@components/LiveComponentView/withLocale';
import { describeLiveError } from './errors';
import style from './error.module.scss';

const toCopyText = ({ file, summary, details, frame, extra, stack }, title) =>
  [
    title,
    file,
    summary,
    ...(details || []),
    ...(frame?.lines || []).map(({ number, text }) => `${number === frame.line ? '>' : ' '} ${number} | ${text}`),
    extra,
    stack
  ]
    .filter(Boolean)
    .join('\n');

const LiveError = withLocale(({ error, onOpenFile }) => {
  const { formatMessage } = useIntl();
  const info = describeLiveError(error);
  const { stage, file, summary, details, frame, extra, stack } = info;
  const title = formatMessage({ id: `LiveError_${stage}` });
  const location = file && frame ? `${file}:${frame.line}:${frame.column + 1}` : file;

  return (
    <Flex vertical className={style['live-error']} role="alert">
      <div className={style['header']}>
        <CloseCircleFilled className={style['icon']} />
        <span className={style['title']}>{title}</span>
        <Typography.Text className={style['copy']} copyable={{ text: toCopyText(info, title) }} />
      </div>
      <div className={style['body']}>
        {location ? (
          onOpenFile ? (
            <button
              type="button"
              className={classnames(style['file'], style['file-action'])}
              title={formatMessage({ id: 'LiveErrorOpenFile' })}
              onClick={() => onOpenFile(file)}
            >
              {location}
            </button>
          ) : (
            <span className={style['file']}>{location}</span>
          )
        ) : null}
        {summary ? <div className={style['summary']}>{summary}</div> : null}
        {details ? (
          <ul className={style['details']}>
            {details.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        ) : null}
        {frame ? (
          <div className={style['frame']}>
            {frame.lines.map(({ number, text }) => (
              <div key={number} className={classnames(style['line'], { [style['is-error']]: number === frame.line })}>
                <span className={style['line-number']}>{number}</span>
                <code>{text || ' '}</code>
              </div>
            ))}
          </div>
        ) : null}
        {extra ? <pre className={style['pre']}>{extra}</pre> : null}
        {stage === 'runtime' && stack ? (
          <details className={style['stack']}>
            <summary>{formatMessage({ id: 'LiveErrorStack' })}</summary>
            <pre className={style['pre']}>{stack}</pre>
          </details>
        ) : null}
      </div>
    </Flex>
  );
});

export default memo(LiveError);
