import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Flex, Spin } from 'antd';
import { getLibs } from '@components/LiveComponentView/preset';
import { parseLivePackage } from './parse';
import { prepareLivePackage } from './runtime';
import { injectLiveStyles } from './styles';
import { markLiveError } from './errors';
import LiveError from './LiveError';

/** 子组件在 React 渲染阶段才执行，错误需由边界捕获；重新加载出新节点后自动恢复 */
class RenderBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    return this.state.error ? <LiveError error={this.state.error} onOpenFile={this.props.onOpenFile} /> : this.props.children;
  }
}

const LivePackageView = ({ pkg, file, content, props: runtimeProps, libs, onOpenFile, enableSourceLocate = false, onRendered }) => {
  const [state, setState] = useState({ loading: true, error: null, node: null, rootId: '' });
  const removeStylesRef = useRef(null);
  const hostLibs = useMemo(() => Object.assign({}, getLibs(), libs), [libs]);
  const propsKey = JSON.stringify(runtimeProps || {});
  const libsKey = JSON.stringify(Object.keys(hostLibs).sort());

  useEffect(() => {
    let cancelled = false;

    // 重新加载期间保留上一次结果，避免编辑时预览反复闪烁
    const run = async () => {
      try {
        const parsed = await parseLivePackage(pkg || file || content);
        if (!parsed) {
          throw new Error('无法解析 .live 包');
        }
        const prepared = await prepareLivePackage(parsed, { libs: hostLibs, enableSourceLocate });
        if (cancelled) {
          return;
        }
        const rootId = `${prepared.manifest.name}@${prepared.manifest.version}`;
        const node = prepared.layer.renderRoot(runtimeProps || {});
        removeStylesRef.current?.();
        removeStylesRef.current = injectLiveStyles(rootId, prepared.layer.cssText);
        setState({ loading: false, error: null, node, rootId });
      } catch (error) {
        if (!cancelled) {
          setState({ loading: false, error: markLiveError(error, { stage: 'load' }), node: null, rootId: '' });
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
    // propsKey / libsKey 作为稳定签名
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkg, file, content, propsKey, libsKey, enableSourceLocate]);

  useEffect(() => {
    if (!state.loading && !state.error && state.node) {
      onRendered?.();
    }
    // 仅在预览节点更新后通知，便于重新测量定位框
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.node, state.loading, state.error]);

  useEffect(
    () => () => {
      removeStylesRef.current?.();
      removeStylesRef.current = null;
    },
    []
  );

  if (state.loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 80 }}>
        <Spin />
      </Flex>
    );
  }

  if (state.error) {
    return <LiveError error={state.error} onOpenFile={onOpenFile} />;
  }

  return (
    <RenderBoundary resetKey={state.node} onOpenFile={onOpenFile}>
      <div data-live-root={state.rootId}>{state.node}</div>
    </RenderBoundary>
  );
};

export default LivePackageView;
