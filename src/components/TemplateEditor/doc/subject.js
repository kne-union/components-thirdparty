const { default: TemplateEditor } = _TemplateEditor;
const { Flex, Typography } = antd;
const { useState } = React;

const variables = [
  { name: 'companyName', label: '公司名称' },
  { name: 'jobName', label: '职位' }
];

const SubjectExample = () => {
  const [subject, setSubject] = useState('{{ companyName }}【{{ jobName }}】面试邀请函');
  return (
    <Flex vertical gap={12}>
      <TemplateEditor.Field type="subject" value={subject} onChange={setSubject} variables={variables} />
      <Typography.Text type="secondary">onChange 输出的主题：</Typography.Text>
      <Typography.Paragraph code>{subject}</Typography.Paragraph>
    </Flex>
  );
};

render(<SubjectExample />);
