const { default: TemplateEditor, renderTemplate } = _TemplateEditor;
const { Flex, Segmented, Typography } = antd;
const { useState } = React;

const variables = [
  { name: 'user.name', label: '用户姓名' }
];

const loopVariables = [
  {
    name: 'roles',
    label: '岗位列表',
    itemSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', title: '岗位名' },
        score: { type: 'number', title: '匹配分' },
        skills: {
          type: 'array',
          title: '技能要求',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', title: '技能' }
            }
          }
        }
      }
    }
  }
];

const samples = {
  filled: {
    label: '有岗位',
    data: {
      user: { name: '李娜' },
      roles: [
        { name: '前端工程师', score: 92, skills: [{ name: 'React' }, { name: 'TypeScript' }] },
        { name: '产品经理', score: 88, skills: [{ name: '需求分析' }] }
      ]
    }
  },
  empty: { label: '空列表', data: { user: { name: '陈强' }, roles: [] } }
};

const initContent = `<h2 class="email-title">岗位清单</h2>
<p class="email-lead">{{ user.name }}，您好！</p>
{% for item in roles %}<p class="email-text">{{ forloop.index }}. {{ item.name }}（{{ item.score }}）技能：{% for item2 in item.skills %}{{ item2.name }}{% if forloop.last == false %}、{% endif %}{% endfor %}</p>{% else %}<p class="email-text">暂无岗位</p>{% endfor %}
<p class="email-footer">如有疑问请回复本邮件</p>`;

const subject = '{{ user.name }}，您的岗位清单';

const LoopExample = () => {
  const [content, setContent] = useState(initContent);
  const [sample, setSample] = useState('filled');
  const { data } = samples[sample];
  return (
    <Flex vertical gap={12}>
      <Flex gap={8} align="center" wrap>
        <Typography.Text>预览示例数据：</Typography.Text>
        <Segmented value={sample} onChange={setSample} options={Object.entries(samples).map(([value, { label }]) => ({ value, label }))} />
      </Flex>
      <TemplateEditor.Field value={content} onChange={setContent} variables={variables} loopVariables={loopVariables} previewData={data} subject={subject} height={320} />
      <Typography.Text type="secondary">renderTemplate 渲染主题：{renderTemplate(subject, data)}</Typography.Text>
    </Flex>
  );
};

render(<LoopExample />);
