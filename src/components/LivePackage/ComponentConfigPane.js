import { useEffect, useRef, useState } from 'react';
import { Alert, Tabs } from 'antd';
import { useIntl } from '@kne/react-intl';
import { PropsEditor, ScopeEditor, validatePropsRows, validateScopeRows } from '@components/LiveComponentEditor/ParamsEditor';
import ReferencePanel from '@components/LiveComponentEditor/ReferencePanel';
import { IDENT_REG } from './constants';
import { propsToRows, rowsToProps, rowsToScope, scopeToRows } from './componentParams';
import { findNewErrors, getLayer, updateLayer } from './manifestForm';
import style from './workspace.module.scss';

// 包内的组件域也可以注入 hooks 等小写开头的导出
const validatePackageScope = rows => {
  const errors = validateScopeRows(rows);
  rows.forEach(({ id, name }) => {
    if (errors[id]?.name === 'ScopeNameUpper' && IDENT_REG.test(name)) {
      delete errors[id].name;
      if (!errors[id].token) {
        delete errors[id];
      }
    }
  });
  return errors;
};

const load = definition => ({ base: definition.props, props: propsToRows(definition.props), scope: scopeToRows(definition.scope) });
const signature = definition => JSON.stringify([definition.props, definition.scope]);

/** 组件入口 jsx 上方的配置区：参数、组件域直接写回该组件在 manifest 中的定义 */
const ComponentConfigPane = ({ pkg, layer, activeKey, onActiveKeyChange, onChange, onInsertReference, readOnly, children }) => {
  const { formatMessage } = useIntl();
  const definition = getLayer(pkg.manifest, layer);
  const current = signature(definition);
  const writtenRef = useRef(current);
  const [rows, setRows] = useState(() => load(definition));
  const [saveErrors, setSaveErrors] = useState([]);

  // 不是本组件写入的变化（如打开了另一个包），重新载入
  useEffect(() => {
    if (writtenRef.current !== current) {
      writtenRef.current = current;
      setRows(load(definition));
      setSaveErrors([]);
    }
  }, [current, definition]);

  const propsErrors = validatePropsRows(rows.props);
  const scopeErrors = validatePackageScope(rows.scope);

  // 存在校验错误时保留上一次合法的配置
  const save = (key, nextRows, errors, toValue) => {
    setRows(Object.assign({}, rows, { [key]: nextRows }));
    if (Object.keys(errors).length) {
      return;
    }
    const next = updateLayer(pkg, layer, { [key]: toValue(nextRows) });
    const nextErrors = findNewErrors(pkg, next);
    setSaveErrors(nextErrors);
    if (nextErrors.length) {
      return;
    }
    writtenRef.current = signature(getLayer(next.manifest, layer));
    onChange(next);
  };

  const libNames = (definition.libs || []).reduce((result, lib) => result.concat(lib.name, lib.alias || []), []);
  // 小写开头的是 hooks 等非组件导出，不按标签插入
  const toComponentToken = name => ({ label: name, text: /^[A-Z]/.test(name) ? `<${name} />` : name });
  const referenceGroups = [
    {
      key: 'props',
      title: formatMessage({ id: 'RefAvailableProps' }),
      tokens: Object.keys(definition.props?.schema?.properties || {}).map(name => ({ label: `props.${name}`, text: `props.${name}` }))
    },
    {
      key: 'scope',
      title: formatMessage({ id: 'RefAvailableComponents' }),
      tokens: [{ label: 'Antd', text: 'Antd' }].concat(
        Object.keys(definition.scope || {})
          .concat(Object.keys(definition.components || {}))
          .map(toComponentToken)
      )
    },
    {
      key: 'lib',
      title: formatMessage({ id: 'RefAvailableLibs' }),
      tokens: libNames
        .concat(Object.keys(definition.dependencies || {}))
        .concat(['assets.url', 'assets.text', 'assets.json'])
        .map(name => ({ label: name, text: name }))
    }
  ];

  return (
    <div className={style['config']}>
      <Tabs
        size="small"
        className={style['config-tabs']}
        activeKey={activeKey}
        onChange={onActiveKeyChange}
        items={[
          { key: 'props', label: formatMessage({ id: 'TabProps' }) },
          { key: 'scope', label: formatMessage({ id: 'TabScope' }) },
          { key: 'content', label: formatMessage({ id: 'TabContent' }) }
        ]}
      />
      {saveErrors.length && activeKey !== 'content' ? <Alert type="error" banner message={saveErrors.join('；')} /> : null}
      {activeKey === 'props' ? (
        <div className={style['config-body']}>
          <PropsEditor
            rows={rows.props}
            errors={propsErrors}
            readOnly={readOnly}
            onChange={next => save('props', next, validatePropsRows(next), value => rowsToProps(value, rows.base))}
          />
        </div>
      ) : null}
      {activeKey === 'scope' ? (
        <div className={style['config-body']}>
          <ScopeEditor
            rows={rows.scope}
            errors={scopeErrors}
            builtins={['Antd', 'assets', ...libNames]}
            readOnly={readOnly}
            onChange={next => save('scope', next, validatePackageScope(next), rowsToScope)}
          />
        </div>
      ) : null}
      {/* 编辑器保持挂载，切换标签不丢失光标和撤销记录 */}
      <div className={style['config-content']} hidden={activeKey !== 'content'}>
        <ReferencePanel groups={referenceGroups} copyOnly={readOnly} onInsert={readOnly ? undefined : onInsertReference} />
        <div className={style['config-editor']}>{children}</div>
      </div>
    </div>
  );
};

export default ComponentConfigPane;
