# LottiePlayer

### 概述

### 组件概述

LottiePlayer 用于播放 Lottie 动画：`.json` / 内联数据走 lottie-web，`.lottie`（dotLottie）走 `@lottiefiles/dotlottie-web`。

### 主要特性

- 支持外部动画文件路径加载（`.json` / `.lottie`）
- 支持内联动画数据（JSON）
- 可配置循环播放
- JSON 支持 Canvas、SVG、HTML 渲染；`.lottie` 使用 canvas
- 自动播放控制
- 资源自动清理
- 支持自定义样式和属性

### 使用场景

适用于需要展示动画效果的应用，如加载动画、交互反馈、登录 Banner 叠层、UI 动画等。支持从 URL 加载 `.json` / `.lottie`，或直接传入 JSON 动画数据。


### 示例

#### 示例样式

```scss
.lottie-upload-preview {
  width: 100%;
  max-width: 480px;
  height: 320px;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  overflow: hidden;
}
```

#### 示例代码

- 基础用法（内联 JSON）
- 通过 animationData 传入 Lottie JSON 数据播放。
- _LottiePlayer(@components/LottiePlayer),_data(@components/LottiePlayer/doc/hello_animation.json)

```jsx
const { default: LottiePlayer } = _LottiePlayer;
const { default: data } = _data;

console.log(data);

const BaseExample = () => {
  return <LottiePlayer animationData={data}/>;
};

render(<BaseExample />);

```

- 本地上传调试
- 选择本机 .json 或 .lottie 文件即时预览；.lottie 使用 format=dotlottie（blob URL 无扩展名）。
- _LottiePlayer(@components/LottiePlayer),antd(antd)

```jsx
const { default: LottiePlayer } = _LottiePlayer;
const { Flex, Upload, Typography, Alert } = antd;
const { useState, useEffect } = React;

const { Text } = Typography;

const UploadExample = () => {
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState('auto');
  const [path, setPath] = useState('');
  const [animationData, setAnimationData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (path && path.startsWith('blob:')) {
        URL.revokeObjectURL(path);
      }
    };
  }, [path]);

  const clearPreview = () => {
    setPath(prev => {
      if (prev && prev.startsWith('blob:')) {
        URL.revokeObjectURL(prev);
      }
      return '';
    });
    setAnimationData(null);
    setFileName('');
    setFormat('auto');
    setError('');
  };

  const beforeUpload = file => {
    setError('');
    const name = file.name || '';
    const isDotLottie = /\.lottie$/i.test(name);
    const isJson = /\.json$/i.test(name) || file.type === 'application/json';

    if (!isDotLottie && !isJson) {
      setError('请选择 .json 或 .lottie 文件');
      return Upload.LIST_IGNORE;
    }

    clearPreview();
    setFileName(name);

    if (isDotLottie) {
      // blob URL 无扩展名，必须显式 format，否则无法走 DotLottie
      const url = URL.createObjectURL(file);
      setFormat('dotlottie');
      setPath(url);
      return false;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ''));
        setFormat('json');
        setAnimationData(data);
      } catch (e) {
        setError('JSON 解析失败，请确认是合法 Lottie JSON');
      }
    };
    reader.onerror = () => setError('读取文件失败');
    reader.readAsText(file);
    return false;
  };

  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        message="本地上传调试"
        description="选择 .json（走 animationData）或 .lottie（blob + format=dotlottie）。不会上传到服务器。"
      />
      <Upload accept=".json,.lottie,application/json" maxCount={1} beforeUpload={beforeUpload} onRemove={clearPreview} showUploadList>
        <a>选择动画文件</a>
      </Upload>
      {error ? <Text type="danger">{error}</Text> : null}
      {fileName ? (
        <Text type="secondary">
          当前：{fileName}（format={format}）
        </Text>
      ) : null}
      {(path || animationData) && (
        <div className="lottie-upload-preview">
          <LottiePlayer key={&#96;${fileName}-${format}&#96;} path={path || undefined} animationData={animationData || undefined} format={format} loop renderer="svg" />
        </div>
      )}
    </Flex>
  );
};

render(<UploadExample />);

```

### API

### API 文档

#### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| path | string | - | 动画文件路径（URL）。支持 `.json` 与 `.lottie`（含 `?filename=*.lottie`）；本地 blob URL 无扩展名时请配合 `format` |
| animationData | object | - | 动画数据对象（JSON 格式，仅 lottie-web） |
| format | string | 'auto' | 强制引擎：`auto` / `json` / `dotlottie`（`lottie` 同义）。本地上传 `.lottie` 的 blob URL 须传 `dotlottie` |
| loop | boolean | true | 是否循环播放 |
| renderer | string | 'canvas' | 渲染模式，可选 'canvas'、'svg'、'html'（仅对 JSON / animationData 生效；`.lottie` 固定 canvas） |
| autoplay | boolean | true | 是否自动播放 |

#### 渲染模式说明

| 渲染模式 | 说明 | 特点 |
|----------|------|------|
| canvas | Canvas 渲染 | 性能较好，适合复杂动画；`.lottie` 仅支持此模式 |
| svg | SVG 渲染 | 矢量图形，支持缩放（仅 JSON） |
| html | HTML 渲染 | DOM 元素渲染，适合简单动画（仅 JSON） |

#### 使用示例

```javascript
// JSON
<LottiePlayer 
  path="/animations/loading.json"
  loop={true}
  renderer="svg"
/>

// dotLottie
<LottiePlayer 
  path="/animations/banner.lottie"
  loop={true}
/>

// 内联数据
<LottiePlayer 
  animationData={animationJson}
  loop={false}
  renderer="canvas"
/>
```

#### 注意事项

- path 和 animationData 必须提供其中一个
- `.json` / `animationData` 走 lottie-web；`.lottie` 走 `@lottiefiles/dotlottie-web`（需加载 WASM）
- 组件会自动处理动画的销毁和清理
