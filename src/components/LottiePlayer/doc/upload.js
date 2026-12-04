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
          <LottiePlayer key={`${fileName}-${format}`} path={path || undefined} animationData={animationData || undefined} format={format} loop renderer="svg" />
        </div>
      )}
    </Flex>
  );
};

render(<UploadExample />);
