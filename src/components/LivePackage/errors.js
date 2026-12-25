/** 给错误补充阶段、文件与源码片段；内层已标记的信息优先，便于定位到真正出错的子组件 */
export const markLiveError = (error, { stage, file, frame } = {}) => {
  const target = error instanceof Object ? error : new Error(String(error));
  target.liveStage = target.liveStage || stage;
  target.liveFile = target.liveFile || file;
  target.liveFrame = target.liveFrame || frame;
  return target;
};

/** 截取出错行前后各两行；line 从 1 开始，column 从 0 开始 */
export const createSourceFrame = (source, line, column) => {
  const lines = String(source || '').split('\n');
  if (!(line >= 1 && line <= lines.length)) {
    return undefined;
  }
  const start = Math.max(1, line - 2);
  return {
    line,
    column,
    lines: lines.slice(start - 1, line + 2).map((text, index) => ({ number: start + index, text }))
  };
};

/** 整理成展示所需的结构，兼容字符串与普通 Error */
export const describeLiveError = error => {
  // Babel 的错误也有 details（对象），只有校验错误是数组
  if (Array.isArray(error?.details)) {
    return { stage: 'validate', file: error.liveFile || 'manifest.json', details: error.details };
  }
  if (!(error instanceof Object)) {
    return { stage: 'load', summary: String(error ?? '') };
  }
  const message = String(error.sassMessage || error.message || error);
  const [firstLine, ...rest] = message.split('\n');
  return {
    stage: error.liveStage || (error.name === 'SyntaxError' ? 'compile' : 'runtime'),
    file: error.liveFile,
    frame: error.liveFrame,
    // Babel 会在消息前加文件名，未传 filename 时为 unknown
    summary: firstLine.replace(/^unknown: /, '').replace(error.liveFrame ? /\s*\(\d+:\d+\)$/ : '', ''),
    extra: error.liveFrame ? '' : rest.join('\n').replace(/^\n+|\s+$/g, ''),
    stack: error.stack
  };
};
