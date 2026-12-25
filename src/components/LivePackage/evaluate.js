import { transform as babelTransform } from '@babel/standalone';
import createJsxSourceLocatePlugin from '@components/LiveComponentView/jsxSourceLocatePlugin';
import { createSourceFrame, markLiveError } from './errors';

const run = (source, bindings, receiver, options) => {
  const expression = String(source || '').replace(/;\s*$/, '');
  let code;
  try {
    // 源码独占若干行，Babel 报错行号减 1 即源文件行号
    const plugins = options?.enableSourceLocate ? [createJsxSourceLocatePlugin({ lineOffset: 1, file: options.file })] : [];
    code = babelTransform(`${receiver}(\n${expression}\n);`, { presets: ['es2015', 'react'], plugins }).code;
  } catch (error) {
    throw markLiveError(error, {
      stage: 'compile',
      frame: error.loc && createSourceFrame(expression, error.loc.line - 1, error.loc.column)
    });
  }
  const keys = Object.keys(bindings);
  let result;
  // eslint-disable-next-line no-new-func
  const runner = new Function(receiver, ...keys, code);
  runner(
    value => {
      result = value;
    },
    ...keys.map(key => bindings[key])
  );
  return result;
};

export const evaluateExpression = (source, bindings, options) => run(source, bindings, '__liveResult', options);

export const evaluateEntry = (source, bindings, options) => run(source, bindings, 'render', options);
