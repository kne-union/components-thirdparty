const { default: LiveComponentView } = _LiveComponentView;
const { Button, Card, Space, Typography, Upload } = antd;
const { Title, Paragraph, Text } = Typography;
const { useEffect, useState } = React;

const SAMPLE_NAME = 'hello-card.live';
const sampleUrl = typeof helloCardLive === 'string' ? helloCardLive : helloCardLive && helloCardLive.default;

const loadSampleFile = async () => {
  const response = await fetch(sampleUrl);
  if (!response.ok) {
    throw new Error('无法加载示例 .live 文件');
  }
  const blob = await response.blob();
  const header = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (header[0] !== 0x50 || header[1] !== 0x4b) {
    throw new Error('示例资源不是有效的 .live 文件');
  }
  return new File([blob], SAMPLE_NAME, { type: 'application/zip' });
};

const LivePackageExample = () => {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState(SAMPLE_NAME);
  const [error, setError] = useState('');
  const [sampleFile, setSampleFile] = useState(null);

  useEffect(() => {
    let cancelled = false;
    loadSampleFile()
      .then(next => {
        if (!cancelled) {
          setSampleFile(next);
          setFile(next);
          setFileName(SAMPLE_NAME);
          setError('');
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.message || String(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%', maxWidth: 560 }}>
      <Card>
        <Title level={4}>.live 包预览</Title>
        <Paragraph type="secondary">
          默认加载示例文件 hello-card.live，也可以上传本地 .live 文件，由 LiveComponentView 的 file 属性按 manifest 渲染。
        </Paragraph>
        <Space wrap style={{ marginBottom: 12 }}>
          <Upload
            accept=".live"
            showUploadList={false}
            beforeUpload={next => {
              setFile(next);
              setFileName(next.name);
              setError('');
              return false;
            }}
          >
            <Button>上传 .live 文件</Button>
          </Upload>
          <Button
            disabled={!sampleFile || file === sampleFile}
            onClick={() => {
              setFile(sampleFile);
              setFileName(SAMPLE_NAME);
              setError('');
            }}
          >
            恢复示例文件
          </Button>
          <Text type="secondary">{fileName}</Text>
        </Space>
        {error ? <Paragraph type="danger">{error}</Paragraph> : null}
        {file ? <LiveComponentView file={file} /> : null}
      </Card>
    </Space>
  );
};

render(<LivePackageExample />);
