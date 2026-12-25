const { default: LiveComponentEditor } = _LiveComponentEditor;
const { Alert, Flex } = antd;

const LivePackageEditorExample = () => {
  return (
    <Flex vertical gap={12}>
      <Alert
        type="info"
        showIcon
        message="使用工具栏新建或打开 .live 文件，编辑包内源码后可预览，并下载生成的 .live ZIP。当前旧配置也可直接下载为 .live。"
      />
      <LiveComponentEditor height={560} />
    </Flex>
  );
};

render(<LivePackageEditorExample />);
