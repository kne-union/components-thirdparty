import { useRef } from 'react';
import { App, Flex } from 'antd';
import { useIntl } from '@kne/react-intl';
import useRefCallback from '@kne/use-ref-callback';
import { addStyleImports, findNewErrors, listUsableStyles, toInfoValues, updateInfo } from './manifestForm';

/** manifest.json 只读，包信息、样式的引用关系通过 FormModal 修改；宿主通过 packageInfo 注入的包信息不可修改 */
const useManifestForm = ({ FormInfo, useFormModal, pkg, packageInfo, onChange }) => {
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const formModal = useFormModal();
  const pkgRef = useRef(pkg);
  pkgRef.current = pkg;
  const { List } = FormInfo;
  const { Input, TextArea, Select } = FormInfo.fields;
  const t = (id, values) => formatMessage({ id }, values);

  // 返回 false 时弹窗保持打开
  const commit = next => {
    const errors = findNewErrors(pkgRef.current, next);
    if (errors.length) {
      message.error(errors.join('；'));
      return false;
    }
    onChange(next);
    return true;
  };

  const openInfo = useRefCallback(() => {
    const locked = key => packageInfo?.[key] != null;
    formModal({
      title: t('LiveManifestInfo'),
      formProps: {
        data: toInfoValues(pkg.manifest),
        onSubmit: values => commit(updateInfo(pkgRef.current, Object.assign({}, values, locked('remotes') ? { remotes: pkgRef.current.manifest.remotes } : {})))
      },
      children: (
        <Flex vertical gap={16}>
          <FormInfo
            column={1}
            list={[
              <Input key="name" name="name" label={t('LiveManifestName')} rule="REQ" placeholder="LiveComponent" disabled={locked('name')} />,
              <Input key="displayName" name="displayName" label={t('LiveManifestDisplayName')} disabled={locked('displayName')} />,
              <Input key="version" name="version" label={t('LiveManifestVersion')} rule="REQ" placeholder="1.0.0" disabled={locked('version')} />,
              <TextArea key="description" name="description" label={t('LiveManifestDescription')} disabled={locked('description')} />
            ]}
          />
          {locked('remotes') ? null : (
            <List
              name="remotes"
              title={t('LiveManifestRemotes')}
              isUnshift={false}
              itemTitle={({ index }) => `${t('LiveManifestRemotes')} ${index + 1}`}
              list={[
                <Input key="remote" name="remote" label={t('LiveManifestRemoteName')} rule="REQ" placeholder="components-core" />,
                <Input key="defaultVersion" name="defaultVersion" label={t('LiveManifestRemoteVersion')} />,
                <Input key="url" name="url" label="CDN" placeholder="https://cdn.leapin-ai.com" block />,
                <Input key="tpl" name="tpl" label={t('LiveManifestRemoteTpl')} placeholder="{{url}}/{{remote}}/{{version}}" block />,
                <Input key="configUrl" name="configUrl" label={t('LiveManifestRemoteConfig')} block />
              ]}
            />
          )}
        </Flex>
      )
    });
  });

  const openStyleImports = useRefCallback(path => {
    const options = listUsableStyles(pkg.files, path).map(item => ({ value: item, label: item }));
    if (!options.length) {
      message.info(t('LiveStyleNoUsable'));
      return;
    }
    formModal({
      title: t('LiveStyleOwnersTitle', { name: path }),
      formProps: {
        onSubmit: values => commit(addStyleImports(pkgRef.current, path, values.paths || []))
      },
      children: (
        <FormInfo
          column={1}
          list={[<Select key="paths" name="paths" label={t('LiveStyleImports')} rule="REQ" mode="multiple" allowClear options={options} />]}
        />
      )
    });
  });

  return { openInfo, openStyleImports };
};

export default useManifestForm;
