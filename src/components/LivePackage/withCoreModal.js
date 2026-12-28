import { forwardRef, useMemo } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { CancelButton, SubmitButton } from '@kne/form-info';
import { FormattedMessage } from '@kne/react-intl';
import './setup';

/** 用 components-core:Modal 承载 live-components 的 renderModal 协议 */
export const createCoreRenderModal =
  Modal =>
  ({
    onCancel,
    onClose,
    onOk,
    okText,
    okButtonProps,
    confirmLoading,
    destroyOnClose: _destroyOnClose,
    footer,
    formProps,
    saveText,
    cancelText,
    autoClose: _autoClose,
    width: _width,
    modalRender,
    ...rest
  }) => {
    const props = Object.assign({}, rest, { onClose: onClose || onCancel, modalRender });
    // 表单弹窗保留宿主 modalRender，以复用同一表单上下文
    if (formProps) {
      return (
        <Modal
          {...props}
          footerButtons={[
            { children: cancelText, ButtonComponent: CancelButton },
            { type: 'primary', children: saveText, ButtonComponent: SubmitButton, autoClose: false }
          ]}
        />
      );
    }
    if (footer !== undefined) {
      return <Modal size="small" {...props} footer={typeof footer === 'function' ? footer() : footer} />;
    }
    return (
      <Modal
        size="small"
        {...props}
        footerButtons={[
          { children: cancelText || <FormattedMessage id="Cancel" /> },
          Object.assign({ type: 'primary', children: okText || <FormattedMessage id="Confirm" />, loading: confirmLoading }, okButtonProps, {
            onClick: onOk,
            autoClose: false
          })
        ]}
      />
    );
  };

const withCoreModal = Component =>
  createWithRemoteLoader({ modules: ['components-core:Modal'] })(
    forwardRef(({ remoteModules, renderModal, ...props }, ref) => {
      const [Modal] = remoteModules;
      const coreRenderModal = useMemo(() => createCoreRenderModal(Modal), [Modal]);
      return <Component {...props} ref={ref} renderModal={renderModal || coreRenderModal} />;
    })
  );

export default withCoreModal;
