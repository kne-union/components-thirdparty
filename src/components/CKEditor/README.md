# CKEditor

### 概述

基于 CKEditor 5 的富文本编辑器封装，面向表单与内容生产场景，提供完整工具栏、图片/表格编辑、Markdown 输出，以及 3D 模型、视频、交互组件、FormCreator 表单、邮件模版变量 / 条件 / 循环等富媒体能力。

### 主要特性

- **双模式**：富文本（HTML）与 Markdown（`isMarkdown`），Markdown 下自动剔除 3D、视频、交互组件、图表、表单相关工具与配置
- **富媒体插件**：GLB 3D 模型（`@google/model-viewer`）、HTML5 视频、LiveComponent（`LiveComponentEditor` 编辑 + `LiveComponentView` 渲染）、FormCreator（搭建器编辑 + `SchemaRenderer` 渲染）
- **邮件模版变量**：`TemplateVariablePlugin` 支持插入 Liquid 变量（`{{ name }}` / `{{ name | raw }}`），编辑态显示 label 芯片；配合 `validateTemplateHtml` 把模版语法收敛在安全白名单内
- **邮件模版条件**：`TemplateConditionPlugin` 默认插入单条件壳（真值/假值/有值/空值/等于/不等于 + 可选否则）；「编辑条件」弹窗可添加扁平且/或多谓词；可选把 if / else 切成块级（`data-template-condition-layout`）
- **邮件模版循环**：`TemplateLoopPlugin` 插入 `{% for item in collection %}` 壳，支持空集合 else、`forloop.*`、行内/块级与嵌套
- **统一上传**：图片、3D、视频共用 `uploadAdapter` / 应用 `preset.apis.file`，未配置 `upload` 时回退 base64
- **全局 preset**：`CKEditor.preset` 可一次设置上传适配、config、locale 等默认参数，实例属性可覆盖
- **预览增强**：`CKEditor.Content` 同步视频尺寸、挂载交互组件/表单/图表、3D 全屏预览（含移动端 overlay）
- **工具栏适配**：`CKEditor.Field` 按容器宽度设置 `--ck-toolbar-dropdown-max-width`，避免「显示更多」下拉过宽

### 使用场景

- 文章/公告/知识库等内容编辑与预览
- 需要嵌入 3D 产品模型或说明视频的营销/帮助文档
- 需要可配置、可复用的交互区块（LiveComponent）的运营页面
- 需要在富文本中嵌入可填写表单（FormCreator / SchemaRenderer）的场景
- 邮件/通知等 Liquid 模版内容编写（变量、条件与循环）
- 技术文档等需要 Markdown 源码编辑与输出的场景


### 示例

#### 示例代码

- 基础示例
- 展示富文本编辑器的基本功能，包含完整的工具栏和内容编辑功能
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Divider } = antd;
const { useState } = React;
const { Title } = Typography;

const initData = &#96;<h2>欢迎使用 CKEditor 5</h2><p>这是一个功能强大的富文本编辑器，支持：</p><ul>  <li><strong>文本格式</strong>：加粗、斜体、下划线、删除线等</li>  <li><strong>段落</strong>：标题、引用、代码块等</li>  <li><strong>列表</strong>：有序列表、无序列表、待办事项</li>  <li><strong>图片</strong>：上传、调整大小、设置样式</li>  <li><strong>表格</strong>：插入和编辑表格</li>  <li><strong>链接</strong>：插入和管理链接</li>  <li><strong>更多</strong>：水平线、分页符、特殊字符等</li></ul><p>尝试编辑上面的内容，体验各种编辑功能！</p>&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initData);

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Title level={4}>基础富文本编辑器</Title>
          <CKEditor.Field value={content} onChange={setContent} />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);

```

- Markdown 模式
- Markdown 模式：md-components（yml 围栏 / 行内）在编辑器内实时渲染，默认支持 RemoteLoader 与 antd 基础组件，markdownOptions 扩展 components / variables；预览用 CKEditor.Content isMarkdown
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Switch, Divider, Tag, message } = antd;
const { useState } = React;
const { Title } = Typography;

// 扩展组件：type 与 components 的键名对应
const UserCard = ({ name, title, onClick }) => (
  <Card size="small" title={name} extra={<a onClick={onClick}>联系</a>} style={{ width: 280 }}>
    <Tag color="blue">{title}</Tag>
  </Card>
);

const componentsData = &#96;
## 组件渲染 🧩

Markdown 模式下 \&#96;\&#96;\&#96;yml 围栏里的 md-components 会在编辑器内实时渲染，块级点右上角按钮、行内点组件后的编辑图标即可编辑；工具栏「组件」可插入。

\&#96;\&#96;\&#96;yml
md-components:
  type: Alert
  props:
    type: success
    showIcon: true
    message: 默认支持 antd 基础组件
\&#96;\&#96;\&#96;

\&#96;\&#96;\&#96;yml
md-components:
  type: RemoteLoader
  props:
    module: components-core:Content
    list:
      - label: 姓名
        content: 张三
      - label: 职位
        content: 前端工程师
\&#96;\&#96;\&#96;

\&#96;\&#96;\&#96;yml
md-components:
  type: UserCard
  props:
    name: 李四
    title: 产品经理
    onClick: $handleContact
\&#96;\&#96;\&#96;

行内组件：\&#96;md-components:Button{"type":"link","children":"行内按钮","onClick":"$handleContact"}\&#96;
&#96;;

const initData =
  componentsData +
  &#96;
## Markdown output 🛫

[CKEditor 5](https://ckeditor.com/) can be configured to output Markdown instead of HTML. Markdown is a lightweight markup language that you can use to add formatting to plain text documents. Use the **Source** button to check and edit the Markdown source code of this content.

The editor-produced Markdown output supports most essential features, like [links](https://ckeditor.com/), **different** kinds of _emphasis_, inline code formatting, or code blocks:

css
p {
    text-align: center;
    color: red;
}


## Markdown input 🛬

Thanks to the [autoformatting feature](https://ckeditor.com/docs/ckeditor5/latest/features/autoformat.html), you can use Markdown syntax when writing. Try it out - use these (or any other) Markdown shortcuts in the editor to format the content on the fly 🚀!

| Inline formatting | Shortcut                            |
| ----------------- | ----------------------------------- |
| **Bold**          | Type ** or __ around your text. |
| _Italic_          | Type * or _ around your text.   |
| Code            | Type  around your text.          |
| ~~Strikethrough~~ | Type ~~ around your text.         |

Shh! 🤫 Markdown has very basic support for tables. Some advanced table-related features like table or cell styling were disabled in this demo.

## Block formatting

You can also use Markdown to create various text blocks, such as:

* Block quotes - Start a line with ﹥ followed by a space.

* Headings:

    1. Heading 1 - Start a line with # followed by a space.
    2. Heading 2 - Start a line with ## followed by a space.
    3. Heading 3 - Start a line with ### followed by a space.

* Lists, including nested ones:

    * Numbered lists - Start a line with 1. or 1) followed by a space.
    * Bulleted lists - Start a line with * or - followed by a space.
    * To-do lists - Start a line with [ ] or [x] followed by a space to insert an unchecked or checked list item.

* Code blocks - Start a line with .

* Horizontal lines - Start a line with ---
&#96;;

const MarkdownExample = () => {
  const [isMarkdown, setIsMarkdown] = useState(true);
  const [content, setContent] = useState(initData);
  // 编辑器与预览共用：与默认组件合并，同名覆盖
  const markdownOptions = {
    components: { UserCard },
    variables: { handleContact: () => message.info('联系一下') }
  };
  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Flex justify="space-between" align="center">
            <Title level={4} style={{ margin: 0 }}>
              Markdown 模式
            </Title>
            <Switch checked={isMarkdown} onChange={setIsMarkdown} checkedChildren="Markdown" unCheckedChildren="富文本" />
          </Flex>
          <CKEditor.Field
            key={&#96;editor-${isMarkdown}&#96;}
            isMarkdown={isMarkdown}
            markdownOptions={markdownOptions}
            value={content}
            onChange={setContent}
          />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content isMarkdown={isMarkdown} markdownOptions={markdownOptions}>
            {content}
          </CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<MarkdownExample />);

```

- 自定义配置
- 工具栏分层：简单、标准、富媒体模版、邮件模版（含样式与邮件兼容预设）、全部
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor, EMAIL_STYLE_DEFINITIONS, EMAIL_TOOLBAR_ITEMS } = _CKEditor;
const { Flex, Card, Space, Typography, Radio, Divider, Alert } = antd;
const { useState } = React;
const { Title } = Typography;

/** 默认工具栏全量能力，并补上模版变量与模版条件 */
const FULL_TOOLBAR_ITEMS = [
  'undo',
  'redo',
  '|',
  'heading',
  'style',
  '|',
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'link',
  'bulletedList',
  'numberedList',
  'todoList',
  'fontBackgroundColor',
  'fontColor',
  'fontSize',
  '|',
  'alignment',
  'pageBreak',
  'outdent',
  'indent',
  '|',
  'specialCharacters',
  'subscript',
  'superscript',
  '|',
  'imageUpload',
  'model3dUpload',
  'videoUpload',
  'insertLiveComponent',
  'insertEchart',
  'insertFormCreator',
  'blockQuote',
  'insertTable',
  'codeBlock',
  'htmlEmbed',
  'highlight',
  'horizontalLine',
  '|',
  'insertTemplateVariable',
  'insertTemplateCondition',
  '|',
  'selectAll',
  'removeFormat',
  'sourceEditing'
];

/**
 * 简单：文字样式 + 基础排版（列表 / 对齐 / 缩进）
 * 标准：日常最常用（结构、列表、链接、对齐、图片、表格、代码块等）
 * 富媒体模版：撤销/重做置顶，其后图片 / 视频 / 3D / 图表 / 交互组件 / 表单，其余与标准类似
 * 邮件模版：模版变量优先，含样式（邮件兼容常用样式），配合邮件常用排版与表格
 * 全部：默认工具栏全量能力，并包含模版变量与模版条件
 */
const TOOLBAR_PRESETS = {
  simple: {
    label: '简单',
    hint: '文字样式与基础排版：加粗/斜体/下划线、列表、对齐、缩进',
    config: {
      toolbar: {
        items: [
          'undo',
          'redo',
          '|',
          'bold',
          'italic',
          'underline',
          'strikethrough',
          '|',
          'bulletedList',
          'numberedList',
          '|',
          'alignment',
          'outdent',
          'indent',
          '|',
          'removeFormat'
        ]
      }
    }
  },
  standard: {
    label: '标准',
    hint: '最常用：标题、文字样式与链接、列表、对齐、图片、引用、表格、代码块',
    config: {
      toolbar: {
        items: [
          'undo',
          'redo',
          '|',
          'heading',
          '|',
          'bold',
          'italic',
          'underline',
          'strikethrough',
          'link',
          '|',
          'bulletedList',
          'numberedList',
          '|',
          'alignment',
          'outdent',
          'indent',
          '|',
          'imageUpload',
          'blockQuote',
          'insertTable',
          'codeBlock',
          '|',
          'removeFormat'
        ]
      }
    }
  },
  richMedia: {
    label: '富媒体模版',
    hint: '撤销/重做置顶；其后为图片、视频、3D、图表、交互组件、表单；其余与标准档类似',
    config: {
      toolbar: {
        items: [
          'undo',
          'redo',
          '|',
          'imageUpload',
          'videoUpload',
          'model3dUpload',
          'insertEchart',
          'insertLiveComponent',
          'insertFormCreator',
          '|',
          'heading',
          '|',
          'bold',
          'italic',
          'underline',
          'strikethrough',
          'link',
          '|',
          'bulletedList',
          'numberedList',
          '|',
          'alignment',
          'outdent',
          'indent',
          '|',
          'blockQuote',
          'insertTable',
          'codeBlock',
          '|',
          'removeFormat'
        ]
      }
    }
  },
  emailTemplate: {
    label: '邮件模版',
    hint: '撤销置顶；模版变量 + 模版条件 + 样式（按段落可选元素分组：正文/标题1-3/引用/列表/分割线/表格，均为邮件客户端兼容写法）',
    config: {
      toolbar: {
        items: EMAIL_TOOLBAR_ITEMS
      },
      style: {
        definitions: EMAIL_STYLE_DEFINITIONS
      },
      templateVariable: {
        variables: [
          { name: 'userName', label: '用户名' },
          { name: 'companyName', label: '公司名' },
          { name: 'rawHtml', label: '原始HTML', kind: 'raw' }
        ]
      },
      templateCondition: {
        operators: ['truthy', 'falsy', 'filled', 'empty', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        allowElse: true
      }
    }
  },
  full: {
    label: '全部',
    hint: '开放默认工具栏全部功能（含模版变量、模版条件、预设样式、富媒体、源码编辑等）',
    config: {
      toolbar: {
        items: FULL_TOOLBAR_ITEMS
      },
      templateVariable: {
        variables: [
          { name: 'userName', label: '用户名' },
          { name: 'companyName', label: '公司名' },
          { name: 'rawHtml', label: '原始HTML', kind: 'raw' }
        ]
      },
      templateCondition: {
        operators: ['truthy', 'falsy', 'filled', 'empty', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        allowElse: true
      }
    }
  }
};

const CustomConfigExample = () => {
  const [toolbarType, setToolbarType] = useState('simple');
  const [content, setContent] = useState(&#96;<h2>自定义配置示例</h2>\n<p>切换下方档位，工具栏按钮数量会明显变化。</p>&#96;);

  const preset = TOOLBAR_PRESETS[toolbarType];
  const toolbarItemCount = preset.config.toolbar.items.filter(item => item !== '|').length;

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Title level={4}>自定义工具栏配置</Title>
          <Radio.Group value={toolbarType} onChange={e => setToolbarType(e.target.value)} buttonStyle="solid">
            {Object.entries(TOOLBAR_PRESETS).map(([key, { label }]) => (
              <Radio.Button key={key} value={key}>
                {label}
              </Radio.Button>
            ))}
          </Radio.Group>
          <Alert type="info" showIcon message={&#96;当前：${preset.label}（${toolbarItemCount} 个工具按钮）&#96;} description={preset.hint} />
          <CKEditor.Field key={toolbarType} config={preset.config} value={content} onChange={setContent} />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content key={&#96;preview-${toolbarType}&#96;}>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<CustomConfigExample />);

```

- 国际化支持
- 展示如何配置编辑器的语言，支持多种国际化选项
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Select, Divider } = antd;
const { useState } = React;
const { Title, Text } = Typography;

const I18nExample = () => {
  const [language, setLanguage] = useState('zh-CN');
  const [content, setContent] = useState(
    &#96;<h2>国际化示例</h2>\n<p>CKEditor 5 支持多种语言，可以通过配置 language 属性来切换界面语言。</p>\n<p>尝试切换下面的语言选择器，观察编辑器界面语言的变化。</p>\n<ul>\n  <li>简体中文 (zh-CN)</li>\n  <li>英语 (en-US)</li>\n</ul>&#96;
  );

  const languageOptions = [
    { label: '简体中文', value: 'zh-CN' },
    { label: 'English', value: 'en-US' }
  ];

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Flex justify="space-between" align="center">
            <Title level={4} style={{ margin: 0 }}>
              国际化支持
            </Title>
            <Space>
              <Text>选择语言：</Text>
              <Select value={language} onChange={setLanguage} options={languageOptions} style={{ width: 200 }} />
            </Space>
          </Flex>
          <CKEditor.Field key={language} locale={language} value={content} onChange={setContent} />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content key={&#96;preview-${language}&#96;}>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<I18nExample />);

```

- 3D模型上传
- 使用 model-viewer 上传并展示 GLB 3D 模型，未配置上传 API 时自动使用 base64
- _CKEditor(@components/CKEditor),antd(antd),remoteLoader(@kne/remote-loader)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Divider, message } = antd;
const { useState } = React;
const { Title, Paragraph } = Typography;
const { getPublicPath } = remoteLoader;

const initData = &#96;<h2>3D模型上传示例</h2><p>点击工具栏中的<span style="color: #1677ff;">3D模型按钮</span>，选择 <strong>.glb</strong> 文件即可插入编辑器。</p><p>未配置上传接口时，模型会以 base64 嵌入内容；配置 <code>modelUpload.upload</code> 或 <code>uploadAdapter.upload</code> 后走服务端上传。
<figure class="ck-model3d" style="height:626px;">
    <div class="ck-model3d" style="height:626px;">
        <model-viewer style="height:626px;width:100%;" src="${getPublicPath('components-thirdparty')}/3d/NeilArmstrong.glb" alt="NeilArmstrong.glb" camera-controls="" auto-rotate="" loading="lazy"></model-viewer>
    </div>
</figure>
</p>&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initData);
  const [messageApi, contextHolder] = message.useMessage();

  return (
    <Flex vertical gap={16}>
      {contextHolder}
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>3D模型上传</Title>
            <Paragraph type="secondary">点击工具栏中的 3D模型 按钮上传模型文件，编辑器与预览均使用 @google/model-viewer 渲染</Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{ message: messageApi }}
            model3d={{
              viewer: {
                autoRotate: true,
                cameraControls: true,
                loading: 'lazy'
              }
            }}
          />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content
            model3d={{
              viewer: {
                autoRotate: true,
                cameraControls: true,
                loading: 'lazy'
              },
              preview: { enableFullscreen: true }
            }}>
            {content}
          </CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);

```

- 交互组件
- 弹窗内嵌支持多站点的 LiveComponentEditor；以 section 特殊标签插入，LiveComponentView 渲染
- _CKEditor(@components/CKEditor),antd(antd),lodash(lodash),dayjs(dayjs)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Divider, message } = antd;
const { useState } = React;
const { Title, Paragraph, Text } = Typography;

const initData = &#96;<h2>
    交互组件示例
</h2>
<section class="component-box ck-live-component" data-live-component="xLLDIzn06FuhOIvUijcrfn9s5rIq259eBRqqFMGdipPrCXCc4ra90QKKjB2iuBOBKYZsWowLgWUHiXV_p2Rk_elEn4rCx6eflJgNvFru7kPvysGc090IZWW7EgWkKUOiaoRLv4lT8DKvmYrj2QEMie4Ojw69bJNJhGMp3q9HLiJAC0gtEKQrm6NKzRGa21LiUxmMlBXgBRHhJHjXozEMYUjpXPWEgXb0FWoWOBE1i0YZx_lHNbiac8zb-UdY4sLbyN6fKfgjL0nGhgjt4AyYZ636R27NPDmHEdFyupVzSQzVu1S1TRbDYLVOjbn10jDdudTRySSJWPrHDqpi8zq0MSe0eJeTDUvkHTtZ0YfB2TGrw6Lujww5LmYkDsZh4QE-gpGmXUkfI5jyI8QylCJexTde_ClVLOdExOFnjvy6oBQN9cvH95IVzIu_ztA8D74xOdS_tZsAsaUNtKzvN27z3xDuXbfyZY6pE0OBUP3PYTxS9E9EPtHnAbrpHIYvRrXOMn5sdVXOwD_fZGxxyVlJk7qiU2Raqj6IzTxOzyR-FsF_OSFhm_Qrxt6xkIbaGYIb2vd9iVimFNMB0rpr6uxDvttEAQd7dRtXu6krFBqw3RvW4eZmf27gV8ZFTtBmGdMoqtAsLNb9t8YAbmXGGN8Z03q0oPybNopKD7tCdyinYNjd-El7S30ONXp6soUYds-wCkjnPfCr48Ogy21r4s3ABSgGEYubOZnU2LA6zAmKXhy1">
    &nbsp;
</section>
<p>
    点击工具栏「交互组件」按钮，在弹窗中使用 LiveComponentEditor 编写组件，确认后以特殊标签插入文档。
</p>&#96;;

const liveComponentConfig = {
  height: 400,
  libs: { lodash, dayjs },
  editor: {
    height: 560,
    libs: { lodash, dayjs },
    sites: [
      { host: 'localStorage:live-component-demo', name: '本地演示' },
      { host: 'localStorage:live-component-demo-2', name: '本地演示 2' }
    ],
    siteActionsOpen: true
  }
};

const BaseExample = () => {
  const [content, setContent] = useState(initData);
  const [messageApi, contextHolder] = message.useMessage();

  return (
    <Flex vertical gap={16}>
      {contextHolder}
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>交互组件</Title>
            <Paragraph type="secondary">
              通过 <Text code>config.liveComponent</Text> 配置预览与插入弹窗（含多站点文件面板）；编辑区与
              CKEditor.Content 预览均通过 LiveComponentView 渲染。选中后点右上角编辑按钮可再次编辑。
            </Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{
              message: messageApi,
              liveComponent: liveComponentConfig
            }}
          />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content liveComponent={liveComponentConfig}>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);

```

- ECharts 图表
- 弹窗使用 JSONEditor 配置 ECharts option，插入后可拖拽调整大小，预览与编辑均使用 @components/Echart 渲染
- _CKEditor(@components/CKEditor),antd(antd),remoteLoader(@kne/remote-loader)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Divider } = antd;
const { useState } = React;
const { Title, Paragraph } = Typography;

const sampleOption = {
  xAxis: {
    type: 'category',
    data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      data: [820, 932, 901, 934, 1290, 1330, 1320],
      type: 'line',
      smooth: true
    }
  ]
};

const encodedOption = encodeURIComponent(JSON.stringify(sampleOption));

const initData = &#96;<h2>ECharts 图表示例</h2>
<p>点击工具栏 <strong>图表</strong> 按钮，在弹窗中用 JSONEditor 编辑 ECharts <code>option</code> 后插入。选中图表可拖拽调整大小，点右上角编辑按钮可再次编辑配置。</p>
<figure class="ck-echart" style="height:400px;">
  <div class="ck-echart-inner" data-echart-option="${encodedOption}" style="height:400px;"></div>
</figure>&#96;;

const EchartExample = () => {
  const [content, setContent] = useState(initData);

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>插入 ECharts 图表</Title>
            <Paragraph type="secondary">
              编辑区与预览区均通过 @components/Echart 渲染；配置以 JSON 存入 <code>data-echart-option</code>
            </Paragraph>
          </div>
          <CKEditor.Field value={content} onChange={setContent} />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<EchartExample />);

```

- 视频上传
- 上传 mp4、webm、mov 等视频并在编辑器中插入 HTML5 video，未配置上传 API 时自动使用 base64
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Divider, message } = antd;
const { useState } = React;
const { Title, Paragraph } = Typography;

const initData = &#96;<h2>视频上传示例</h2><p>点击工具栏中的<span style="color: #1677ff;">视频按钮</span>，选择 <strong>mp4 / webm / mov</strong> 等文件即可插入编辑器。</p><p>未配置上传接口时，视频会以 base64 嵌入内容；配置 <code>videoUpload.upload</code> 或 <code>uploadAdapter.upload</code> 后走服务端上传。</p>&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initData);
  const [messageApi, contextHolder] = message.useMessage();

  return (
    <Flex vertical gap={16}>
      {contextHolder}
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>视频上传</Title>
            <Paragraph type="secondary">点击工具栏中的视频按钮上传视频文件，编辑器与预览均使用 HTML5 video 播放</Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{
              message: messageApi
            }}
          />
          <Divider orientation="left">内容预览</Divider>
          <CKEditor.Content>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);

```

- 邮件模版变量
- 插入 Liquid 变量，并示例 {% for %} 列出所属团队；工具栏含 insertTemplateVariable / insertTemplateLoop
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor } = _CKEditor;
const { Flex, Card, Space, Typography, Divider } = antd;
const { useState } = React;
const { Title, Paragraph, Text } = Typography;

const EMAIL_TOOLBAR_ITEMS = [
  'undo',
  'redo',
  '|',
  'heading',
  '|',
  'bold',
  'italic',
  'underline',
  'fontColor',
  'fontSize',
  '|',
  'bulletedList',
  'numberedList',
  'alignment',
  '|',
  'link',
  'insertTable',
  'insertTemplateVariable',
  'insertTemplateLoop',
  '|',
  'removeFormat',
  'sourceEditing'
];

const templateVariableConfig = {
  variables: [
    { name: 'userName', label: '用户名' },
    { name: 'companyName', label: '公司名' },
    { name: 'rawHtml', label: '原始HTML', kind: 'raw' }
  ]
};

const templateLoopConfig = {
  allowElse: true,
  allowNesting: true,
  variables: [
    {
      name: 'teams',
      label: '所属团队',
      itemSchema: { type: 'object', properties: { name: { type: 'string', title: '团队名' } } }
    }
  ]
};

const initData = &#96;<p>你好 {{ userName }}，欢迎加入 {{ companyName }}。</p><p>所属团队：</p>{% for item in teams %}<p>{{ forloop.index }}. {{ item.name }}</p>{% else %}<p>待分配</p>{% endfor %}<p>以下为原始 HTML：{{ rawHtml | raw }}</p>&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initData);

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>邮件模版变量</Title>
            <Paragraph type="secondary">
              工具栏「模版变量」从配置列表插入；编辑态显示 label 芯片，获取内容为 Liquid 变量标签
              <Text code>{'{{ name }}'}</Text> / <Text code>{'{{ name | raw }}'}</Text>。
            </Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{
              toolbar: { items: EMAIL_TOOLBAR_ITEMS },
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

```

- 邮件模版条件
- 行内条件 + 权益列表循环。块级写在条件最外层 span 的 data-template-condition-layout 上；循环为 {% for item in benefits %}
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
const { default: CKEditor, EMAIL_STYLE_DEFINITIONS, EMAIL_TOOLBAR_ITEMS } = _CKEditor;
const { Flex, Card, Space, Typography, Divider } = antd;
const { useState } = React;
const { Title, Paragraph, Text } = Typography;

const templateVariableConfig = {
  variables: [
    { name: 'userName', label: '用户名' },
    { name: 'couponCode', label: '优惠码' },
    { name: 'companyName', label: '公司名' }
  ]
};

const templateLoopConfig = {
  allowElse: true,
  allowNesting: true,
  variables: [
    {
      name: 'benefits',
      label: '权益列表',
      itemSchema: { type: 'object', properties: { name: { type: 'string', title: '权益名' } } }
    }
  ]
};

const templateConditionConfig = {
  operators: ['truthy', 'falsy', 'filled', 'empty', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  allowElse: true,
  allowNesting: true
};

const initData = &#96;<p>亲爱的{% if userName == 'VIP' %}尊贵的{{ userName }}{% else %}朋友{% endif %}，您好！</p><p>使用优惠码{% if couponCode != blank %}{{ couponCode }}可享折扣{% endif %}。</p><p>权益清单：</p>{% for item in benefits %}<p>{{ forloop.index }}. {{ item.name }}</p>{% else %}<p>暂无权益</p>{% endfor %}&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initData);

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>邮件模版条件</Title>
            <Paragraph type="secondary">
              工具栏「条件」插入行内**单条件**壳；选中后浮动条可编辑条件（弹窗内可「添加条件」做扁平且/或）、切换否则，或切成块级。块级里可以选标题和样式，也可以再套一层条件；切回行内时会去掉块级标签和回车换行，只保留文字、变量和仍为行内的嵌套条件。
              <Text code>getData</Text> 在条件最外层保留属性（含 <Text code>data-template-condition-clauses</Text> / <Text code>joiner</Text>），内部是 Liquid <Text code>{'{% if %}'}</Text>。
            </Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{
              toolbar: { items: EMAIL_TOOLBAR_ITEMS },
              style: { definitions: EMAIL_STYLE_DEFINITIONS },
              templateVariable: templateVariableConfig,
              templateLoop: templateLoopConfig,
              templateCondition: templateConditionConfig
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

```

- 邮件模版循环
- 插入 {% for item in collection %} 壳，支持空集合 else、forloop.index、行内/块级；getData 保留 data-template-loop-* 属性
- _CKEditor(@components/CKEditor),antd(antd)

```jsx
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

const initData = &#96;<p>亲爱的{{ userName }}，您的岗位如下：</p>{% for item in roles %}<p>{{ forloop.index }}. {{ item.name }}</p>{% else %}<p>暂无岗位</p>{% endfor %}&#96;;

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

```

- FormCreator 表单
- config.formCreator 配置编辑区；Content 用 formCreator.formProps 给所有表单 Form 传参
- _CKEditor(@components/CKEditor),_FormCreator(@components/FormCreator),antd(antd)

```jsx
const { default: CKEditor } = _CKEditor;
const { defaultSchema, createBlock, createField } = _FormCreator;
const { Flex, Card, Space, Typography, Divider, message } = antd;
const { useMemo, useState } = React;
const { Title, Paragraph, Text } = Typography;

const sampleSchema = {
  ...defaultSchema(),
  title: '活动报名',
  blocks: [
    createBlock('formInfo', {
      title: '基本信息',
      column: 2,
      list: [
        createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
        createField({ type: 'Input', name: 'email', label: '邮箱', rule: 'REQ EMAIL', props: { placeholder: '请输入邮箱' } })
      ]
    })
  ]
};

const initData = &#96;<h2>
    表单搭建示例
</h2>
<section class="component-box ck-form-creator" data-form-creator-schema="${encodeURIComponent(JSON.stringify(sampleSchema))}">
    &nbsp;
</section>
<p>
    点击工具栏「表单」按钮，在弹窗中使用 FormCreator 搭建表单，确认后以特殊标签插入文档；编辑区与 CKEditor.Content 均通过 SchemaRenderer 渲染。选中后点右上角编辑按钮可再次编辑。
</p>&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initData);
  const [messageApi, contextHolder] = message.useMessage();

  // Field：编辑区预览（只读示意）
  const fieldFormCreator = useMemo(
    () => ({
      height: 280,
      preview: true,
      showActions: false
    }),
    []
  );

  // Content：可交互；formProps 会传给文档内每一个 FormCreator 表单的 Form
  const contentFormCreator = useMemo(
    () => ({
      height: 280,
      preview: false,
      showActions: true,
      formProps: {
        onSubmit: values => {
          messageApi.success(&#96;提交成功：${JSON.stringify(values)}&#96;);
          return true;
        }
      }
    }),
    [messageApi]
  );

  return (
    <Flex vertical gap={16}>
      {contextHolder}
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Title level={4}>FormCreator 表单</Title>
            <Paragraph type="secondary">
              Field 用 <Text code>config.formCreator</Text> 配置编辑区预览；Content 用{' '}
              <Text code>formCreator.formProps</Text> 给文档内所有 FormCreator 表单的 <Text code>Form</Text> 统一传参（如{' '}
              <Text code>onSubmit</Text>、<Text code>data</Text>）。
            </Paragraph>
          </div>
          <CKEditor.Field
            value={content}
            onChange={setContent}
            config={{
              message: messageApi,
              formCreator: fieldFormCreator
            }}
          />
          <Divider orientation="left">内容预览（可提交）</Divider>
          <CKEditor.Content formCreator={contentFormCreator}>{content}</CKEditor.Content>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);

```

- 在Form中使用
- 页内 Form 与 useFormModal 中使用编辑器；弹窗示例带模版变量和条件，用于验收下拉
- _CKEditor(@components/CKEditor),antd(antd),remoteLoader(@kne/remote-loader)

```jsx
const { createWithRemoteLoader } = remoteLoader;
const { default: CKEditor } = _CKEditor;
const { Button, Flex, Typography } = antd;
const { useState } = React;
const { Paragraph, Text } = Typography;

const initData = &#96;<h2>欢迎使用 CKEditor 5</h2><p>这是一个功能强大的富文本编辑器，支持：</p><ul>  <li><strong>文本格式</strong>：加粗、斜体、下划线、删除线等</li>  <li><strong>段落</strong>：标题、引用、代码块等</li>  <li><strong>列表</strong>：有序列表、无序列表、待办事项</li>  <li><strong>图片</strong>：上传、调整大小、设置样式</li>  <li><strong>表格</strong>：插入和编辑表格</li>  <li><strong>链接</strong>：插入和管理链接</li>  <li><strong>更多</strong>：水平线、分页符、特殊字符等</li></ul><p>尝试编辑上面的内容，体验各种编辑功能！</p>&#96;;

const templateVariableConfig = {
  // 列表刻意加长，用于验收弹窗内变量下拉 max-height（约 280px / 40vh）与滚动
  variables: [
    { name: 'userName', label: '用户名' },
    { name: 'companyName', label: '公司名' },
    { name: 'email', label: '邮箱' },
    { name: 'phone', label: '手机号' },
    { name: 'address', label: '地址' },
    { name: 'orderNo', label: '订单号' },
    { name: 'productName', label: '产品名' },
    { name: 'productSku', label: '产品SKU' },
    { name: 'quantity', label: '数量' },
    { name: 'unitPrice', label: '单价' },
    { name: 'totalAmount', label: '总金额' },
    { name: 'discount', label: '折扣' },
    { name: 'couponCode', label: '优惠码' },
    { name: 'paymentMethod', label: '支付方式' },
    { name: 'shippingAddress', label: '收货地址' },
    { name: 'trackingNo', label: '物流单号' },
    { name: 'orderStatus', label: '订单状态' },
    { name: 'createdAt', label: '下单时间' },
    { name: 'paidAt', label: '支付时间' },
    { name: 'shippedAt', label: '发货时间' },
    { name: 'customerNote', label: '客户备注' },
    { name: 'salesName', label: '销售姓名' },
    { name: 'department', label: '所属部门' },
    { name: 'tenantName', label: '租户名称' },
    { name: 'rawHtml', label: '原始HTML', kind: 'raw' }
  ]
};

const modalToolbarItems = ['undo', 'redo', '|', 'bold', 'italic', 'removeFormat', '|', 'insertTemplateVariable', 'insertTemplateCondition', '|', 'sourceEditing'];

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:FormInfo@useFormModal']
})(({ remoteModules }) => {
  const [FormInfo, useFormModal] = remoteModules;
  const { Form } = FormInfo;
  const { Input } = FormInfo.fields;
  const formModal = useFormModal();
  const [modalResult, setModalResult] = useState('');

  const openModal = () => {
    const modalApi = formModal({
      title: '编辑内容',
      size: 'large',
      formProps: {
        data: { title: '文章标题', content: initData },
        onSubmit: data => {
          setModalResult(data?.content || '');
          modalApi.close();
        }
      },
      children: (
        <FormInfo
          column={1}
          list={[
            <Input name="title" label="标题" rule="REQ" />,
            <CKEditor
              name="content"
              label="内容"
              config={{
                toolbar: { items: modalToolbarItems },
                templateVariable: templateVariableConfig,
                templateCondition: {
                  operators: ['truthy', 'falsy', 'filled', 'empty', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
                  allowElse: true
                }
              }}
            />
          ]}
        />
      )
    });
  };

  return (
    <Flex vertical gap={16}>
      <Form data={{ title: '文章标题', content: initData }}>
        <FormInfo column={1} list={[<Input name="title" label="标题" rule="REQ" />, <CKEditor name="content" label="内容" />]} />
      </Form>
      <div>
        <Button type="primary" onClick={openModal}>
          useFormModal 中编辑
        </Button>
        {modalResult ? (
          <Paragraph style={{ marginTop: 12 }}>
            <Text type="secondary">弹窗提交内容：</Text>
            <Text code style={{ whiteSpace: 'pre-wrap', display: 'block' }}>
              {modalResult}
            </Text>
          </Paragraph>
        ) : null}
      </div>
    </Flex>
  );
});

render(<BaseExample />);

```

- 在useFormModal中使用
- 弹窗内使用默认工具栏的编辑器字段，验收工具栏不会全部收进「更多」、弹窗滚动时吸顶位置正确
- _CKEditor(@components/CKEditor),antd(antd),remoteLoader(@kne/remote-loader)

```jsx
const { createWithRemoteLoader } = remoteLoader;
const { default: CKEditor } = _CKEditor;
const { Button, Space, Typography } = antd;
const { useState } = React;
const { Paragraph, Text } = Typography;

// 内容刻意加长，弹窗内滚动时验收工具栏吸顶位置
const longContent = Array.from({ length: 30 }, (_, index) => &#96;<p>第 ${index + 1} 段：滚动弹窗，工具栏应贴在弹窗可视区域顶部，不留空隙。</p>&#96;).join(
  ''
);

const ModalExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:FormInfo@useFormModal']
})(({ remoteModules }) => {
  const [FormInfo, useFormModal] = remoteModules;
  const { Input } = FormInfo.fields;
  const formModal = useFormModal();
  const [result, setResult] = useState('');

  const openModal = () => {
    const modalApi = formModal({
      title: '弹窗中编辑（默认工具栏）',
      size: 'large',
      formProps: {
        data: { title: '弹窗标题', content: &#96;<h2>弹窗内的编辑器</h2>${longContent}&#96; },
        onSubmit: data => {
          setResult(data?.content || '');
          modalApi.close();
        }
      },
      children: <FormInfo column={1} list={[<Input name="title" label="标题" rule="REQ" />, <CKEditor name="content" label="内容" rule="REQ" />]} />
    });
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Paragraph type="secondary">
        验收点：打开弹窗后工具栏按钮按宽度正常展示，不会全部收进「⋮」；弹窗内滚动时工具栏吸附在可视区域顶部，不额外下移。
      </Paragraph>
      <Button type="primary" onClick={openModal}>
        打开 useFormModal
      </Button>
      {result ? (
        <Paragraph>
          <Text type="secondary">提交内容长度：</Text>
          <Text>{result.length}</Text>
        </Paragraph>
      ) : null}
    </Space>
  );
});

render(<ModalExample />);

```

### API

### CKEditor

经 `createWithRemoteLoader` 包装，用于 `components-core:FormInfo` 表单场景。作为表单项使用时属性与 `CKEditor.Field` 一致（如 `name`、`label`、`value`、`onChange`、`isMarkdown`、`config` 等），由 `useDecorator` 注入受控逻辑。

### CKEditor.Field

富文本 / Markdown 编辑器本体。

#### 属性说明

| 属性名          | 说明                                                                                                                                                                                 | 类型     | 默认值                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------- |
| className       | 外层容器类名                                                                                                                                                                         | string   | -                                           |
| style           | 外层容器样式；内部会合并 `--ck-toolbar-dropdown-max-width`                                                                                                                           | object   | -                                           |
| isMarkdown      | 是否 Markdown 模式。为 `true` 时不加载 3D、视频、交互组件、图表、表单插件，并从工具栏移除 `model3dUpload`、`videoUpload`、`insertLiveComponent`、`insertEchart`、`insertFormCreator` | boolean  | false                                       |
| config          | CKEditor 5 配置，与内置 `defaultConfig` 深合并                                                                                                                                       | object   | 见下方 config                               |
| plugins         | 追加的 CKEditor 插件类                                                                                                                                                               | array    | []                                          |
| locale          | 界面语言，`zh-CN` 或 `en` 等；未传时使用 `@kne/global-context` 的 `locale`                                                                                                           | string   | 上下文 locale                               |
| uploadAdapter   | 图片上传与粘贴转存；富文本下亦作为 `modelUpload` / `videoUpload` 的默认合并源。未传时先用 `CKEditor.preset` 的 `uploadAdapter`，再回退应用 `preset.apis.file` 的 `upload`、`uploadUrl` | object   | `CKEditor.preset` / 应用 `preset.apis.file` |
| liveComponent   | **兼容简写**。与 `config.liveComponent` 合并；推荐直接写在 `config.liveComponent`（见下表）                                                                                          | object   | `{}`                                        |
| formCreator     | **兼容简写**。与 `config.formCreator` 合并；推荐直接写在 `config.formCreator`（见下表）                                                                                              | object   | `{}`                                        |
| model3d         | 3D 模型预览扩展参数，与 `config.model3d` 合并，见下表                                                                                                                                | object   | 见 `defaultConfig.model3d`                  |
| markdownOptions | 仅 Markdown 模式：`components` 为 md-components 可用组件（与默认 RemoteLoader + antd 基础组件合并，同名覆盖）；`variables` 为 props 中 `$name` 取值的变量表                          | object   | -                                           |
| value           | 编辑器 HTML / Markdown 内容                                                                                                                                                          | string   | -                                           |
| onChange        | 内容变化回调 `(html: string) => void`                                                                                                                                                | function | -                                           |
| onFocus         | 编辑器获得焦点回调                                                                                                                                                                   | function | -                                           |
| onBlur          | 编辑器失焦回调；作为表单项时由 `useDecorator` 注入，用于触发失焦校验                                                                                                                 | function | -                                           |
| readOnly        | 只读模式：开启 CKEditor 只读（`disabled`）并隐藏工具栏，不回调 `onChange`                                                                                                            | boolean  | false                                       |

#### preset

`CKEditor.preset(options)` 全局设置默认参数，应用入口调用一次即可。多次调用深合并；数组与函数整体替换。实例属性覆盖 preset，同名对象再与 preset 深合并。

可预设：`className`、`style`、`isMarkdown`、`config`、`plugins`、`locale`、`uploadAdapter`、`liveComponent`、`formCreator`、`model3d`、`markdownOptions`。`value`、`onChange`、`onFocus`、`onBlur`、`readOnly` 与表单字段属性不走 preset。

`CKEditor.Field`、`CKEditor.Content`、`TemplateEditor`、FormCreator 的 CKEditor 字段共用同一份 preset。preset 挂在 `globalThis`，宿主须调用远程模块导出的 `preset` / `CKEditor.preset`，不要在业务仓再打包一份。

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| preset | options: object | object | 写入并返回当前全局默认参数 |
| getCKEditorPreset | - | object | 读取当前全局默认参数 |

远程加载：`components-thirdparty:CKEditor@preset`。

#### 工具栏宽度

容器通过 `useToolbarDropdownMaxWidth` 监听宽度，将 CSS 变量 `--ck-toolbar-dropdown-max-width` 写入外层 `style`，限制主工具栏「显示更多」下拉的最大宽度。也可在业务侧使用包内导出的 `useToolbarDropdownMaxWidth`、`getToolbarDropdownMaxWidthStyle`、`formatToolbarDropdownMaxWidth` 自定义包裹层。

### CKEditor.Content

只读内容预览，接收与编辑器一致的 HTML 字符串。

#### 属性说明

| 属性名          | 说明                                                                                       | 类型    | 默认值 |
| --------------- | ------------------------------------------------------------------------------------------ | ------- | ------ |
| className       | 预览根节点类名（叠加 `ck ck-content`）                                                     | string  | -      |
| children        | HTML 字符串，经 `dangerouslySetInnerHTML` 渲染                                             | string  | -      |
| liveComponent   | 传给 `LiveComponentView` 的扩展参数，需与编辑区 `Field` 侧配置一致                         | object  | -      |
| formCreator     | 传给 `SchemaRenderer` 的扩展参数，需与编辑区 `Field` 侧配置一致                            | object  | -      |
| model3d         | 传给预览区 `model-viewer` 的属性与全屏等行为配置                                           | object  | -      |
| isMarkdown      | 为 `true` 时 `children` 按 Markdown 渲染（markdown-components-render），支持 md-components | boolean | false  |
| markdownOptions | 仅 Markdown：`{ components, variables }`，需与编辑区 `Field` 一致；未传时使用 `CKEditor.preset` | object  | -      |

#### 预览行为

- **视频**：对 `figure.ck-video` 同步内联宽高到内部 `video`
- **3D 模型**：加载 `model-viewer` 后同步布局；支持全屏预览（桌面全屏 API，移动端固定层 overlay）
- **交互组件**：对 `section.ck-live-component[data-live-component]` 挂载 `LiveComponentView`；卸载时清理
- **图表**：对 `figure.ck-echart[data-echart-option]` 挂载 `@components/Echart` 渲染
- **表单**：对 `section.ck-form-creator[data-form-creator-schema]` 挂载 `@components/FormCreator` 的 `SchemaRenderer`；卸载时清理

### config 配置说明

与 CKEditor 5 一致项以外，本组件扩展如下（`merge` 进编辑器 `config`）：

| 配置项             | 说明                                                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| style              | Style 插件配置。传入 `style.definitions` 时会**整体替换**默认样式列表（非按索引合并）                                                                       | object | 见 `defaultConfig.style` |
| table              | 表格内容工具栏                                                                                                                                              |
| htmlSupport        | GeneralHtmlSupport 白名单；已允许 `model-viewer`、`figure.ck-video`、`figure.ck-echart`、`section.ck-live-component`、`section.ck-form-creator` 等          |
| uploadAdapter      | 图片上传：`upload(file)` 返回 URL 或 `{ code, data, msg }`；`uploadUrl` 粘贴外链转存；`base64MaxWidth` / `base64MaxHeight` 控制无 `upload` 时的 base64 缩放 |
| modelUpload        | **仅富文本**。3D 上传，默认合并 `uploadAdapter`；仅 `.glb`；无 `upload` 时 base64 嵌入                                                                      |
| videoUpload        | **仅富文本**。视频上传，默认合并 `uploadAdapter`；支持 mp4、webm、ogg、mov 等；无 `upload` 时 base64 嵌入                                                   |
| model3d.toolbar    | **仅富文本**。3D 浮动工具栏，默认 `model3dStyle:*`、`resizeModel3d:*`、`resizeModel3dHeight:*`，可拖拽缩放                                                  |
| mediaVideo.toolbar | **仅富文本**。视频浮动工具栏，默认 `mediaVideoStyle:*`、`resizeMediaVideo:*`、`resizeMediaVideoHeight:*`                                                    |
| liveComponent      | **仅富文本**。交互组件渲染/编辑参数，见下表                                                                                                                 |
| formCreator        | **仅富文本**。FormCreator 表单渲染/编辑参数，见下表                                                                                                         |
| echart.toolbar     | **仅富文本**。图表浮动工具栏，默认 `echartStyle:*`、`resizeEchart:*`、`resizeEchartHeight:*`，可拖拽缩放                                                    |
| model3d            | **仅富文本**。3D 模型 `model-viewer` 参数，见下表                                                                                                           |
| templateVariable   | **仅富文本**。邮件模版变量（Liquid `{{ }}` 语法），见下表                                                                                                   |
| templateCondition  | **仅富文本**。邮件模版行内条件：算子白名单与可选 else，见下表                                                                                               |

上传函数约定与图片相同：返回字符串 URL，或 `{ code: 0, data: 'url', msg }`（`code !== 0` 时展示失败占位图/提示）。

### 富文本扩展与存储结构

#### 3D 模型（Model3dPlugin）

- 工具栏：`model3dUpload`
- 存储：`figure` + `model-viewer`，类名 `ck-model3d`，支持对齐与拖拽缩放

#### 视频（VideoPlugin）

- 工具栏：`videoUpload`
- 存储：`figure.ck-video` 包裹 `video`，支持对齐与拖拽缩放

#### 交互组件（LiveComponentPlugin）

- 工具栏：`insertLiveComponent`，弹窗内嵌 `LiveComponentEditor`
- **Field 侧请在 `config.liveComponent` 中完成配置**（高度、libs、弹窗 `editor.*` 等）；可通过 `config.liveComponent.editor.sites`（或同对象顶层 `sites`）开启多站点文件面板
- 存储：`<section class="component-box ck-live-component" data-live-component="PlantUML编码配置">`
- 编辑区与 `CKEditor.Content` 均通过 `LiveComponentView` 渲染；选中后右上角提供「编辑」按钮

#### ECharts 图表（EchartPlugin）

- 工具栏：`insertEchart`，弹窗内嵌 `JSONEditor` 编辑 ECharts `option` JSON
- 存储：`<figure class="ck-echart"><div class="ck-echart-inner" data-echart-option="..."></div></figure>`
- 编辑区与 `CKEditor.Content` 均通过 `@components/Echart` 渲染；选中后可拖拽调整宽高，右上角提供「编辑」按钮

#### FormCreator 表单（FormCreatorPlugin）

- 工具栏：`insertFormCreator`，弹窗内嵌 `@components/FormCreator` 的 `FormCreatorField` 搭建表单
- **Field 侧请在 `config.formCreator` 中配置**；**Content 侧用 `formCreator.formProps`（对象）给文档内所有表单的 `Form` 统一传参**（如 `onSubmit`、`data`）
- 存储：`<section class="component-box ck-form-creator" data-form-creator-schema="encodeURIComponent(JSON)">`
- 编辑区与 `CKEditor.Content` 均通过 `SchemaRenderer` 渲染；选中后右上角提供「编辑」按钮

#### 邮件模版变量（TemplateVariablePlugin）

- 工具栏：`insertTemplateVariable`（需自行加入 `config.toolbar.items`；未配置 `variables` 时按钮禁用）
- 编辑态：内联 chip，显示 `label`，样式区分插值 / 原样HTML
- `getData` / `onChange`：输出 Liquid 变量标签，插值为 `{{ name }}`（渲染端开启 liquidjs `outputEscape: 'escape'` 时会转义），原样HTML为 `{{ name | raw }}`；语法固定，不可自定义
- 变量名只允许标识符路径（如 `user.name`）；不生成 `{{- }}` 去空白写法，也不生成 `raw` 以外的 filter
- 回填：只识别上述两种写法并解析为芯片；旧的 lodash `<%= %>` / `<%- %>` 不再识别；`label` 优先从 `variables` 查找

#### templateVariable 参数（config.templateVariable）

| 字段        | 说明                                                                                                                                                                                 | 类型   | 默认值 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ------ |
| variables   | 可插入变量列表；项含 `name`、`label`、可选 `kind`（`interpolate` \| `raw`，默认 `interpolate`；旧值 `escape` 按 `raw` 处理）                                                         | array  | `[]`   |
| previewData | 编辑区取值用的示例数据：内联样式（如 `background-color:{{themeColor}}`）以及 `src` / `href`（如 `img src="{{ logoUrl \| raw }}"`）在编辑区按此值显示（其次取 `variables[].example`），`getData()` 仍输出原变量；取不到值时保持原样 | object | `{}`   |

#### 邮件模版条件（TemplateConditionPlugin）

- 工具栏：`insertTemplateCondition`（需自行加入 `config.toolbar.items`；变量列表来自 `templateVariable.variables` 或 `templateCondition.variables`）
- 编辑态：默认行内**单条件**壳；选中后浮动条可「编辑条件」（弹窗内可添加多条扁平且/或谓词）、「否则」、以及「块级」
- `getData` / `onChange`：条件最外层保留 `data-template-condition-*`（含 `clauses` JSON 与 `joiner`；块级为 `data-template-condition-layout="block"`），内部是 Liquid `{% if %}`，多条件如 `{% if userName == 'VIP' and couponCode != blank %}…{% else %}…{% endif %}`
- 算子白名单与 Liquid 写法：`truthy` → `name`、`falsy` → `name == false`、`filled` → `name != blank`、`empty` → `name == blank`、`eq` → `name == 'v'`、`neq` → `name != 'v'`、`gt` → `name > v`、`gte` → `name >= v`、`lt` → `name < v`、`lte` → `name <= v`；数值字段（如 `forloop.length` / `itemSchema` 里 `type: number`）下拉优先给比较算子；扁平多条件仅支持全 `and` 或全 `or`（Liquid 无括号分组、无 elsif）；then/else 可再套条件或循环 widget（套条件受 `allowNesting` 控制）；行内分支只能放行内条件/循环
- 回填：仅识别本插件规范形态的 `{% if %}`（可带 `{% # ck-layout:block %}` 前缀表示块级）；混合 `and`/`or`、filter 或其它不规范表达式不 widget 化；旧的 lodash `<% if %>` 不再识别
- then/else 含 HTML（如 `img`）时：`setData` 会先用 `wrapLiquidConditionsForUpcast` 包成条件壳再升格——仅行内容或位于 `td`/`th` 内时用行内 span（表格单元格无法插入块级 object），否则用块级 div；行内槽允许 `imageInline`

#### templateCondition 参数（config.templateCondition）

| 字段         | 说明                                                                                              | 类型    | 默认值                                           |
| ------------ | ------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------ |
| variables    | 可选；不传则复用 `templateVariable.variables` 作 subject 白名单                                   | array   | 同 templateVariable                              |
| operators    | 允许的算子列表                                                                                    | array   | `['truthy','falsy','filled','empty','eq','neq','gt','gte','lt','lte']` |
| allowElse    | 是否允许否则分支                                                                                  | boolean | `true`                                           |
| allowNesting | 条件 then/else 内是否允许再套条件；行内分支只能放行内条件                                         | boolean | `true`                                           |
| allowBlock   | 是否允许把条件切换为块级；为 `false` 时浮动条隐藏「块级」，已有块级仍可切回行内（纯文本场景使用） | boolean | `true`                                           |
| maxClauses   | 「编辑条件」弹窗最多可添加的谓词条数                                                              | number  | `5`                                              |
| display      | 新建条件的默认展示；实例可用浮动条在行内 / 块级间切换                                             | string  | `'inline'`                                       |

#### 模版校验工具（包导出）

| 名称                         | 说明                                                                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| findUnbalancedTemplateTags   | 扫描 `{{ }}` / `{% %}` 是否配对，返回错误或 null                                                                                                                      |
| validateTemplateHtml         | 安全语法校验，返回 `{ ok, error }`：只允许 `{{ path }}`、`{{ path \| raw }}`、规范形态的 `{% if %}` / `{% for %}` / `{% else %}` / `{% endif %}` / `{% endfor %}` 与块级注释，再用 liquidjs 解析配对 |
| unwrapTemplateConditionSpans | 将编辑器中间态 condition span/div 转为 Liquid `{% if %}`                                                                                                              |
| wrapLiquidConditionsForUpcast | `setData` 前处理：then/else 含 HTML 时包成条件壳（表格单元格 / 仅行内容 → 行内 span，否则块级 div）；已是条件壳的片段不重复包装                                         |
| unwrapTemplateLoopSpans      | 将编辑器中间态 loop span 转为 Liquid `{% for %}`                                                                                                                      |
| buildConditionExpression     | 由 subject/operator/value 生成 Liquid 条件表达式                                                                                                                      |
| findConditionMatches         | 在文本中找出规范形态的 if/else 匹配                                                                                                                                   |
| findForMatches               | 在文本中找出规范形态的 for/endfor 匹配                                                                                                                                |

#### 邮件模版循环（TemplateLoopPlugin）

- 工具栏：`insertTemplateLoop`（需自行加入 `config.toolbar.items`；集合只来自 `templateLoop.variables`，与 `templateVariable.variables` 分开配置，对应数据须为数组）
- 光标在循环体内时，「变量」下拉顶部列出循环内变量：按 `itemSchema` 展开的 `item.字段`（嵌套对象展开为 `item.a.b`，数组字段跳过）与 `forloop.*`；元素为标量（如 `{ type: 'string' }`）时可直接插入 `item`
- 嵌套：循环与条件可互相嵌套（受各自 `allowNesting` 控制）；行内循环/条件里也能嵌套，但行内分支里只能放行内循环/条件，也不能切为块级；循环内的「条件」下拉同样列出 `item.*` / `forloop.*`
- 内层循环集合：光标在循环体内时，「循环」下拉顶部列出外层 `itemSchema` 中的数组字段（如 `item.skills`），其 `items` 作为内层元素 schema；内层别名自动取 `item2`、`item3`…
- 编辑态：默认行内循环壳；选中后浮动条可「空集合」「块级」；列表在插入时选定，要换列表请删除后重新插入
- `getData` / `onChange`：循环最外层保留 `data-template-loop-*`（块级为 `data-template-loop-layout="block"`），内部是 Liquid `{% for item in collection %}…{% else %}…{% endfor %}`
- 回填：识别规范 `{% for %}`（可带 `{% # ck-layout:loop-block %}`）；区间 / `limit` 等白名单外写法不 widget 化

#### templateLoop 参数（config.templateLoop）

| 字段         | 说明                                                                                          | 类型    | 默认值              |
| ------------ | --------------------------------------------------------------------------------------------- | ------- | ------------------- |
| variables    | 可遍历的列表变量（数组），`{ name, label?, itemSchema }`；`itemSchema` 为数组元素的 JSON Schema，`properties[字段].title` 作为显示名 | array   | `[]` |
| allowElse    | 是否允许空集合分支                                                                            | boolean | `true`              |
| allowNesting | 循环 then/else 内是否允许再套循环；行内分支只能放行内循环                                     | boolean | `true`              |
| allowBlock   | 是否允许切换为块级；为 `false` 时浮动条隐藏「块级」                                           | boolean | `true`              |
| defaultItem  | 新建循环的默认项别名                                                                          | string  | `'item'`            |
| display      | 新建循环的默认展示                                                                            | string  | `'inline'`          |

#### liveComponent 参数（`config.liveComponent` / Content.liveComponent）

| 字段                       | 说明                                                                                                  | 类型             |
| -------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------- |
| height                     | 编辑区/预览区挂载容器最小高度                                                                         | number \| string |
| libs                       | 传给 `LiveComponentView` 的运行库（如 `{ lodash, dayjs }`）                                           | object           |
| props                      | 传给 `LiveComponentView` 的属性覆盖                                                                   | object           |
| editor.height              | `LiveComponentEditor` 弹窗高度                                                                        | number           |
| editor.libs                | 传给 `LiveComponentEditor` 的 `libs`                                                                  | object           |
| editor.sites               | 传给 `LiveComponentEditor` 的多站点列表 `{ host, name }[]`；传入数组（含 `[]`）时弹窗开启左侧站点面板 | array            |
| editor.siteActionsOpen     | 是否允许在弹窗内添加/管理本地站点，默认 `true`                                                        | boolean          |
| editor.userSitesStorageKey | 用户自管站点在 `localStorage` 的存储 key                                                              | string           |
| editor.width               | 站点面板展开宽度                                                                                      | number           |
| editor.onSitesChange       | 合并后站点列表变更回调                                                                                | function         |
| editor.transformContentUrl | 复制内容地址时的 URL 转换                                                                             | function         |
| editor.enableSourceLocate  | 混合模式源码双向定位，默认跟随 Editor                                                                 | boolean          |
| sites                      | 简写，等价于 `editor.sites`                                                                           | array            |
| siteActionsOpen            | 简写，等价于 `editor.siteActionsOpen`                                                                 | boolean          |

- **Field**：在 `config.liveComponent` 中配置（插件从 `editor.config.get('liveComponent')` 读取）；顶层 `liveComponent` prop 仅作兼容合并
- **Content**：无编辑器 `config`，仍用 `liveComponent` prop 传预览侧参数（通常与 Field 的 `config.liveComponent` 共用同一对象，预览侧只用到 height/libs/props）
- 插入/编辑弹窗内的站点能力仅 Field 侧 `editor.*` / 顶层简写生效

#### formCreator 参数（`config.formCreator` / Content.formCreator）

| 字段        | 说明                                                                                                               | 类型             | 默认值  |
| ----------- | ------------------------------------------------------------------------------------------------------------------ | ---------------- | ------- |
| height      | 编辑区/预览区挂载容器最小高度                                                                                      | number \| string | `240`   |
| preview     | 传给 `SchemaRenderer` 的预览模式                                                                                   | boolean          | `true`  |
| showActions | 是否显示 Schema 底部操作按钮                                                                                       | boolean          | `false` |
| formProps   | **对象**。透传给文档内**每一个** FormCreator `SchemaRenderer` 内部 `Form`（如 `onSubmit`、`data`）；Content 侧常用 | object           | `{}`    |
| emptyText   | Schema 无可渲染内容时的占位文案                                                                                    | string           | 见 i18n |
| editor      | 透传给弹窗内 `FormCreatorField` 的属性（如 `apis`、`extraToolbar` 等）                                             | object           | `{}`    |

- **Field**：推荐写在 `config.formCreator`（顶层 `formCreator` prop 仅兼容合并）；编辑区挂载同样会带上 `formProps`
- **Content**：用 `formCreator` prop；其中 `formProps` 会对页面上所有 `section.ck-form-creator` 渲染出的表单生效
- 若 Content 需要可提交，通常设 `preview: false`、`showActions: true`，并在 `formProps.onSubmit` 处理提交

#### model3d 参数（Field / Content / config.model3d）

| 字段                     | 说明                                                                                                         | 类型    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ | ------- |
| height                   | 预览默认高度（内容未内联高度时）                                                                             | string  |
| viewer                   | `model-viewer` 属性，与 `ModelView` 对齐：`autoRotate`、`cameraControls`、`poster`、`loading`、`exposure` 等 | object  |
| preview.enableFullscreen | `Content` 预览是否显示全屏按钮                                                                               | boolean | `true` |
| toolbar                  | 编辑器内浮动工具栏项（已有）                                                                                 | array   |

### Markdown 模式说明

`isMarkdown={true}` 时：

- 追加 CKEditor `Markdown` 插件，输出 Markdown 源码
- 不注册 `Model3dPlugin`、`VideoPlugin`、`LiveComponentPlugin`、`EchartPlugin`、`FormCreatorPlugin`
- 从 `config` 中剥离 `model3d`、`modelUpload`、`videoUpload`、`mediaVideo`、`liveComponent`、`formCreator`
- 自定义 `plugins` 传入上述插件时会被过滤
- 注册 `MarkdownComponentsPlugin`，工具栏未写 `insertMarkdownComponent` 时自动插在 `codeBlock` 之后（无 `codeBlock` 则追加到末尾）

#### md-components 组件

基于 `@kne/markdown-components-render`，编辑器内实时渲染为 widget；`onChange` 输出仍是原始 Markdown 语法。工具栏「组件」插入时可选块级 / 行内，弹窗统一用 YML 编辑（左编辑右预览，窄屏上下），行内组件保存时自动转为行内语法；块级点右上角编辑按钮、行内点组件后的编辑图标进行编辑。

| 形式 | 写法                                                                                          |
| ---- | --------------------------------------------------------------------------------------------- |
| 块级 | `yml` 围栏，内容以 `md-components:` 为根键，含 `type`、`props`                                |
| 行内 | 行内代码 `md-components:Type{"key":"value"}`，`Type` 仅字母数字下划线，props 内不能嵌套花括号 |

默认组件：`RemoteLoader`（`props.module` 指定远程模块，如 `components-core:Content`）、`Alert`、`Badge`、`Button`、`Card`、`Descriptions`、`Divider`、`Flex`、`Image`、`Progress`、`Space`、`Steps`、`Table`、`Tag`、`Tooltip`、`Typography`、`Text`、`Title`、`Paragraph`、`Link`。

扩展：`Field` 与 `Content` 传相同的 `markdownOptions={{ components, variables }}`；props 中 `$name` 从 `variables` 取值（如事件回调）。预览用 `<CKEditor.Content isMarkdown markdownOptions={...}>`（见 `doc/markdown.js`）。

### 包导出工具函数

| 名称                            | 说明                                                           |
| ------------------------------- | -------------------------------------------------------------- |
| formatToolbarDropdownMaxWidth   | 将数字或字符串格式化为 CSS 宽度值                              |
| getToolbarDropdownMaxWidthStyle | 生成含 `--ck-toolbar-dropdown-max-width` 的 style 对象         |
| useToolbarDropdownMaxWidth      | 对容器 ref 做 ResizeObserver，返回当前可用最大宽度             |
| EMAIL_STYLE_PRESETS             | 邮件样式的**唯一声明来源**，下面几项均由它派生                 |
| EMAIL_STYLE_DEFINITIONS         | 邮件模版 Style 预设，可直接赋给 `config.style.definitions`     |
| EMAIL_TOOLBAR_ITEMS             | 邮件模版推荐工具栏（含模版变量、模版条件、模版循环与 `style`） |
| EMAIL_STYLE_CSS                 | 无前缀邮件样式 CSS，可注入邮件模版外壳                         |
| toEmailHtml                     | 兜底工具：给 class 版 HTML 补 inline style（正常流程无需调用） |
| findUnbalancedTemplateTags      | 模版 `{{ }}` / `{% %}` 配对检查                                |
| validateTemplateHtml            | 模版 HTML 安全语法校验（白名单 + liquidjs 解析）               |

#### 邮件模版样式（config.style + EMAIL_STYLE_DEFINITIONS）

```js
import CKEditor, { EMAIL_STYLE_DEFINITIONS, EMAIL_TOOLBAR_ITEMS } from '@kne-components/components-thirdparty/CKEditor';

<CKEditor.Field
  config={{
    toolbar: { items: EMAIL_TOOLBAR_ITEMS },
    style: { definitions: EMAIL_STYLE_DEFINITIONS },
    templateVariable: { variables: [...] }
  }}
/>
```

样式按「段落」下拉里可选的块元素分组。默认 heading 配置为 `paragraph→p`、`heading1→h2`、`heading2→h3`、`heading3→h4`（**没有 h1**），Style 插件只列出与当前块元素匹配的项，因此定义在 `h1` 上的样式永远选不到。

| 元素         | 段落下拉   | 可选样式                                                            |
| ------------ | ---------- | ------------------------------------------------------------------- |
| `p`          | 正文       | 正文、导语、补充说明、引用段、提示条、警示条、成功条、页脚          |
| `span`       | 选中文字   | 主按钮 / 次按钮（直角）；主按钮 / 普通按钮 / 危险按钮（圆角、胶囊） |
| `h2`         | 标题 1     | 邮件主标题、章节标题（色条）、横幅标题（深底）                      |
| `h3`         | 标题 2     | 小节标题、小节标题（底线）、小节标题（品牌色）                      |
| `h4`         | 标题 3     | 小标题、标签标题                                                    |
| `blockquote` | 引用按钮   | 邮件引用块                                                          |
| `ul` / `ol`  | 列表按钮   | 紧凑列表、宽松列表                                                  |
| `hr`         | 分割线按钮 | 细分割线、粗分割线、虚线分割线、空白间距                            |
| `figure`     | 表格按钮   | 邮件表格                                                            |

对齐、字号、颜色、加粗交给工具栏，样式项不重复这些能力。按钮都是行内样式：选中文字直接套用即可，可与其它文字同行；文字带链接时链接沿用按钮配色。

#### 邮件客户端兼容

预设只用 Outlook（Word 引擎）与 Gmail 都支持的属性：实体色、`px` 字号行高、`margin` / `padding` / `border` / `background-color`。**不使用**伪元素、`nth-child`、`box-shadow`、渐变、`flex` / `grid` —— 这些在 inline 化后会丢失或被 Outlook 忽略。`border-radius` 只用于圆角 / 胶囊按钮：Gmail、Apple Mail 等显示圆角，Outlook 桌面版退化为直角按钮。

分割线不靠 `border` 画：`<hr>` 在 Outlook 下容易渲染成双线或被忽略，因此统一用 `height` + `background-color`，并额外写 `color`（Word 引擎按 `color` 绘制 `hr`），同时 `border: 0` 清掉默认样式。

#### 编辑 / 保存 / 发信一致性

多数邮件客户端会剥离或忽略 `<style>`，只认元素上的 `style="..."`，因此发信内容必须带 inline style。这一步已由 `EmailStylePlugin`（富文本模式默认启用）接在编辑器出口上，**业务侧不需要任何额外调用**：

```js
// onChange 拿到的内容已带 inline style，可直接存库、直接投递
<CKEditor.Field value={content} onChange={setContent} config={{ style: { definitions: EMAIL_STYLE_DEFINITIONS } }} />
```

运作方式：

| 环节                     | 内容形态                  | 说明                                             |
| ------------------------ | ------------------------- | ------------------------------------------------ |
| 编辑器 model             | 只有 class                | 保持干净，「样式」下拉可随时切换                 |
| 编辑态显示               | class + 注入的 scoped CSS | CSS 由 `EMAIL_STYLE_PRESETS` 派生后运行时注入    |
| `onChange` / `getData()` | class + inline style      | `editor.data.get()` 出口按同一份声明派生 `style` |
| `CKEditor.Content` 预览  | 同上                      | 内容自带 inline style，无需额外样式表            |
| 发信                     | 同上                      | 直接投递，无转换步骤                             |

回填是幂等的：`htmlSupport` 未放开 `p`/`h2` 等的 `style`，内容回到编辑器时 inline style 被丢弃、class 保留，显示仍由 scoped CSS 负责，下次输出再重新派生。因此同一份内容反复编辑保存不会叠加或漂移。

样式声明只存在于 `emailStyles.js` 的 `EMAIL_STYLE_PRESETS`，下拉选项、编辑态 CSS、发信 inline style 全部由它派生，`ckeditor.scss` 里不再有邮件样式，不存在需要人工同步的副本。改样式只改一处。

#### toEmailHtml(html, options)

正常流程用不到——只在手上是 class 版 HTML（例如从别处导入的内容）时用它补样式。

| 参数            | 说明                                                     | 类型     | 默认值            |
| --------------- | -------------------------------------------------------- | -------- | ----------------- |
| html            | 富文本内容                                               | string   | -                 |
| options.css     | 要 inline 的 CSS                                         | string   | `EMAIL_STYLE_CSS` |
| options.inliner | 自定义 inline 实现 `(html, css) => string`，替换内置逻辑 | function | -                 |

行为说明：

- 内容不含 `email-` 时直接返回，不做解析（出口被高频调用，非邮件场景零开销）
- 用浏览器 CSSOM 解析 `css` 后写入元素 `style`；`class` 保留便于排查
- **工具栏产生的 inline style（颜色、字号、对齐）优先级最高**，不会被样式类覆盖
- `@media` 等无法 inline 的规则原样保留在输出前部的 `<style>` 中
- 无 DOM 环境（SSR）退化为 `<style>` + 原内容

如果已有基于 [juice](https://www.npmjs.com/package/juice) 的发信链路，可通过 `inliner` 接入（juice 需自行安装，非本包依赖）：

```js
import juice from 'juice/client';

toEmailHtml(content, { inliner: (html, css) => juice(`<style>${css}</style>${html}`) });
```

已知退化（可接受）：Outlook 桌面忽略 `inline-block` 的 `padding`，按钮偏窄只保留底色；`dashed` 边框可能渲染为实线。
