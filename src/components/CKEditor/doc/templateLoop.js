const { default: CKEditor, EMAIL_STYLE_DEFINITIONS, EMAIL_TOOLBAR_ITEMS } = _CKEditor;
const { Flex, Card, Space, Typography, Divider } = antd;
const { useState } = React;
const { Title, Paragraph, Text } = Typography;

const templateVariableConfig = {
  variables: [
    { name: 'userName', label: '用户名' }
  ]
};

const templateLoopConfig = {
  allowElse: true,
  allowNesting: true,
  variables: [
    {
      name: 'roles',
      label: '岗位列表',
      itemSchema: { type: 'object', properties: { name: { type: 'string', title: '岗位名' } } }
    }
  ]
};

const initData = `<p>亲爱的{{ userName }}，您的岗位如下：</p>{% for item in roles %}<p>{{ forloop.index }}. {{ item.name }}</p>{% else %}<p>暂无岗位</p>{% endfor %}`;

const BaseExample = () => {
  const [content, setContent] = useState(initData);

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>邮件模版循环</Title>
            <Paragraph type="secondary">
              工具栏「循环」按集合变量插入 <Text code>{'{% for item in collection %}'}</Text> 壳；选中后浮动条可切换空集合分支，或切成块级；要换列表请删除后重新插入。
              <Text code>getData</Text> 在循环最外层保留 <Text code>data-template-loop-*</Text>，内部是 Liquid for / endfor。
            </Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{
              toolbar: { items: EMAIL_TOOLBAR_ITEMS },
              style: { definitions: EMAIL_STYLE_DEFINITIONS },
              templateVariable: templateVariableConfig,
              templateLoop: templateLoopConfig
            }}
          />
          <Divider orientation="left">getData / onChange 原始内容</Divider>
          <Text code style={{ whiteSpace: 'pre-wrap', display: 'block' }}>
            {content}
          </Text>
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);
