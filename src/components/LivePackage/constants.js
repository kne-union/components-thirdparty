export const LIVE_SPEC_VERSION = '1.0.0';
export const LIVE_MIME = 'application/vnd.kne.live+zip';
export const LIVE_STORAGE_PREFIX = 'LIVEPKG1:';
export const LIVE_MAX_DEPTH = 8;
export const LIVE_BUILTINS = ['React', 'Antd', 'props', 'render', 'PureGlobal', 'assets'];
export const PURE_GLOBAL_TOKEN = 'components-core:Global@PureGlobal';

export const NAME_REG = /^[A-Z][A-Za-z0-9]*$/;
export const IDENT_REG = /^[A-Za-z_$][\w$]*$/;
export const COMPONENT_NAME_REG = /^[A-Z][A-Za-z0-9]*$/;
export const REMOTE_TOKEN_REG = /^[^\s:]+:[^\s:@]+(@[A-Za-z_$][\w$]*)?$/;
