import { act } from 'react';
import { createRoot } from 'react-dom/client';
import Pixi from './index';

let mockSoundShouldFail = true;

jest.mock('@pixi/sound', () => {
  if (mockSoundShouldFail) {
    throw new Error('sound load failed');
  }
  return {
    sound: { add: jest.fn(), play: jest.fn() },
    Sound: class MockSound {}
  };
});

jest.mock('@pixi/react', () => {
  const React = require('react');
  return {
    Application: React.forwardRef((props, ref) => {
      const canvasRef = React.useRef(null);
      const appRef = React.useRef(null);
      React.useImperativeHandle(ref, () => ({
        getApplication: () => appRef.current,
        getCanvas: () => canvasRef.current
      }));
      React.useLayoutEffect(() => {
        const app = { canvas: canvasRef.current, renderer: { resize: jest.fn() } };
        appRef.current = app;
        props.onInit?.(app);
      }, []);
      return (
        <>
          <canvas ref={canvasRef} />
          {props.children}
        </>
      );
    }),
    extend: jest.fn(),
    useApplication: jest.fn(),
    useExtend: jest.fn(),
    useTick: jest.fn()
  };
});

jest.mock('pixi.js', () => ({
  Assets: { load: jest.fn() }
}));

describe('Pixi sound 加载失败与重试', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;

  test('@pixi/sound 懒加载失败时显示错误并可重试', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<Pixi sound />);
    });
    expect(container.textContent).toContain('资源加载失败');
    expect(container.textContent).toContain('sound load failed');
    const retryButton = container.querySelector('button');
    expect(retryButton.textContent).toBe('重试');

    mockSoundShouldFail = false;
    await act(async () => {
      retryButton.click();
    });
    expect(container.querySelector('[class*="pixi-error"]')).toBeNull();
    expect(container.textContent).not.toContain('资源加载失败');

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
