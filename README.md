<!--START_SECTION:DOC_MD-->

# CKEditor

### 概述

基于 CKEditor 5 的富文本编辑器封装，面向表单与内容生产场景，提供完整工具栏、图片/表格编辑、Markdown 输出，以及 3D 模型、视频、交互组件、FormCreator 表单、邮件模版变量 / 条件 / 循环等富媒体能力。

#### 主要特性

- **双模式**：富文本（HTML）与 Markdown（`isMarkdown`），Markdown 下自动剔除 3D、视频、交互组件、图表、表单相关工具与配置
- **富媒体插件**：GLB 3D 模型（`@google/model-viewer`）、HTML5 视频、LiveComponent（`LiveComponentEditor` 编辑 + `LiveComponentView` 渲染）、FormCreator（搭建器编辑 + `SchemaRenderer` 渲染）
- **邮件模版变量**：`TemplateVariablePlugin` 支持插入 Liquid 变量（`{{ name }}` / `{{ name | raw }}`），编辑态显示 label 芯片；配合 `validateTemplateHtml` 把模版语法收敛在安全白名单内
- **邮件模版条件**：`TemplateConditionPlugin` 默认插入单条件壳（真值/假值/有值/空值/等于/不等于 + 可选否则）；「编辑条件」弹窗可添加扁平且/或多谓词；可选把 if / else 切成块级（`data-template-condition-layout`）
- **邮件模版循环**：`TemplateLoopPlugin` 插入 `{% for item in collection %}` 壳，支持空集合 else、`forloop.*`、行内/块级与嵌套
- **统一上传**：图片、3D、视频共用 `uploadAdapter` / 应用 `preset.apis.file`，未配置 `upload` 时回退 base64
- **全局 preset**：`CKEditor.preset` 可一次设置上传适配、config、locale 等默认参数，实例属性可覆盖
- **预览增强**：`CKEditor.Content` 同步视频尺寸、挂载交互组件/表单/图表、3D 全屏预览（含移动端 overlay）
- **工具栏适配**：`CKEditor.Field` 按容器宽度设置 `--ck-toolbar-dropdown-max-width`，避免「显示更多」下拉过宽

#### 使用场景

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

#### CKEditor

经 `createWithRemoteLoader` 包装，用于 `components-core:FormInfo` 表单场景。作为表单项使用时属性与 `CKEditor.Field` 一致（如 `name`、`label`、`value`、`onChange`、`isMarkdown`、`config` 等），由 `useDecorator` 注入受控逻辑。

#### CKEditor.Field

富文本 / Markdown 编辑器本体。

##### 属性说明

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

##### preset

`CKEditor.preset(options)` 全局设置默认参数，应用入口调用一次即可。多次调用深合并；数组与函数整体替换。实例属性覆盖 preset，同名对象再与 preset 深合并。

可预设：`className`、`style`、`isMarkdown`、`config`、`plugins`、`locale`、`uploadAdapter`、`liveComponent`、`formCreator`、`model3d`、`markdownOptions`。`value`、`onChange`、`onFocus`、`onBlur`、`readOnly` 与表单字段属性不走 preset。

`CKEditor.Field`、`CKEditor.Content`、`TemplateEditor`、FormCreator 的 CKEditor 字段共用同一份 preset。preset 挂在 `window`，宿主须调用远程模块导出的 `preset` / `CKEditor.preset`，不要在业务仓再打包一份。

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| preset | options: object | object | 写入并返回当前全局默认参数 |
| getCKEditorPreset | - | object | 读取当前全局默认参数 |

远程加载：`components-thirdparty:CKEditor@preset`。

##### 工具栏宽度

容器通过 `useToolbarDropdownMaxWidth` 监听宽度，将 CSS 变量 `--ck-toolbar-dropdown-max-width` 写入外层 `style`，限制主工具栏「显示更多」下拉的最大宽度。也可在业务侧使用包内导出的 `useToolbarDropdownMaxWidth`、`getToolbarDropdownMaxWidthStyle`、`formatToolbarDropdownMaxWidth` 自定义包裹层。

#### CKEditor.Content

只读内容预览，接收与编辑器一致的 HTML 字符串。

##### 属性说明

| 属性名          | 说明                                                                                       | 类型    | 默认值 |
| --------------- | ------------------------------------------------------------------------------------------ | ------- | ------ |
| className       | 预览根节点类名（叠加 `ck ck-content`）                                                     | string  | -      |
| children        | HTML 字符串，经 `dangerouslySetInnerHTML` 渲染                                             | string  | -      |
| liveComponent   | 传给 `LiveComponentView` 的扩展参数，需与编辑区 `Field` 侧配置一致                         | object  | -      |
| formCreator     | 传给 `SchemaRenderer` 的扩展参数，需与编辑区 `Field` 侧配置一致                            | object  | -      |
| model3d         | 传给预览区 `model-viewer` 的属性与全屏等行为配置                                           | object  | -      |
| isMarkdown      | 为 `true` 时 `children` 按 Markdown 渲染（markdown-components-render），支持 md-components | boolean | false  |
| markdownOptions | 仅 Markdown：`{ components, variables }`，需与编辑区 `Field` 一致；未传时使用 `CKEditor.preset` | object  | -      |

##### 预览行为

- **视频**：对 `figure.ck-video` 同步内联宽高到内部 `video`
- **3D 模型**：加载 `model-viewer` 后同步布局；支持全屏预览（桌面全屏 API，移动端固定层 overlay）
- **交互组件**：对 `section.ck-live-component[data-live-component]` 挂载 `LiveComponentView`；卸载时清理
- **图表**：对 `figure.ck-echart[data-echart-option]` 挂载 `@components/Echart` 渲染
- **表单**：对 `section.ck-form-creator[data-form-creator-schema]` 挂载 `@components/FormCreator` 的 `SchemaRenderer`；卸载时清理

#### config 配置说明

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

#### 富文本扩展与存储结构

##### 3D 模型（Model3dPlugin）

- 工具栏：`model3dUpload`
- 存储：`figure` + `model-viewer`，类名 `ck-model3d`，支持对齐与拖拽缩放

##### 视频（VideoPlugin）

- 工具栏：`videoUpload`
- 存储：`figure.ck-video` 包裹 `video`，支持对齐与拖拽缩放

##### 交互组件（LiveComponentPlugin）

- 工具栏：`insertLiveComponent`，弹窗内嵌 `LiveComponentEditor`
- **Field 侧请在 `config.liveComponent` 中完成配置**（高度、libs、弹窗 `editor.*` 等）；可通过 `config.liveComponent.editor.sites`（或同对象顶层 `sites`）开启多站点文件面板
- 存储：`<section class="component-box ck-live-component" data-live-component="PlantUML编码配置">`
- 编辑区与 `CKEditor.Content` 均通过 `LiveComponentView` 渲染；选中后右上角提供「编辑」按钮

##### ECharts 图表（EchartPlugin）

- 工具栏：`insertEchart`，弹窗内嵌 `JSONEditor` 编辑 ECharts `option` JSON
- 存储：`<figure class="ck-echart"><div class="ck-echart-inner" data-echart-option="..."></div></figure>`
- 编辑区与 `CKEditor.Content` 均通过 `@components/Echart` 渲染；选中后可拖拽调整宽高，右上角提供「编辑」按钮

##### FormCreator 表单（FormCreatorPlugin）

- 工具栏：`insertFormCreator`，弹窗内嵌 `@components/FormCreator` 的 `FormCreatorField` 搭建表单
- **Field 侧请在 `config.formCreator` 中配置**；**Content 侧用 `formCreator.formProps`（对象）给文档内所有表单的 `Form` 统一传参**（如 `onSubmit`、`data`）
- 存储：`<section class="component-box ck-form-creator" data-form-creator-schema="encodeURIComponent(JSON)">`
- 编辑区与 `CKEditor.Content` 均通过 `SchemaRenderer` 渲染；选中后右上角提供「编辑」按钮

##### 邮件模版变量（TemplateVariablePlugin）

- 工具栏：`insertTemplateVariable`（需自行加入 `config.toolbar.items`；未配置 `variables` 时按钮禁用）
- 编辑态：内联 chip，显示 `label`，样式区分插值 / 原样HTML
- `getData` / `onChange`：输出 Liquid 变量标签，插值为 `{{ name }}`（渲染端开启 liquidjs `outputEscape: 'escape'` 时会转义），原样HTML为 `{{ name | raw }}`；语法固定，不可自定义
- 变量名只允许标识符路径（如 `user.name`）；不生成 `{{- }}` 去空白写法，也不生成 `raw` 以外的 filter
- 回填：只识别上述两种写法并解析为芯片；旧的 lodash `<%= %>` / `<%- %>` 不再识别；`label` 优先从 `variables` 查找

##### templateVariable 参数（config.templateVariable）

| 字段        | 说明                                                                                                                                                                                 | 类型   | 默认值 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ------ |
| variables   | 可插入变量列表；项含 `name`、`label`、可选 `kind`（`interpolate` \| `raw`，默认 `interpolate`；旧值 `escape` 按 `raw` 处理）                                                         | array  | `[]`   |
| previewData | 编辑区取值用的示例数据：内联样式（如 `background-color:{{themeColor}}`）以及 `src` / `href`（如 `img src="{{ logoUrl \| raw }}"`）在编辑区按此值显示（其次取 `variables[].example`），`getData()` 仍输出原变量；取不到值时保持原样 | object | `{}`   |

##### 邮件模版条件（TemplateConditionPlugin）

- 工具栏：`insertTemplateCondition`（需自行加入 `config.toolbar.items`；变量列表来自 `templateVariable.variables` 或 `templateCondition.variables`）
- 编辑态：默认行内**单条件**壳；选中后浮动条可「编辑条件」（弹窗内可添加多条扁平且/或谓词）、「否则」、以及「块级」
- `getData` / `onChange`：条件最外层保留 `data-template-condition-*`（含 `clauses` JSON 与 `joiner`；块级为 `data-template-condition-layout="block"`），内部是 Liquid `{% if %}`，多条件如 `{% if userName == 'VIP' and couponCode != blank %}…{% else %}…{% endif %}`
- 算子白名单与 Liquid 写法：`truthy` → `name`、`falsy` → `name == false`、`filled` → `name != blank`、`empty` → `name == blank`、`eq` → `name == 'v'`、`neq` → `name != 'v'`、`gt` → `name > v`、`gte` → `name >= v`、`lt` → `name < v`、`lte` → `name <= v`；数值字段（如 `forloop.length` / `itemSchema` 里 `type: number`）下拉优先给比较算子；扁平多条件仅支持全 `and` 或全 `or`（Liquid 无括号分组、无 elsif）；then/else 可再套条件或循环 widget（套条件受 `allowNesting` 控制）；行内分支只能放行内条件/循环
- 回填：仅识别本插件规范形态的 `{% if %}`（可带 `{% # ck-layout:block %}` 前缀表示块级）；混合 `and`/`or`、filter 或其它不规范表达式不 widget 化；旧的 lodash `<% if %>` 不再识别
- then/else 含 HTML（如 `img`）时：`setData` 会先用 `wrapLiquidConditionsForUpcast` 包成条件壳再升格——仅行内容或位于 `td`/`th` 内时用行内 span（表格单元格无法插入块级 object），否则用块级 div；行内槽允许 `imageInline`

##### templateCondition 参数（config.templateCondition）

| 字段         | 说明                                                                                              | 类型    | 默认值                                           |
| ------------ | ------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------ |
| variables    | 可选；不传则复用 `templateVariable.variables` 作 subject 白名单                                   | array   | 同 templateVariable                              |
| operators    | 允许的算子列表                                                                                    | array   | `['truthy','falsy','filled','empty','eq','neq','gt','gte','lt','lte']` |
| allowElse    | 是否允许否则分支                                                                                  | boolean | `true`                                           |
| allowNesting | 条件 then/else 内是否允许再套条件；行内分支只能放行内条件                                         | boolean | `true`                                           |
| allowBlock   | 是否允许把条件切换为块级；为 `false` 时浮动条隐藏「块级」，已有块级仍可切回行内（纯文本场景使用） | boolean | `true`                                           |
| maxClauses   | 「编辑条件」弹窗最多可添加的谓词条数                                                              | number  | `5`                                              |
| display      | 新建条件的默认展示；实例可用浮动条在行内 / 块级间切换                                             | string  | `'inline'`                                       |

##### 模版校验工具（包导出）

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

##### 邮件模版循环（TemplateLoopPlugin）

- 工具栏：`insertTemplateLoop`（需自行加入 `config.toolbar.items`；集合只来自 `templateLoop.variables`，与 `templateVariable.variables` 分开配置，对应数据须为数组）
- 光标在循环体内时，「变量」下拉顶部列出循环内变量：按 `itemSchema` 展开的 `item.字段`（嵌套对象展开为 `item.a.b`，数组字段跳过）与 `forloop.*`；元素为标量（如 `{ type: 'string' }`）时可直接插入 `item`
- 嵌套：循环与条件可互相嵌套（受各自 `allowNesting` 控制）；行内循环/条件里也能嵌套，但行内分支里只能放行内循环/条件，也不能切为块级；循环内的「条件」下拉同样列出 `item.*` / `forloop.*`
- 内层循环集合：光标在循环体内时，「循环」下拉顶部列出外层 `itemSchema` 中的数组字段（如 `item.skills`），其 `items` 作为内层元素 schema；内层别名自动取 `item2`、`item3`…
- 编辑态：默认行内循环壳；选中后浮动条可「空集合」「块级」；列表在插入时选定，要换列表请删除后重新插入
- `getData` / `onChange`：循环最外层保留 `data-template-loop-*`（块级为 `data-template-loop-layout="block"`），内部是 Liquid `{% for item in collection %}…{% else %}…{% endfor %}`
- 回填：识别规范 `{% for %}`（可带 `{% # ck-layout:loop-block %}`）；区间 / `limit` 等白名单外写法不 widget 化

##### templateLoop 参数（config.templateLoop）

| 字段         | 说明                                                                                          | 类型    | 默认值              |
| ------------ | --------------------------------------------------------------------------------------------- | ------- | ------------------- |
| variables    | 可遍历的列表变量（数组），`{ name, label?, itemSchema }`；`itemSchema` 为数组元素的 JSON Schema，`properties[字段].title` 作为显示名 | array   | `[]` |
| allowElse    | 是否允许空集合分支                                                                            | boolean | `true`              |
| allowNesting | 循环 then/else 内是否允许再套循环；行内分支只能放行内循环                                     | boolean | `true`              |
| allowBlock   | 是否允许切换为块级；为 `false` 时浮动条隐藏「块级」                                           | boolean | `true`              |
| defaultItem  | 新建循环的默认项别名                                                                          | string  | `'item'`            |
| display      | 新建循环的默认展示                                                                            | string  | `'inline'`          |

##### liveComponent 参数（`config.liveComponent` / Content.liveComponent）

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

##### formCreator 参数（`config.formCreator` / Content.formCreator）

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

##### model3d 参数（Field / Content / config.model3d）

| 字段                     | 说明                                                                                                         | 类型    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ | ------- |
| height                   | 预览默认高度（内容未内联高度时）                                                                             | string  |
| viewer                   | `model-viewer` 属性，与 `ModelView` 对齐：`autoRotate`、`cameraControls`、`poster`、`loading`、`exposure` 等 | object  |
| preview.enableFullscreen | `Content` 预览是否显示全屏按钮                                                                               | boolean | `true` |
| toolbar                  | 编辑器内浮动工具栏项（已有）                                                                                 | array   |

#### Markdown 模式说明

`isMarkdown={true}` 时：

- 追加 CKEditor `Markdown` 插件，输出 Markdown 源码
- 不注册 `Model3dPlugin`、`VideoPlugin`、`LiveComponentPlugin`、`EchartPlugin`、`FormCreatorPlugin`
- 从 `config` 中剥离 `model3d`、`modelUpload`、`videoUpload`、`mediaVideo`、`liveComponent`、`formCreator`
- 自定义 `plugins` 传入上述插件时会被过滤
- 注册 `MarkdownComponentsPlugin`，工具栏未写 `insertMarkdownComponent` 时自动插在 `codeBlock` 之后（无 `codeBlock` 则追加到末尾）

##### md-components 组件

基于 `@kne/markdown-components-render`，编辑器内实时渲染为 widget；`onChange` 输出仍是原始 Markdown 语法。工具栏「组件」插入时可选块级 / 行内，弹窗统一用 YML 编辑（左编辑右预览，窄屏上下），行内组件保存时自动转为行内语法；块级点右上角编辑按钮、行内点组件后的编辑图标进行编辑。

| 形式 | 写法                                                                                          |
| ---- | --------------------------------------------------------------------------------------------- |
| 块级 | `yml` 围栏，内容以 `md-components:` 为根键，含 `type`、`props`                                |
| 行内 | 行内代码 `md-components:Type{"key":"value"}`，`Type` 仅字母数字下划线，props 内不能嵌套花括号 |

默认组件：`RemoteLoader`（`props.module` 指定远程模块，如 `components-core:Content`）、`Alert`、`Badge`、`Button`、`Card`、`Descriptions`、`Divider`、`Flex`、`Image`、`Progress`、`Space`、`Steps`、`Table`、`Tag`、`Tooltip`、`Typography`、`Text`、`Title`、`Paragraph`、`Link`。

扩展：`Field` 与 `Content` 传相同的 `markdownOptions={{ components, variables }}`；props 中 `$name` 从 `variables` 取值（如事件回调）。预览用 `<CKEditor.Content isMarkdown markdownOptions={...}>`（见 `doc/markdown.js`）。

#### 包导出工具函数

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

##### 邮件模版样式（config.style + EMAIL_STYLE_DEFINITIONS）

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

##### 邮件客户端兼容

预设只用 Outlook（Word 引擎）与 Gmail 都支持的属性：实体色、`px` 字号行高、`margin` / `padding` / `border` / `background-color`。**不使用**伪元素、`nth-child`、`box-shadow`、渐变、`flex` / `grid` —— 这些在 inline 化后会丢失或被 Outlook 忽略。`border-radius` 只用于圆角 / 胶囊按钮：Gmail、Apple Mail 等显示圆角，Outlook 桌面版退化为直角按钮。

分割线不靠 `border` 画：`<hr>` 在 Outlook 下容易渲染成双线或被忽略，因此统一用 `height` + `background-color`，并额外写 `color`（Word 引擎按 `color` 绘制 `hr`），同时 `border: 0` 清掉默认样式。

##### 编辑 / 保存 / 发信一致性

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

##### toEmailHtml(html, options)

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

# CodeEditor

### 概述

#### 组件概述

CodeEditor 是基于 Monaco Editor 的代码编辑器组件，提供了强大的代码编辑功能。Monaco Editor 是 VS Code 的编辑器核心，支持语法高亮、代码补全、错误检测等特性。

#### 主要特性

- 支持多种编程语言的语法高亮
- 智能代码补全
- 错误检测和提示
- 可自定义编辑器主题
- 支持代码格式化
- 可配置的编辑器高度
- 支持外部 Monaco Editor 路径配置

#### 使用场景

适用于需要代码编辑功能的应用，如在线编程平台、配置编辑器、代码示例展示、开发工具等场景。

### 示例

#### 示例代码

- 基础用法
- 编辑一段排版凌乱的订单金额计算函数，点击左下角的「格式化」浮层（或按 Shift + Alt + F）即可一键整理代码，浮层默认开启
- _CodeEditor(@components/CodeEditor)

```jsx
const { default: CodeEditor } = _CodeEditor;

const messyCode = &#96;const calcOrderAmount=(order)=>{
const {items=[],coupon}=order;
  const total=items.reduce((sum,{price,quantity})=>sum+price*quantity,0);
if(coupon&&total>=coupon.threshold){return total-coupon.discount}
      return total;
};

export default calcOrderAmount;
&#96;;

const BaseExample = () => {
  return <CodeEditor height={300} defaultLanguage="javascript" defaultValue={messyCode} />;
};

render(<BaseExample />);

```

- 多语言与受控模式
- 通过 language、path 切换 JSON / CSS / HTML / Markdown，用 value + onChange 受控保存每种语言的内容；没有内置格式化器的语言（如 Markdown）不展示格式化按钮
- _CodeEditor(@components/CodeEditor),antd(antd)

```jsx
const { default: CodeEditor } = _CodeEditor;
const { Flex, Segmented, Typography } = antd;
const { useState } = React;

const files = {
  json: {
    label: 'JSON',
    code: '{"jobTitle":"高级前端工程师","department":"技术部","city":"上海","salary":{"min":25000,"max":40000},"skills":["React","TypeScript","Webpack"]}'
  },
  css: {
    label: 'CSS',
    code: '.candidate-card{display:flex;gap:12px;padding:16px;border-radius:8px}.candidate-card .name{font-weight:600;color:#262626}'
  },
  html: {
    label: 'HTML',
    code: '<div class="offer"><h2>录用通知</h2><p>张三，您好：</p><p>恭喜您通过技术部的面试，入职日期为 2026-11-16。</p></div>'
  },
  markdown: {
    label: 'Markdown',
    code: '# 面试反馈\n\n- 候选人：李四\n- 岗位：产品经理\n- 结论：**建议进入终面**\n'
  }
};

const LanguageExample = () => {
  const [language, setLanguage] = useState('json');
  const [values, setValues] = useState(() => Object.fromEntries(Object.entries(files).map(([key, { code }]) => [key, code])));
  return (
    <Flex vertical gap={12}>
      <Segmented value={language} onChange={setLanguage} options={Object.entries(files).map(([value, { label }]) => ({ label, value }))} />
      <CodeEditor
        height={240}
        path={&#96;demo.${language}&#96;}
        language={language}
        value={values[language]}
        onChange={value => setValues(current => Object.assign({}, current, { [language]: value }))}
      />
      <Typography.Text type="secondary">
        当前 {files[language].label} 内容共 {(values[language] || '').length} 个字符；Markdown 没有内置格式化器，切换过去后格式化按钮自动隐藏。
      </Typography.Text>
    </Flex>
  );
};

render(<LanguageExample />);

```

- 主题、编辑器配置与格式化开关
- 展示 theme、options、loading 的用法，并通过 formatActionOpen 控制格式化浮层；options.readOnly 为 true 时浮层自动隐藏。注意 Monaco 的 theme 是全局的，切换后同页面所有编辑器一起生效
- _CodeEditor(@components/CodeEditor),antd(antd)

```jsx
const { default: CodeEditor } = _CodeEditor;
const { Flex, Switch, Space, Typography } = antd;
const { useState } = React;

const tsCode = &#96;// 统计各部门本月入职人数
interface Employee { name: string; department: string; entryDate: string }

export const countHiredByDepartment=(list:Employee[],month:string)=>list
.filter(({entryDate})=>entryDate.startsWith(month))
.reduce<Record<string,number>>((result,{department})=>({...result,[department]:(result[department]||0)+1}),{});
&#96;;

const OptionsExample = () => {
  const [dark, setDark] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [formatActionOpen, setFormatActionOpen] = useState(true);
  return (
    <Flex vertical gap={12}>
      <Space size={24} wrap>
        <Space>
          <Switch checked={dark} onChange={setDark} />
          <Typography.Text>暗色主题</Typography.Text>
        </Space>
        <Space>
          <Switch checked={readOnly} onChange={setReadOnly} />
          <Typography.Text>只读（自动隐藏格式化浮层）</Typography.Text>
        </Space>
        <Space>
          <Switch checked={formatActionOpen} onChange={setFormatActionOpen} />
          <Typography.Text>显示格式化浮层</Typography.Text>
        </Space>
      </Space>
      <CodeEditor
        height={220}
        defaultLanguage="typescript"
        defaultValue={tsCode}
        theme={dark ? 'vs-dark' : 'light'}
        formatActionOpen={formatActionOpen}
        loading={<Typography.Text type="secondary">编辑器加载中...</Typography.Text>}
        options={{
          readOnly,
          fontSize: 14,
          wordWrap: 'on',
          minimap: { enabled: false },
          scrollBeyondLastLine: false
        }}
      />
    </Flex>
  );
};

render(<OptionsExample />);

```

- 通过 Ref 操作编辑器
- 关闭内置浮层，改由外部按钮调用 ref 上的 setValue、format、getValue、getEditor，适合把格式化集成到自定义工具栏的场景
- _CodeEditor(@components/CodeEditor),antd(antd)

```jsx
const { default: CodeEditor } = _CodeEditor;
const { Flex, Button, Space, Typography, message } = antd;
const { useRef, useState } = React;

const templates = {
  interview: '{"title":"面试邀约","receiver":"王芳","time":"2026-11-05 14:00","location":"上海市徐汇区漕河泾开发区 A 座 8 楼","interviewer":["赵磊","陈静"]}',
  offer: '{"title":"录用通知","receiver":"张伟","position":"Java 开发工程师","entryDate":"2026-11-16","probationMonths":3}'
};

const RefExample = () => {
  const editorRef = useRef(null);
  const [output, setOutput] = useState('');
  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Button onClick={() => editorRef.current.setValue(templates.interview)}>载入面试邀约</Button>
        <Button onClick={() => editorRef.current.setValue(templates.offer)}>载入录用通知</Button>
        <Button
          onClick={async () => {
            const formatted = await editorRef.current.format();
            formatted || message.info('当前语言暂不支持格式化');
          }}>
          调用 format()
        </Button>
        <Button
          type="primary"
          onClick={() => {
            try {
              setOutput(JSON.stringify(JSON.parse(editorRef.current.getValue())));
            } catch (e) {
              message.error('内容不是合法的 JSON');
            }
          }}>
          读取并压缩 getValue()
        </Button>
        <Button
          onClick={() => {
            const editor = editorRef.current.getEditor();
            editor.setSelection(editor.getModel().getFullModelRange());
            editor.focus();
          }}>
          getEditor() 全选
        </Button>
      </Space>
      <CodeEditor ref={editorRef} height={240} defaultLanguage="json" defaultValue={templates.interview} formatActionOpen={false} />
      {output && <Typography.Paragraph copyable code>{output}</Typography.Paragraph>}
    </Flex>
  );
};

render(<RefExample />);

```

### API

#### API 文档

##### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| height | number \| string | 500 | 编辑器高度，支持 `'100%'` 等字符串 |
| formatActionOpen | boolean | true | 是否在左下角显示「格式化」浮层。格式化依赖 Monaco 内置格式化器（JSON、JavaScript、TypeScript、CSS、HTML 等），当前语言不支持格式化或 `options.readOnly` 为 true 时不展示 |
| defaultLanguage | string | - | 默认编程语言 |
| defaultValue | string | - | 默认代码内容 |
| value | string | - | 受控的代码内容 |
| onChange | function | - | 内容变化回调函数 |
| theme | string | - | 编辑器主题 |
| options | object | - | Monaco Editor 配置选项 |
| loading | ReactNode | - | 自定义加载组件 |
| path | string | - | 文件路径，用于语言检测 |

##### Ref 方法

通过 ref 可以访问编辑器的实例方法：

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| getValue | - | string | 获取编辑器内容 |
| setValue | value: string | - | 设置编辑器内容 |
| format | - | Promise\<boolean\> | 格式化当前内容，当前语言不支持格式化时返回 false |
| getEditor | - | Editor | 获取 Monaco Editor 实例 |
| getMonaco | - | Monaco | 获取 Monaco 命名空间 |

##### 全局配置

组件支持通过 `window.MONACO_EDITOR_DIR` 全局变量配置 Monaco Editor 的路径：

```javascript
window.MONACO_EDITOR_DIR = '/path/to/monaco-editor';
```

##### Monaco Editor 常用配置选项

```javascript
const options = {
  fontSize: 14,           // 字体大小
  wordWrap: 'on',         // 自动换行
  minimap: { enabled: false }, // 禁用小地图
  scrollBeyondLastLine: false, // 禁止滚动到最后一行之后
  automaticLayout: true   // 自动布局
};
```

# DiffEditor

### 概述

#### 组件概述

DiffEditor 是基于 Monaco Editor 差异编辑器的内容对比组件，用于并排或内联展示两份文本 / JSON 的修改内容，与 CodeEditor 使用同一套 Monaco 加载配置。

#### 主要特性

- 左右并排或内联（`renderSideBySide={false}`）两种对比视图
- 默认折叠未改动的区域，只展开修改附近的内容
- `original` / `modified` 传对象时自动按 JSON 格式化并以 json 语言高亮
- 默认只读，可通过 `readOnly={false}` 允许编辑修改后的一侧
- 支持 `window.MONACO_EDITOR_DIR` 配置 Monaco 资源路径

#### 使用场景

适用于查看版本差异、人工编辑前后对比、配置变更审核等场景。


### 示例

#### 示例代码

- 基础用法
- 对比两段代码，默认左右并排、只读，并折叠未改动的区域
- _DiffEditor(@components/DiffEditor)

```jsx
const { default: DiffEditor } = _DiffEditor;

const original = &#96;const calcOrderAmount = order => {
  const { items = [], coupon } = order;
  const total = items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
  if (coupon && total >= coupon.threshold) {
    return total - coupon.discount;
  }
  return total;
};

export default calcOrderAmount;
&#96;;

const modified = &#96;const calcOrderAmount = (order, { freeShipping = false } = {}) => {
  const { items = [], coupon, shippingFee = 0 } = order;
  const total = items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
  const shipping = freeShipping ? 0 : shippingFee;
  if (coupon && total >= coupon.threshold) {
    return total - coupon.discount + shipping;
  }
  return total + shipping;
};

export default calcOrderAmount;
&#96;;

const BaseExample = () => {
  return <DiffEditor height={320} language="javascript" original={original} modified={modified} />;
};

render(<BaseExample />);

```

- 对比 JSON 与切换视图
- original / modified 直接传对象，自动按 JSON 格式化并高亮；通过 renderSideBySide 在并排与内联视图之间切换
- _DiffEditor(@components/DiffEditor),antd(antd)

```jsx
const { default: DiffEditor } = _DiffEditor;
const { Flex, Segmented } = antd;
const { useState } = React;

const original = {
  role: '前端工程师',
  tasks: [
    { task_id: 't1', task: '开发业务页面', level: 3 },
    { task_id: 't2', task: '维护组件库', level: 2 },
    { task_id: 't3', task: '代码评审', level: 2 }
  ],
  language: 'zh-CN'
};

const modified = {
  role: '前端工程师',
  tasks: [
    { task_id: 't1', task: '开发业务页面', level: 4 },
    { task_id: 't2', task: '维护组件库', level: 2 },
    { task_id: 't4', task: '性能优化', level: 3 }
  ],
  language: 'zh-CN'
};

const JsonExample = () => {
  const [view, setView] = useState('side');
  return (
    <Flex vertical gap={12}>
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { label: '并排', value: 'side' },
          { label: '内联', value: 'inline' }
        ]}
      />
      <DiffEditor height={360} original={original} modified={modified} renderSideBySide={view === 'side'} />
    </Flex>
  );
};

render(<JsonExample />);

```

### API

#### API 文档

##### 组件属性

| 属性名 | 说明 | 类型 | 默认值 |
|--------|------|------|--------|
| original | 原始内容；传对象时按 `JSON.stringify(value, null, 2)` 格式化 | string \| object | - |
| modified | 修改后内容；传对象时按 JSON 格式化 | string \| object | - |
| language | 语言；未传且 `original` / `modified` 为对象时为 `json` | string | - |
| height | 编辑器高度，支持 `'100%'` 等字符串 | number \| string | 500 |
| renderSideBySide | 是否左右并排对比，false 为内联视图。为 true 时会把 Monaco 的 `renderSideBySideInlineBreakpoint` 设为 0，避免窄容器仍显示成内联 | boolean | true |
| hideUnchangedRegions | 是否折叠未改动的区域 | boolean | true |
| readOnly | 修改后一侧是否只读（原始一侧始终只读） | boolean | true |
| theme | 编辑器主题 | string | - |
| options | Monaco DiffEditor 配置，会覆盖上面几项生成的默认配置 | object | - |
| onMount | 挂载回调 | function({ editor, monaco }) | - |
| className | 外层容器类名 | string | - |

##### Ref 方法

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| getOriginalValue | - | string | 获取原始一侧内容 |
| getModifiedValue | - | string | 获取修改后一侧内容 |
| getEditor | - | IStandaloneDiffEditor | 获取 Monaco DiffEditor 实例 |
| getMonaco | - | Monaco | 获取 Monaco 命名空间 |

##### 全局配置

与 CodeEditor 相同，支持通过 `window.MONACO_EDITOR_DIR` 配置 Monaco Editor 的路径：

```javascript
window.MONACO_EDITOR_DIR = '/path/to/monaco-editor';
```

# Echart

### 概述

#### 组件概述

Echart 是基于 Apache ECharts 的图表组件，提供了丰富的数据可视化功能。该组件封装了 ECharts 的初始化、配置更新和响应式调整等核心功能，简化了图表的使用流程。

#### 主要特性

- 支持所有 ECharts 图表类型
- 自动响应式调整大小
- 动态加载 ECharts 核心库及词云扩展；词云请用 `Echart.WordCloud`
- 支持自定义加载和错误状态
- 高性能渲染
- 丰富的配置选项
- 支持图表事件交互

#### 使用场景

适用于需要数据可视化的各类应用，如数据报表、业务分析、监控面板、统计图表等场景。支持柱状图、折线图、饼图、散点图、词云、地图等多种图表类型。

### 示例

#### 示例代码

- 这里填写示例标题
- 这里填写示例说明
- _Echart(@components/Echart)

```jsx
const { default: Echart } = _Echart;
const BaseExample = () => {
  return (
    <>
      <Echart
        style={{ height: '400px' }}
        option={{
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
        }}
      />
      <Echart
        style={{ height: '400px' }}
        option={{
          xAxis: {
            type: 'category',
            data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          },
          yAxis: {
            type: 'value'
          },
          series: [
            {
              data: [120, 200, 150, 80, 70, 110, 130],
              type: 'bar'
            }
          ]
        }}
      />
    </>
  );
};

render(<BaseExample />);

```

- 动态数据
- 动态数据
- _Echart(@components/Echart)

```jsx
const { default: Echart } = _Echart;
const { useState, useEffect } = React;
const BaseExample = () => {
  const [option, setOption] = useState({
    series: [
      {
        type: 'gauge',
        min: 0,
        max: 100,
        splitNumber: 10,
        radius: '80%',
        axisLine: {
          lineStyle: {
            color: [[1, '#f00']],
            width: 3
          }
        },
        splitLine: {
          distance: -18,
          length: 18,
          lineStyle: {
            color: '#f00'
          }
        },
        axisTick: {
          distance: -12,
          length: 10,
          lineStyle: {
            color: '#f00'
          }
        },
        axisLabel: {
          distance: -50,
          color: '#f00',
          fontSize: 25
        },
        anchor: {
          show: true,
          size: 20,
          itemStyle: {
            borderColor: '#000',
            borderWidth: 2
          }
        },
        pointer: {
          offsetCenter: [0, '10%'],
          icon: 'path://M2090.36389,615.30999 L2090.36389,615.30999 C2091.48372,615.30999 2092.40383,616.194028 2092.44859,617.312956 L2096.90698,728.755929 C2097.05155,732.369577 2094.2393,735.416212 2090.62566,735.56078 C2090.53845,735.564269 2090.45117,735.566014 2090.36389,735.566014 L2090.36389,735.566014 C2086.74736,735.566014 2083.81557,732.63423 2083.81557,729.017692 C2083.81557,728.930412 2083.81732,728.84314 2083.82081,728.755929 L2088.2792,617.312956 C2088.32396,616.194028 2089.24407,615.30999 2090.36389,615.30999 Z',
          length: '115%',
          itemStyle: {
            color: '#000'
          }
        },
        detail: {
          valueAnimation: true,
          precision: 1
        },
        title: {
          offsetCenter: [0, '-50%']
        },
        data: [
          {
            value: 58.46,
            name: 'PLP'
          }
        ]
      },
      {
        type: 'gauge',
        min: 0,
        max: 60,
        splitNumber: 6,
        axisLine: {
          lineStyle: {
            color: [[1, '#000']],
            width: 3
          }
        },
        splitLine: {
          distance: -3,
          length: 18,
          lineStyle: {
            color: '#000'
          }
        },
        axisTick: {
          distance: 0,
          length: 10,
          lineStyle: {
            color: '#000'
          }
        },
        axisLabel: {
          distance: 10,
          fontSize: 25,
          color: '#000'
        },
        pointer: {
          show: false
        },
        title: {
          show: false
        },
        anchor: {
          show: true,
          size: 14,
          itemStyle: {
            color: '#000'
          }
        }
      }
    ]
  });
  useEffect(() => {
    const timer = setInterval(function () {
      setOption({
        series: [
          {
            type: 'gauge',
            data: [
              {
                value: +(Math.random() * 100).toFixed(2),
                name: 'PLP'
              }
            ]
          }
        ]
      });
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);
  return (
    <>
      <Echart style={{ height: '600px' }} option={option} />
    </>
  );
};

render(<BaseExample />);

```

- 词云
- 使用 Echart.WordCloud，传入 data（name/value/color）即可，无需手写 custom series
- _Echart(@components/Echart)

```jsx
const { default: Echart } = _Echart;

const SKILL_COLORS = {
  skill: '#10b981',
  completeness: '#9333ea',
  coherence: '#ef4444',
  bloom: '#fb923c',
  competency: '#10b981'
};

const WordCloudExample = () => {
  const data = [
    { name: 'Java', value: 300, color: SKILL_COLORS.skill, fontWeight: 600 },
    { name: 'Python', value: 220, color: SKILL_COLORS.skill, fontWeight: 600 },
    { name: 'React', value: 180, color: SKILL_COLORS.skill, fontWeight: 600 },
    { name: '算法', value: 160, color: SKILL_COLORS.skill, fontWeight: 600 },
    { name: 'Java·完整度', value: 42, color: SKILL_COLORS.completeness },
    { name: 'Java·连贯性', value: 38, color: SKILL_COLORS.coherence },
    { name: 'Java·深度', value: 55, color: SKILL_COLORS.bloom },
    { name: 'Java·胜任力', value: 72, color: SKILL_COLORS.competency },
    { name: 'Python·完整度', value: 36, color: SKILL_COLORS.completeness },
    { name: 'Python·深度', value: 48, color: SKILL_COLORS.bloom },
    { name: 'React·胜任力', value: 60, color: SKILL_COLORS.competency },
    { name: 'MySQL', value: 120, color: SKILL_COLORS.skill, fontWeight: 600 },
    { name: '沟通', value: 90, color: SKILL_COLORS.skill, fontWeight: 600 }
  ];

  return <Echart.WordCloud style={{ height: '320px' }} data={data} sizeRange={[14, 42]} />;
};

render(<WordCloudExample />);

```

### API

#### API 文档

##### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| option | object | - | ECharts 配置对象（必需） |
| loading | ReactNode | - | 自定义加载状态组件 |
| error | ReactNode | - | 自定义错误状态组件 |
| className | string | - | 自定义样式类名 |
| style | object | - | 自定义内联样式 |

##### 注意事项

- option 更新时会自动重新渲染图表
- 如果 ECharts 库未成功加载，会显示错误状态
- 组件会自动处理图表的初始化和销毁

##### option 配置

option 对象遵循 ECharts 官方配置规范，主要包含以下部分：

| 配置项 | 类型 | 说明 |
|--------|------|------|
| title | object | 图表标题配置 |
| tooltip | object | 提示框配置 |
| legend | object | 图例配置 |
| grid | object | 直角坐标系网格配置 |
| xAxis | array | X轴配置 |
| yAxis | array | Y轴配置 |
| series | array | 系列列表（核心数据配置） |

##### 常用图表类型示例

```javascript
// 柱状图
const barOption = {
  xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed'] },
  yAxis: { type: 'value' },
  series: [{ type: 'bar', data: [120, 200, 150] }]
};

// 折线图  
const lineOption = {
  xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed'] },
  yAxis: { type: 'value' },
  series: [{ type: 'line', data: [120, 200, 150] }]
};

// 饼图
const pieOption = {
  series: [{
    type: 'pie',
    data: [{ value: 1048, name: '搜索引擎' }, { value: 735, name: '直接访问' }]
  }]
};

#### Echart.WordCloud

简化词云调用。不必手写 `type: 'custom'` / `renderItem: 'wordCloud'` / `coordinateSystem: 'none'`。

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| data | array | [] | 词条。支持 `{ name, value, color, fontWeight }`、`[name, value, color]` |
| shape | string | 'circle' | 云形状：circle / cardioid / diamond / triangle / pentagon / star |
| sizeRange | [number, number] | [12, 36] | 字号范围 |
| rotationRange | [number, number] | [0, 0] | 旋转角度范围（度） |
| gridSize | number | 8 | 词间距网格 |
| tooltip | boolean \| object | true | `true` 显示默认 tooltip；也可传入 ECharts tooltip 配置 |
| option | object | - | 额外 ECharts option，会与生成配置合并 |
| style / className / loading / error | 同 Echart | - | 透传给 Echart |

```javascript
const { default: Echart } = _Echart;

<Echart.WordCloud
  style={{ height: 320 }}
  data={[
    { name: '标签A', value: 120, color: '#5470c6' },
    { name: '标签B', value: 80, color: '#91cc75' },
    ['标签C', 60]
  ]}
/>
```

#### 注意事项

- 组件会自动处理图表的大小调整
- ECharts 核心库通过远程动态加载
- option 更新时会自动重新渲染图表

# form-creator

### 描述

配置式表单搭建组件，产出 Schema 并用 @kne/form-info 渲染

### 安装

```shell
npm i --save @kne/form-creator
```

### 概述

配置式表单搭建组件：通过字段列表 UI 产出 Schema，并用 `@kne/form-info` 实时预览与运行时渲染；支持矩阵量表（MatrixScale）、带「其他」的单选/复选组（RadioGroupOther / CheckboxGroupOther）及 modern / block / indexType 选项样式。


### 示例

#### 示例样式

```scss
@use '~@kne/responsive-utils/scss' as resp;

@include resp.mobile-container {
  .example-driver-runner {
    padding: 12px 16px 24px;
    box-sizing: border-box;
  }
}
```

#### 示例代码

- 配置式表单搭建(全屏)
- 模块搭建与实时预览；工具栏可导入/导出 Schema JSON（弹窗内 JSONEditor）
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],antd(antd)[import antd from "antd"],remoteLoader(@kne/remote-loader)[import * as remoteLoader from "@kne/remote-loader"]

```jsx
const {
  default: FormCreator,
  defaultSchema,
  createBlock,
  createField,
  createStep,
  createChoiceOption,
  normalizeSchema
} = _FormCreator;
const {default: JsonView} = _JsonView;
const {createWithRemoteLoader, preset: remoteLoaderPreset} = remoteLoader;
const {useState, useRef} = React;
const {Typography, Button, Space, Alert, message, Modal} = antd;

const {Text} = Typography;

/** 仅在用到 JSONEditor 时声明 components-thirdparty（merge 进全局 remotes，不覆盖 core） */
remoteLoaderPreset({
  remotes: {
    'components-thirdparty': {
      url: 'https://uc.fatalent.cn',
      tpl: '{{url}}/packages/@kne-components/{{remote}}/{{version}}/build',
      remote: 'components-thirdparty',
      defaultVersion: '0.1.64'
    }
  }
});

const SchemaJsonEditor = ({JSONEditorField, initialText, textRef}) => {
  const [text, setText] = useState(initialText);
  return (
    <JSONEditorField
      height={420}
      value={text}
      onChange={next => {
        setText(next);
        textRef.current = next;
      }}
    />
  );
};

const BaseExample = createWithRemoteLoader({
  // JSONEditor.Field：纯 UI（value/onChange）；默认 JSONEditor 是 FormInfo 字段
  // Schema 弹窗用 antd Modal 受控打开（示例页未挂 ModalContextHolder，useModal 会静默无效果）
  modules: ['components-thirdparty:JSONEditor.Field']
})(({remoteModules}) => {
  const [JSONEditorField] = remoteModules;
  const [schemaJsonOpen, setSchemaJsonOpen] = useState(false);
  const schemaJsonTextRef = useRef('');
  const [schemaJsonInitial, setSchemaJsonInitial] = useState('');
  const [schema, setSchema] = useState(() => ({
        ...defaultSchema(),
        actions: {
            showSubmit: true,
            showReset: true,
            showCancel: false,
            submitText: '',
            resetText: '',
            cancelText: '',
            align: 'center',
            gap: 16
        },
        blocks: [
            createBlock('formInfo', {
                title: '基本信息',
                subtitle: '请先填写基础资料',
                column: 2,
                list: [
                    createField({
                        type: 'Input',
                        name: 'name',
                        label: '姓名',
                        rule: 'REQ',
                        tips: '与证件姓名一致',
                        props: {placeholder: '请输入姓名'}
                    }),
                    createField({
                        type: 'Input',
                        name: 'mobile',
                        label: '手机号',
                        rule: 'REQ TEL',
                        props: {placeholder: '请输入手机号'}
                    }),
                    createField({
                        type: 'Select',
                        name: 'gender',
                        label: '性别',
                        rule: 'REQ',
                        props: {
                            placeholder: '请选择',
                            options: [
                                {label: '男', value: 'male'},
                                {label: '女', value: 'female'}
                            ]
                        }
                    }),
                    createField({
                        type: 'DatePicker',
                        name: 'birthday',
                        label: '出生日期',
                        props: {placeholder: '请选择日期'}
                    }),
                    createField({
                        type: 'TextArea',
                        name: 'remark',
                        label: '备注',
                        block: true,
                        description: '选填',
                        props: {rows: 3, placeholder: '补充说明'}
                    }),
                    createField({
                        type: 'TagInput',
                        name: 'skills',
                        label: '技能标签',
                        block: true,
                        description: '回车或空格添加',
                        props: {placeholder: '输入后按回车或空格添加'}
                    }),
                    createField({
                        type: 'RadioGroupOther',
                        name: 'channel',
                        label: '了解渠道',
                        rule: 'REQ',
                        block: true,
                        props: {
                            modern: true,
                            block: true,
                            indexType: 'letter',
                            options: [
                                {label: '招聘网站', value: 'website'},
                                {label: '内部推荐', value: 'referral'},
                                {label: '校园宣讲', value: 'campus'}
                            ],
                            otherProps: {placeholder: '请说明其他渠道'}
                        }
                    }),
                    createField({
                        type: 'CheckboxGroupOther',
                        name: 'benefits',
                        label: '期望福利',
                        block: true,
                        props: {
                            modern: true,
                            block: true,
                            indexType: 'check',
                            options: [
                                {label: '五险一金', value: 'insurance'},
                                {label: '带薪年假', value: 'vacation'},
                                {label: '餐补', value: 'meal'}
                            ],
                            otherOption: {label: '其他福利', value: 'other'},
                            otherProps: {placeholder: '请描述其他福利'}
                        }
                    })
                ]
            }),
            createBlock('list', {
                title: '工作经历',
                name: 'workExperiences',
                addText: '添加工作经历',
                minLength: 1,
                list: [
                    createField({
                        type: 'Input',
                        name: 'company',
                        label: '公司',
                        rule: 'REQ',
                        props: {placeholder: '请输入公司名称'}
                    }),
                    createField({
                        type: 'Input',
                        name: 'title',
                        label: '职位',
                        rule: 'REQ',
                        props: {placeholder: '请输入职位'}
                    }),
                    createField({
                        type: 'DatePicker',
                        name: 'startDate',
                        label: '入职时间',
                        props: {placeholder: '请选择日期'}
                    })
                ]
            }),
            createBlock('tableList', {
                title: '教育经历',
                name: 'educations',
                addText: '添加教育经历',
                list: [
                    createField({
                        type: 'Input',
                        name: 'school',
                        label: '学校',
                        rule: 'REQ',
                        props: {placeholder: '请输入学校'}
                    }),
                    createField({
                        type: 'Input',
                        name: 'major',
                        label: '专业',
                        props: {placeholder: '请输入专业'}
                    }),
                    createField({
                        type: 'Select',
                        name: 'degree',
                        label: '学历',
                        props: {
                            placeholder: '请选择',
                            options: [
                                {label: '本科', value: 'bachelor'},
                                {label: '硕士', value: 'master'},
                                {label: '博士', value: 'doctor'}
                            ]
                        }
                    })
                ]
            }),
            createBlock('editableList', {
                title: '证书资质（行内编辑列表）',
                name: 'certificates',
                addText: '添加证书',
                list: [
                    createField({
                        type: 'Input',
                        name: 'certName',
                        label: '证书名称',
                        rule: 'REQ',
                        props: {placeholder: '请输入证书名称'}
                    }),
                    createField({
                        type: 'DatePicker',
                        name: 'issueDate',
                        label: '获得时间',
                        props: {placeholder: '请选择日期'}
                    })
                ]
            }),
            createBlock('editableList', {
                title: '岗位核心任务（行内编辑列表 + 嵌套）',
                name: 'tasks',
                addText: '添加任务',
                addPosition: 'top',
                minLength: 1,
                list: [
                    createField({
                        type: 'Input',
                        name: 'taskName',
                        label: '任务名称',
                        rule: 'REQ',
                        props: {placeholder: '请输入任务名称'}
                    }),
                    createField({
                        type: 'Select',
                        name: 'frequency',
                        label: '执行频率',
                        props: {
                            placeholder: '请选择',
                            options: [
                                {label: '每天', value: 'daily'},
                                {label: '每周', value: 'weekly'},
                                {label: '每月', value: 'monthly'}
                            ]
                        }
                    })
                ],
                itemBlocks: [
                    createBlock('list', {
                        title: '分析依据',
                        name: 'evidence',
                        addText: '添加依据',
                        list: [
                            createField({
                                type: 'Input',
                                name: 'source',
                                label: '来源',
                                props: {placeholder: '如：JD 原文'}
                            })
                        ]
                    })
                ]
            }),
            createBlock('list', {
                title: '项目经历（含嵌套）',
                name: 'projects',
                addText: '添加项目',
                minLength: 0,
                list: [
                    createField({
                        type: 'Input',
                        name: 'projectName',
                        label: '项目名称',
                        rule: 'REQ',
                        props: {placeholder: '请输入项目名称'}
                    }),
                    createField({
                        type: 'Input',
                        name: 'role',
                        label: '担任角色',
                        props: {placeholder: '如：前端开发'}
                    })
                ],
                itemBlocks: [
                    createBlock('object', {
                        name: 'period',
                        title: '项目周期',
                        column: 2,
                        list: [
                            createField({
                                type: 'DatePicker',
                                name: 'start',
                                label: '开始时间',
                                props: {placeholder: '请选择'}
                            }),
                            createField({
                                type: 'DatePicker',
                                name: 'end',
                                label: '结束时间',
                                props: {placeholder: '请选择'}
                            })
                        ]
                    }),
                    createBlock('list', {
                        title: '项目成果',
                        name: 'achievements',
                        addText: '添加成果',
                        list: [
                            createField({
                                type: 'Input',
                                name: 'content',
                                label: '成果说明',
                                props: {placeholder: '请输入成果'}
                            })
                        ]
                    })
                ]
            }),
            createBlock('choice', {
                title: '客户类型',
                mode: 'single',
                selectorName: 'customerType',
                selectorInData: true,
                options: [
                    createChoiceOption({
                        id: 'enterprise',
                        title: '企业',
                        list: [
                            createField({
                                type: 'Input',
                                name: 'companyName',
                                label: '公司名',
                                rule: 'REQ',
                                props: {placeholder: '公司名称'}
                            }),
                            createField({
                                type: 'Input',
                                name: 'creditCode',
                                label: '信用代码',
                                props: {placeholder: '统一社会信用代码'}
                            })
                        ]
                    }),
                    createChoiceOption({
                        id: 'person',
                        title: '个人',
                        list: [
                            createField({
                                type: 'Input',
                                name: 'idName',
                                label: '姓名',
                                rule: 'REQ',
                                props: {placeholder: '姓名'}
                            }),
                            createField({
                                type: 'Input',
                                name: 'idNo',
                                label: '证件号',
                                props: {placeholder: '证件号码'}
                            })
                        ]
                    }),
                    createChoiceOption({
                        id: 'other',
                        title: '其他',
                        list: [
                            createField({
                                type: 'TextArea',
                                name: 'otherNote',
                                label: '说明',
                                block: true,
                                props: {rows: 3, placeholder: '补充说明'}
                            })
                        ]
                    })
                ]
            }),
            createBlock('choice', {
                title: '兴趣标签',
                mode: 'multiple',
                minLength: 1,
                maxLength: 2,
                selectorName: 'interests',
                selectorInData: true,
                options: [
                    createChoiceOption({
                        id: 'sports',
                        title: '运动',
                        list: [
                            createField({
                                type: 'Input',
                                name: 'sportsNote',
                                label: '擅长项目',
                                props: {placeholder: '如：篮球'}
                            })
                        ]
                    }),
                    createChoiceOption({
                        id: 'music',
                        title: '音乐',
                        list: [
                            createField({
                                type: 'Input',
                                name: 'musicNote',
                                label: '偏好风格',
                                props: {placeholder: '如：古典'}
                            })
                        ]
                    }),
                    createChoiceOption({
                        id: 'reading',
                        title: '阅读',
                        list: [
                            createField({
                                type: 'TextArea',
                                name: 'readingNote',
                                label: '近期书单',
                                block: true,
                                props: {rows: 2, placeholder: '选填'}
                            })
                        ]
                    })
                ]
            }),
            createBlock('multiField', {
                title: '备用联系方式',
                name: 'backupContacts',
                label: '联系方式',
                fieldType: 'Input',
                maxLength: 3,
                minLength: 1
            }),
            createBlock('matrixScale', {
                title: '一天中各项活动的时间占比',
                name: 'timeShare',
                rowTitle: '活动',
                layout: 'options',
                fieldType: 'RadioGroup',
                rule: 'REQ',
                rows: [
                    { label: '工作/学习', name: 'work' },
                    { label: '通勤', name: 'commute' },
                    { label: '休闲娱乐', name: 'leisure' }
                ],
                options: [
                    { label: '几乎没有（0%）', value: 'none' },
                    { label: '少量（1%-20%）', value: 'little' },
                    { label: '约一半（41%-60%）', value: 'half' },
                    { label: '大部分（81%-100%）', value: 'most' }
                ]
            }),
            createBlock('matrixScale', {
                title: '近一周每天的时长（小时）',
                name: 'weekHours',
                rowTitle: '项目',
                layout: 'columns',
                fieldType: 'InputNumber',
                rule: 'REQ',
                rows: [
                    { label: '工作', name: 'work' },
                    { label: '运动', name: 'exercise' }
                ],
                columns: [
                    { label: '周一', name: 'mon' },
                    { label: '周二', name: 'tue' },
                    { label: '周三', name: 'wed' }
                ]
            }),
            createBlock('steps', {
                title: '入职补充信息',
                showLastSubmit: true,
                items: [
                    createStep({
                        title: '账号信息',
                        column: 2,
                        list: [
                            createField({
                                type: 'Input',
                                name: 'email',
                                label: '邮箱',
                                rule: 'REQ EMAIL',
                                props: {placeholder: '请输入邮箱'}
                            }),
                            createField({
                                type: 'Input',
                                name: 'employeeNo',
                                label: '工号',
                                props: {placeholder: '选填'}
                            })
                        ]
                    }),
                    createStep({
                        title: '紧急联系人',
                        column: 2,
                        list: [
                            createField({
                                type: 'Input',
                                name: 'emergencyName',
                                label: '联系人',
                                rule: 'REQ',
                                props: {placeholder: '请输入姓名'}
                            }),
                            createField({
                                type: 'Input',
                                name: 'emergencyMobile',
                                label: '联系电话',
                                rule: 'REQ TEL',
                                props: {placeholder: '请输入手机号'}
                            }),
                            createField({
                                type: 'Select',
                                name: 'emergencyRelation',
                                label: '关系',
                                props: {
                                    placeholder: '请选择',
                                    options: [
                                        {label: '父母', value: 'parent'},
                                        {label: '配偶', value: 'spouse'},
                                        {label: '子女', value: 'child'},
                                        {label: '其他', value: 'other'}
                                    ]
                                }
                            })
                        ]
                    }),
                    createStep({
                        title: '其他说明',
                        column: 1,
                        list: [
                            createField({
                                type: 'TextArea',
                                name: 'onboardNote',
                                label: '补充说明',
                                props: {rows: 3, placeholder: '如有特殊需求请填写'}
                            })
                        ]
                    })
                ]
            })
        ]
    }));

  const handleSchemaJson = () => {
    const initialText = JSON.stringify(schema, null, 2);
    schemaJsonTextRef.current = initialText;
    setSchemaJsonInitial(initialText);
    setSchemaJsonOpen(true);
  };

  const handleCopySchemaJson = () => {
    const text = schemaJsonTextRef.current;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => message.success('已复制 Schema JSON'),
        () => message.error('复制失败')
      );
    } else {
      message.info(text);
    }
  };

  const handleApplySchemaJson = () => {
    const text = schemaJsonTextRef.current;
    if (!String(text || '').trim()) {
      message.warning('请先编辑 Schema JSON');
      return;
    }
    try {
      setSchema(normalizeSchema(JSON.parse(text)));
      message.success('已应用 Schema');
      setSchemaJsonOpen(false);
    } catch (e) {
      message.error('JSON 无效，请检查后再试');
    }
  };

  return (
    <Space direction="vertical" size={16} style={{width: '100%'}}>
      <Alert
        type="info"
        showIcon
        message="Schema JSON"
        description={
          <span>
            工具栏「Schema JSON」打开弹窗（远程 <Text code>components-thirdparty:JSONEditor.Field</Text>
            ）：「复制」导出当前内容，「应用」把修改写回编辑器（经 <Text code>normalizeSchema</Text>）。
          </span>
        }
      />
      <FormCreator
        value={schema}
        onChange={setSchema}
        extraToolbar={
          <Button size="small" onClick={handleSchemaJson}>
            Schema JSON
          </Button>
        }
      />
      <Modal
        title="Schema JSON"
        open={schemaJsonOpen}
        onCancel={() => setSchemaJsonOpen(false)}
        width={860}
        destroyOnHidden
        footer={
          <Space>
            <Button onClick={() => setSchemaJsonOpen(false)}>取消</Button>
            <Button onClick={handleCopySchemaJson}>复制</Button>
            <Button type="primary" onClick={handleApplySchemaJson}>
              应用
            </Button>
          </Space>
        }
      >
        {schemaJsonOpen ? (
          <SchemaJsonEditor key={schemaJsonInitial} JSONEditorField={JSONEditorField} initialText={schemaJsonInitial} textRef={schemaJsonTextRef} />
        ) : null}
      </Modal>
      <div>
        <JsonView data={schema} theme="light" collapsedFrom={2} searchable={false} />
        <Text type="secondary">
          初始示例已包含表单分组、列表、表格列表、行内编辑列表、列表嵌套、选项切换、多字段、分步、矩阵量表等模块。
        </Text>
      </div>
    </Space>
  );
});

render(<BaseExample />);


```

- Schema 直接渲染表单
- 传入已有 Schema，用 SchemaRenderer 直接展示可提交表单（运行时，不经过编辑器）
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { SchemaRenderer, createBlock, createField } = _FormCreator;
const { default: JsonView } = _JsonView;
const { useState } = React;
const { Alert, Space, Typography } = antd;
const { Text } = Typography;

const demoSchema = {
  actions: {
    showSubmit: true,
    showReset: true,
    submitText: '提交报名',
    resetText: '清空'
  },
  blocks: [
    createBlock('formInfo', {
      title: '员工信息',
      subtitle: '传入 Schema，用 SchemaRenderer 直接渲染表单',
      column: 2,
      list: [
        createField({
          type: 'Input',
          name: 'name',
          label: '姓名',
          rule: 'REQ',
          props: { placeholder: '请输入姓名' }
        }),
        createField({
          type: 'Input',
          name: 'mobile',
          label: '手机号',
          rule: 'REQ TEL',
          props: { placeholder: '请输入手机号' }
        }),
        createField({
          type: 'Select',
          name: 'gender',
          label: '性别',
          rule: 'REQ',
          props: {
            placeholder: '请选择',
            options: [
              { label: '男', value: 'male' },
              { label: '女', value: 'female' }
            ]
          }
        }),
        createField({
          type: 'DatePicker',
          name: 'joinDate',
          label: '入职日期',
          props: { placeholder: '请选择日期' }
        }),
        createField({
          type: 'TextArea',
          name: 'remark',
          label: '备注',
          block: true,
          description: '选填',
          props: { rows: 3, placeholder: '补充说明' }
        })
      ]
    })
  ]
};

const SchemaRenderExample = () => {
  const [result, setResult] = useState(null);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="运行时渲染"
        description={
          <span>
            业务侧 Schema 可带 <Text code>actions</Text>（FormCreator 左侧可配）。SchemaRenderer 会识别并居中渲染提交
            / 重置；也可用组件 props 覆盖。
          </span>
        }
      />
      <JsonView data={demoSchema} theme="light" collapsedFrom={2} searchable={false} />
      <SchemaRenderer
        schema={demoSchema}
        formProps={{
          onSubmit: data => setResult(data)
        }}
      />
      {result ? <JsonView data={result} theme="light" collapsedFrom={2} searchable={false} /> : null}
    </Space>
  );
};

render(<SchemaRenderExample />);


```

- 步骤展示样式
- steps 模块的 stepsStyle：default 完整步骤条（默认），focus 突出当前步骤标题与分段进度
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { SchemaRenderer, createBlock, createField, createStep } = _FormCreator;
const { useMemo, useState } = React;
const { Alert, Flex, Segmented, Typography } = antd;
const { Text } = Typography;

const createOnboardingSteps = stepsStyle =>
  createBlock('steps', {
    title: '入职信息登记',
    subtitle: '按步骤完成，每步校验通过后进入下一步',
    stepsStyle,
    items: [
      createStep({
        title: '个人信息',
        column: 2,
        list: [
          createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
          createField({ type: 'Input', name: 'mobile', label: '手机号', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } }),
          createField({ type: 'Input', name: 'email', label: '邮箱', rule: 'REQ EMAIL', props: { placeholder: 'name@company.com' } }),
          createField({ type: 'DatePicker', name: 'birthday', label: '出生日期', props: { placeholder: '请选择日期' } })
        ]
      }),
      createStep({
        title: '岗位与入职安排（含所属部门、岗位名称与入职日期确认，请与 HR 沟通后填写）',
        column: 2,
        list: [
          createField({
            type: 'Select',
            name: 'department',
            label: '所属部门',
            rule: 'REQ',
            props: {
              placeholder: '请选择部门',
              options: [
                { label: '产品研发中心', value: 'rd' },
                { label: '市场营销部', value: 'marketing' },
                { label: '人力资源部', value: 'hr' }
              ]
            }
          }),
          createField({ type: 'Input', name: 'position', label: '岗位名称', rule: 'REQ', props: { placeholder: '例如：高级前端工程师' } }),
          createField({ type: 'DatePicker', name: 'joinDate', label: '入职日期', rule: 'REQ', props: { placeholder: '请选择日期' } })
        ]
      }),
      createStep({
        title: '紧急联系人',
        column: 2,
        list: [
          createField({ type: 'Input', name: 'contactName', label: '联系人姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
          createField({ type: 'Input', name: 'contactMobile', label: '联系人电话', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } })
        ]
      }),
      createStep({
        title: '银行卡与薪资账户',
        column: 2,
        list: [
          createField({ type: 'Input', name: 'bankName', label: '开户银行', rule: 'REQ', props: { placeholder: '例如：招商银行上海分行' } }),
          createField({ type: 'Input', name: 'bankAccount', label: '银行卡号', rule: 'REQ', props: { placeholder: '请输入银行卡号' } })
        ]
      }),
      createStep({
        title: '其他说明',
        column: 1,
        list: [createField({ type: 'TextArea', name: 'remark', label: '备注', block: true, props: { rows: 3, placeholder: '如有特殊情况请说明' } })]
      })
    ]
  });

const StepsStyleExample = () => {
  const [stepsStyle, setStepsStyle] = useState('focus');
  const schema = useMemo(
    () => ({
      actions: { showSubmit: true, showReset: true, submitText: '提交登记' },
      blocks: [createOnboardingSteps(stepsStyle)]
    }),
    [stepsStyle]
  );

  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        message="步骤展示样式"
        description={
          <span>
            steps 模块通过 <Text code>stepsStyle</Text> 切换导航样式：<Text code>default</Text>（默认）为完整步骤条；
            <Text code>focus</Text> 突出当前步骤标题（长标题自动换行）与分段进度，已完成的进度段可点击回退，适合步骤多、标题长或窄屏场景。编辑器中可在「编辑模块」里配置。
          </span>
        }
      />
      <Segmented
        value={stepsStyle}
        onChange={setStepsStyle}
        options={[
          { label: '聚焦当前步骤（focus）', value: 'focus' },
          { label: '完整步骤条（default）', value: 'default' }
        ]}
      />
      <SchemaRenderer key={stepsStyle} schema={schema} />
    </Flex>
  );
};

render(<StepsStyleExample />);


```

- 列表嵌套与选项切换
- 列表每一条里可再放分组或子列表；选项切换支持单选/多选，每个选项可添加填写项
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { SchemaRenderer, createBlock, createField, createChoiceOption } = _FormCreator;
const { default: JsonView } = _JsonView;
const { useState } = React;
const { Alert, Space, Switch } = antd;

const NestedChoiceExample = () => {
  const [multiple, setMultiple] = useState(false);
  const [result, setResult] = useState(null);

  const schema = {
    actions: {
      showSubmit: true,
      showReset: true,
      submitText: '提交',
      resetText: '重置'
    },
    blocks: [
      createBlock('list', {
        title: '教育经历',
        name: 'education',
        addText: '添加教育经历',
        minLength: 1,
        list: [
          createField({ type: 'Input', name: 'schoolName', label: '学校', rule: 'REQ', props: { placeholder: '学校名称' } }),
          createField({ type: 'Input', name: 'major', label: '专业', props: { placeholder: '专业' } })
        ],
        itemBlocks: [
          createBlock('object', {
            name: 'time',
            title: '在校时间',
            column: 2,
            list: [
              createField({ type: 'Input', name: 'startTime', label: '开始', props: { placeholder: '开始时间' } }),
              createField({ type: 'Input', name: 'endTime', label: '结束', props: { placeholder: '结束时间' } })
            ]
          }),
          createBlock('list', {
            title: '课程',
            name: 'courses',
            addText: '添加课程',
            list: [createField({ type: 'Input', name: 'courseName', label: '课程名', props: { placeholder: '课程名' } })]
          })
        ]
      }),
      createBlock('choice', {
        title: '客户类型',
        mode: multiple ? 'multiple' : 'single',
        minLength: multiple ? 1 : undefined,
        maxLength: multiple ? 2 : undefined,
        selectorName: 'customerType',
        selectorInData: true,
        options: [
          createChoiceOption({
            id: 'enterprise',
            title: '企业',
            blocks: [
              createBlock('formInfo', {
                title: '企业信息',
                column: 2,
                list: [
                  createField({ type: 'Input', name: 'companyName', label: '公司名', rule: 'REQ', props: { placeholder: '公司名称' } }),
                  createField({ type: 'Input', name: 'creditCode', label: '信用代码', props: { placeholder: '统一社会信用代码' } })
                ]
              })
            ]
          }),
          createChoiceOption({
            id: 'person',
            title: '个人',
            blocks: [
              createBlock('formInfo', {
                title: '个人信息',
                column: 2,
                list: [
                  createField({ type: 'Input', name: 'idName', label: '姓名', rule: 'REQ', props: { placeholder: '姓名' } }),
                  createField({ type: 'Input', name: 'idNo', label: '证件号', props: { placeholder: '证件号码' } })
                ]
              })
            ]
          }),
          createChoiceOption({
            id: 'other',
            title: '其他',
            blocks: [
              createBlock('formInfo', {
                column: 1,
                list: [createField({ type: 'TextArea', name: 'otherNote', label: '说明', block: true, props: { rows: 3, placeholder: '补充说明' } })]
              })
            ]
          })
        ]
      })
    ]
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="列表嵌套与选项切换"
        description={<span>列表每一条里可以再放分组信息或子列表；选项切换可设为「只能选一个」或「可以选多个」（多选可限制最少/最多几项），下方会显示对应填写内容。</span>}
      />
      <Space>
        <span>允许多选</span>
        <Switch checked={multiple} onChange={setMultiple} />
      </Space>
      <SchemaRenderer
        key={multiple ? 'multiple' : 'single'}
        schema={schema}
        formProps={{
          onSubmit: data => setResult(data)
        }}
      />
      {result ? <JsonView data={result} theme="light" collapsedFrom={2} searchable={false} /> : null}
    </Space>
  );
};

render(<NestedChoiceExample />);


```

- 扩展组件与校验规则
- 通过 preset({ rules, fields }) 一次扩展运行时校验、规则勾选面板与自定义填写项
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],_ReactFormAntd(@kne/react-form-antd)[import * as _ReactFormAntd from "@kne/react-form-antd"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: FormCreator, preset, defaultSchema, createBlock, createField } = _FormCreator;
const { Rate, Slider } = _ReactFormAntd;
const { default: JsonView } = _JsonView;
const { useRef, useState } = React;
const { Alert, Typography, Space } = antd;
const { Text, Paragraph } = Typography;

const applyPresetOnce = () => {
  // 勿放在模块顶层：modules-dev 会加载全部示例，顶层 preset 会污染其它示例的 Field Type 下拉
  preset({
    rules: {
      ID_CARD: {
        label: '身份证格式',
        reg: /^\d{17}[\dXx]$/,
        message: '%s格式不正确'
      },
      RATE_MIN: {
        label: '评分至少3星',
        validator: value => {
          const score = Number(value) || 0;
          return {
            result: score >= 3,
            errMsg: score >= 3 ? '' : '评分至少 3 星'
          };
        }
      }
    },
    fields: {
      Rate: {
        label: '评分',
        groupName: '评价组件',
        component: Rate,
        defaultProps: { count: 5, allowHalf: false, allowClear: true },
        valueSchema: { type: 'number' },
        propsSchema: [
          {
            name: 'count',
            label: '星星总数',
            type: 'number',
            min: 1,
            max: 10,
            defaultValue: 5
          },
          {
            name: 'allowHalf',
            label: '允许半星',
            type: 'boolean',
            defaultValue: false
          },
          {
            name: 'allowClear',
            label: '允许清除',
            type: 'boolean',
            defaultValue: true
          }
        ]
      },
      Slider: {
        label: '滑块',
        component: Slider,
        defaultProps: { min: 0, max: 100, step: 1 },
        valueSchema: { type: 'number' },
        propsSchema: [
          { name: 'min', label: '最小值', type: 'number', defaultValue: 0 },
          { name: 'max', label: '最大值', type: 'number', defaultValue: 100 },
          { name: 'step', label: '步长', type: 'number', min: 0, defaultValue: 1 },
          {
            name: 'tooltipPlacement',
            label: '提示位置',
            type: 'select',
            defaultValue: 'top',
            options: [
              { label: '上', value: 'top' },
              { label: '下', value: 'bottom' },
              { label: '左', value: 'left' },
              { label: '右', value: 'right' }
            ]
          },
          { name: 'dots', label: '显示刻度点', type: 'boolean', defaultValue: false }
        ]
      }
    }
  });
};

const PresetExtendExample = () => {
  const presetReady = useRef(false);
  if (!presetReady.current) {
    applyPresetOnce();
    presetReady.current = true;
  }

  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '扩展字段与校验',
        subtitle: '演示 preset({ rules, fields }) 一次注册',
        column: 2,
        list: [
          createField({
            type: 'Input',
            name: 'idCard',
            label: '身份证号',
            rule: 'REQ ID_CARD',
            tips: '已通过 preset 注册 ID_CARD 规则',
            props: { placeholder: '请输入18位身份证号' }
          }),
          createField({
            type: 'Rate',
            name: 'score',
            label: '满意度',
            rule: 'REQ RATE_MIN',
            description: '自定义 Rate 字段，规则要求至少 3 星',
            props: { count: 5, allowHalf: false, allowClear: true }
          }),
          createField({
            type: 'Slider',
            name: 'progress',
            label: '完成度',
            block: true,
            props: { min: 0, max: 100, step: 5, dots: true }
          })
        ]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="扩展方式"
        description={
          <div>
            <Paragraph style={{ marginBottom: 4 }}>
              调用 <Text code>{'preset({ rules, fields })'}</Text> 即可同时注册：运行时校验（@kne/react-form-antd）、编辑器「填写规则」勾选面板、扩展填写项类型。
            </Paragraph>
            <Paragraph style={{ marginBottom: 0 }}>
              规则项在 <Text code>rules</Text> 中写 <Text code>label</Text> + 校验定义（<Text code>reg/message</Text> 或 <Text code>validator</Text>）；字段在 <Text code>fields</Text> 中按 type 配置，支持 <Text code>groupName</Text> 与 <Text code>propsSchema</Text>。
            </Paragraph>
          </div>
        }
      />
      <FormCreator value={schema} onChange={setSchema} />
      <JsonView data={schema} theme="light" collapsedFrom={2} searchable={false} />
    </Space>
  );
};

render(<PresetExtendExample />);


```

- 生成提交数据 JSON Schema
- schemaToDataSchema：对照表单提交结果与生成的 data schema（含 hidden、object/list、choice oneOf/anyOf）
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const {
  SchemaRenderer,
  schemaToDataSchema,
  createBlock,
  createField,
  createChoiceOption,
  createStep,
  defaultSchema
} = _FormCreator;
const { default: JsonView } = _JsonView;
const { useMemo, useState } = React;
const { Alert, Card, Col, Row, Space, Switch, Typography } = antd;
const { Text, Title } = Typography;

const buildDemoSchema = multipleChoice => ({
  ...defaultSchema(),
  title: '提交数据 Schema 演示',
  actions: {
    showSubmit: true,
    showReset: true,
    submitText: '提交并对照',
    resetText: '重置'
  },
  blocks: [
    createBlock('formInfo', {
      title: '基本信息',
      subtitle: '含 hidden 字段（界面不展示，但应出现在 data schema）',
      column: 2,
      list: [
        createField({
          type: 'Input',
          name: 'name',
          label: '姓名',
          rule: 'REQ',
          props: { placeholder: '请输入姓名' }
        }),
        createField({
          type: 'Input',
          name: 'mobile',
          label: '手机号',
          rule: 'REQ TEL',
          props: { placeholder: '请输入手机号' }
        }),
        createField({
          type: 'Select',
          name: 'city',
          label: '城市',
          props: {
            allowClear: true,
            options: [
              { label: '上海', value: 'sh' },
              { label: '北京', value: 'bj' }
            ]
          }
        }),
        createField({
          type: 'Input',
          name: 'internalCode',
          label: '内部编码',
          hidden: true,
          rule: 'REQ',
          tips: 'hidden: true，预览不可见，data schema 应包含'
        }),
        createField({
          type: 'Switch',
          name: 'agree',
          label: '同意协议'
        })
      ]
    }),
    createBlock('object', {
      name: 'profile',
      title: '档案对象',
      column: 2,
      list: [
        createField({ type: 'InputNumber', name: 'age', label: '年龄' }),
        createField({
          type: 'DatePicker',
          name: 'birthday',
          label: '生日',
          props: { format: 'YYYY-MM-DD' }
        })
      ]
    }),
    createBlock('list', {
      name: 'projects',
      title: '项目经历',
      addText: '添加项目',
      minLength: 0,
      maxLength: 5,
      list: [
        createField({ type: 'Input', name: 'projectName', label: '项目名', rule: 'REQ' }),
        createField({ type: 'TextArea', name: 'desc', label: '描述', props: { rows: 2 } })
      ],
      itemBlocks: [
        createBlock('object', {
          name: 'period',
          title: '周期',
          column: 2,
          list: [
            createField({ type: 'Input', name: 'start', label: '开始' }),
            createField({ type: 'Input', name: 'end', label: '结束' })
          ]
        })
      ]
    }),
    createBlock('multiField', {
      name: 'tags',
      label: '标签',
      fieldType: 'Input',
      addText: '添加标签'
    }),
    createBlock('choice', {
      title: '客户类型',
      mode: multipleChoice ? 'multiple' : 'single',
      minLength: multipleChoice ? 1 : undefined,
      maxLength: multipleChoice ? 2 : undefined,
      selectorName: 'customerType',
      selectorInData: true,
      options: [
        createChoiceOption({
          id: 'personal',
          title: '个人',
          list: [
            createField({ type: 'Input', name: 'idCard', label: '身份证号', rule: 'REQ' }),
            createField({ type: 'Input', name: 'personalRemark', label: '备注' })
          ]
        }),
        createChoiceOption({
          id: 'company',
          title: '企业',
          list: [
            createField({ type: 'Input', name: 'companyName', label: '公司名', rule: 'REQ' }),
            createField({ type: 'Input', name: 'creditCode', label: '统一社会信用代码' })
          ],
          blocks: [
            createBlock('object', {
              name: 'billing',
              title: '开票信息',
              list: [createField({ type: 'Input', name: 'taxTitle', label: '抬头' })]
            })
          ]
        })
      ]
    }),
    createBlock('steps', {
      title: '补充步骤',
      items: [
        createStep({
          title: '确认',
          list: [createField({ type: 'Checkbox', name: 'confirmed', label: '已核对信息' })]
        })
      ]
    })
  ]
});

const SchemaToDataSchemaExample = () => {
  const [multipleChoice, setMultipleChoice] = useState(false);
  const [submitData, setSubmitData] = useState(null);

  const schema = useMemo(() => buildDemoSchema(multipleChoice), [multipleChoice]);
  const dataSchema = useMemo(() => schemaToDataSchema(schema), [schema]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="schemaToDataSchema"
        description={
          <span>
            左侧可填写并提交，右侧为根据搭建 Schema 生成的<strong>提交数据 JSON Schema</strong>。请对照：hidden 字段
            <Text code>internalCode</Text>、object / list / multiField、choice 的 <Text code>oneOf</Text>/
            <Text code>anyOf</Text> 是否符合预期。
          </span>
        }
      />

      <Space align="center">
        <Text>客户类型多选</Text>
        <Switch checked={multipleChoice} onChange={setMultipleChoice} checkedChildren="anyOf" unCheckedChildren="oneOf" />
        <Text type="secondary">{multipleChoice ? 'choice → anyOf + selector 数组' : 'choice → oneOf + selector const'}</Text>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card size="small" title="表单预览（提交数据）" bordered>
            <SchemaRenderer
              key={multipleChoice ? 'multi' : 'single'}
              schema={schema}
              formProps={{
                onSubmit: data => setSubmitData(data)
              }}
            />
            {submitData ? (
              <div style={{ marginTop: 12 }}>
                <Title level={5}>最近一次提交</Title>
                <JsonView data={submitData} theme="light" collapsedFrom={2} searchable={false} />
              </div>
            ) : null}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="生成的 data schema" bordered>
            <JsonView data={dataSchema} theme="light" collapsedFrom={3} searchable={false} />
          </Card>
        </Col>
      </Row>

      <Card size="small" title="搭建 Schema（源）" bordered>
        <JsonView data={schema} theme="light" collapsedFrom={2} searchable={false} />
      </Card>
    </Space>
  );
};

render(<SchemaToDataSchemaExample />);


```

- 扩展添加模块旁的按钮
- extraToolbar：在「添加模块」和设置按钮后面追加自定义操作
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { useState } = React;
const { Alert, Button, Space, Typography, message } = antd;
const { Text } = Typography;

const ExtraToolbarExample = () => {
  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '基本信息',
        column: 2,
        list: [
          createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
          createField({ type: 'Input', name: 'mobile', label: '手机号', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } })
        ]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="扩展工具栏按钮"
        description={
          <span>
            「添加模块」旁的设置按钮后面可通过 <Text code>extraToolbar</Text> 追加自定义按钮（ReactNode，或
            <Text code>{'({ schema }) => ReactNode'}</Text>）。
          </span>
        }
      />
      <FormCreator
        value={schema}
        onChange={setSchema}
        extraToolbar={
          <Space size={8}>
            <Button
              size="small"
              onClick={() => {
                const text = JSON.stringify(schema, null, 2);
                if (navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(text).then(() => message.success('已复制 Schema JSON'));
                } else {
                  message.info(text);
                }
              }}
            >
              复制 Schema
            </Button>
            <Button size="small" onClick={() => message.info('这里可以接导入 / 预览等业务逻辑')}>
              导入
            </Button>
          </Space>
        }
      />
    </Space>
  );
};

render(<ExtraToolbarExample />);


```

- 按 Schema 展示提交数据
- SchemaContent：按 Schema + valueSchema 展示提交结果；含长题干问卷与约 480px 窄栏预览，核对上下排布不被 minWidth 撑乱
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { SchemaRenderer, SchemaContent, createBlock, createField, createChoiceOption } = _FormCreator;
const { useState } = React;
const { Alert, Card, Col, Row, Space, Typography } = antd;
const { Text } = Typography;

const demoSchema = {
  actions: {
    showSubmit: true,
    showReset: true,
    submitText: '提交并展示',
    resetText: '重置'
  },
  blocks: [
    createBlock('formInfo', {
      title: '员工信息',
      subtitle: '提交后按各字段 valueSchema 展示',
      column: 2,
      list: [
        createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
        createField({ type: 'Input', name: 'mobile', label: '手机号', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } }),
        createField({
          type: 'Select',
          name: 'gender',
          label: '性别',
          rule: 'REQ',
          props: {
            placeholder: '请选择',
            options: [
              { label: '男', value: 'male' },
              { label: '女', value: 'female' }
            ]
          }
        }),
        createField({ type: 'Switch', name: 'agree', label: '同意协议' }),
        createField({ type: 'DatePicker', name: 'joinDate', label: '入职日期', props: { placeholder: '请选择日期' } }),
        createField({ type: 'TextArea', name: 'remark', label: '备注', block: true, props: { rows: 2, placeholder: '选填' } })
      ]
    }),
    createBlock('formInfo', {
      title: '111',
      subtitle: '长题干问卷（用于核对窄栏上下排布）',
      column: 1,
      list: [
        createField({
          type: 'RadioGroup',
          name: 'yearsInRole',
          label: '您在本岗位（人才招聘方向）的工作年限是？（单选题）',
          rule: 'REQ',
          props: {
            inline: true,
            options: [
              { label: 'A. 不到6个月', value: 'lt6m' },
              { label: 'B. 6个月-1年', value: '6m1y' },
              { label: 'C. 1-3年', value: '1to3y' },
              { label: 'D. 3年以上', value: 'gt3y' }
            ]
          }
        }),
        createField({
          type: 'RadioGroup',
          name: 'aiFrequency',
          label: '过去一个月，您使用AI工具（如ChatGPT、Kimi、Copilot、文心一言等）辅助工作的频率是？（单选题）',
          rule: 'REQ',
          props: {
            inline: false,
            options: [
              { label: 'A. 每天都在用', value: 'daily' },
              { label: 'B. 每周几次', value: 'weekly' },
              { label: 'C. 偶尔使用', value: 'rarely' },
              { label: 'D. 几乎不用', value: 'never' }
            ]
          }
        }),
        createField({
          type: 'CheckboxGroup',
          name: 'aiTasks',
          label: '目前您用AI辅助过以下哪些具体工作？（多选题）',
          props: {
            inline: false,
            options: [
              { label: 'A. 撰写或优化职位说明书/JD', value: 'jd' },
              { label: 'H. 其他（请在下方文本框中说明）', value: 'other' }
            ]
          }
        }),
        createField({
          type: 'TextArea',
          name: 'aiTasksOther',
          label: 'H. 其他（请在下方文本框中说明）',
          block: true,
          props: { rows: 2, placeholder: '选填说明' }
        }),
        createField({
          type: 'TextArea',
          name: 'workOpinion',
          label: '您对工作中使用AI工具的整体看法是？（开放题）',
          block: true,
          props: { rows: 3, placeholder: '请输入' }
        })
      ]
    }),
    createBlock('list', {
      title: '项目经历',
      name: 'projects',
      addText: '添加项目',
      list: [
        createField({ type: 'Input', name: 'projectName', label: '项目名', rule: 'REQ' }),
        createField({ type: 'Input', name: 'role', label: '角色' })
      ]
    }),
    createBlock('editableList', {
      title: '岗位核心任务（行内编辑列表）',
      name: 'tasks',
      addText: '添加任务',
      addPosition: 'top',
      list: [createField({ type: 'Input', name: 'taskName', label: '任务名称', rule: 'REQ' }), createField({ type: 'Input', name: 'frequency', label: '执行频率' })],
      itemBlocks: [
        createBlock('list', {
          title: '分析依据',
          name: 'evidence',
          list: [createField({ type: 'Input', name: 'source', label: '来源' })]
        })
      ]
    }),
    createBlock('choice', {
      title: '客户类型',
      mode: 'single',
      selectorName: 'customerType',
      selectorInData: true,
      options: [
        createChoiceOption({
          id: 'enterprise',
          title: '企业',
          list: [createField({ type: 'Input', name: 'companyName', label: '公司名', rule: 'REQ' })]
        }),
        createChoiceOption({
          id: 'person',
          title: '个人',
          list: [createField({ type: 'Input', name: 'idName', label: '姓名', rule: 'REQ' })]
        })
      ]
    })
  ]
};

const demoData = {
  name: '张三',
  mobile: '13800138000',
  gender: 'male',
  agree: true,
  remark: '可远程办公',
  yearsInRole: 'lt6m',
  aiFrequency: 'daily',
  aiTasks: ['jd', 'other'],
  aiTasksOther: '示例内容',
  workOpinion: '希望团队统一工具与规范，再逐步推广。',
  projects: [
    { projectName: '招聘门户改版', role: '前端' },
    { projectName: '表单搭建器', role: '全栈' }
  ],
  tasks: [
    { taskName: '梳理招聘需求', frequency: '每周', evidence: [{ source: 'JD 原文' }] },
    { taskName: '输出岗位画像', frequency: '每月' }
  ],
  customerType: 'enterprise',
  companyName: '示例科技有限公司'
};

const SchemaContentExample = () => {
  const [data, setData] = useState(demoData);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="SchemaContent"
        description={
          <span>
            按搭建 Schema 的分组结构展示提交数据；字段展示形态由各填写项的 <Text code>valueSchema</Text>
            决定。长题干采用 label 在上、值在下。RadioGroup / CheckboxGroup 支持 <Text code>inline</Text>
            （选项是否横向排列）；示例中「工作年限」为横向，「AI 频率 / 多选」为纵向。右侧窄栏约 480px 用于核对布局。
          </span>
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card size="small" title="填写并提交" bordered>
            <SchemaRenderer
              schema={demoSchema}
              formProps={{
                data: demoData,
                onSubmit: values => setData(values)
              }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="数据展示（SchemaContent）" bordered>
            <SchemaContent schema={demoSchema} data={data} />
          </Card>
        </Col>
      </Row>
      <Card size="small" title="窄栏预览（模拟弹窗右栏 ~480px）" bordered style={{ maxWidth: 480 }}>
        <SchemaContent schema={demoSchema} data={data} />
      </Card>
    </Space>
  );
};

render(<SchemaContentExample />);


```

- 分步问卷填写与答卷展示(全屏)
- 贴近业务：steps(focus) + matrixScale 选项矩阵 + list 逐条核对；左侧 SchemaRenderer 填写，右侧 SchemaContent 以矩阵表头/行列展示选中项（不是摊成普通字段列表）
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { SchemaRenderer, SchemaContent, createBlock, createField, createStep } = _FormCreator;
const { useState } = React;
const { Alert, Card, Col, Row, Space, Typography } = antd;
const { Text } = Typography;

/** 贴近经理问卷：分步 + 矩阵量表 + 列表逐条核对；左侧填写，右侧 SchemaContent 展示 */
const questionnaireSchema = {
  actions: {
    showSubmit: true,
    showReset: true,
    submitText: '提交本卷',
    resetText: '重置'
  },
  blocks: [
    createBlock('steps', {
      title: '岗位工作盘点',
      stepsStyle: 'focus',
      showIndex: true,
      bordered: true,
      items: [
        createStep({
          title: '开始前：确认基本信息',
          column: 1,
          list: [
            createField({
              type: 'RadioGroup',
              name: 'teamSize',
              label: '您管理的团队目前有多少人直接承担本岗位类工作？',
              rule: 'REQ',
              props: {
                options: [
                  { label: '5 人以下', value: 'lt5' },
                  { label: '5–20 人', value: '5to20' },
                  { label: '20 人以上', value: 'gt20' }
                ]
              }
            }),
            createField({
              type: 'Input',
              name: 'workLocation',
              label: '请写出这些同事的主要工作地点',
              rule: 'REQ',
              props: { placeholder: '例如：上海 / 远程' }
            }),
            createField({
              type: 'CheckboxGroup',
              name: 'aiTools',
              label: '过去 6 个月，您或团队用过哪些 AI 工具处理工作？（没用的就不用勾）',
              props: {
                options: [
                  { label: '公司配的 AI 助手（Copilot / 企业版 ChatGPT 等）', value: 'company' },
                  { label: '个人常用的通用大模型', value: 'personal' },
                  { label: '业务系统内嵌的 AI 能力', value: 'embedded' }
                ]
              }
            }),
            createField({
              type: 'RadioGroup',
              name: 'ack',
              label: '本次作答须知',
              rule: 'REQ',
              props: {
                options: [{ label: '我已了解，同意并开始', value: 'ok' }]
              }
            })
          ]
        }),
        createStep({
          title: '先看大块：这块工作还做吗',
          column: 1,
          list: [],
          blocks: [
            createBlock('matrixScale', {
              name: 'workBlocks',
              title: '',
              rowTitle: '工作块',
              layout: 'options',
              fieldType: 'RadioGroup',
              rule: 'REQ',
              bordered: false,
              rows: [
                { label: '获客与线索', name: 'leads' },
                { label: '转化与成交', name: 'convert' },
                { label: '客户成功与续约', name: 'success' },
                { label: '团队管理与复盘', name: 'manage' }
              ],
              options: [
                { label: '在做（正常执行）', value: 'doing' },
                { label: '很少做', value: 'rare' },
                { label: '说不清', value: 'unclear' },
                { label: '已不做了', value: 'stopped' }
              ]
            })
          ]
        }),
        createStep({
          title: '逐条核对：这些任务还在做吗',
          subtitle: '逐条确认团队的真实工作',
          column: 1,
          list: [],
          blocks: [
            createBlock('list', {
              name: 'tasks',
              title: '',
              bordered: false,
              minLength: 1,
              list: [
                createField({
                  type: 'RadioGroup',
                  name: 'status',
                  label: '团队现在还做这件事吗？',
                  rule: 'REQ',
                  props: {
                    options: [
                      { label: '在做（正常执行）', value: 'doing' },
                      { label: '很少做', value: 'rare' },
                      { label: '说不清', value: 'unclear' },
                      { label: '已不做了', value: 'stopped' }
                    ]
                  }
                }),
                createField({
                  type: 'RadioGroup',
                  name: 'importance',
                  label: '这件事对您团队有多重要？',
                  props: {
                    options: [
                      { label: '5 关键核心：谈砸了或做错直接影响年度业绩', value: '5' },
                      { label: '4 重要', value: '4' },
                      { label: '3 一般', value: '3' },
                      { label: '2 次要', value: '2' },
                      { label: '1 可有可无', value: '1' }
                    ]
                  },
                  visibleWhen: {
                    logic: 'and',
                    conditions: [{ field: 'status', op: 'in', value: ['doing', 'rare'] }]
                  }
                }),
                createField({
                  type: 'TextArea',
                  name: 'reason',
                  label: '用一句话说明为什么这么判断',
                  block: true,
                  props: { rows: 2, placeholder: '请输入' },
                  visibleWhen: {
                    logic: 'and',
                    conditions: [{ field: 'status', op: 'in', value: ['doing', 'rare', 'unclear'] }]
                  }
                })
              ],
              itemBlocks: [
                createBlock('formInfo', {
                  title: '任务名称',
                  bordered: true,
                  column: 1,
                  list: [createField({ type: 'Input', name: 'taskName', label: '任务', rule: 'REQ', props: { placeholder: '例如：设计增长实验' } })]
                })
              ]
            })
          ]
        })
      ]
    })
  ]
};

const demoAnswers = {
  teamSize: 'gt20',
  workLocation: '上海 / 部分远程',
  aiTools: ['company', 'personal'],
  ack: 'ok',
  workBlocks: {
    leads: 'doing',
    convert: 'doing',
    success: 'rare',
    manage: 'doing'
  },
  tasks: [
    {
      taskName: '设计增长实验',
      status: 'doing',
      importance: '5',
      reason: '直接决定季度获客质量'
    },
    {
      taskName: '输出月度增长机会清单',
      status: 'stopped'
    }
  ]
};

const QuestionnaireStepsContentExample = () => {
  const [data, setData] = useState(demoAnswers);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="分步问卷：填写与 SchemaContent 对照"
        description={
          <span>
            覆盖业务常见结构：<Text code>steps</Text>（focus）+ <Text code>matrixScale</Text> 选项矩阵 +{' '}
            <Text code>list</Text> 逐条核对。左侧可改答并提交，右侧 <Text code>SchemaContent</Text> 按矩阵表头/行列勾选展示，与填写态同构。
          </span>
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card size="small" title="填写（SchemaRenderer）" bordered>
            <SchemaRenderer
              schema={questionnaireSchema}
              formProps={{
                data: demoAnswers,
                onSubmit: values => setData(values)
              }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="答卷展示（SchemaContent）" bordered>
            <SchemaContent schema={questionnaireSchema} data={data} />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

render(<QuestionnaireStepsContentExample />);


```

- 多层嵌套答卷展示(全屏)
- formInfo→object→formInfo、list→itemBlocks 再套 list、choice→option.blocks→list、steps(focus)→matrix/list；可切换有边框/无边框，左右对照核对丢块、叠卡、非 card 间距与标题层级
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { SchemaRenderer, SchemaContent, createBlock, createField, createStep, createChoiceOption } = _FormCreator;
const { useMemo, useState } = React;
const { Alert, Card, Col, Row, Segmented, Space, Typography } = antd;
const { Text } = Typography;

/**
 * 多层 block 嵌套：核对 SchemaContent 标题层级、嵌套 Part 拍平、list/choice/object/matrix/steps 组合是否丢块、叠卡。
 * 大致层级：
 *   formInfo
 *     └ object
 *         └ formInfo
 *   list
 *     └ itemBlocks: object + list
 *         └ itemBlocks: formInfo
 *   choice
 *     └ option.blocks: formInfo → blocks: list
 *   steps(focus)
 *     └ matrixScale
 *     └ list → itemBlocks: formInfo
 *
 * 可用顶部 Segmented 切换「有边框 / 无边框」，专门查非 card 模式下的间距与层级。
 */
const withBordered = (node, bordered) => {
  if (!node || typeof node !== 'object') {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map(item => withBordered(item, bordered));
  }
  const next = { ...node, bordered };
  if (Array.isArray(node.blocks)) {
    next.blocks = withBordered(node.blocks, bordered);
  }
  if (Array.isArray(node.itemBlocks)) {
    next.itemBlocks = withBordered(node.itemBlocks, bordered);
  }
  if (Array.isArray(node.items)) {
    next.items = node.items.map(step => {
      if (!step || typeof step !== 'object') {
        return step;
      }
      return {
        ...step,
        blocks: Array.isArray(step.blocks) ? withBordered(step.blocks, bordered) : step.blocks
      };
    });
  }
  if (Array.isArray(node.options)) {
    next.options = node.options.map(option => {
      if (!option || typeof option !== 'object') {
        return option;
      }
      return {
        ...option,
        blocks: Array.isArray(option.blocks) ? withBordered(option.blocks, bordered) : option.blocks
      };
    });
  }
  return next;
};

const nestedSchemaBase = {
  actions: {
    showSubmit: true,
    showReset: true,
    submitText: '提交并对照',
    resetText: '重置'
  },
  blocks: [
    createBlock('formInfo', {
      title: '项目概况（一级）',
      subtitle: '外层 formInfo，内嵌 object → formInfo；showIndex 时子模块字段连续编号',
      column: 2,
      showIndex: true,
      list: [
        createField({ type: 'Input', name: 'projectName', label: '项目名称', rule: 'REQ', props: { placeholder: '例如：增长实验平台' } }),
        createField({
          type: 'Select',
          name: 'priority',
          label: '优先级',
          rule: 'REQ',
          props: {
            placeholder: '请选择',
            options: [
              { label: 'P0', value: 'p0' },
              { label: 'P1', value: 'p1' },
              { label: 'P2', value: 'p2' }
            ]
          }
        })
      ],
      blocks: [
        createBlock('object', {
          name: 'owner',
          title: '负责人信息（二级 object）',
          column: 2,
          list: [
            createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '负责人' } }),
            createField({ type: 'Input', name: 'email', label: '邮箱', rule: 'EMAIL', props: { placeholder: 'name@company.com' } })
          ],
          blocks: [
            createBlock('formInfo', {
              title: '协作备注（三级 formInfo）',
              column: 1,
              list: [createField({ type: 'TextArea', name: 'collabNote', label: '协作说明', block: true, props: { rows: 2, placeholder: '跨部门协作注意点' } })]
            })
          ]
        })
      ]
    }),
    createBlock('list', {
      title: '交付里程碑（list → itemBlocks）',
      name: 'milestones',
      addText: '添加里程碑',
      minLength: 1,
      list: [
        createField({ type: 'Input', name: 'title', label: '里程碑', rule: 'REQ', props: { placeholder: '例如：一期上线' } }),
        createField({
          type: 'RadioGroup',
          name: 'status',
          label: '状态',
          rule: 'REQ',
          props: {
            options: [
              { label: '进行中', value: 'doing' },
              { label: '已完成', value: 'done' },
              { label: '延期', value: 'delayed' }
            ]
          }
        })
      ],
      itemBlocks: [
        createBlock('object', {
          name: 'window',
          title: '时间窗口（item 内 object）',
          column: 2,
          list: [
            createField({ type: 'Input', name: 'start', label: '开始', props: { placeholder: '2026-01' } }),
            createField({ type: 'Input', name: 'end', label: '结束', props: { placeholder: '2026-03' } })
          ]
        }),
        createBlock('list', {
          title: '检查项（item 内再套 list）',
          name: 'checks',
          addText: '添加检查项',
          list: [createField({ type: 'Input', name: 'item', label: '检查项', rule: 'REQ', props: { placeholder: '例如：灰度开关' } })],
          itemBlocks: [
            createBlock('formInfo', {
              title: '检查说明（第四层 formInfo）',
              column: 1,
              list: [createField({ type: 'TextArea', name: 'detail', label: '说明', block: true, props: { rows: 2, placeholder: '验收标准' } })]
            })
          ]
        })
      ]
    }),
    createBlock('choice', {
      title: '交付对象类型（choice → option.blocks）',
      mode: 'single',
      selectorName: 'deliveryTarget',
      selectorInData: true,
      options: [
        createChoiceOption({
          id: 'internal',
          title: '内部团队',
          blocks: [
            createBlock('formInfo', {
              title: '内部对接',
              column: 2,
              list: [
                createField({ type: 'Input', name: 'teamName', label: '团队', rule: 'REQ', props: { placeholder: '例如：增长研发' } }),
                createField({ type: 'Input', name: 'slackChannel', label: '频道', props: { placeholder: '#growth' } })
              ],
              blocks: [
                createBlock('list', {
                  title: '对接人',
                  name: 'contacts',
                  addText: '添加对接人',
                  list: [
                    createField({ type: 'Input', name: 'contactName', label: '姓名', rule: 'REQ', props: { placeholder: '对接人' } }),
                    createField({ type: 'Input', name: 'role', label: '角色', props: { placeholder: '例如：产品' } })
                  ]
                })
              ]
            })
          ]
        }),
        createChoiceOption({
          id: 'external',
          title: '外部客户',
          blocks: [
            createBlock('formInfo', {
              title: '客户信息',
              column: 2,
              list: [
                createField({ type: 'Input', name: 'customerName', label: '客户名', rule: 'REQ', props: { placeholder: '客户名称' } }),
                createField({ type: 'Input', name: 'contractNo', label: '合同号', props: { placeholder: '合同编号' } })
              ]
            })
          ]
        })
      ]
    }),
    createBlock('steps', {
      title: '验收确认',
      stepsStyle: 'focus',
      showIndex: true,
      items: [
        createStep({
          title: '能力成熟度矩阵',
          column: 1,
          list: [],
          blocks: [
            createBlock('matrixScale', {
              name: 'maturity',
              title: '',
              rowTitle: '能力项',
              layout: 'options',
              fieldType: 'RadioGroup',
              rows: [
                { label: '需求澄清', name: 'clarify' },
                { label: '联调质量', name: 'qa' },
                { label: '上线复盘', name: 'retro' }
              ],
              options: [
                { label: '较弱', value: 'low' },
                { label: '一般', value: 'mid' },
                { label: '较强', value: 'high' }
              ]
            })
          ]
        }),
        createStep({
          title: '遗留问题清单',
          subtitle: '可再嵌套一层说明',
          column: 1,
          list: [],
          blocks: [
            createBlock('list', {
              name: 'openIssues',
              title: '',
              minLength: 1,
              list: [
                createField({ type: 'Input', name: 'issue', label: '问题', rule: 'REQ', props: { placeholder: '遗留问题' } }),
                createField({
                  type: 'RadioGroup',
                  name: 'severity',
                  label: '严重度',
                  props: {
                    options: [
                      { label: '高', value: 'high' },
                      { label: '中', value: 'mid' },
                      { label: '低', value: 'low' }
                    ]
                  }
                })
              ],
              itemBlocks: [
                createBlock('formInfo', {
                  title: '跟进计划',
                  column: 1,
                  list: [createField({ type: 'TextArea', name: 'plan', label: '计划', block: true, props: { rows: 2, placeholder: '负责人 / 截止时间' } })]
                })
              ]
            })
          ]
        })
      ]
    })
  ]
};

const demoAnswers = {
  projectName: '增长实验平台',
  priority: 'p0',
  owner: {
    name: '张三',
    email: 'zhangsan@company.com',
    collabNote: '需与数据组周会同步实验口径'
  },
  milestones: [
    {
      title: '一期上线',
      status: 'doing',
      window: { start: '2026-01', end: '2026-03' },
      checks: [
        {
          item: '灰度开关',
          detail: '按租户白名单放量，回滚预案已评审'
        }
      ]
    },
    {
      title: '二期报表',
      status: 'delayed',
      window: { start: '2026-04', end: '2026-05' },
      checks: [{ item: '指标口径', detail: '与 BI 确认留存定义' }]
    }
  ],
  deliveryTarget: 'internal',
  teamName: '增长研发',
  slackChannel: '#growth',
  contacts: [
    { contactName: '李四', role: '产品' },
    { contactName: '王五', role: '后端' }
  ],
  maturity: {
    clarify: 'high',
    qa: 'mid',
    retro: 'low'
  },
  openIssues: [
    {
      issue: '移动端矩阵表头在窄屏折行',
      severity: 'mid',
      plan: '下周跟进 form-creator SchemaContent 样式'
    }
  ]
};

const NestedBlocksContentExample = () => {
  const [data, setData] = useState(demoAnswers);
  const [cardMode, setCardMode] = useState('plain');
  const bordered = cardMode === 'card';
  const nestedSchema = useMemo(() => withBordered(nestedSchemaBase, bordered), [bordered]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="多层 block 嵌套：填写 ↔ SchemaContent"
        description={
          <span>
            覆盖 <Text code>formInfo→object→formInfo</Text>、<Text code>list→itemBlocks→list→itemBlocks</Text>、
            <Text code>choice→option.blocks→formInfo→list</Text>、<Text code>steps(focus)→matrixScale / list</Text>
            。「项目概况」与「验收确认」已开 showIndex：填写与答卷展示应为同一套连续序号（子模块不从 1
            重起；steps 每步独立）。可用下方开关切换有边框 / 无边框查样式。
          </span>
        }
      />
      <Space wrap align="center">
        <Text type="secondary">模块边框：</Text>
        <Segmented
          value={cardMode}
          onChange={setCardMode}
          options={[
            { label: '无边框（非 card）', value: 'plain' },
            { label: '有边框（card）', value: 'card' }
          ]}
        />
      </Space>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card size="small" title={&#96;填写（SchemaRenderer · ${bordered ? '有边框' : '无边框'}）&#96;} bordered>
            <SchemaRenderer
              key={cardMode}
              schema={nestedSchema}
              formProps={{
                data: demoAnswers,
                onSubmit: values => setData(values)
              }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title={&#96;答卷展示（SchemaContent · ${bordered ? '有边框' : '无边框'}）&#96;} bordered>
            <SchemaContent key={cardMode} schema={nestedSchema} data={data} />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

render(<NestedBlocksContentExample />);


```

- FormInfo 包装为表单字段
- 用 form-info 的 FormModal + useDecorator 把 FormCreator 做成字段；复现外层 Part 嵌套导致模块标题变成二级标签
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],_FormInfo(@kne/form-info)[import * as _FormInfo from "@kne/form-info"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { default: FormInfo, FormModal, Input, hooks } = _FormInfo;
const { useState } = React;
const { Alert, Button, Space, Typography } = antd;
const { Text, Paragraph } = Typography;
const { useDecorator } = hooks;

/**
 * 业务侧常见写法：把 FormCreator 用 form-info 的 useDecorator 包成表单字段，
 * 再放进 FormModal / FormInfo。外层 Part（常 no-title）会套住内层 Schema 的 FormInfo Part，
 * InfoPage 会把内层标题渲染成「二级标签」胶囊样式。
 */
const FormCreatorField = props => {
  const render = useDecorator(Object.assign({ block: true }, props));
  return render(FormCreator);
};

const demoSchema = {
  ...defaultSchema(),
  blocks: [
    createBlock('formInfo', {
      title: '在校时间',
      bordered: true,
      column: 2,
      list: [
        createField({
          type: 'TextArea',
          name: 'multiLine',
          label: '多行文本',
          block: true,
          props: { placeholder: '请输入多行文本', rows: 3 }
        }),
        createField({
          type: 'Input',
          name: 'decimal',
          label: '小数点保留两位',
          props: { placeholder: '请输入小数点保留两位' }
        }),
        createField({
          type: 'Switch',
          name: 'enabled',
          label: '开关'
        }),
        createField({
          type: 'Select',
          name: 'select',
          label: '下拉选择',
          props: {
            placeholder: '请选择下拉选择',
            options: [
              { label: '选项 A', value: 'a' },
              { label: '选项 B', value: 'b' }
            ]
          }
        })
      ]
    })
  ]
};

const FormInfoFieldExample = () => {
  const [open, setOpen] = useState(false);
  const [schema, setSchema] = useState(demoSchema);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="warning"
        showIcon
        message="嵌套 Part：顶层模块自动重设一级标题"
        description={
          <div>
            <Paragraph style={{ marginBottom: 8 }}>
              业务里用 <Text code>FormModal</Text> + <Text code>FormInfo</Text> 包一层，再把 <Text code>FormCreator</Text>{' '}
              用 <Text code>useDecorator</Text> 做成字段时，外层 Part 会让内层模块标题变成二级胶囊。
            </Paragraph>
            <Paragraph style={{ marginBottom: 0 }}>
              Schema 顶层模块会自动挂上 <Text code>InfoPage.partRootClassName</Text>
              ，标题从一级色条重新起算；模块内再嵌套仍为二级。
            </Paragraph>
          </div>
        }
      />
      <Button type="primary" onClick={() => setOpen(true)}>
        打开业务弹窗（FormCreator 作字段）
      </Button>
      <FormModal
        title="编辑表单配置"
        open={open}
        onCancel={() => setOpen(false)}
        width={960}
        formProps={{
          data: { name: '示例项目', schema },
          onSubmit: data => {
            setSchema(data.schema || demoSchema);
            return true;
          }
        }}
      >
        {/* 无 title → Part.no-title，内层 Schema 的 FormInfo 标题会走 InfoPage 二级标签样式 */}
        <FormInfo
          column={1}
          list={[
            <Input key="name" name="name" label="配置名称" rule="REQ" />,
            <FormCreatorField key="schema" name="schema" label="表单搭建" block />
          ]}
        />
      </FormModal>
    </Space>
  );
};

render(<FormInfoFieldExample />);


```

- 语言切换(全屏)
- FormCreator locale prop 切换中/英；检查内置 Field Type 分组与选项、列表类型 Tag、Select/DatePicker 占位，以及 Schema 多语言文案随语言切换
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"],remoteLoader(@kne/remote-loader)

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { createWithRemoteLoader } = remoteLoader;
const { useState } = React;
const { Radio, Space, Typography, Alert } = antd;

const { Text, Paragraph } = Typography;

const languages = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' }
];

const demoSchema = () => ({
  ...defaultSchema(),
  blocks: [
    createBlock('formInfo', {
      title: { 'zh-CN': '基本信息', 'en-US': 'Basic Info' },
      column: 2,
      list: [
        createField({
          type: 'Input',
          name: 'name',
          label: { 'zh-CN': '姓名', 'en-US': 'Name' },
          rule: 'REQ'
        }),
        createField({
          type: 'Input',
          name: 'email',
          label: { 'zh-CN': '邮箱', 'en-US': 'Email' },
          rule: 'EMAIL LEN-6-30'
        }),
        createField({
          type: 'Select',
          name: 'city',
          label: { 'zh-CN': '城市', 'en-US': 'City' },
          props: {
            options: [
              { label: { 'zh-CN': '上海', 'en-US': 'Shanghai' }, value: 'sh' },
              { label: { 'zh-CN': '北京', 'en-US': 'Beijing' }, value: 'bj' }
            ]
          }
        }),
        createField({
          type: 'DatePicker',
          name: 'birthday',
          label: { 'zh-CN': '生日', 'en-US': 'Birthday' }
        })
      ]
    })
  ]
});

/**
 * 通过 FormCreator 的 locale prop 切换语言，检查：
 * - 编辑器壳层文案（Add Section / Field Type 等）
 * - 内置 Field Type 分组与选项（Single-line Text / Dropdown）
 * - 左侧列表字段类型 Tag、Select/DatePicker 默认占位
 * - Schema 内多语言文案（{ 'zh-CN', 'en-US' }）随 locale 切换；languages 决定编辑时有哪几栏输入
 * - 内置校验（EMAIL / TEL / LEN）错误提示随 locale 切换
 * - DatePicker 面板等 antd 内置文案由外层 PureGlobal 的 preset.locale 决定
 *
 * 注意：扩展字段（Rate/Slider）若曾打开过「preset 扩展」示例，会残留中文 label；
 * 那是全局 registry 污染，不在本示例内重注册（避免热更新循环）。
 */
const LocaleSwitchExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [locale, setLocale] = useState('en-US');
  const [schema, setSchema] = useState(demoSchema);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="Language switch"
        description={
          <Paragraph style={{ marginBottom: 0 }}>
            Toggle locale, then open <Text code>Edit Field</Text> and check built-in <Text strong>Field Type</Text> groups/options, type tags, and Select/DatePicker placeholders.
          </Paragraph>
        }
      />
      <Radio.Group
        optionType="button"
        buttonStyle="solid"
        value={locale}
        onChange={e => setLocale(e.target.value)}
        options={languages}
      />
      <PureGlobal key={locale} preset={{ locale }}>
        <FormCreator locale={locale} languages={languages} value={schema} onChange={setSchema} />
      </PureGlobal>
    </Space>
  );
});

render(<LocaleSwitchExample />);


```

- 固定填写项
- 字段设置 locked: true 后不可编辑、删除或移动，所在模块位置固定；适合业务依赖的固定字段
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { useState } = React;
const { Alert, Space, Typography } = antd;
const { Text } = Typography;

const LockedFieldExample = () => {
  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '面试评价',
        column: 1,
        list: [
          createField({
            type: 'RadioGroup',
            name: 'recommendation',
            label: '是否通过',
            rule: 'REQ',
            locked: true,
            props: {
              options: [
                { label: '通过', value: 'pass' },
                { label: '待定', value: 'hold' },
                { label: '不通过', value: 'reject' }
              ]
            }
          }),
          createField({ type: 'InputNumber', name: 'score', label: '综合评分（1-5）', rule: 'REQ', locked: true, props: { min: 1, max: 5 } }),
          createField({ type: 'TextArea', name: 'strengths', label: '优势', block: true, props: { rows: 3 } }),
          createField({ type: 'TextArea', name: 'notes', label: '备注', block: true, props: { rows: 3 } })
        ]
      }),
      createBlock('formInfo', {
        title: '补充信息',
        column: 2,
        list: [createField({ type: 'Input', name: 'expectedSalary', label: '期望薪资', props: { placeholder: '请输入期望薪资' } })]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="固定填写项"
        description={
          <span>
            字段设置 <Text code>locked: true</Text> 后不可编辑、删除或移动，其他字段也不能换到它前面；所在模块（含步骤、选项）不可删除、不可移动。适合「是否通过」「综合评分」这类业务依赖的固定字段。
          </span>
        }
      />
      <FormCreator value={schema} onChange={setSchema} />
    </Space>
  );
};

render(<LockedFieldExample />);


```

- 超长文案(全屏)
- 模块标题、字段 label、选项、步骤标题均为超长文本并叠加固定/隐藏/整行标签，检查编辑器列表与预览的换行和省略
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField, createStep } = _FormCreator;
const { useState } = React;
const { Alert, Space, Typography } = antd;
const { Text } = Typography;

const LongLabelExample = () => {
  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '候选人面试综合评价表（适用于技术岗位、产品岗位以及跨部门协作岗位的多轮面试场景）',
        subtitle: '请面试官在面试结束后 24 小时内完成填写，评价结果将同步给招聘负责人、用人部门负责人以及 HRBP 作为录用决策依据',
        column: 2,
        list: [
          createField({
            type: 'RadioGroup',
            name: 'recommendation',
            label: '综合以上所有面试环节的表现，您是否推荐该候选人进入下一轮面试或直接发放录用通知',
            rule: 'REQ',
            locked: true,
            props: {
              options: [
                { label: '强烈推荐，候选人能力明显超出岗位要求，建议尽快推进后续流程', value: 'pass' },
                { label: '待定，需要结合其他面试官意见或补充一轮面试后再做决定', value: 'hold' },
                { label: '不推荐，候选人在核心能力项上与岗位要求存在明显差距', value: 'reject' }
              ]
            }
          }),
          createField({
            type: 'InputNumber',
            name: 'score',
            label: '综合评分（1-5 分，请结合专业能力、沟通表达、文化契合度与成长潜力综合打分）',
            rule: 'REQ',
            locked: true,
            props: { min: 1, max: 5 }
          }),
          createField({
            type: 'Input',
            name: 'expectedSalaryAndAvailableDateAndOtherRemarks',
            label: '候选人期望薪资、最快到岗时间以及其他需要招聘负责人特别关注的事项说明',
            hidden: true,
            props: { placeholder: '例如：期望 35K × 15 薪，最快一个月后到岗，需要确认是否接受出差' }
          }),
          createField({
            type: 'Select',
            name: 'interviewRound',
            label: '本次面试所属轮次（如为加面或交叉面，请选择最接近的轮次并在备注中说明）',
            props: {
              options: [
                { label: '第一轮：业务部门技术或专业能力面试', value: 'first' },
                { label: '第二轮：部门负责人综合面试', value: 'second' },
                { label: '终面：HRBP 与高管联合面试', value: 'final' }
              ]
            }
          }),
          createField({
            type: 'TextArea',
            name: 'strengthsAndWeaknesses',
            label: '请详细描述候选人在本轮面试中展现出的主要优势、明显短板以及对岗位胜任力的整体判断依据',
            block: true,
            props: { rows: 3 }
          })
        ]
      }),
      createBlock('steps', {
        title: '分步骤填写的超长模块标题：第一步填写基础评价，第二步填写补充说明与附件',
        items: [
          createStep({
            title: '第一步：基础评价信息（包括专业能力、沟通表达与团队协作等维度）',
            column: 1,
            list: [createField({ type: 'Input', name: 'stepRemark', label: '对候选人专业能力与过往项目经验真实性的核实情况说明', props: {} })]
          }),
          createStep({
            title: '第二步：补充说明',
            column: 1,
            list: [createField({ type: 'TextArea', name: 'stepNotes', label: '其他补充说明', props: { rows: 2 } })]
          })
        ]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="超长文案"
        description={
          <span>
            模块标题、副标题、字段 label、选项文案、步骤标题均为超长文本，并叠加 <Text code>locked</Text> / <Text code>hidden</Text> / <Text code>block</Text>{' '}
            标签，用于检查编辑器列表与右侧预览的换行、省略与对齐。
          </span>
        }
      />
      <FormCreator value={schema} onChange={setSchema} />
    </Space>
  );
};

render(<LongLabelExample />);


```

- 条件显示(全屏)
- 字段配置 visibleWhen：按其他字段的值（等于、属于其一、多选包含、数值比较、正则匹配，支持且/或组合）决定是否显示，隐藏时不校验并清空值
- _FormCreator(@kne/form-creator)[import * as _FormCreator from "@kne/form-creator"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField, schemaToDataSchema } = _FormCreator;
const { useState } = React;
const { Alert, Collapse, Space, Typography } = antd;
const { Text } = Typography;

const ConditionalFieldExample = () => {
  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '面试评价',
        column: 1,
        list: [
          createField({
            type: 'RadioGroup',
            name: 'recommendation',
            label: '是否通过',
            rule: 'REQ',
            props: {
              options: [
                { label: '通过', value: 'pass' },
                { label: '待定', value: 'hold' },
                { label: '不通过', value: 'reject' }
              ]
            }
          }),
          createField({
            type: 'TextArea',
            name: 'rejectReason',
            label: '不通过原因',
            rule: 'REQ',
            block: true,
            props: { rows: 3 },
            visibleWhen: { logic: 'and', conditions: [{ field: 'recommendation', operator: 'eq', value: 'reject' }] }
          }),
          createField({ type: 'InputNumber', name: 'score', label: '综合评分（1-5）', rule: 'REQ', props: { min: 1, max: 5 } }),
          createField({
            type: 'TextArea',
            name: 'improvement',
            label: '改进建议',
            block: true,
            props: { rows: 3 },
            visibleWhen: { logic: 'and', conditions: [{ field: 'score', operator: 'lte', value: 2 }] }
          }),
          createField({
            type: 'CheckboxGroup',
            name: 'dimensions',
            label: '考察维度',
            props: {
              options: [
                { label: '专业能力', value: 'skill' },
                { label: '沟通表达', value: 'communication' },
                { label: '管理能力', value: 'management' }
              ]
            }
          }),
          createField({
            type: 'InputNumber',
            name: 'teamSize',
            label: '带过的团队规模（人）',
            rule: 'REQ',
            props: { min: 1 },
            visibleWhen: { logic: 'and', conditions: [{ field: 'dimensions', operator: 'includesAny', value: ['management'] }] }
          }),
          createField({ type: 'Input', name: 'interviewerEmail', label: '面试官邮箱' }),
          createField({
            type: 'Input',
            name: 'referrer',
            label: '内部推荐人',
            visibleWhen: { logic: 'and', conditions: [{ field: 'interviewerEmail', operator: 'regex', value: '@leapin\\.ai$', flags: 'i' }] }
          })
        ]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="条件显示"
        description={
          <span>
            字段配置 <Text code>visibleWhen</Text> 后，满足条件才显示：选「不通过」出现「不通过原因」；评分 ≤ 2 出现「改进建议」；考察维度勾选「管理能力」出现「团队规模」；面试官邮箱匹配 <Text code>/@leapin\.ai$/i</Text> 出现「内部推荐人」。隐藏的字段不参与校验，已填的值会被清空。在编辑弹窗的「条件显示」中可修改条件。
          </span>
        }
      />
      <FormCreator value={schema} onChange={setSchema} />
      <Collapse
        items={[
          {
            key: 'data-schema',
            label: 'schemaToDataSchema 输出（条件字段不进 required，description 附条件说明）',
            children: <pre style={{ margin: 0, maxHeight: 360, overflow: 'auto' }}>{JSON.stringify(schemaToDataSchema(schema), null, 2)}</pre>
          }
        ]}
      />
    </Space>
  );
};

render(<ConditionalFieldExample />);


```

- Schema 导入导出
- 复制 / 导出 / 导入收进圆形「更多」下拉，与扩展操作样式一致
- _FormCreator(@components/FormCreator),antd(antd)

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { useState } = React;
const { Alert, Space, Typography } = antd;
const { Text } = Typography;

const SchemaImportExportExample = () => {
  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '基本信息',
        column: 2,
        list: [
          createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
          createField({ type: 'Input', name: 'mobile', label: '手机号', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } })
        ]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="Schema 导入导出"
        description={
          <span>
            默认开启导入导出：复制、导出、导入（粘贴 / 剪贴板 / 文件）收进「添加模块」旁圆形「更多」下拉，样式与扩展操作一致。传{' '}
            <Text code>schemaImportExport={'{false}'}</Text> 可关闭。
          </span>
        }
      />
      <FormCreator.Field
        value={schema}
        onChange={setSchema}
        schemaImportExport={{ downloadFileName: 'questionnaire-schema.json' }}
      />
    </Space>
  );
};

render(<SchemaImportExportExample />);

```

- 模版列表与保存
- 左侧 FileSystemView；文件夹用 GroupFolder API（groupList/create/save/remove），模版用 list/saveTemplate
- _FormCreator(@components/FormCreator),antd(antd)

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { useMemo, useRef, useState } = React;
const { Alert, Space, Typography } = antd;
const { Text, Paragraph } = Typography;

const buildDemoSchema = title => ({
  ...defaultSchema(),
  blocks: [
    createBlock('formInfo', {
      title,
      column: 2,
      list: [
        createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
        createField({ type: 'Input', name: 'mobile', label: '手机号', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } })
      ]
    })
  ]
});

const TemplateApisExample = () => {
  const [schema, setSchema] = useState(() => buildDemoSchema('当前问卷'));
  const [folders, setFolders] = useState(() => [
    { id: 1, code: 'onboard', name: '入职模版', children: [] },
    { id: 2, code: 'survey', name: '调研', children: [] }
  ]);
  const [templates, setTemplates] = useState(() => [
    { id: 'tpl-basic', name: '基础信息', parentId: 1, schema: buildDemoSchema('基础信息模版') },
    {
      id: 'tpl-feedback',
      name: '满意度',
      parentId: 2,
      schema: {
        ...defaultSchema(),
        blocks: [
          createBlock('formInfo', {
            title: '满意度',
            list: [createField({ type: 'TextArea', name: 'feedback', label: '意见', props: { rows: 3 } })]
          })
        ]
      }
    }
  ]);
  const foldersRef = useRef(folders);
  const templatesRef = useRef(templates);
  foldersRef.current = folders;
  templatesRef.current = templates;

  const apis = useMemo(
    () => ({
      groupList: {
        loader: async () => foldersRef.current
      },
      create: async ({ data }) => {
        const item = {
          id: Date.now(),
          code: &#96;folder_${Date.now()}&#96;,
          name: data.name,
          parentId: data.parentId ?? null,
          children: []
        };
        const append = (nodes, parentId) => {
          if (parentId == null) {
            return [...nodes, item];
          }
          return (nodes || []).map(node => {
            if (node.id === parentId || node.code === parentId) {
              return { ...node, children: [...(node.children || []), item] };
            }
            if (node.children?.length) {
              return { ...node, children: append(node.children, parentId) };
            }
            return node;
          });
        };
        const next = append(foldersRef.current, data.parentId);
        foldersRef.current = next;
        setFolders(next);
        return item;
      },
      save: async ({ data }) => {
        const walk = nodes =>
          (nodes || []).map(node => {
            if (node.id === data.id || node.code === data.code) {
              return { ...node, name: data.name };
            }
            if (node.children?.length) {
              return { ...node, children: walk(node.children) };
            }
            return node;
          });
        const next = walk(foldersRef.current);
        foldersRef.current = next;
        setFolders(next);
        return data;
      },
      remove: async ({ data }) => {
        const walk = nodes =>
          (nodes || [])
            .filter(node => node.id !== data.id && node.code !== data.code)
            .map(node => ({ ...node, children: walk(node.children || []) }));
        const next = walk(foldersRef.current);
        foldersRef.current = next;
        setFolders(next);
      },
      list: async () => templatesRef.current,
      saveTemplate: async ({ data }) => {
        const item = {
          id: &#96;tpl-${Date.now()}&#96;,
          name: data.name,
          parentId: data.parentId,
          schema: data.schema
        };
        const next = [...templatesRef.current, item];
        templatesRef.current = next;
        setTemplates(next);
        return item;
      }
    }),
    []
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="模版列表与保存"
        description={
          <div>
            <Paragraph style={{ marginBottom: 4 }}>
              左侧为 <Text code>FileSystemView</Text>；文件夹走 GroupFolder API（
              <Text code>groupList / create / save / remove</Text>
              ），模版走 <Text code>list / saveTemplate</Text>。
            </Paragraph>
            <Paragraph style={{ marginBottom: 0 }}>本示例为内存 mock，可换成真实 ajax 配置。</Paragraph>
          </div>
        }
      />
      <FormCreator.Field value={schema} onChange={setSchema} groupType="demo" apis={apis} />
    </Space>
  );
};

render(<TemplateApisExample />);

```

- 弹窗适配 components-core Modal
- 内部编辑弹窗默认使用 components-core Modal（固定标题/底部、内容滚动、移动端全屏）；通过 renderModal 可替换为 Drawer 等其它弹层
- _FormCreator(@components/FormCreator),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField, createChoiceOption } = _FormCreator;
const { createWithRemoteLoader } = remoteLoader;
const { useMemo, useState } = React;
const { Alert, Flex, Segmented, Typography } = antd;
const { Text } = Typography;

const createInterviewSchema = () => ({
  ...defaultSchema(),
  blocks: [
    createBlock('formInfo', {
      title: '候选人信息',
      subtitle: '面试官填写前请核对候选人基本资料',
      column: 2,
      list: [
        createField({ type: 'Input', name: 'candidateName', label: '候选人姓名', rule: 'REQ', props: { placeholder: '如：李雨桐' } }),
        createField({ type: 'Input', name: 'position', label: '应聘岗位', rule: 'REQ', props: { placeholder: '如：高级前端工程师' } }),
        createField({ type: 'DatePicker', name: 'interviewDate', label: '面试日期', rule: 'REQ' }),
        createField({
          type: 'Select',
          name: 'round',
          label: '面试轮次',
          rule: 'REQ',
          props: {
            options: [
              { label: '一面（技术）', value: 'tech' },
              { label: '二面（业务）', value: 'business' },
              { label: 'HR 面', value: 'hr' }
            ]
          }
        })
      ]
    }),
    createBlock('choice', {
      title: '面试结论',
      selectorName: 'conclusion',
      options: [
        createChoiceOption({
          title: '通过',
          list: [createField({ type: 'TextArea', name: 'highlight', label: '主要亮点', block: true, rule: 'REQ' })]
        }),
        createChoiceOption({
          title: '不通过',
          list: [createField({ type: 'TextArea', name: 'reason', label: '不通过原因', block: true, rule: 'REQ' })]
        })
      ]
    })
  ]
});

const ModalAdapterExample = createWithRemoteLoader({
  modules: ['components-core:Drawer@createDrawerRender']
})(({ remoteModules }) => {
  const [createDrawerRender] = remoteModules;
  const [schema, setSchema] = useState(createInterviewSchema);
  const [mode, setMode] = useState('modal');

  const renderDrawer = useMemo(() => {
    const renderDrawerBase = createDrawerRender({ placement: 'right', footerButtons: [], bodyScroll: true });
    // 与包装层 defaultRenderModal 相同的宿主映射：onCancel→onClose，footer 函数先执行；剥离 formProps/width
    return ({ formProps, saveText, autoClose, cancelText, onCancel, footer, modalRender, width, ...props }) =>
      renderDrawerBase({
        ...props,
        onClose: onCancel,
        footer: typeof footer === 'function' ? footer() : footer,
        modalRender
      });
  }, [createDrawerRender]);

  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        message="弹窗适配 components-core"
        description={
          <span>
            本包装层默认把「编辑模块」「编辑填写项」「表单按钮」等内部弹窗统一渲染为 components-core 的 Modal：标题与底部按钮固定、内容区滚动，切到「手机」预览时全屏展示。
            需要换成侧滑抽屉等其它弹层时，传入 <Text code>renderModal</Text> 即可，例如配合 <Text code>components-core:Drawer@createDrawerRender</Text>。
          </span>
        }
      />
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { label: '默认（components-core Modal）', value: 'modal' },
          { label: '自定义 renderModal（Drawer）', value: 'drawer' }
        ]}
      />
      <FormCreator.Field
        key={mode}
        value={schema}
        onChange={setSchema}
        renderModal={mode === 'drawer' ? renderDrawer : undefined}
      />
    </Flex>
  );
});

render(<ModalAdapterExample />);

```

- 扩展添加模块旁的按钮
- extraToolbar 操作列表并入圆形「更多」下拉，与导入导出等扩展操作一致
- _FormCreator(@components/FormCreator),antd(antd)

```jsx
const { default: FormCreator, defaultSchema, createBlock, createField } = _FormCreator;
const { useState } = React;
const { Alert, Space, Typography, message } = antd;
const { Text } = Typography;

const ExtraToolbarExample = () => {
  const [schema, setSchema] = useState(() => ({
    ...defaultSchema(),
    blocks: [
      createBlock('formInfo', {
        title: '基本信息',
        column: 2,
        list: [
          createField({ type: 'Input', name: 'name', label: '姓名', rule: 'REQ', props: { placeholder: '请输入姓名' } }),
          createField({ type: 'Input', name: 'mobile', label: '手机号', rule: 'REQ TEL', props: { placeholder: '请输入手机号' } })
        ]
      })
    ]
  }));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="扩展工具栏按钮"
        description={
          <span>
            「添加模块」旁通过圆形「更多」下拉收纳扩展操作。传入 <Text code>extraToolbar</Text> 操作列表（或
            <Text code>{'({ schema }) => list'}</Text>
            ）会与导入导出、保存等一并进入下拉，与当前工具栏交互一致。
          </span>
        }
      />
      <FormCreator.Field
        value={schema}
        onChange={setSchema}
        extraToolbar={[
          {
            key: 'custom-action',
            children: '自定义操作',
            onClick: () => message.info('自定义业务按钮')
          }
        ]}
      />
    </Space>
  );
};

render(<ExtraToolbarExample />);

```

### API

| 属性 | 类型 | 默认值 | 说明 |
|----|----|-----|----|
| value | object | - | 受控 Schema |
| defaultValue | object | - | 非受控初始 Schema |
| onChange | function(schema) | - | Schema 变更回调 |
| showPreview | boolean | true | 是否显示右侧预览 |
| className | string | - | 根节点类名 |
| formProps | object | {} | 透传给预览区 Form / FormSteps 的属性 |
| renderModal | function(props) | - | 自定义编辑弹窗渲染，透传给内部 FormModal（同 super-select / form-info） |
| extraToolbar | ReactNode \| function({ schema }) | - | 追加在「添加模块」与设置按钮后面的自定义按钮区 |
| languages | { value, label }[] | - | Schema 文案支持的语言，首项为基础语言；不传为单语言输入（见「多语言文案」） |

```js
<FormCreator
  value={schema}
  onChange={setSchema}
  extraToolbar={
    <Button size="small" onClick={() => {}}>复制 Schema</Button>
  }
/>

// 需要读当前 Schema 时用函数
<FormCreator extraToolbar={({ schema }) => <Button size="small">导出</Button>} />
```

#### SchemaRenderer

传入 Schema 直接渲染可填写表单（运行时，不经过编辑器）。示例见「Schema 直接渲染表单」。

| 属性 | 类型 | 默认值 | 说明 |
|----|----|-----|----|
| schema | object | - | 表单 Schema |
| formProps | object | {} | 透传给内部 `Form`（如 `onSubmit`、`data`） |
| preview | boolean | false | 预览态（字段预览行为） |
| className | string | - | 根 Form 类名 |
| bodyClassName | string | - | 字段区域（`.schema-body`）额外 className，便于外部改样式 |
| footerClassName | string | - | Footer 操作区（`.schema-actions`）额外 className |
| buttonFooter | boolean | false | 为 true 时用 `@kne/button-group` 的 `ButtonFooter` 包裹 Footer（移动端贴底）；默认关闭 |
| buttonFooterProps | object | - | 透传给 `ButtonFooter`（如 `placement`、`target`、`className`） |
| children | ReactNode | - | 追加到表单内容与操作区之间 |
| showActions | boolean | true | 是否展示提交/重置操作区（默认开启，可不传） |
| languages | { value, label }[] | - | 多语言文案回退顺序，同 FormCreator；不传按 `zh-CN` → `en-US` |
| actions | ReactNode \| false | - | 自定义操作区；不传则按 Schema `actions` / 默认居中「提交/重置」；`false` 隐藏 |
| showSubmit | boolean | - | 仅控制**表单底部**提交按钮；不传则读 `schema.actions.showSubmit`（默认 true）。不影响 Steps 内最后一步提交（由模块 `showLastSubmit` 控制） |
| showReset | boolean | - | 覆盖 Schema；不传则读 `schema.actions.showReset`（默认 true） |
| submitText | string | - | 覆盖 Schema；不传则读 `schema.actions.submitText` 或「提交」 |
| resetText | string | - | 覆盖 Schema；不传则读 `schema.actions.resetText` 或「重置」 |
| submitButtonProps | object | - | 与 Schema 合并后透传给 `SubmitButton` |
| resetButtonProps | object | - | 与 Schema 合并后透传给 `ResetButton` |

```js
import { SchemaRenderer } from '@kne/form-creator';

// 默认居中提交 / 重置
<SchemaRenderer schema={schema} formProps={{ onSubmit: console.log }} />

// 定制文案与按钮属性
<SchemaRenderer
  schema={schema}
  submitText="保存"
  resetText="清空"
  submitButtonProps={{ size: 'large' }}
  formProps={{ onSubmit: console.log }}
/>

// 完全自定义操作区
<SchemaRenderer schema={schema} actions={<MyButtons />} />

// 不显示操作按钮
<SchemaRenderer schema={schema} showActions={false} />
// 或
<SchemaRenderer schema={schema} actions={false} />

// 字段区 / Footer 自定义 className；移动端 Footer 贴底（默认关闭）
<SchemaRenderer
  schema={schema}
  bodyClassName="my-form-fields"
  footerClassName="my-form-footer"
  buttonFooter
  buttonFooterProps={{ placement: 'bottom' }}
  formProps={{ onSubmit: console.log }}
/>
```

#### SchemaRendererInner

只渲染 Schema 区块内容，**不包外层 Form**，便于放入业务已有 `Form` 内。操作区相关 props 与 `SchemaRenderer` 相同。

| 属性 | 类型 | 默认值 | 说明 |
|----|----|-----|----|
| schema | object | - | 表单 Schema |
| preview | boolean | false | 预览态 |
| className | string | - | 包在表单区块外层的 className（可选） |
| children | ReactNode | - | 追加内容 |
| showActions | boolean | true | 是否展示提交/重置操作区（默认开启，可不传） |
| languages | { value, label }[] | - | 多语言文案回退顺序，同 FormCreator；不传按 `zh-CN` → `en-US` |
| actions / showSubmit / showReset / submitText / resetText / \*ButtonProps | - | - | 同 SchemaRenderer |
| bodyClassName / footerClassName / buttonFooter / buttonFooterProps | - | - | 同 SchemaRenderer |

```js
import { SchemaRendererInner } from '@kne/form-creator';
import { Form, SubmitButton } from '@kne/form-info';

<Form onSubmit={console.log}>
  <SchemaRendererInner schema={schema} />
</Form>

// 不展示按钮区，自行放按钮
<Form onSubmit={console.log}>
  <SchemaRendererInner schema={schema} showActions={false} />
  <SubmitButton>提交</SubmitButton>
</Form>
```

#### SchemaContent

按搭建 Schema 的分组结构展示**已提交数据**（只读）。字段展示形态由各填写项 `valueSchema` 的 `type` / `format` / `display` 决定（boolean → 是/否，enum → 选项文案，日期按 `format`，对象按 `display`）。可用 `formatDisplayValue` 覆盖。布局与 FormInfo 相同，使用 `@kne/info-page` 的 Part + Content。示例见「按 Schema 展示提交数据」。

| 属性 | 类型 | 默认值 | 说明 |
|----|----|-----|----|
| schema | object | - | 搭建 Schema |
| data | object | - | 提交数据；为 `null` / `undefined` 时展示空状态 |
| className | string | - | 根节点类名 |
| empty | ReactNode | - | 自定义空状态；不传则用默认 Empty |
| languages | { value, label }[] | - | 多语言文案回退顺序，同 FormCreator；不传按 `zh-CN` → `en-US` |

`SchemaContentInner` 只渲染分组内容，**不包**外层 `InfoPage`，便于放入业务已有详情页。

```js
import { SchemaContent, SchemaContentInner } from '@kne/form-creator';

<SchemaContent schema={schema} data={submitData} />

<InfoPage>
  <SchemaContentInner schema={schema} data={submitData} />
</InfoPage>
```

#### Schema 结构

```js
// LocaleText = string | { [language: string]: string }，如 { 'zh-CN': '姓名', 'en-US': 'Name' }，title / label 等展示文案均可用（见「多语言文案」）
{
  actions?: {
    showSubmit?: boolean,   // 默认 true
    showReset?: boolean,    // 默认 true
    showCancel?: boolean,   // 默认 false（可选取消按钮）
    submitText?: LocaleText,    // 空则用「提交」
    resetText?: LocaleText,     // 空则用「重置」
    cancelText?: LocaleText,    // 空则用「取消」
    align?: 'center' | 'start' | 'end', // 默认 center
    gap?: number,           // 按钮间距，默认 16
    submitButtonProps?: object,
    resetButtonProps?: object,
    cancelButtonProps?: object
  },
  blocks: [{
    id: string,
    kind: 'formInfo' | 'list' | 'tableList' | 'editableList' | 'multiField' | 'matrixScale' | 'object' | 'choice' | 'steps',
    title?, subtitle?, column?, gap?, bordered?, important?,
    name?, label?, addText?, addPosition?, maxLength?, minLength?, fieldType?, showLastSubmit?,
    layout?, rowTitle?, rule?, rows?, columns?, // matrixScale
    mode?, selectorName?, selectorInData?, discriminator?,
    stepsStyle?: 'default' | 'focus', // steps 导航样式，默认 default
    list?: [{ id, type, name, label, tips?, description?, rule?, block?, hidden?, locked?, visibleWhen?, props? }],
    itemBlocks?: Block[], // list / editableList：列表项内子模块
    blocks?: Block[], // formInfo / object：子模块
    options?: [{ id, title, list?, blocks?: Block[] }] | [{ label, value }], // choice 选项 或 matrixScale 量表选项
    items?: [{ id, title, column, list: [...], blocks?: Block[] }] // steps 专用
  }]
}
```

`actions` 由 FormCreator 顶部「添加模块」旁的设置按钮弹窗配置，写入 Schema；`SchemaRenderer` 会读取并渲染居中操作按钮（组件 props 可覆盖 Schema）。设置按钮后面可用 `extraToolbar` 追加自定义按钮。

字段 `locked: true` 为固定填写项：编辑器中不可编辑、删除或移动，其他字段也不能与其交换位置；包含锁定字段的模块、步骤、选项不可删除、不可移动。渲染与提交不受影响。工具方法 `isFieldLocked(field)`、`blockHasLockedField(block)` 可用于业务侧判断。

#### 条件显示（visibleWhen）

字段可配置 `visibleWhen`，表单中其他字段的值满足条件时才显示该字段（编辑弹窗「条件显示」中配置）：

```js
{
  name: 'rejectReason',
  label: '不通过原因',
  rule: 'REQ',
  visibleWhen: {
    logic: 'and', // 'and' 全部满足 | 'or' 满足任一，缺省 and
    conditions: [{ field: 'recommendation', operator: 'eq', value: 'reject' }]
  }
}
```

| operator | 含义 | value |
|----------|------|-------|
| `eq` / `neq` | 等于 / 不等于 | 单值 |
| `in` | 属于其一 | 数组 |
| `includesAny` | 多选值包含任一 | 数组 |
| `empty` / `notEmpty` | 为空 / 不为空（`undefined`、`null`、`''`、`[]` 视为空） | 无 |
| `gt` / `gte` / `lt` / `lte` | 数值比较，非数字视为不满足 | 数字 |
| `regex` | 正则匹配；值为数组时任一项匹配即满足 | 正则源码（不含 `/`），可加 `flags`（仅 `i` `m` `s` `u`） |

规则：

- `field` 为提交数据中的路径，object 模块内字段带前缀，如 `contact.phone`
- 不满足条件的字段不渲染、不参与校验，已填的值会被清空；`SchemaContent` 按数据同样隐藏
- 列表类模块（list / tableList / editableList / multiField / matrixScale）内的字段既不能配置条件，也不能作为触发字段
- 条件引用的字段不存在、位于列表类模块内或正则无效时，该条件被忽略（编辑器显示「条件失效」）；全部条件失效时字段照常显示
- 编辑器会拦截循环依赖；触发字段改名时自动同步引用
- `schemaToDataSchema` 中条件字段不进入 `required`，并在 `description` 中附加条件说明
- 工具方法：`evaluateVisibleWhen(visibleWhen, formData, knownNames?)`、`evaluateCondition(condition, formData)`、`collectConditionFields(schema)`、`findConditionCycle(schema)`、`renameConditionReferences(schema, oldPath, newPath)`

顶层模块渲染时会自动挂上 `InfoPage.partRootClassName`，嵌入外层 FormInfo Part 时标题从一级重新起算；模块内再嵌套仍为二级胶囊。
#### 多语言文案

Schema 内的展示文案既可以是字符串，也可以是按语言区分的对象：`{ 'zh-CN': '姓名', 'en-US': 'Name' }`。`SchemaRenderer` / `SchemaRendererInner` / `SchemaContent` 渲染前按当前 `locale` 解析：字符串（旧格式）不论语言原样显示；多语言对象先取当前语言，取不到按 `languages` 顺序回退（未传 `languages` 时为 `zh-CN` → `en-US`），都没有内容为空。

| 支持多语言的位置 | 说明 |
|------|------|
| 字段 | label、tips、description、props.placeholder、props.options[].label / description、Switch 的 checkedChildren / unCheckedChildren |
| 模块 | title、subtitle、label、addText；tableList 列 title；choice 选项 title；steps 步骤 title；matrixScale 的 rowTitle、rows[].label、options[].label、columns[].label |
| actions | submitText、resetText、cancelText |

支持哪些语言由调用方通过 `languages` 决定，组件不内置语言列表：

```jsx
const languages = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' }
];

<FormCreator languages={languages} value={schema} onChange={setSchema} />
<SchemaRenderer languages={languages} schema={schema} />
```

FormCreator 不传 `languages` 时为单语言输入（与改造前一致，存字符串）；传入后每种语言一栏输入，首项为基础语言：只填基础语言时存为字符串（与旧 Schema 兼容），填了其它语言才存为对象；选项值联动时取基础语言文案。数据标识（`name`、选项 `value`）与语言无关。

| 方法 / 组件 | 参数 | 返回值 | 说明 |
|------|------|------|------|
| localizeSchema | (schema, locale, languages?) | object | 深度解析多语言文案，返回新对象，不修改原 Schema |
| resolveLocaleText | (value, locale, languages?) | string | 解析单个文案；非多语言对象原样返回 |
| isLocaleText | (value) | boolean | 是否为多语言文案对象 |
| hasLocaleText | (value) | boolean | 文案（字符串或多语言）是否有内容 |
| LocaleInput / LocaleTextArea | 同 react-form-antd 字段，另可传 languages | - | 多语言文案表单字段 |
| LocaleTextControl | value, onChange, placeholder, multiline, compact, languages | - | 非表单场景的多语言输入控件 |
| LocaleTextProvider | languages, children | - | 给内部的 LocaleInput / LocaleTextControl 统一下发 languages（FormCreator 已内置） |

`SchemaRenderer` 创建表单时按当前 `locale` 传入表单级 `rules`，让内置 `TEL` / `EMAIL` / `LEN` 的错误提示随语言切换（`@kne/react-form` 内置提示为中文）；业务通过 `preset` 覆盖了同名规则时不替换，`formProps.rules` 优先级最高。`SchemaRendererInner` 嵌在外部表单中，规则由外部表单决定。

`schemaToDataSchema(schema, { locale, languages })` 与 `formatFieldDisplayValue(field, value, { formatMessage, locale, languages })` 也接受 `locale` / `languages`，回退规则同上。

#### 区块类型

| kind | 说明 | 主要参数 |
|------|------|----------|
| formInfo | 表单信息区块 | title, subtitle, column, gap, bordered, list, **blocks** |
| list | 动态列表 | name, title, important, bordered, maxLength, list, **itemBlocks** |
| tableList | 表格列表 | name, title, bordered, maxLength, list（不支持子模块） |
| editableList | 行内编辑列表（`@kne/form-info` EditableList）：每条只读摘要展示，点击编辑后单独表单填写、保存写回；父表单只注册一个字段，数据量大不卡顿 | name, title, column（编辑态列数）, bordered, addText, **addPosition**（`bottom` 底部追加 \| `top` 标题右侧插入首项 \| `both`，默认 `bottom`）, minLength, maxLength, list, **itemBlocks** |
| object | 对象分组 | name, title, column, gap, bordered, list（字段名渲染为 `name.field`）, **blocks** |
| choice | 选项分支 | title, **mode**(`single`\|`multiple`), **minLength** / **maxLength**（仅多选：最少/最多选几项）, selectorName, selectorInData, options[{ title, list, **blocks** }] |
| multiField | 同类型多值 | name, label, fieldType, addText（不支持子模块） |
| matrixScale | 矩阵量表（`@kne/form-info` MatrixScale）：每行共用同一 `fieldType` | name, title, **rowTitle**, **rowTitleWidth**, fieldType（默认 RadioGroup）, **layout**（由 fieldType 与 columns 自动推断，无需配置：RadioGroup/CheckboxGroup → `options`；其他类型有 columns → `columns`，否则 `field`）, rule（如 `REQ`）, **rows**`[{ label, name }]`, **options** / **columns**（可带 `width` / `span` / `min`，对齐 table-view）；不支持子模块 |
| steps | 步骤表单 | title, subtitle, bordered, showLastSubmit（最后一步是否显示提交按钮，默认 true；与外层 `showSubmit` 无关；兼容旧字段 `autoStep` / `advanceOnSubmit`；内嵌提交按钮为圆角）, stepsStyle（`default` 完整步骤条 / `focus` 突出当前步骤标题与分段进度）, items[{ title, column, list, **blocks** }] |

`choice`：顶部同一条选项 UI；`single` 只挂载当前选项内容，`multiple` 平铺所有选中项。多选时可配置 `minLength` / `maxLength` 限制最少、最多选择几个（提交时校验；达到上限后未选项禁用）。JSON Schema 的 oneOf/anyOf 可分别映射为 `mode: 'single'/'multiple'`。`allOf` 无需独立 kind，展开为多个 sibling blocks 即可。

兼容旧版：若仅有顶层 `list` 且无 `blocks`，会自动迁移为一个 `formInfo` 区块。

#### 字段类型

基础：Input、TextArea、TagInput、InputNumber、Switch、Checkbox、DatePicker、Rate、Slider  
选择：Select、Cascader、TreeSelect、RadioGroup、CheckboxGroup、RadioGroupOther、CheckboxGroupOther、SuperSelect、SuperSelectPlus

`TagInput` 值为 `string[]`，基于 `@kne/react-form-antd@>=4.1.15`（回车/空格分词添加标签）。

`RadioGroup` / `CheckboxGroup` / `RadioGroupOther` / `CheckboxGroupOther` 的 `props` 额外支持（透传 `@kne/react-form-antd@>=4.1.14`）：

| 属性 | 类型 | 说明 |
|------|------|------|
| inline | boolean | 编辑器侧「横向排列」；渲染时若未开 `block` 且 `inline=false`，沿用纵向兜底 |
| modern | boolean | 新版序号色块样式 |
| block | boolean | 块级纵向占满选项 |
| indexType | `'letter'\|'number'\|'check'` | 仅 `modern` 时生效；默认字母 |
| otherOption | `{ label?, value? }` | 仅 Other：自定义「其他」选项文案/值（默认 value=`other`） |
| otherProps | object | 仅 Other：选中「其他」后 TextArea 的 props（如 `placeholder`） |

Other 字段提交值为 `{ value, other? }`（单选 `value` 为字符串，多选为数组）。

#### 工具方法

- `createBlock(kind)` / `createStep()` / `createChoiceOption()` / `normalizeSchema(schema)`
- `schemaToDataSchema(schema)` 根据搭建 Schema 生成**提交数据**的 JSON Schema（见下节）
- `SchemaContent` / `SchemaContentInner` 按 Schema + 字段 `valueSchema` 只读展示提交数据
- `preset({ rules, fields })` 一次注册扩展规则与填写项（推荐）
- `parseRuleString(rule)` / `buildRuleString(config)` 校验规则字符串解析/组装

#### schemaToDataSchema

将搭建 Schema 转为描述表单提交数据形状的 JSON Schema（`type: 'object'`）。

```js
import { schemaToDataSchema } from '@kne/form-creator';

const dataSchema = schemaToDataSchema(schema);
// dataSchema.properties / required / oneOf|anyOf（choice）
```

| 搭建块 | 提交数据形状 |
|--------|----------------|
| formInfo | 字段摊平进当前 object |
| object | `properties[name]` = nested object（字段名为相对 name） |
| list / tableList / editableList | `properties[name]` = array of object |
| multiField | `properties[name]` = array，元素为 `fieldType` 的 valueSchema |
| matrixScale | `properties[name]` = object：options/field 时每行一个属性；columns 时每行嵌套 object（列为格子） |
| steps | 各 step 字段/子块并入当前层 |
| choice（single） | `oneOf`：每支含 selector `const` + 该 option 字段 |
| choice（multiple） | 当前层 selector 为数组 + `anyOf` 各 option 字段支 |

说明：

- **hidden 字段仍进入** data schema（可提交）
- 配置了 `visibleWhen` 的字段不进入 `required`，`description` 追加条件说明（按 `options.locale` 输出中文或英文）
- 字段值类型来自 registry 的 `valueSchema`；`rule` 含 `REQ` 时写入父 object 的 `required`（choice 支内同样生效）
- 扩展字段在 `preset` / `registerField` 中声明 `valueSchema`（对象或 `(field) => schema`）；未声明则回退 `{ type: 'string' }`

#### preset（推荐）

应用入口调用一次，同时完成：

1. **运行时校验**：合并进 `@kne/react-form-antd` 的 `RULES`
2. **编辑器规则面板**：写入「填写规则」勾选列表
3. **扩展填写项**：注册到字段类型 registry

内置规则 `REQ` / `TEL` / `EMAIL` 已内置，无需重复配置；传入同名 key 可覆盖运行时规则并更新编辑器 label。

```js
import { preset } from '@kne/form-creator';
import { Rate, Slider } from '@kne/react-form-antd';

preset({
  rules: {
    ID_CARD: {
      label: '身份证格式',
      reg: /^\d{17}[\dXx]$/,
      message: '%s格式不正确'
    },
    RATE_MIN: {
      label: '评分至少3星',
      validator: value => ({
        result: Number(value) >= 3,
        errMsg: Number(value) >= 3 ? '' : '评分至少 3 星'
      })
    }
  },
  fields: {
    Rate: {
      label: '评分',
      groupName: '评价组件',
      component: Rate,
      defaultProps: { count: 5 },
      propsSchema: [
        { name: 'count', label: '星星总数', type: 'number', min: 1, max: 10, defaultValue: 5 }
      ]
    }
  }
});
```

| 配置 | 类型 | 说明 |
|------|------|------|
| `rules` | `Record<string, RuleDef>` | key 为规则 token；`RuleDef` 含 `label` + `reg/message` 或 `validator` |
| `fields` | `Record<string, FieldDef>` | key 为字段 type；见下方 FieldDef |

**FieldDef** 常用字段：`label`、`component`、`groupName`、`defaultProps`、`propsSchema`、`valueSchema`、`formatDisplayValue`、`hasOptions`、`hasFieldProps` 等。

- `valueSchema`：该类型**提交值**的 JSON Schema 片段；可为对象，或 `(field) => schema`（可按 props 细化）。供 `schemaToDataSchema` 与 **SchemaContent 预览**使用；缺省回退 `{ type: 'string' }`。
  - `type`：`string` / `number` / `boolean` / `object` / `array`
  - `format`（可选）：`date` / `month` / `week` / `time` / `date-time` / `year` / `quarter` / `password` / `color` / `json`
  - `display`（可选）：`option`（取 label）/ `phone` / `file`（`components-core:File@FileLink`，图片用 `components-core:Image` 缩略图）/ `typed-date-range` / `date-to-today` / `html` / `money`
- `formatDisplayValue`：`(value, field, { formatMessage }) => string`，有则覆盖 `valueSchema` 默认预览。

扩展填写项时，用 `fields` 内的 `propsSchema` 声明可编辑的额外参数（写入字段 `props`），编辑器会按声明自动生成「填写项设置」表单：

```js
fields: {
  Rate: {
    label: '评分',
    component: Rate,
    valueSchema: { type: 'number' },
    propsSchema: [
      { name: 'count', label: '星星总数', type: 'number', min: 1, max: 10, defaultValue: 5 }
    ]
  },
  Slider: {
    label: '滑块',
    component: Slider,
    valueSchema: { type: 'number' },
    defaultProps: { min: 0, max: 100, step: 1 },
    propsSchema: [
      { name: 'min', label: '最小值', type: 'number', defaultValue: 0 },
      { name: 'max', label: '最大值', type: 'number', defaultValue: 100 },
      { name: 'step', label: '步长', type: 'number', min: 0, defaultValue: 1 },
      {
        name: 'tooltipPlacement',
        label: '提示位置',
        type: 'select',
        defaultValue: 'top',
        options: [
          { label: '上', value: 'top' },
          { label: '下', value: 'bottom' }
        ]
      },
      { name: 'dots', label: '显示刻度点', type: 'boolean' }
    ]
  }
}
```

#### 扩展组件与校验（示例见「扩展组件与校验规则」）

使用 `preset({ rules, fields })` 即可，无需再单独调用 react-form-antd 的 `preset`。

`propsSchema` 项约定：

| 字段 | 说明 |
|------|------|
| name | 写入 `field.props` 的键名 |
| label | 编辑器展示名 |
| type | `string` \| `number` \| `boolean` \| `select` |
| placeholder | 输入提示（string/number/select） |
| defaultValue | 缺省值 |
| min / max | `type=number` 时的范围 |
| options | `type=select` 的选项 `{ label, value }[]` |

有 `propsSchema` 时会自动开启 `hasFieldProps`，无需再手写开关。

# JSONEditor

### 概述

JSON数据编辑器，支持代码编辑与预览切换，可作为表单字段使用。


### 示例

#### 示例代码

- 基础用法
- 使用 JSONEditor.Field 直接渲染 JSON 编辑器，支持代码编辑和预览切换
- _JSONEditor(@components/JSONEditor),antd(antd)

```jsx
const { default: JSONEditor } = _JSONEditor;
const { Flex, Card, Space, Typography, Divider } = antd;
const { useState } = React;
const { Title } = Typography;

const initData = JSON.stringify(
  {
    name: '张三',
    department: '技术部',
    position: '高级前端工程师',
    skills: ['React', 'TypeScript', 'Node.js'],
    contact: {
      email: 'zhangsan@example.com',
      phone: '138-0000-0001'
    }
  },
  null,
  2
);

const BaseExample = () => {
  const [content, setContent] = useState(initData);

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Title level={4}>基础JSON编辑器</Title>
          <JSONEditor.Field value={content} onChange={setContent} />
          <Divider orientation="left">数据预览</Divider>
          <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 6 }}>
            <pre style={{ margin: 0 }}>{content}</pre>
          </div>
        </Space>
      </Card>
    </Flex>
  );
};

render(<BaseExample />);

```

- 在Form中使用
- 作为表单字段嵌入 FormInfo 表单中，自动绑定数据
- _JSONEditor(@components/JSONEditor),antd(antd),remoteLoader(@kne/remote-loader)

```jsx
const { createWithRemoteLoader } = remoteLoader;
const { default: JSONEditor } = _JSONEditor;
const { Flex, Card, Space, Typography } = antd;
const { Title } = Typography;

const initContent = JSON.stringify(
  {
    projectName: '智能办公平台',
    version: '2.1.0',
    features: ['权限管理', '数据看板', '消息通知'],
    config: {
      theme: 'dark',
      language: 'zh-CN',
      pageSize: 20
    }
  },
  null,
  2
);

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules }) => {
  const [FormInfo] = remoteModules;
  const { Form } = FormInfo;
  const { Input } = FormInfo.fields;

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Title level={4}>在Form中使用JSONEditor</Title>
          <Form data={{ name: '项目配置', content: initContent }}>
            <FormInfo
              column={1}
              list={[
                <Input name="name" label="配置名称" rule="REQ" />,
                <JSONEditor name="content" label="配置内容" />
              ]}
            />
          </Form>
        </Space>
      </Card>
    </Flex>
  );
});

render(<BaseExample />);

```

### API

|属性名|说明|类型|默认值|
|  ---  | --- | --- | --- |
|value|编辑器的JSON字符串值|string|-
|onChange|内容变化回调函数|function(value: string)|-

#### JSONEditor.Field

直接使用的不带表单装饰器的纯UI组件，需手动传入 `value` 和 `onChange`。

#### JSONEditor（默认导出）

通过 `createWithRemoteLoader` 包装的表单字段组件，在 FormInfo 表单中使用时自动通过 `useDecorator` 绑定表单上下文，支持 `name`、`label`、`rule` 等表单字段属性。

# JSONSchemaForm

### 概述

#### 项目概述

`@kne/jsonschema-form` 将 **JSON Schema** 转换为 `@kne/form-creator` Schema，并用 `SchemaRenderer` 渲染可提交表单。v1 以 form-creator 为唯一渲染层，不再在本包内手写字段与 GroupList。

#### 主要特性

- **结构映射**：嵌套 `object` → `object` 模块；对象数组 → `list` + `itemBlocks`；标量数组 → `multiField`
- **分支能力**：`oneOf` → `choice`（单选），`anyOf` → `choice`（多选）
- **组合与引用**：`allOf` 合并属性；同文档 `$ref`（`#/$defs`、`#/definitions`）内联
- **字段增强**：`format` 自动映射类型/规则；`x-widget` / `ui:widget` 自定义组件；`x-props` 透传 props
- **双入口**：组件 `JSONSchemaForm` 直接渲染，或 `jsonSchemaToFormCreatorSchema` 只做转换

#### 使用场景

- 后端下发 JSON Schema，前端需要快速生成 Ant Design 表单
- 已有 form-creator 生态，希望用标准 JSON Schema 驱动同一套渲染
- 调试 / 中间层需要查看「JSON Schema → form-creator Schema」转换结果


### 示例(全屏)

#### 示例代码

- 基础简历表单
- JSON Schema 含嵌套 object、array→list/itemBlocks、标量数组→multiField；左侧 Schema、右侧表单预览
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: JSONSchemaForm } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { message, Flex, Typography } = antd;

const resumeSchema = {
  title: '个人简历',
  description: '请填写完整的求职简历信息',
  type: 'object',
  required: ['name', 'gender', 'phone'],
  properties: {
    name: { type: 'string', title: '姓名', default: '张三' },
    gender: { type: 'string', title: '性别', enum: ['男', '女'], default: '男' },
    phone: { type: 'string', title: '手机号', format: 'tel' },
    email: { type: 'string', title: '邮箱', format: 'email' },
    age: { type: 'integer', title: '年龄', minimum: 16, maximum: 65 },
    isPLA: { type: 'boolean', title: '是否党员', default: false },
    desc: {
      type: 'string',
      title: '个人简介',
      minLength: 0,
      maxLength: 500,
      'x-textarea': true
    },
    education: {
      type: 'array',
      title: '教育经历',
      minItems: 1,
      'x-addText': '添加教育经历',
      items: {
        type: 'object',
        required: ['schoolName'],
        properties: {
          schoolName: { type: 'string', title: '学校名称' },
          type: { type: 'string', title: '招生类型', enum: ['统招', '非统招'] },
          major: { type: 'string', title: '专业' },
          time: {
            type: 'object',
            title: '就读时间',
            properties: {
              startTime: { type: 'string', title: '开始时间', format: 'date' },
              endTime: { type: 'string', title: '结束时间', format: 'date' }
            }
          },
          description: { type: 'string', title: '在校表现', maxLength: 500 }
        }
      }
    },
    language: {
      type: 'array',
      title: '语言能力',
      items: { type: 'string' },
      'x-addText': '添加语言'
    }
  }
};

const panelStyle = { flex: '1 1 360px', minWidth: 320 };

const BaseExample = () => {
  return (
    <Flex gap={16} align="flex-start" wrap="wrap">
      <Flex vertical gap={8} style={panelStyle}>
        <Typography.Text strong>JSON Schema</Typography.Text>
        <JsonView data={resumeSchema} theme="light" collapsedFrom={2} searchable={false} />
      </Flex>
      <Flex vertical gap={8} style={panelStyle}>
        <Typography.Text strong>表单预览</Typography.Text>
        <JSONSchemaForm
          schema={resumeSchema}
          column={2}
          gap={24}
          onSubmit={async data => {
            console.log('resume submit', data);
            message.success('简历已提交（详见控制台）');
          }}
        />
      </Flex>
    </Flex>
  );
};

render(<BaseExample />);

```

- oneOf / anyOf 选项分支
- oneOf / anyOf 选项分支 + allOf 合并公共字段；左侧 Schema、右侧表单预览
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: JSONSchemaForm } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { message, Flex, Typography } = antd;

const schema = {
  title: '客户开户',
  type: 'object',
  required: ['customerType'],
  properties: {
    customerType: {
      title: '客户类型',
      description: 'oneOf：只能选择一种客户类型',
      oneOf: [
        {
          title: '企业客户',
          type: 'object',
          required: ['companyName'],
          properties: {
            companyName: { type: 'string', title: '公司名称' },
            creditCode: { type: 'string', title: '统一社会信用代码' },
            contact: { type: 'string', title: '联系人', format: 'tel' }
          }
        },
        {
          title: '个人客户',
          type: 'object',
          required: ['idName'],
          properties: {
            idName: { type: 'string', title: '姓名' },
            idNo: { type: 'string', title: '证件号' }
          }
        }
      ]
    },
    tags: {
      title: '附加服务',
      description: 'anyOf：可同时选择多项服务包',
      anyOf: [
        {
          title: '发票服务',
          type: 'object',
          properties: {
            invoiceTitle: { type: 'string', title: '发票抬头' }
          }
        },
        {
          title: '邮寄服务',
          type: 'object',
          properties: {
            address: { type: 'string', title: '邮寄地址' }
          }
        }
      ]
    }
  },
  allOf: [
    {
      properties: {
        agreement: {
          type: 'boolean',
          title: '同意开户协议',
          default: false
        }
      },
      required: ['agreement']
    },
    {
      properties: {
        openDate: { type: 'string', title: '期望开户日期', format: 'date' },
        accountManager: { type: 'string', title: '客户经理工号' },
        remark: {
          type: 'string',
          title: '备注',
          maxLength: 200,
          'x-textarea': true
        }
      }
    }
  ]
};

const panelStyle = { flex: '1 1 360px', minWidth: 320 };

const BaseExample = () => {
  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        <Typography.Text code>oneOf</Typography.Text> → choice 单选；{' '}
        <Typography.Text code>anyOf</Typography.Text> → choice 多选；{' '}
        <Typography.Text code>allOf</Typography.Text> 合并公共字段（协议、开户日期、备注等）到同一表单。
      </Typography.Paragraph>
      <Flex gap={16} align="flex-start" wrap="wrap">
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>JSON Schema</Typography.Text>
          <JsonView data={schema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>表单预览</Typography.Text>
          <JSONSchemaForm
            schema={schema}
            onSubmit={data => {
              console.log('choice submit', data);
              message.success('提交成功');
            }}
          />
        </Flex>
      </Flex>
    </Flex>
  );
};

render(<BaseExample />);

```

- format 与自定义 widget
- format 自动映射字段类型/规则；x-widget / ui:widget 指定字段组件；左侧 Schema、右侧表单预览
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: JSONSchemaForm } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { message, Flex, Typography } = antd;

const schema = {
  title: '联系与日程',
  type: 'object',
  required: ['email', 'mobile'],
  properties: {
    email: { type: 'string', title: '工作邮箱', format: 'email' },
    mobile: { type: 'string', title: '手机号', format: 'tel' },
    birthday: { type: 'string', title: '出生日期', format: 'date' },
    interviewAt: {
      type: 'string',
      title: '面试时间',
      format: 'date-time'
    },
    website: { type: 'string', title: '个人主页', format: 'uri' },
    score: {
      type: 'integer',
      title: '自评分数',
      minimum: 1,
      maximum: 10,
      'ui:widget': 'InputNumber'
    },
    remark: {
      type: 'string',
      title: '备注',
      maxLength: 200,
      'x-widget': 'TextArea',
      'x-props': { placeholder: '补充说明（x-widget=TextArea）' }
    }
  }
};

const panelStyle = { flex: '1 1 360px', minWidth: 320 };

const BaseExample = () => {
  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        format 映射规则/组件；可用 <Typography.Text code>x-widget</Typography.Text> /{' '}
        <Typography.Text code>ui:widget</Typography.Text> 覆盖字段类型，
        <Typography.Text code>x-props</Typography.Text> 透传组件 props。
      </Typography.Paragraph>
      <Flex gap={16} align="flex-start" wrap="wrap">
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>JSON Schema</Typography.Text>
          <JsonView data={schema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>表单预览</Typography.Text>
          <JSONSchemaForm
            schema={schema}
            column={2}
            onSubmit={data => {
              console.log('format submit', data);
              message.success('校验通过并已提交');
            }}
          />
        </Flex>
      </Flex>
    </Flex>
  );
};

render(<BaseExample />);

```

- $ref 与 allOf
- 同文档 $defs/$ref 内联展开；allOf 合并 properties 与 required；左侧 Schema、右侧表单预览
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: JSONSchemaForm } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { message, Flex, Typography } = antd;

const schema = {
  title: '收货信息',
  type: 'object',
  required: ['receiver'],
  properties: {
    receiver: { $ref: '#/$defs/personName' },
    phone: { $ref: '#/$defs/mobile' },
    region: { $ref: '#/definitions/region' }
  },
  allOf: [
    {
      properties: {
        city: { type: 'string', title: '城市' }
      },
      required: ['city']
    },
    {
      properties: {
        detail: { type: 'string', title: '详细地址', maxLength: 120 }
      }
    }
  ],
  $defs: {
    personName: { type: 'string', title: '收货人' },
    mobile: { type: 'string', title: '联系电话', format: 'tel' }
  },
  definitions: {
    region: {
      type: 'string',
      title: '所在地区',
      enum: ['华东', '华北', '华南', '西南']
    }
  }
};

const panelStyle = { flex: '1 1 360px', minWidth: 320 };

const BaseExample = () => {
  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        同文档 <Typography.Text code>$ref</Typography.Text>（$defs / definitions）会内联展开；
        <Typography.Text code>allOf</Typography.Text> 会合并属性与必填后再生成表单。
      </Typography.Paragraph>
      <Flex gap={16} align="flex-start" wrap="wrap">
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>JSON Schema</Typography.Text>
          <JsonView data={schema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>表单预览</Typography.Text>
          <JSONSchemaForm
            schema={schema}
            onSubmit={data => {
              console.log('ref/allOf submit', data);
              message.success('提交成功');
            }}
          />
        </Flex>
      </Flex>
    </Flex>
  );
};

render(<BaseExample />);

```

- 仅转换 Schema
- jsonSchemaToFormCreatorSchema 转换结果；左侧 JSON Schema 输入、右侧 form-creator Schema 输出
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { jsonSchemaToFormCreatorSchema } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { Flex, Typography, Button, message } = antd;
const { useMemo, useState } = React;

const sourceSchema = {
  title: '演示转换',
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', title: '姓名' },
    tags: { type: 'array', title: '标签', items: { type: 'string' } },
    profile: {
      type: 'object',
      title: '档案',
      properties: {
        city: { type: 'string', title: '城市' }
      }
    }
  }
};

const panelStyle = { flex: '1 1 360px', minWidth: 320 };

const BaseExample = () => {
  const creatorSchema = useMemo(() => jsonSchemaToFormCreatorSchema(sourceSchema, { column: 2, gap: 24 }), []);
  const [copied, setCopied] = useState(false);

  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        仅调用 <Typography.Text code>jsonSchemaToFormCreatorSchema</Typography.Text>
        ，得到可交给 form-creator <Typography.Text code>SchemaRenderer</Typography.Text> 的 Schema。
      </Typography.Paragraph>
      <Flex gap={8}>
        <Button
          type="primary"
          onClick={async () => {
            const text = JSON.stringify(creatorSchema, null, 2);
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              message.success('已复制转换结果');
            } catch (e) {
              console.log(text);
              message.info('已输出到控制台');
            }
          }}
        >
          复制转换结果
        </Button>
        {copied ? <Typography.Text type="success">已复制</Typography.Text> : null}
      </Flex>
      <Flex gap={16} align="flex-start" wrap="wrap">
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>JSON Schema（输入）</Typography.Text>
          <JsonView data={sourceSchema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>form-creator Schema（输出）</Typography.Text>
          <JsonView data={creatorSchema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
      </Flex>
    </Flex>
  );
};

render(<BaseExample />);

```

- 超复杂综合场景
- 企业项目立项：$ref/allOf、嵌套 object、list+itemBlocks、multiField、oneOf/anyOf、format/x-widget 等能力同屏演示
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: JSONSchemaForm } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { message, Flex, Typography, Divider } = antd;
const { useState } = React;

/** 企业项目立项 — 覆盖 $ref、allOf、嵌套 object、list/itemBlocks、multiField、oneOf、anyOf、format、x-widget 等 */
const complexSchema = {
  title: '企业项目立项申请',
  description: '综合演示 JSON Schema 到 form-creator 的完整转换能力',
  type: 'object',
  required: ['projectName', 'applicant', 'contact'],
  allOf: [
    {
      properties: {
        compliance: {
          type: 'boolean',
          title: '已阅读并同意合规条款',
          default: false
        }
      },
      required: ['compliance']
    },
    {
      properties: {
        riskLevel: {
          type: 'string',
          title: '风险等级',
          enum: ['低', '中', '高'],
          default: '中'
        }
      }
    }
  ],
  properties: {
    projectName: {
      type: 'string',
      title: '项目名称',
      minLength: 2,
      maxLength: 80,
      default: '智能客服平台升级'
    },
    projectCode: { $ref: '#/$defs/projectCode' },
    priority: {
      type: 'string',
      title: '优先级',
      enum: ['P0', 'P1', 'P2', 'P3'],
      enumNames: ['紧急', '高', '中', '低'],
      default: 'P1'
    },
    budget: {
      type: 'number',
      title: '预算（万元）',
      minimum: 0,
      maximum: 9999,
      default: 120
    },
    launchDate: { type: 'string', title: '计划上线日期', format: 'date' },
    reviewAt: { type: 'string', title: '评审时间', format: 'date-time' },
    wikiUrl: { type: 'string', title: '方案文档', format: 'uri' },
    applicant: { $ref: '#/$defs/person' },
    contact: {
      type: 'object',
      title: '业务对接人',
      required: ['name', 'mobile'],
      properties: {
        name: { type: 'string', title: '姓名', default: '王芳' },
        mobile: { type: 'string', title: '手机号', format: 'tel' },
        email: { type: 'string', title: '邮箱', format: 'email' },
        region: { $ref: '#/definitions/region' }
      }
    },
    teamMembers: {
      type: 'array',
      title: '团队成员',
      minItems: 1,
      maxItems: 20,
      'x-addText': '添加成员',
      items: {
        type: 'object',
        required: ['name', 'role'],
        properties: {
          name: { type: 'string', title: '姓名' },
          role: {
            type: 'string',
            title: '角色',
            enum: ['产品', '前端', '后端', '测试', '设计', '运维']
          },
          allocation: {
            type: 'integer',
            title: '投入比例（%）',
            minimum: 1,
            maximum: 100,
            default: 50
          },
          skills: {
            type: 'array',
            title: '技能标签',
            items: { type: 'string' },
            'x-addText': '添加技能'
          },
          profile: {
            type: 'object',
            title: '成员档案',
            properties: {
              years: { type: 'integer', title: '工作年限', minimum: 0, maximum: 40 },
              level: {
                type: 'string',
                title: '职级',
                enum: ['初级', '中级', '高级', '专家']
              },
              intro: {
                type: 'string',
                title: '简介',
                maxLength: 200,
                'x-textarea': true
              }
            }
          }
        }
      }
    },
    techStack: {
      type: 'array',
      title: '技术栈',
      items: { type: 'string' },
      'x-addText': '添加技术'
    },
    deliveryMode: {
      title: '交付模式（oneOf）',
      description: '选择一种交付方式并填写对应字段',
      oneOf: [
        {
          title: '敏捷迭代',
          type: 'object',
          required: ['sprintWeeks'],
          properties: {
            sprintWeeks: {
              type: 'integer',
              title: '迭代周数',
              minimum: 1,
              maximum: 4,
              default: 2
            },
            ceremonies: {
              type: 'string',
              title: '仪式说明',
              'x-widget': 'TextArea',
              'x-props': { rows: 2, placeholder: '站会、评审、回顾…' }
            }
          }
        },
        {
          title: '瀑布交付',
          type: 'object',
          required: ['signOffDept'],
          properties: {
            milestones: {
              type: 'string',
              title: '里程碑计划',
              maxLength: 500,
              'x-textarea': true
            },
            signOffDept: { type: 'string', title: '验收部门' }
          }
        },
        {
          title: '混合模式',
          type: 'object',
          properties: {
            agileRatio: {
              type: 'integer',
              title: '敏捷占比（%）',
              minimum: 0,
              maximum: 100,
              'ui:widget': 'InputNumber'
            },
            waterfallRatio: {
              type: 'integer',
              title: '瀑布占比（%）',
              minimum: 0,
              maximum: 100,
              'ui:widget': 'InputNumber'
            }
          }
        }
      ]
    },
    addons: {
      title: '附加服务（anyOf）',
      description: '可同时勾选多项增值服务',
      anyOf: [
        {
          title: '安全审计',
          type: 'object',
          properties: {
            auditLevel: {
              type: 'string',
              title: '审计等级',
              enum: ['L1-基础', 'L2-标准', 'L3-增强']
            },
            pentest: { type: 'boolean', title: '含渗透测试', default: false }
          }
        },
        {
          title: '培训支持',
          type: 'object',
          properties: {
            trainingHours: { type: 'integer', title: '培训课时', minimum: 1 },
            audience: { type: 'string', title: '培训对象' }
          }
        },
        {
          title: '运维托管',
          type: 'object',
          properties: {
            sla: { type: 'string', title: 'SLA 等级', enum: ['99.5%', '99.9%', '99.99%'] },
            onCall: { type: 'boolean', title: '7×24 值守', default: true }
          }
        }
      ]
    },
    remark: {
      type: 'string',
      title: '补充说明',
      maxLength: 500,
      'x-widget': 'TextArea',
      'x-props': { rows: 4, placeholder: '其它需要审批委知晓的信息' }
    }
  },
  $defs: {
    projectCode: {
      type: 'string',
      title: '项目编号',
      default: 'PRJ-2026'
    },
    person: {
      type: 'object',
      title: '申请人信息',
      required: ['name', 'dept'],
      properties: {
        name: { type: 'string', title: '姓名', default: '李四' },
        dept: { type: 'string', title: '所属部门', default: '数字化中心' },
        employeeNo: { type: 'string', title: '工号', default: 'EMP10086' }
      }
    }
  },
  definitions: {
    region: {
      type: 'string',
      title: '所在区域',
      enum: ['华东', '华北', '华南', '西南', '海外']
    }
  }
};

const panelStyle = { flex: '1 1 420px', minWidth: 360 };

const ComplexExample = () => {
  const [result, setResult] = useState(null);

  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        综合场景：根级 formInfo 字段 + <Typography.Text code>$ref</Typography.Text> /{' '}
        <Typography.Text code>allOf</Typography.Text> + 嵌套 object + 列表内 object/multiField +{' '}
        <Typography.Text code>oneOf</Typography.Text> / <Typography.Text code>anyOf</Typography.Text> + 多种 format 与
        widget。
      </Typography.Paragraph>
      <Flex gap={16} align="flex-start" wrap="wrap">
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>JSON Schema</Typography.Text>
          <JsonView data={complexSchema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
        <Flex vertical gap={8} style={{ ...panelStyle, flex: '1 1 480px' }}>
          <Typography.Text strong>表单预览</Typography.Text>
          <JSONSchemaForm
            schema={complexSchema}
            column={2}
            gap={24}
            onSubmit={async data => {
              setResult(data);
              console.log('complex submit', data);
              message.success('立项申请已提交（详见控制台与下方结果）');
            }}
          />
          {result ? (
            <>
              <Divider style={{ margin: '8px 0' }} />
              <Typography.Text strong>提交结果</Typography.Text>
              <JsonView data={result} theme="light" collapsedFrom={2} searchable={false} />
            </>
          ) : null}
        </Flex>
      </Flex>
    </Flex>
  );
};

render(<ComplexExample />);

```

- 超多层列表嵌套
- 多级 array/object 嵌套至讨论/回复/提及/链接；左侧 Schema、右侧带初始数据的表单
- _JsonschemaForm(@components/JSONSchemaForm)[import * as _JsonschemaForm from "@components/JSONSchemaForm"],_JsonView(@kne/json-view)[import * as _JsonView from "@kne/json-view"],(@kne/json-view/dist/index.css)[import "@kne/json-view/dist/index.css"],(@kne/form-creator/dist/index.css)[import "@kne/form-creator/dist/index.css"],(@kne/form-info/dist/index.css)[import "@kne/form-info/dist/index.css"],antd(antd)[import antd from "antd"]

```jsx
const { default: JSONSchemaForm } = _JsonschemaForm;
const { default: JsonView } = _JsonView;
const { Flex, Typography, Alert, message } = antd;

/** 部门 → … → 批注 → 讨论 → 回复 → 提及 → 链接 */
const nestedDeepSchema = {
  title: '组织架构',
  description: '多级 array / object 嵌套，用于验证深层 list 与 itemBlocks 渲染',
  type: 'object',
  properties: {
    departments: {
      type: 'array',
      title: '部门',
      minItems: 1,
      'x-addText': '添加部门',
      items: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', title: '部门名称' },
          teams: {
            type: 'array',
            title: '下属小组',
            minItems: 1,
            'x-addText': '添加小组',
            items: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string', title: '小组名称' },
                members: {
                  type: 'array',
                  title: '小组成员',
                  minItems: 1,
                  'x-addText': '添加成员',
                  items: {
                    type: 'object',
                    required: ['name'],
                    properties: {
                      name: { type: 'string', title: '姓名' },
                      role: { type: 'string', title: '角色' },
                      contact: {
                        type: 'object',
                        title: '联系资料',
                        properties: {
                          email: { type: 'string', title: '邮箱', format: 'email' },
                          city: { type: 'string', title: '城市' }
                        }
                      },
                      tasks: {
                        type: 'array',
                        title: '任务明细',
                        'x-addText': '添加任务',
                        items: {
                          type: 'object',
                          required: ['title'],
                          properties: {
                            title: { type: 'string', title: '任务' },
                            note: {
                              type: 'string',
                              title: '备注',
                              maxLength: 200,
                              'x-textarea': true
                            },
                            steps: {
                              type: 'array',
                              title: '子步骤',
                              'x-addText': '添加步骤',
                              items: {
                                type: 'object',
                                required: ['name'],
                                properties: {
                                  name: { type: 'string', title: '步骤名' },
                                  checks: {
                                    type: 'array',
                                    title: '检查项',
                                    'x-addText': '添加检查项',
                                    items: {
                                      type: 'object',
                                      required: ['label'],
                                      properties: {
                                        label: { type: 'string', title: '检查点' },
                                        remarks: {
                                          type: 'array',
                                          title: '备注',
                                          'x-addText': '添加备注',
                                          items: {
                                            type: 'object',
                                            properties: {
                                              content: {
                                                type: 'string',
                                                title: '说明',
                                                maxLength: 300,
                                                'x-textarea': true
                                              },
                                              attachments: {
                                                type: 'array',
                                                title: '附件',
                                                'x-addText': '添加附件',
                                                items: {
                                                  type: 'object',
                                                  required: ['name'],
                                                  properties: {
                                                    name: { type: 'string', title: '附件名称' },
                                                    files: {
                                                      type: 'array',
                                                      title: '文件',
                                                      'x-addText': '添加文件',
                                                      items: {
                                                        type: 'object',
                                                        required: ['fileName'],
                                                        properties: {
                                                          fileName: { type: 'string', title: '文件名' },
                                                          revisions: {
                                                            type: 'array',
                                                            title: '修订记录',
                                                            'x-addText': '添加修订',
                                                            items: {
                                                              type: 'object',
                                                              required: ['version'],
                                                              properties: {
                                                                version: { type: 'string', title: '版本号' },
                                                                summary: {
                                                                  type: 'string',
                                                                  title: '变更摘要',
                                                                  maxLength: 120,
                                                                  'x-textarea': true
                                                                },
                                                                annotations: {
                                                                  type: 'array',
                                                                  title: '批注',
                                                                  'x-addText': '添加批注',
                                                                  items: {
                                                                    type: 'object',
                                                                    properties: {
                                                                      author: { type: 'string', title: '批注人' },
                                                                      text: {
                                                                        type: 'string',
                                                                        title: '批注内容',
                                                                        maxLength: 200,
                                                                        'x-textarea': true
                                                                      },
                                                                      threads: {
                                                                        type: 'array',
                                                                        title: '讨论',
                                                                        'x-addText': '添加讨论',
                                                                        items: {
                                                                          type: 'object',
                                                                          required: ['topic'],
                                                                          properties: {
                                                                            topic: { type: 'string', title: '主题' },
                                                                            replies: {
                                                                              type: 'array',
                                                                              title: '回复',
                                                                              'x-addText': '添加回复',
                                                                              items: {
                                                                                type: 'object',
                                                                                required: ['content'],
                                                                                properties: {
                                                                                  content: {
                                                                                    type: 'string',
                                                                                    title: '回复内容',
                                                                                    maxLength: 200,
                                                                                    'x-textarea': true
                                                                                  },
                                                                                  mentions: {
                                                                                    type: 'array',
                                                                                    title: '提及',
                                                                                    'x-addText': '添加提及',
                                                                                    items: {
                                                                                      type: 'object',
                                                                                      required: ['user'],
                                                                                      properties: {
                                                                                        user: { type: 'string', title: '被提及人' },
                                                                                        links: {
                                                                                          type: 'array',
                                                                                          title: '链接',
                                                                                          'x-addText': '添加链接',
                                                                                          items: {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                              label: { type: 'string', title: '链接文案' },
                                                                                              url: {
                                                                                                type: 'string',
                                                                                                title: '链接地址',
                                                                                                format: 'uri'
                                                                                              }
                                                                                            }
                                                                                          }
                                                                                        }
                                                                                      }
                                                                                    }
                                                                                  }
                                                                                }
                                                                              }
                                                                            }
                                                                          }
                                                                        }
                                                                      }
                                                                    }
                                                                  }
                                                                }
                                                              }
                                                            }
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};

const defaultData = {
  departments: [
    {
      name: '研发中心',
      teams: [
        {
          name: '前端组',
          members: [
            {
              name: '张三',
              role: '工程师',
              contact: { email: 'zhangsan@example.com', city: '上海' },
              tasks: [
                {
                  title: '表单搭建',
                  note: '深层嵌套样式验收',
                  steps: [
                    {
                      name: '样式验收',
                      checks: [
                        {
                          label: '满宽色条',
                          remarks: [
                            {
                              content: '更深层级仍保持内容区宽度',
                              attachments: [
                                {
                                  name: '设计稿',
                                  files: [
                                    {
                                      fileName: 'layout-v3.pdf',
                                      revisions: [
                                        {
                                          version: 'v3.2',
                                          summary: '调整列表间距与色条',
                                          annotations: [
                                            {
                                              author: '李四',
                                              text: '更深层级仍保持内容区宽度',
                                              threads: [
                                                {
                                                  topic: '色条与间距',
                                                  replies: [
                                                    {
                                                      content: '建议统一为 4px 间距',
                                                      mentions: [
                                                        {
                                                          user: '王五',
                                                          links: [{ label: '设计规范', url: 'https://example.com/design' }]
                                                        }
                                                      ]
                                                    }
                                                  ]
                                                }
                                              ]
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};

const panelStyle = { flex: '1 1 420px', minWidth: 360 };

const NestedDeepExample = () => {
  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        message="超多层列表嵌套"
        description="JSON Schema 通过 array of object 逐级嵌套：部门 → 小组 → 成员 → 任务 → 子步骤 → 检查项 → 备注 → 附件 → 文件 → 修订 → 批注 → 讨论 → 回复 → 提及 → 链接。"
      />
      <Flex gap={16} align="flex-start" wrap="wrap">
        <Flex vertical gap={8} style={panelStyle}>
          <Typography.Text strong>JSON Schema</Typography.Text>
          <JsonView data={nestedDeepSchema} theme="light" collapsedFrom={2} searchable={false} />
        </Flex>
        <Flex vertical gap={8} style={{ ...panelStyle, flex: '1 1 480px' }}>
          <Typography.Text strong>表单预览</Typography.Text>
          <JSONSchemaForm
            schema={nestedDeepSchema}
            column={2}
            gap={24}
            formProps={{ data: defaultData }}
            onSubmit={data => {
              console.log('nested-deep submit', data);
              message.success('提交成功（详见控制台）');
            }}
          />
        </Flex>
      </Flex>
    </Flex>
  );
};

render(<NestedDeepExample />);

```

### API

#### JSONSchemaForm

将 JSON Schema 转为 form-creator Schema，并委托 `SchemaRenderer` 渲染。

##### 属性

| 属性名 | 类型 | 默认值 | 描述 |
|------|------|-------|------|
| schema | `object` | - | JSON Schema 根对象 |
| column | `number` | `2` | 转换时写入各模块的默认列数 |
| gap | `number` | `24` | 字段间距 |
| onSubmit | `(data, ...args) => any` | - | 提交回调（写入 `formProps.onSubmit`） |
| formProps | `object` | - | 透传给 SchemaRenderer / 底层 Form |
| rules | `object` | - | 额外校验规则，合并进 `formProps.rules` |
| footer | `ReactNode \| false` | - | `false` 隐藏操作区；传入节点时作为自定义 actions |
| actions | `ReactNode \| object \| false` | - | 同 form-creator `SchemaRenderer` 的 actions；`false` 隐藏操作区 |
| ...rest | `object` | - | 其余属性合并进 `formProps` |

#### jsonSchemaToFormCreatorSchema

纯函数：JSON Schema → `@kne/form-creator` Schema（含 `blocks`）。

##### 参数

| 参数名 | 类型 | 默认值 | 描述 |
|------|------|-------|------|
| jsonSchema | `object` | - | JSON Schema |
| options.column | `number` | `2` | 默认列数 |
| options.gap | `number` | `24` | 默认间距 |

##### 返回值

| 类型 | 描述 |
|------|------|
| `object` | form-creator Schema：`{ title, subtitle, column, gap, blocks, actions? }` |

#### 转换对照

| JSON Schema | form-creator |
|-------------|--------------|
| object 标量字段 | `formInfo` / `object` 的 `list` |
| 嵌套 object | `object`（可再挂 `blocks`） |
| array of object | `list` + `itemBlocks` |
| array of 标量 | `multiField` |
| oneOf | `choice`（`mode: 'single'`） |
| anyOf | `choice`（`mode: 'multiple'`） |
| allOf | 合并 `properties` / `required` 后再转 |
| 同文档 `$ref` | 内联展开 |
| format / x-widget / ui:widget | 字段类型与规则 |

#### resolveRef / mergeAllOf / fieldFromSchema

底层转换工具，一般无需直接使用；需要定制转换流水线时可单独导入。

| 导出 | 描述 |
|------|------|
| `resolveRef(schema, root)` | 解析同文档 `$ref` |
| `mergeAllOf(schema, root)` | 合并 `allOf` |
| `fieldFromSchema(name, schema, options?)` | 单个属性 → form-creator field |
| `FORMAT_FIELD_MAP` | format → 字段类型/规则映射表 |

# LiveComponentEditor

### 概述

#### 组件概述

LiveComponentEditor 是一个实时的组件编辑器，允许用户在运行时动态编辑和预览 React 组件。该组件提供了代码编辑、参数配置、作用域管理等功能，并支持多种布局模式。

#### 主要特性

- 实时代码编辑和预览
- 组件参数可视化配置
- 自定义作用域管理
- 三种布局模式：编辑器、混合、预览
- 支持 PlantUML 编码的数据存储
- 集成 FormInfo 进行参数管理
- 错误边界保护
- 支持 Antd 组件库集成
- 可扩展工具栏（toolbarExtra）
- 多站点文件管理（含 localStorage 适配、`siteActionsOpen` 本地自管站点）
- 混合模式源码双向定位（预览 ↔ 编辑器，`enableSourceLocate` 可关；`.live` 多文件可跨文件定位）
- 远程站点 AI 助手（当前选中远程站且 `info.aiEnabled` 时显示）
- 打开、编辑、预览 `.live` 包，并可生成下载 `.live` 文件
- 撤销、重做和历史记录，可用 `history` 关闭或换成自定义存储
- `readOnly` 只读查看，仍可预览、复制和下载
- 包内可放置 JSON、SVG 和图片，源码通过 `assets` 读取


#### 使用场景

适用于组件开发工具、在线代码编辑器、组件演示平台、教学工具等需要实时编辑和预览 React 组件的场景。

### 示例(全屏)

#### 示例代码

- 基础用法
- 打开完整的活动主页 .live 包：嵌套子组件、包内 SVG、JPEG 与 JSON，议程可筛选、可报名。可切换只读
- _LiveComponentEditor(@components/LiveComponentEditor),antd(antd)

```jsx
const { default: LiveComponentEditor } = _LiveComponentEditor;
const { Flex, Alert, Button, Switch, Space } = antd;
const { useRef, useState } = React;

const TOKENS = 'src/styles/_tokens.scss';

const sessions = [
  { time: '09:30', title: '签到与早咖啡', place: '一层中庭', track: '交流' },
  { time: '10:00', title: '一套设计系统的第七年', speaker: '林知夏', place: '主会场', track: '设计' },
  { time: '11:10', title: '让组件在浏览器里生长', speaker: '周予安', place: '主会场', track: '工程' },
  { time: '14:00', title: '字体、留白与中文界面', speaker: '沈清和', place: '二层工作坊', track: '设计' },
  { time: '15:20', title: '从源码到预览的一毫秒', speaker: '陆川', place: '主会场', track: '工程' },
  { time: '16:40', title: '屋顶花园自由交流', place: '五层露台', track: '交流' }
];

const text = value => ({ type: 'string', default: value });

// 由字段声明生成 props：schema 供编辑器展示，defaults 供预览使用
const createProps = properties => ({
  schema: { type: 'object', properties },
  defaults: Object.keys(properties).reduce((result, name) => Object.assign(result, { [name]: properties[name].default }), {})
});

const component = (entry, extra) =>
  Object.assign({ entry, scope: {}, libs: [], dependencies: {}, components: {}, styles: [], styleDependencies: [], props: createProps({}) }, extra);

const manifest = Object.assign(
  {
    specVersion: '1.0.0',
    name: 'EventBoard',
    displayName: 'EventBoard',
    version: '1.0.0',
    description: '活动主页：封面、可筛选的议程与报名',
    remotes: []
  },
  component('src/index.jsx', {
    components: {
      Cover: component('src/components/Cover/index.jsx', {
        libs: [{ name: 'dayjs' }],
        dependencies: { formatDate: 'src/components/Cover/formatDate.js' },
        components: {
          Artwork: component('src/components/Cover/Artwork.jsx')
        },
        styles: ['src/components/Cover/index.scss'],
        styleDependencies: [TOKENS],
        props: createProps({ title: text('活动名称'), summary: text(''), date: text('2027-04-17'), hours: text(''), place: text('') })
      }),
      Agenda: component('src/components/Agenda/index.jsx', {
        libs: [{ name: 'lodash' }],
        components: {
          Session: component('src/components/Agenda/Session.jsx', {
            styles: ['src/components/Agenda/Session.scss'],
            styleDependencies: [TOKENS],
            props: createProps({ time: text(''), title: text(''), speaker: text(''), place: text('') })
          })
        },
        styles: ['src/components/Agenda/index.scss'],
        styleDependencies: [TOKENS]
      }),
      Signup: component('src/components/Signup/index.jsx', {
        dependencies: { formatCount: 'src/utils/formatCount.js' },
        styles: ['src/components/Signup/index.scss'],
        styleDependencies: [TOKENS],
        props: createProps({
          capacity: { type: 'integer', default: 0 },
          count: { type: 'integer', default: 0 },
          active: { type: 'boolean', default: true }
        })
      })
    },
    styles: ['src/index.scss', 'src/antd.css'],
    styleDependencies: [TOKENS],
    props: createProps({
      title: Object.assign({ title: '活动名称' }, text('春日设计开放日')),
      summary: Object.assign({ title: '简介' }, text('一整天的分享、工作坊和屋顶花园。带上正在做的东西，来和同行聊聊。')),
      date: Object.assign({ title: '日期' }, text('2027-04-17')),
      hours: Object.assign({ title: '时间' }, text('09:30 – 18:00')),
      place: Object.assign({ title: '地点' }, text('上海 · 西岸艺术中心')),
      capacity: { type: 'integer', title: '名额', default: 1500 },
      count: { type: 'integer', title: '已报名', default: 1284 },
      active: { type: 'boolean', title: '开放报名', default: true }
    })
  })
);

const files = {
  'manifest.json': &#96;${JSON.stringify(manifest, null, 2)}\n&#96;,
  'src/index.jsx': &#96;<Antd.ConfigProvider theme={{ token: { colorPrimary: '#17594a', borderRadius: 8 } }}>
  <article className="event-board">
    <Cover title={props.title} summary={props.summary} date={props.date} hours={props.hours} place={props.place} />
    <img className="event-venue" src={assets.url('src/assets/venue.jpg')} alt="西岸艺术中心傍晚" />
    <Agenda />
    <Signup capacity={props.capacity} count={props.count} active={props.active} />
  </article>
</Antd.ConfigProvider>
&#96;,
  'src/index.scss': &#96;@use './styles/tokens' as t;

.event-board {
  container: event-board / inline-size;
  max-width: 880px;
  margin: 0 auto;
  overflow: hidden;
  color: t.$ink;
  background: #fff;
  border: 1px solid t.$line;
  border-radius: 16px;

  ::selection {
    color: t.$pine;
    background: t.$blush;
  }
}

.event-venue {
  display: block;
  width: 100%;
  height: 168px;
  object-fit: cover;
  background: #1b3d3a;
}
&#96;,
  'src/antd.css': &#96;.event-board .ant-segmented {
  background: #edf3f0;
}

.event-board .ant-segmented-item-selected {
  color: #17594a;
  font-weight: 600;
}
&#96;,
  'src/styles/_tokens.scss': &#96;$pine: #123c33;
$ink: #18302a;
$muted: #56706a;
$line: #dfe8e4;
$mist: #c9dfd7;
$blush: #ffc9b8;

// 按组件自身宽度响应，与浏览器窗口宽度无关
@mixin wide {
  @container event-board (min-width: 600px) {
    @content;
  }
}
&#96;,
  'src/utils/formatCount.js': &#96;count => Number(count || 0).toLocaleString('zh-CN')
&#96;,
  'src/components/Cover/index.jsx': &#96;<header className="event-cover">
  <Artwork />
  <div className="event-cover-body">
    <h2 className="event-cover-title">{props.title}</h2>
    <p className="event-cover-summary">{props.summary}</p>
    <dl className="event-cover-facts">
      <div>
        <dt>时间</dt>
        <dd>
          {formatDate(props.date)}
          <span>{props.hours}</span>
        </dd>
      </div>
      <div>
        <dt>地点</dt>
        <dd>{props.place}</dd>
      </div>
    </dl>
  </div>
</header>
&#96;,
  'src/components/Cover/formatDate.js': &#96;date => dayjs(date).format('M 月 D 日') + ' 周' + '日一二三四五六'[dayjs(date).day()]
&#96;,
  'src/components/Cover/Artwork.jsx': &#96;<img className="event-cover-art" src={assets.url('src/components/Cover/flowers.svg')} alt="" />
&#96;,
  'src/components/Cover/flowers.svg': &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
  <path d="M168 330C160 262 176 214 206 168" fill="none" stroke="#5f9c86" stroke-width="5" stroke-linecap="round" />
  <path d="M166 282C126 276 98 248 92 208C134 212 162 238 166 282Z" fill="#2f7461" />
  <path d="M172 250C204 252 236 236 252 204C214 200 184 216 172 250Z" fill="#3f8a73" />
  <path d="M206 172C152 158 128 108 146 52C186 74 212 118 206 172Z" fill="#ff9a76" />
  <path d="M206 172C186 116 204 60 252 28C272 82 256 138 206 172Z" fill="#ffc9b8" />
  <path d="M206 172C216 118 258 84 312 88C306 140 264 176 206 172Z" fill="#f47b57" />
  <path d="M206 172C202 142 208 116 226 94C236 122 230 150 206 172Z" fill="#f6cf6b" />
  <path d="M64 330C62 296 66 270 78 246" fill="none" stroke="#5f9c86" stroke-width="4" stroke-linecap="round" />
  <path d="M78 248C50 238 38 212 46 184C70 196 84 220 78 248Z" fill="#f6cf6b" />
  <path d="M78 248C72 218 84 192 110 178C118 208 106 234 78 248Z" fill="#ffe3a1" />
</svg>
&#96;,
  'src/data/sessions.json': &#96;${JSON.stringify(sessions, null, 2)}
&#96;,
  'src/assets/venue.jpg':
    'data:image/jpeg;base64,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',
  'src/components/Cover/index.scss': &#96;@use '../../styles/tokens' as t;

.event-cover {
  position: relative;
  overflow: hidden;
  color: #fff;
  background: #1d5245;

  @include t.wide {
    background: t.$pine;
  }
}

.event-cover-art {
  display: block;
  width: 210px;
  margin: 0 12px 0 auto;

  @include t.wide {
    position: absolute;
    right: 12px;
    bottom: 0;
    width: 40%;
    max-width: 340px;
    margin: 0;
  }
}

.event-cover-body {
  padding: 24px 24px 28px;
  background: t.$pine;

  @include t.wide {
    box-sizing: border-box;
    width: 58%;
    padding: 56px 0 44px 40px;
  }
}

.event-board .event-cover-title {
  margin: 0;
  color: inherit;
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.01em;
  text-wrap: balance;

  @include t.wide {
    font-size: 40px;
  }
}

.event-board .event-cover-summary {
  max-width: 30em;
  margin: 12px 0 0;
  color: t.$mist;
  font-size: 15px;
  line-height: 1.7;
}

.event-board .event-cover-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 36px;
  margin: 28px 0 0;

  dt {
    margin-bottom: 4px;
    color: t.$mist;
    font-size: 13px;
    font-weight: 400;
  }

  dd {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.5;
    font-variant-numeric: tabular-nums;
  }

  span {
    display: block;
    font-weight: 400;
  }
}
&#96;,
  'src/components/Agenda/index.jsx': &#96;(() => {
  const [track, setTrack] = React.useState('全部');
  const sessions = assets.json('src/data/sessions.json');
  const tracks = ['全部'].concat(lodash.uniq(lodash.map(sessions, 'track')));
  const list = lodash.filter(sessions, item => track === '全部' || item.track === track);
  return (
    <section className="event-agenda">
      <div className="event-agenda-head">
        <h3>当天议程</h3>
        <Antd.Segmented options={tracks} value={track} onChange={setTrack} />
      </div>
      {list.length ? (
        <ol>
          {list.map(item => (
            <Session key={item.time + item.title} time={item.time} title={item.title} speaker={item.speaker} place={item.place} />
          ))}
        </ol>
      ) : (
        <p>议程还在确认中，稍后再来看看。</p>
      )}
    </section>
  );
})()
&#96;,
  'src/components/Agenda/index.scss': &#96;@use '../../styles/tokens' as t;

.event-agenda {
  padding: 28px 24px 12px;

  @include t.wide {
    padding: 40px 40px 20px;
  }

  h3 {
    margin: 0;
    color: t.$ink;
    font-size: 20px;
    font-weight: 700;
  }

  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  p {
    margin: 24px 0;
    color: t.$muted;
  }
}

.event-agenda-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
&#96;,
  'src/components/Agenda/Session.jsx': &#96;<li className="event-session">
  <time>{props.time}</time>
  <div className="event-session-title">{props.title}</div>
  <div className="event-session-meta">{[props.speaker, props.place].filter(Boolean).join('，')}</div>
</li>
&#96;,
  'src/components/Agenda/Session.scss': &#96;@use '../../styles/tokens' as t;

.event-session {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 2px 12px;
  align-items: baseline;
  padding: 16px 0;

  & + & {
    border-top: 1px solid t.$line;
  }

  @include t.wide {
    grid-template-columns: 88px 1fr auto;
    padding: 18px 0;
  }

  time {
    color: t.$muted;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
}

.event-session-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}

.event-session-meta {
  grid-column: 2;
  color: t.$muted;
  font-size: 14px;

  @include t.wide {
    grid-column: auto;
  }
}
&#96;,
  'src/components/Signup/index.jsx': &#96;(() => {
  const [joined, setJoined] = React.useState(false);
  const left = Math.max(0, props.capacity - props.count - (joined ? 1 : 0));
  const open = props.active && (joined || left > 0);
  const label = joined ? '取消报名' : open ? '立即报名' : props.active ? '名额已满' : '报名已结束';
  return (
    <footer className="event-signup">
      <div aria-live="polite">
        <strong>{joined ? '已为你留好位置' : open ? '还剩 ' + formatCount(left) + ' 个名额' : label}</strong>
        <span>{formatCount(props.count + (joined ? 1 : 0))} 人已报名</span>
      </div>
      <Antd.Button type={joined ? 'default' : 'primary'} size="large" disabled={!open} onClick={() => setJoined(!joined)}>
        {label}
      </Antd.Button>
    </footer>
  );
})()
&#96;,
  'src/components/Signup/index.scss': &#96;@use '../../styles/tokens' as t;

.event-signup {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  background: #edf3f0;

  @include t.wide {
    padding: 24px 40px;
  }

  strong,
  > div > span {
    display: block;
    font-variant-numeric: tabular-nums;
  }

  strong {
    font-size: 16px;
  }

  > div > span {
    margin-top: 2px;
    color: t.$muted;
    font-size: 14px;
  }
}
&#96;
};

const BaseExample = () => {
  const ref = useRef(null);
  const [readOnly, setReadOnly] = useState(false);
  return (
    <Flex vertical gap={12}>
      <Alert
        showIcon
        type="info"
        message="EventBoard 是一个完整的 .live 包：封面插画是包内 SVG，场地照片是包内 JPEG，议程由 assets.json 读取 src/data/sessions.json。可在文件树中修改这些资源，并下载为 .live。"
      />
      <Space>
        <Switch checked={readOnly} onChange={setReadOnly} />
        <span>只读</span>
      </Space>
      <LiveComponentEditor
        defaultValue={JSON.stringify({ manifest, files })}
        ref={ref}
        height={720}
        readOnly={readOnly}
        toolbarExtra={<Button onClick={() => console.log(ref.current?.getValue())}>自定义按钮</Button>}
      />
    </Flex>
  );
};

render(<BaseExample />);

```

- 多站点
- 多个 localStorage 站点与自定义工具栏按钮
- _LiveComponentEditor(@components/LiveComponentEditor),antd(antd)

```jsx
const { default: LiveComponentEditor } = _LiveComponentEditor;
const { Flex, Button, message } = antd;
const { useState, useRef } = React;

const SitesExample = () => {
  const ref = useRef(null);
  const [value, setValue] = useState('');

  return (
    <Flex vertical gap={12}>
      <LiveComponentEditor
        defaultValue={value}
        onChange={setValue}
        ref={ref}
        height={480}
        toolbarExtra={
          <Button
            onClick={() => {
              const v = ref.current?.getValue();
              message.info(v ? &#96;长度 ${v.length}&#96; : '空');
            }}>
            查看编码长度
          </Button>
        }
        sites={[
          { host: 'localStorage:live-component-demo', name: '本地演示' },
          { host: 'localStorage:live-component-demo-2', name: '本地演示 2' }
        ]}
      />
    </Flex>
  );
};

render(<SitesExample />);

```

- .live 包
- 打开、预览并下载 RFC 规定的 .live 文件
- _LiveComponentEditor(@components/LiveComponentEditor),antd(antd)

```jsx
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

```

- AI 助手（Mock）
- 浏览器内 Mock 远程站点 AI：完善需求 → 开始生成 → 流式写入编辑器
- _LiveComponentEditor(@components/LiveComponentEditor),antd(antd)

```jsx
const { default: LiveComponentEditor } = _LiveComponentEditor;
const { Flex, Alert } = antd;
const { useEffect, useState, useRef } = React;

const MOCK_HOST = LiveComponentEditor.AI_MOCK_HOST || 'https://mock-live-ai.local';

const AiExample = () => {
  const ref = useRef(null);
  const [value, setValue] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof LiveComponentEditor.installAiSiteMock === 'function') {
      LiveComponentEditor.installAiSiteMock();
    }
    setReady(true);
    return () => {
      LiveComponentEditor.uninstallAiSiteMock?.();
    };
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <Flex vertical gap={12}>
      <Alert
        type="info"
        showIcon
        message="AI Mock 站点（无需后端）"
        description={
          <span>
            已拦截 <code>{MOCK_HOST}</code>。站点面板和 AI 面板默认收起，可分别从左侧折叠栏和工具栏展开；可在站点面板打开「AI Demo」再试生成，或直接对编辑器内容完善需求后点「开始生成」。
          </span>
        }
      />
      <LiveComponentEditor
        defaultValue={value}
        onChange={setValue}
        ref={ref}
        height={520}
        siteActionsOpen={false}
        sites={[{ host: MOCK_HOST, name: 'AI Mock 站点' }]}
      />
    </Flex>
  );
};

render(<AiExample />);

```

### API

#### API 文档

##### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| defaultValue | string | - | 默认内容。单文件组件为 PlantUML 编码配置；`.live` 包为 `LIVEPKG1:` 字符串，或 `{ manifest, files }` 的 JSON 字符串 |
| defaultMod | string | 'mix' | 默认显示模式 |
| height | number | 500 | 未传 `className` 时用于默认容器高度（内容区 + 约 120px 工具栏） |
| className | string | - | 合并到最外层容器；可通过 CSS 设置高度（如 `height: 100vh`），内部自动撑满 |
| style | object | - | 最外层容器行内样式 |
| width | number | 260 | 开启 `sites` 时左侧站点面板展开宽度（不可拖拽，默认收起，展开后浮于编辑器上方） |
| libs | object | { lodash, dayjs } | 可用库集合 |
| onChange | function | - | 配置变化回调函数 |
| toolbarExtra | ReactNode | - | 扩展工具栏按钮（渲染在内置操作之后，窄屏放不下时收进「更多」） |
| sites | `{ host, name }[]` | - | 传入数组（可为 `[]`）时开启左侧多站点文件面板 |
| onSitesChange | function | - | 合并后站点列表变更回调（props + 本地添加） |
| siteActionsOpen | boolean | true | 开启后可添加站点；本地添加的站点可编辑/删除，`sites` 配置的不可改删 |
| userSitesStorageKey | string | `live-component-editor:user-sites` | 用户自行添加站点在 `localStorage` 中的存储 key；站点/文件选择缓存为 `{key}:selection` |
| transformContentUrl | `(url: string) => string` \| null | `null` | 复制内容地址弹窗：传入时在「已创建」列表额外展示转换后的打开地址（与源内容地址一并显示）；默认仅显示源地址 |
| enableSourceLocate | boolean | true | 是否启用混合模式源码双向定位（预览↔编辑器） |
| packageInfo | `{ name, displayName, version, description, remotes }` | - | 注入 `.live` 包信息，覆盖 `manifest.json` 中的同名字段；未传的字段保持原值 |
| history | boolean \| object | true | 编辑历史。`false` 关闭；不传或 `true` 时，已打开的站点文件优先写入该站点，站点没有历史接口或尚未保存成文件时写入 `localStorage`；传入对象时使用该存储，需提供 `list`、`get`、`append`、`remove`、`clear` |
| readOnly | boolean | false | 只读。代码、参数、组件域和包内文件不可改，新建、保存、导入、撤销和恢复历史不可用；预览、切换视图、复制和下载仍可用 |
| renderModal | function(props) | components-core:Modal | 编辑器内弹窗的渲染函数，作用于 `.live` 包信息、样式引用、站点面板、另存为、内容地址及删除确认弹窗。表单弹窗的 props 为 `@kne/form-info` FormModal 宿主协议（`onCancel`、`footer`、`modalRender`、`formProps`、`saveText`、`cancelText` 等），其余为 antd `Modal` 属性；默认使用 `components-core:Modal` |

打开 `.live` 后，编辑器展示包内文件树、源码与实时预览。`.jsx`、`.js`、`.css`、`.scss` 只能新建在 `src` 下：`.jsx` 会作为子组件写入对应层的 `components`，`.js` 会作为工具写入 `dependencies`，`.css` / `.scss` 会写入 `styles`，以下划线开头的 `.scss` 写入 `styleDependencies`，只供其他样式引用；新建的样式会自动由组件引用，依次匹配同名组件、发起新建的组件和所在目录的组件。包内还可以放 JSON、SVG、文本和图片：可新建 `.json` / `.svg`，也可在新建文件面板或文件树菜单里上传到对应目录；这些文件不写入清单。各层源码都可使用 `assets.url(path)`、`assets.text(path)`、`assets.json(path)`，路径相对包根。样式里指向包内文件的相对 `url(...)` 会在预览时换成可显示的地址。图片在编辑器中预览，不按文本编辑。`manifest.json` 只读，名称、描述、版本、远程源通过文件树顶部的设置按钮修改，由 `packageInfo` 传入的字段不可修改，打开组件入口 `.jsx` 时，代码上方可切换「组件参数」「组件域」「组件内容」，参数和组件域写回该组件自己的定义，「引用参考」列出该组件可用的参数、组件和工具；`.scss` 文件菜单的「添加引用」用于选择要用 `@use` 引入的其他 `.scss`，`@use` 的文件会自动声明到对应组件，打开 `.scss` 时，顶部「引用参考」列出引用它的组件和可用 `@use` 引入的样式；工具库由 `libs` 注入，新建包和组件时自动声明，界面不提供修改；重命名或删除文件时，描述文件中的引用会同步更新。`getValue` / `onChange` 输出 `LIVEPKG1:` 包装字符串。站点文件按类型区分扩展名：单文件组件为 `.jsx`，多文件包为 `.live`，新建时选择类型，另存为时按当前内容自动使用对应扩展名。新建按钮创建空白包；下载按钮会把当前包（或由旧配置生成的包）导出为 `.live` ZIP。

##### 显示模式 (mod)

| 模式值 | 说明 | 图标 |
|--------|------|------|
| editor | 仅显示编辑器 | MenuOutlined |
| mix | 编辑器和预览分屏显示 | SplitCellsOutlined |
| preview | 仅显示预览 | EyeOutlined |

##### 组件配置结构

```javascript
// 通过 PlantUML 编码的配置对象结构
{
  content: "React组件代码字符串",    // 组件内容
  props: {                         // 组件参数
    propName: {
      type: "string|number|boolean|array|object|function",
      defaultValue: "默认值"
    }
  },
  scope: {                         // 自定义作用域
    scopeName: "token"             // 组件名称
  }
}
```

##### 可用类型说明

| 类型 | 说明 | 默认值格式 |
|------|------|------------|
| string | 字符串类型 | 直接字符串值 |
| number | 数字类型 | 数字值 |
| boolean | 布尔类型 | true/false |
| array | 数组类型 | JSON 字符串 |
| object | 对象类型 | JSON 字符串 |
| function | 函数类型 | 固定为 " ()=>null " |

##### 工具栏操作

| 操作 | 说明 |
|------|------|
| 复制 | 将当前配置（PlantUML 编码字符串）写入系统剪贴板 |
| 从剪贴板导入 | 读取剪贴板并解析为组件配置（支持编码字符串、JSON 或 `.live` 包装字符串），覆盖当前编辑内容 |
| 新建 .live | 创建空白 `.live` 包并进入包编辑工作区 |
| 打开 .live | 选择本地 `.live` ZIP，展示包内文件并预览 |
| 下载 .live | 将当前 `.live` 包或由旧配置生成的包下载为 ZIP |
| 保存 | 存在 `sites` 时可用；将当前配置保存到已打开且可写（`permission === 'rw'`）的文件 |
| 另存为 | 存在 `sites` 时可用；选择站点/父目录/文件名后创建新文件 |
| 复制内容地址 | 远程站点文件右键菜单 / 工具栏；弹窗创建带有效期的 `{prefix}/content/{shorten}`（不含站点 shorten）并管理已有链接 |
| toolbarExtra | 通过 prop 扩展自定义按钮 |

##### 多站点文件系统 (`sites`)

传入 `sites: [{ host, name }]`（可为 `[]`）后，可通过左侧折叠栏展开站点列表与文件树（基于 `@kne/file-system-view`）。面板默认收起，展开后浮于编辑器左侧，不占用编辑区空间。

**站点来源与排序：**

- `sites` prop 配置的站点排在前面，不可编辑/删除
- `siteActionsOpen={true}`（默认）时，可通过面板自行添加站点；添加的站点保存在浏览器 `localStorage`（key 由 `userSitesStorageKey` 配置，默认 `live-component-editor:user-sites`），排在 prop 站点之后，可编辑/删除
- 同 host 以 prop 为准；`onSitesChange` 回调拿到的是合并后的完整列表

**站点类型图标：**

- 本地站点（`host` 以 `localStorage:` 开头）：Database 图标
- 远程站点（HTTP 基址）：CloudServer 图标
- 远程连通状态：请求 `getFolderTree` 成功且返回合法树数组显示绿色已连通；请求失败或格式非法显示红色未连通

**站点 API（`host` 为 HTTP 基址，与 localStorage 适配器方法一致）：**

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `{host}/getFolderTree` | 获取文件树 |
| GET | `{host}/get?id=` | 按 id 读取文件内容 |
| GET | `{host}/info` | 站点信息（含 `aiEnabled`） |
| GET | `{prefix}/content/{contentShorten}` | 直出已保存 content（`text/plain`；不含站点 shorten） |
| POST | `{host}/content-share/create` | body: `{ id, expiresIn? }` |
| GET | `{host}/content-share/list?id=` | 列出未过期内容短链 |
| POST | `{host}/content-share/remove` | body: `{ shorten }` |
| POST | `{host}/createFolder` | body: `{ parentId, name }` |
| POST | `{host}/create` | body: `{ parentId, name, content? }` |
| POST | `{host}/save` | body: `{ id, content }` |
| POST | `{host}/rename` | body: `{ id, name }`；同目录重名校验 |
| POST | `{host}/remove` | body: `{ ids: string[] }`；非空目录不可删 |
| POST | `{host}/ai/start` | 创建 AI 流任务（需 `aiEnabled`） |
| GET | `{host}/ai/stream?token=` | AI SSE 流式输出 |

远程站点且当前选中站点的 `info.aiEnabled` 为 true 时，可通过工具栏展开编辑器右侧的 AI 助手（默认收起）；未选站点、localStorage 站点或不支持 AI 的站点不显示。多轮完善需求后点「开始生成」写入编辑器；可选「限定到选中组件」。

自测可用 `LiveComponentEditor.installAiSiteMock()`（见文档示例「AI 助手（Mock）」），拦截 `https://mock-live-ai.local`。

响应统一取 `res.data ?? res`。

树节点字段：`{ id, name, type: 'file'|'directory', permission: 'r'|'rw', children? }`。

仅读权限（`r`）时不允许保存到该文件、删除该节点。

**localStorage 站点：** `host` 可传 `localStorage:KEY_NAME`，在本地 `localStorage` 完成同等读写语义。

##### 混合模式源码双向定位

在 `mix` 且 `enableSourceLocate`（默认 `true`）时：

- **预览 → 编辑器**：双击预览区，解析最近带源码标记的节点（无标记时几何就近），左侧 Monaco 跳到对应行列；悬停时外部 overlay 虚线框提示目标。
- **编辑器 → 预览**：光标移动时，外部 overlay 实线框高亮预览中对应节点。
- **高亮**：只读测量目标 `getBoundingClientRect`，在预览内容外渲染 overlay，不修改预览 DOM 结构/样式。
- **关闭**：`enableSourceLocate={false}` 时关闭全部定位交互，且不注入 `data-live-*`。
- **降级**：预览未就绪或无法映射时轻提示；空白内容不提示。
- **`.live` 包**：编辑 `.live` 时同样生效；预览节点额外带 `data-live-file`，双击可切换到对应源文件再定位行列，光标高亮只匹配当前打开的文件。

##### 集成功能

- **CodeEditor**: 基于 Monaco Editor 的代码编辑器
- **LiveComponentView**: 实时组件渲染和预览
- **FormInfo**: 参数管理和表单配置
- **Antd**: UI 组件库支持
- **lodash**: 工具函数库
- **dayjs**: 日期处理库
- **@kne/file-system-view**: 站点文件树

##### 注意事项

- 预览区通过外层 `usePreset()` 注入完整 `preset`（含 `apis.file.getUrl`），需将编辑器置于 `Global` / `PureGlobal` 上下文中使用
- 函数类型参数仅支持占位符，无法编辑实际函数内容
- 组件代码会自动包装在 ErrorBoundary 中进行错误保护
- 支持使用 props.* 和 scope.* 中的变量和组件

# LiveComponentsAdmin

### 概述

#### LiveComponentsAdmin

管理 Live 组件远程站点及其文件内容。

- 列表：`components-admin:BizUnit` 对接站点 CRUD / 开闭
- 详情：`LiveComponentEditor` 绑定站点 `host`，管理文件树与组件配置


### 示例(全屏)

#### 示例代码

- 站点列表
- BizUnit 管理 Live 组件站点：关键字搜索、状态筛选、创建、编辑、开启/关闭、删除；行操作可进入内容管理
- _LiveComponentsAdmin(@components/LiveComponentsAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { List, Detail } = _LiveComponentsAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Routes, Route } = reactRouterDom;

const ListExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route index element={<List />} />
          <Route path="detail" element={<Detail />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<ListExample />);

```

- 表单字段
- 站点创建/编辑表单：站点名称、默认权限（可读写 / 只读）
- _LiveComponentsAdmin(@components/LiveComponentsAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { FormInner } = _LiveComponentsAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card } = antd;

const FormInnerExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo@Form', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [Form, PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Card title="站点表单字段">
        <Form
          data={{ defaultPermission: 'rw' }}
          onSubmit={data => {
            console.log(data);
          }}>
          <FormInner />
        </Form>
      </Card>
    </PureGlobal>
  );
});

render(<FormInnerExample />);

```

- 站点内容
- 详情页展示站点信息，并用 LiveComponentEditor 管理该站点下的文件与组件配置（localStorage 演示）
- _LiveComponentsAdmin(@components/LiveComponentsAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { Detail } = _LiveComponentsAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Routes, Route, Navigate } = reactRouterDom;

const DetailExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path="/detail" element={<Detail />} />
          <Route path="*" element={<Navigate to="/detail?id=site-001" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<DetailExample />);

```

### API

#### LiveComponentsAdmin

管理端模块：站点列表（BizUnit）+ 站点内容（LiveComponentEditor）。

##### 属性（根组件）

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| baseUrl | string | `''` | ChildrenRouter 基路径 |
| menu | ReactNode | - | 传给列表页 `page.menu` |
| pageProps | object | `{}` | 传给列表/详情页布局 |

##### 子模块

| 导出 | 说明 |
|------|------|
| List | 站点 BizUnit 列表 |
| FormInner | 创建/编辑表单 |
| Detail | 站点详情与内容编辑 |
| getApis | 生成 `preset.apis.liveComponentsSite` |

##### getApis

```js
import { getApis } from 'components-thirdparty:LiveComponentsAdmin';

Object.assign(preset.apis, {
  liveComponentsSite: getApis({ prefix: '/api/v1/live-components-site' })
});
```

| 接口 | 方法 | 路径 |
|------|------|------|
| list | GET | `{prefix}/site/list` |
| detail | GET | `{prefix}/site/detail` |
| create | POST | `{prefix}/site/create` |
| save | POST | `{prefix}/site/save` |
| remove | POST | `{prefix}/site/remove` |

`status`：`open` 开启，`closed` 关闭。

##### 路由

- `/`：站点列表
- `/detail?id=`：内容管理（单站点 LiveComponentEditor，`siteActionsOpen={false}`）

# LiveComponentView

### 概述

动态 React 组件渲染器：解析 `LiveComponentEditor` 导出的 `content` 配置，经 SWC 按需转译后在运行环境中执行 JSX，用于内容预览、文档演示及 CKEditor 交互组件阅读态。

#### 主要特性

- **配置驱动**：`content` 为 PlantUML 编码的 JSON，含组件源码、`props` 默认值、`scope` 远程模块
- **`.live` 包预览**：支持解析 RFC 规定的 `.live` ZIP / 解压包，按清单加载入口、子组件、样式与 remote，并通过 `assets` 读取包内 JSON、SVG 和图片
- **远程拉取**：`LiveComponentView.Fetch` 通过内容 url（或 loader）拉取配置后渲染
- **全局 libs**：默认注入 `lodash` 与 `dayjs`，也可通过 `preset({ libs })` 继续补充工具库（同 react-fetch）
- **运行时注入**：支持通过 `props` 覆盖配置内默认值；通过 `libs` 覆盖或追加库名与实例
- **远程组件**：`scope` 声明 `components-core:FormInfo` 等模块 token，加载完成后渲染
- **错误隔离**：编译/运行错误与 `ErrorBoundary` 统一展示可读堆栈，避免 `[object Error]`
- **与编辑器配套**：与 `LiveComponentEditor` 编辑、`CKEditor` `insertLiveComponent` 插入链路一致

#### 使用场景

- 富文本中 `section.ck-live-component` 区块的阅读态渲染
- 组件文档站、运营后台预览可配置表单/卡片
- 在线搭建平台将用户保存的配置直接展示


### 示例

#### 示例代码

- 信息采集表单
- 渲染 LiveComponentEditor 默认 Demo：FormInfo 表单 + 列表，scope 加载 components-core:FormInfo
- _LiveComponentView(@components/LiveComponentView),antd(antd),lodash(lodash),dayjs(dayjs)

```jsx
const { default: LiveComponentView } = _LiveComponentView;
const { Card, Space, Typography, Alert } = antd;
const { Title, Paragraph, Text } = Typography;

// LiveComponentEditor 默认 Demo：员工信息采集（FormInfo + 可编辑列表）
const FORM_CONTENT =
  'xLLDQzj04FqhornoaHsdfo8iGngI4WY5DgMNRW-oF4xLh7U5j0eEGf0G2ad0E12tXb8ewGSr3Kro2A7uaZzZAVQ_AEiFHKgTXj9hT95sPjxRUSFJRW2Mu1Av11sAIyAjBVEgoAiFKZ6bQGH169OeByvpMSalCQoJ3NIbRPcCh9cE4SmzK6b224dGHDgIeH4uhd2y_70H4cPxqWXUZaepvVcgZQpYvPUvuql2pHeQ5DIB0c5c6Pb18Vf-61qqA13NPohzRF4fMLbyaYlavWe52hCbZVo5UHKPMWbr1HtJbJNaChN1OASpQ7So6r0Wmf6su5wcR_K4GvW-4-zlnHzF1pkT6Mt3P3xg598GXL2RZXgqjgBMIGQLX2Y4rw1NuHt25bwZjLuMzSUky1rIPi9QdwYqkKGNlRJ6wErv_-BBtR8eHDiV1jz-KaZwcmHkaKGXFczVVMwd49F0xOYzmtZlE6eSNxK-fN6PyByCupdMvRoBPdOE5VGirnuAJeqYRZRxbsVAE2D2HNx3nVaLsvDZArE8TjlzeqxyxYnkd52Oa2jJAzPxRzzx-t-z_OSHhq_SDxudxUgcGS529Pt2wEnzE3bwimDSzSirMpxofHIy53SFUjslnTdfsMdm1PDRoCO5KVDzVB6RWcUouqvdarRLJN5ZbRbJIg21Pma7GGzWaW4TB55p14SklPmbNDIJLAZ1y1fHzSD_KNrKi6hwJBvGOmKTUhz-zBhTtkLHl7qA6iXDHG-UT6s-1c4O_WO0';

const BaseExample = () => {
  return (
    <Space direction="vertical" size="middle" style={{ width: '100%', maxWidth: 720 }}>
      <Card>
        <Title level={4}>信息采集表单</Title>
        <Paragraph type="secondary">
          下方区块由 <Text code>content</Text> 动态渲染，配置内含 <Text code>scope.FormInfo</Text> 远程模块。可在
          LiveComponentEditor 中编辑后复制新的编码替换本示例常量。
        </Paragraph>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="配置说明"
          description="解码后包含姓名、部门、兴趣等字段及可增删的列表行，默认标题为「个人信息」。"
        />
        <LiveComponentView content={FORM_CONTENT} libs={{ lodash, dayjs }} />
      </Card>
    </Space>
  );
};

render(<BaseExample />);

```

- 活动结果页
- 仅依赖 Antd 的轻量 JSX，展示 content 内 props 默认值（标题、副标题、按钮文案）
- _LiveComponentView(@components/LiveComponentView),antd(antd)

```jsx
const { default: LiveComponentView } = _LiveComponentView;
const { Card, Space, Typography } = antd;
const { Title, Paragraph } = Typography;

const RESULT_CONTENT =
  'ZKzDIm9H5FqhmrsBqbOSeTQj8bhDvZc-Qc1wCyox3v9X88SIaG85gIWfN1X314bVXXR-cEOzTTLVYAS9BjtTUpxkEJS4ssD86K8U2fiCozaToeMB5ZCCZWG5DotWmhOfvnPe51rqgHdwWUVpx24bPTTXD9hhHMbtbLpkSv8UOq3CS96n9H0zPc35fwO5Vk0SaQ1YGV7VI6nqFBPDIjID2haLHp6oMAu86PZh81_2ie2UzJd80yV0OGUGWJBT9yB5FU8AZQktaMmagj6JpGjLRyh6FKGPM9PSvq2zbOwUvE15jJzalQ_YP79pcewxglhy-tKk1xtqkvCEXx9rBVirsKcC3IFzV5pWwgedQsVJQdloEb9nydCIw_2LHzV8duxRylPkzd0vwxv3fBlRdZQ4KVG7';

const SimpleExample = () => {
  return (
    <Space direction="vertical" size="middle" style={{ width: '100%', maxWidth: 560 }}>
      <Card>
        <Title level={4}>活动结果页</Title>
        <Paragraph type="secondary">
          仅使用 Antd 组件，不声明 scope。标题、副标题、按钮文案来自 content 内 props 默认值。
        </Paragraph>
        <LiveComponentView content={RESULT_CONTENT} />
      </Card>
    </Space>
  );
};

render(<SimpleExample />);

```

- 覆盖组件参数
- 通过 LiveComponentView 的 props 覆盖配置中的 headline、subTitle 等字段
- _LiveComponentView(@components/LiveComponentView),antd(antd)

```jsx
const { default: LiveComponentView } = _LiveComponentView;
const { Card, Space, Typography, Input, Form } = antd;
const { useState } = React;
const { Title, Paragraph, Text } = Typography;

const RESULT_CONTENT =
  'ZKzDIm9H5FqhmrsBqbOSeTQj8bhDvZc-Qc1wCyox3v9X88SIaG85gIWfN1X314bVXXR-cEOzTTLVYAS9BjtTUpxkEJS4ssD86K8U2fiCozaToeMB5ZCCZWG5DotWmhOfvnPe51rqgHdwWUVpx24bPTTXD9hhHMbtbLpkSv8UOq3CS96n9H0zPc35fwO5Vk0SaQ1YGV7VI6nqFBPDIjID2haLHp6oMAu86PZh81_2ie2UzJd80yV0OGUGWJBT9yB5FU8AZQktaMmagj6JpGjLRyh6FKGPM9PSvq2zbOwUvE15jJzalQ_YP79pcewxglhy-tKk1xtqkvCEXx9rBVirsKcC3IFzV5pWwgedQsVJQdloEb9nydCIw_2LHzV8duxRylPkzd0vwxv3fBlRdZQ4KVG7';

const PropsExample = () => {
  const [headline, setHeadline] = useState('春季校招 · 简历已提交');
  const [subTitle, setSubTitle] = useState('HR 将在 3 个工作日内通过邮件通知面试安排。');
  const [actionLabel, setActionLabel] = useState('查看投递记录');

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%', maxWidth: 560 }}>
      <Card title="覆盖组件参数">
        <Paragraph type="secondary" style={{ marginBottom: 16 }}>
          <Text code>LiveComponentView</Text> 的 <Text code>props</Text> 会覆盖 content 配置里的同名默认值，便于同一套模板在不同业务下复用。
        </Paragraph>
        <Form layout="vertical" style={{ marginBottom: 24 }}>
          <Form.Item label="主标题 headline">
            <Input value={headline} onChange={e => setHeadline(e.target.value)} />
          </Form.Item>
          <Form.Item label="副标题 subTitle">
            <Input value={subTitle} onChange={e => setSubTitle(e.target.value)} />
          </Form.Item>
          <Form.Item label="按钮文案 actionLabel">
            <Input value={actionLabel} onChange={e => setActionLabel(e.target.value)} />
          </Form.Item>
        </Form>
        <LiveComponentView
          content={RESULT_CONTENT}
          props={{
            headline,
            subTitle,
            actionLabel
          }}
        />
      </Card>
    </Space>
  );
};

render(<PropsExample />);

```

- 注入工具库
- 通过 libs 传入 dayjs、lodash，在动态 JSX 中格式化时间与汇总数值
- _LiveComponentView(@components/LiveComponentView),antd(antd),lodash(lodash),dayjs(dayjs)

```jsx
const { default: LiveComponentView } = _LiveComponentView;
const { Card, Space, Typography } = antd;
const { Title, Paragraph, Text } = Typography;

const STATS_CONTENT =
  'RP7DIiD054PVvJ8RMuYf5j5Qse3emarN2bACo90Psv5a9cIcfJ44n8tLZGf2G1IfuCz22eAwQS6NiMcpwYj8L2f2T_SkphaVtmsG9RYYNA4YAgrmHVHLx15GJDcqRABFtcaStSSFHwF7jeb0Aj-cvI001xUs657r8Ypavo0C3PC3_F0RBhOe4EPHIp71ooPgKayn2zkfW1saMeSHObCJVMCJK675f6BMvFgmTplgTkBeFObUJGHDR3TeEI3OtvUPhBudF0Uhp4orMgtELYgpQskmlbvqd9bi2Bb_vatV5JKFktLVtwGj1SftKxsabk04U_ua241y_JouU4ewRydDtQZxaKJTvFXiSDuUTJlZ_jLqdLIUu3KZsDLbmybip-SB6YmlQf2VdzEWiBIJ3KkvQQ01yNDdt6yFBr_05WJBEiGln_5XRzm_-Oq_dVikE_VNjc7otpLzde4qv7h2bQWOX1gIbd1fEePV';

const LibsExample = () => {
  return (
    <Space direction="vertical" size="middle" style={{ width: '100%', maxWidth: 480 }}>
      <Card>
        <Title level={4}>注入工具库</Title>
        <Paragraph type="secondary">
          通过 <Text code>libs=&#123;&#123; lodash, dayjs &#125;&#125;</Text> 将库注入运行环境，动态 JSX 中可直接使用
          <Text code>dayjs()</Text>、<Text code>_.sum()</Text> 等。
        </Paragraph>
        <LiveComponentView content={STATS_CONTENT} libs={{ lodash, dayjs }} />
      </Card>
    </Space>
  );
};

render(<LibsExample />);

```

- .live 包预览
- 加载真实的 hello-card.live 文件并按 manifest 渲染，也可以上传本地 .live 文件预览
- _LiveComponentView(@components/LiveComponentView),antd(antd),helloCardLive(@components/LiveComponentView/doc/hello-card.live)

```jsx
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

```

- 远程内容拉取
- LiveComponentView.Fetch 通过内容 url / loader 拉取配置后渲染，业务 props（如 headline）直接写在组件上
- _LiveComponentView(@components/LiveComponentView),antd(antd)

```jsx
const { default: LiveComponentView } = _LiveComponentView;
const { Card, Space, Typography } = antd;
const { Title, Paragraph, Text } = Typography;

const RESULT_CONTENT =
  'ZKzDIm9H5FqhmrsBqbOSeTQj8bhDvZc-Qc1wCyox3v9X88SIaG85gIWfN1X314bVXXR-cEOzTTLVYAS9BjtTUpxkEJS4ssD86K8U2fiCozaToeMB5ZCCZWG5DotWmhOfvnPe51rqgHdwWUVpx24bPTTXD9hhHMbtbLpkSv8UOq3CS96n9H0zPc35fwO5Vk0SaQ1YGV7VI6nqFBPDIjID2haLHp6oMAu86PZh81_2ie2UzJd80yV0OGUGWJBT9yB5FU8AZQktaMmagj6JpGjLRyh6FKGPM9PSvq2zbOwUvE15jJzalQ_YP79pcewxglhy-tKk1xtqkvCEXx9rBVirsKcC3IFzV5pWwgedQsVJQdloEb9nydCIw_2LHzV8duxRylPkzd0vwxv3fBlRdZQ4KVG7';

const FetchExample = () => {
  return (
    <Space direction="vertical" size="middle" style={{ width: '100%', maxWidth: 560 }}>
      <Card>
        <Title level={4}>远程内容拉取</Title>
        <Paragraph type="secondary">
          <Text code>LiveComponentView.Fetch</Text> 基于 <Text code>@kne/react-fetch</Text>，传入内容短链{' '}
          <Text code>url</Text>（如 <Text code>{'{prefix}/content/{code}'}</Text>
          ）拉取配置后渲染；也可传 <Text code>loader</Text> 自行返回配置字符串。业务参数直接写在组件上（如{' '}
          <Text code>headline</Text>），与 <Text code>libs</Text> 等并列。
        </Paragraph>
        <LiveComponentView.Fetch
          loader={() => Promise.resolve(RESULT_CONTENT)}
          headline="通过 Fetch 渲染"
          subTitle="本示例用 loader 模拟内容短链返回的 text/plain 配置。"
        />
      </Card>
    </Space>
  );
};

render(<FetchExample />);

```

### API

#### LiveComponentView

根据编码配置动态编译并渲染 React 组件，默认导出组件已外包一层 `ErrorBoundary`。

##### 属性说明

| 属性名             | 说明                                                                                                                              | 类型                        | 默认值              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------- |
| content            | 组件配置字符串。可为旧版 PlantUML 编码 JSON，或 `LIVEPKG1:` 包装的 `.live` 包                                                     | string                      | -                   |
| pkg                | 已解析的 `.live` 包对象 `{ manifest, files }`                                                                                     | object                      | -                   |
| file               | `.live` 文件的 `File` / `Blob` / `ArrayBuffer`                                                                                    | File \| Blob \| ArrayBuffer | -                   |
| props              | 运行时属性，与配置内 `props` 解析后的默认值合并，同名以本属性为准                                                                 | object                      | -                   |
| libs               | 注入运行环境的库；与默认 libs 及 `preset({ libs })` 合并，同名以本属性为准                                                        | object                      | `{ lodash, dayjs }` |
| enableSourceLocate | 是否注入源码定位标记（供编辑器预览定位）。普通配置注入 `data-live-line` / `data-live-column`；`.live` 包额外注入 `data-live-file` | boolean                     | false               |

##### preset

用法同 `@kne/react-fetch` 的 `preset`，用于全局注入 `libs`（入口调用一次即可）：

```js
import { preset } from '@components/LiveComponentView';
// 或 LiveComponentView.preset({ libs: { lodash, dayjs } })
preset({ libs: { lodash, dayjs, _: lodash } });
```

默认已注入 `lodash` 与 `dayjs`，与编辑器默认工具库一致。组件可不传 `libs`，动态 JSX 和 `.live` 包清单里声明的这两项可直接使用；`preset` 或组件级 `libs` 会覆盖同名键。

##### content 解码结构

解码后对象字段：

| 字段    | 说明                                                                                                       |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| content | 组件 JSX 源码字符串，内部以 `render(...)` 包裹后由 SWC 按需编译                             |
| props   | 参数定义：`{ name: { type, defaultValue } }`，`type` 支持 string、number、boolean、array、object、function |
| scope   | 远程模块映射：`{ 变量名: 'moduleToken' }`，如 `{ FormInfo: 'components-core:FormInfo' }`                   |

`content` 为空或解码失败时展示错误文案；`scope` 模块未加载完成前显示 `Spin`。

使用 `components-core:FormInfo` 时，JSX 须写在 `<FormInfo.Form data={{...}}>` 内（或 `scope` 含 `FormInfo` 且内容出现 `<FormInfo` 时，组件会自动外包一层 `FormInfo.Form`，避免缺少 Form 上下文导致 `useCacheRemove` 报错）。

##### 运行环境内置标识

| 标识             | 说明                                                                  |
| ---------------- | --------------------------------------------------------------------- |
| React            | React 核心                                                            |
| Antd             | antd 全量导出                                                         |
| props            | 合并后的组件属性                                                      |
| assets           | 仅 `.live` 包：`url` / `text` / `json` 读取包内静态资源，路径相对包根 |
| scope 中的变量名 | 远程加载的模块（另含 `PureGlobal`）                                   |

`libs` 中声明的键（如 `lodash`、`dayjs`）会作为额外参数传入编译后的函数，须在 JSX 中按同名使用。

##### props.type 与 defaultValue

| type                              | defaultValue 处理          |
| --------------------------------- | -------------------------- |
| string                            | 原样字符串                 |
| number / boolean / array / object | `JSON.parse(defaultValue)` |
| function                          | 固定为 `() => null`        |

##### 错误处理

编译错误、运行时异常、`JSON.parse(decode(...))` 失败均通过 `ErrorComponent` 展示；`Error` 对象会格式化为 `message` 或 `stack` 文本。

##### `.live` 包预览

传入 `pkg`、`file`，或 `content` 为 `LIVEPKG1:` 字符串时，按 RFC 包格式加载 `manifest.json`、入口表达式、子组件、依赖、样式与 remote，再渲染根组件。`file` 接收 `.live` 文件的 `File`、`Blob` 或 `ArrayBuffer`。包内未写入清单的 JSON、SVG、文本和图片会保留，组件通过 `assets` 读取。

##### 典型用法

- 只读展示：`<LiveComponentView content={encoded} libs={{ lodash, dayjs }} />`
- 覆盖标题：`<LiveComponentView content={encoded} props={{ title: '自定义标题' }} />`
- 预览 `.live` 包：`<LiveComponentView pkg={pkg} />` 或 `<LiveComponentView file={file} />`
- 配置来源：与 `LiveComponentEditor` 输出、`CKEditor` `data-live-component` 属性相同

#### LiveComponentView.Fetch

基于 `@kne/react-fetch`：请求内容 url（如 live-components-site 的 `{prefix}/content/{contentShorten}`，`text/plain` 直出配置字符串）后交给 `LiveComponentView` 渲染。

##### 属性说明

| 属性名             | 说明                                                                      | 类型     | 默认值 |
| ------------------ | ------------------------------------------------------------------------- | -------- | ------ |
| url                | 内容地址（与 react-fetch 一致）                                           | string   | -      |
| loader             | 自定义加载；存在时优先生效，返回值即为 content 字符串                     | function | -      |
| libs               | 同 LiveComponentView                                                      | object   | `{ lodash, dayjs }` |
| enableSourceLocate | 同 LiveComponentView                                                      | boolean  | false  |
| 其他业务字段       | 直接作为运行时 props 传入（如 `headline="自定义"`），覆盖配置内同名默认值 | any      | -      |
| 其他               | 透传给 react-fetch（method、cache、loading、error 等）                    | -        | GET    |

内容接口非 `{code,data}` JSON，组件内已用专用 `transformResponse` 将响应体映射为 fetch 的 `results`。

##### 典型用法

```jsx
<LiveComponentView.Fetch url={contentUrl} libs={{ lodash, dayjs }} />
<LiveComponentView.Fetch url={contentUrl} libs={{ lodash, dayjs }} headline="自定义" />
```

# LottiePlayer

### 概述

#### 组件概述

LottiePlayer 用于播放 Lottie 动画：`.json` / 内联数据走 lottie-web，`.lottie`（dotLottie）走 `@lottiefiles/dotlottie-web`。

#### 主要特性

- 支持外部动画文件路径加载（`.json` / `.lottie`）
- 支持内联动画数据（JSON）
- 可配置循环播放
- JSON 支持 Canvas、SVG、HTML 渲染；`.lottie` 使用 canvas
- 自动播放控制
- 资源自动清理
- 支持自定义样式和属性

#### 使用场景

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

#### API 文档

##### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| path | string | - | 动画文件路径（URL）。支持 `.json` 与 `.lottie`（含 `?filename=*.lottie`）；本地 blob URL 无扩展名时请配合 `format` |
| animationData | object | - | 动画数据对象（JSON 格式，仅 lottie-web） |
| format | string | 'auto' | 强制引擎：`auto` / `json` / `dotlottie`（`lottie` 同义）。本地上传 `.lottie` 的 blob URL 须传 `dotlottie` |
| loop | boolean | true | 是否循环播放 |
| renderer | string | 'canvas' | 渲染模式，可选 'canvas'、'svg'、'html'（仅对 JSON / animationData 生效；`.lottie` 固定 canvas） |
| autoplay | boolean | true | 是否自动播放 |

##### 渲染模式说明

| 渲染模式 | 说明 | 特点 |
|----------|------|------|
| canvas | Canvas 渲染 | 性能较好，适合复杂动画；`.lottie` 仅支持此模式 |
| svg | SVG 渲染 | 矢量图形，支持缩放（仅 JSON） |
| html | HTML 渲染 | DOM 元素渲染，适合简单动画（仅 JSON） |

##### 使用示例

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

##### 注意事项

- path 和 animationData 必须提供其中一个
- `.json` / `animationData` 走 lottie-web；`.lottie` 走 `@lottiefiles/dotlottie-web`（需加载 WASM）
- 组件会自动处理动画的销毁和清理

# MarkdownRender

### 概述

基于 `@kne/markdown-components-render` 的 Markdown 渲染封装，在标准 Markdown 上支持通过 YML 代码块与行内语法嵌入 React 组件，并可用 `variables` 注入事件与动态数据。

#### 主要特性

- **Markdown-it 渲染**：标题、表格、链接、代码块等常见语法
- **块级自定义组件**：在 YML 围栏代码块中声明 md-components.type / props
- **行内组件**：通过 md-components 行内语法在段落中插入 Button 等组件
- **变量替换**：props 中以 $变量名 引用 variables 对象中的函数或值
- **可扩展**：options 配置 markdown-it 插件；htmlTransform / render 自定义渲染链路

#### 使用场景

- 帮助中心、运营公告等需要「文档 + 可点击按钮/卡片」的页面
- CKEditor Markdown 模式的阅读态预览
- 从远程或静态 .md 文件加载内容并渲染（配合 @kne/react-fetch）

#### 包与导入

本仓库以 `@components/MarkdownRender` 重新导出 **MarkdownComponentsRender** 并自动引入样式：

```javascript
import MarkdownComponentsRender from '@components/MarkdownRender';
```

#### 组件语法速览

YML 块组件示例（围栏语言为 yml）：

```yml
md-components:
  type: Card
  props:
    title: 标题
    children: 正文
```

带变量的事件（onClick 等使用 $ 前缀）：

```yml
md-components:
  type: Button
  props:
    type: primary
    children: 提交
    onClick: $handleSubmit
```

行内组件写在段落反引号内，格式为 md-components:Type 加 JSON 属性。


### 示例

#### 示例代码

- 基础使用
- 加载 example.md，注册 Card/Button 与 variables
- _MarkdownRender(@components/MarkdownRender),antd(antd),_ReactFetch(@kne/react-fetch),md(./doc/example.md),(@kne/markdown-components-render/dist/index.css)

```jsx
const { default: MarkdownComponentsRender } = _MarkdownRender;
const { default: mdUrl } = md;
const { default: Fetch } = _ReactFetch;
const { Card, Button, App, Flex } = antd;

const BaseExample = () => {
  const { message } = App.useApp();

  return (
    <App>
      <Fetch
        url={mdUrl}
        ignoreSuccessState
        render={({ data }) => (
          <Flex vertical gap={12} style={{ width: '100%', maxWidth: 960 }}>
            <MarkdownComponentsRender
              components={{ Card, Button }}
              variables={{
                onOpenWorkbench: () => message.success('已打开工作台')
              }}>
              {data}
            </MarkdownComponentsRender>
          </Flex>
        )}
      />
    </App>
  );
};

render(<BaseExample />);

```

### API

#### MarkdownComponentsRender

默认导出组件（`@components/MarkdownRender` 封装自 `@kne/markdown-components-render`）。将 `children` 作为 Markdown 字符串解析为 HTML，并把 `md-components` 标记替换为 `components` 中注册的 React 组件。

##### 属性说明

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| children | Markdown 源码字符串 | string | `''` |
| components | 组件类型映射，键名对应 YML/行内语法中的 `type`（如 `Card`、`Button`） | object | `{}` |
| variables | 变量表；props 中 `$name` 会解析为 `variables[name]` | object | `{}` |
| options | markdown-it 配置容器 | object | - |
| options.config | 传入 `markdown-it` 构造函数的选项 | object | `{}` |
| options.plugins | 插件列表，项为 `plugin` 或 `[plugin, ...args]` | array | `[]` |
| htmlTransform | 在交给 React 解析前转换 HTML 字符串 | function | - |
| render | 自定义渲染包装 `(reactNode) => ReactNode`，用于包裹默认输出 | function | - |

##### components 与 variables

- `components` 需传入真实 React 组件（通常从 antd 解构），与文档中 `type` 字段一致
- 支持嵌套：YML 中 `children` 可为子组件数组（见 `Flex` + 多个 `Card` 示例）
- `variables` 常用于 `onClick: $handleSubmit` 等形式；未匹配到变量时保持原值

##### md-components 语法

| 形式 | 说明 |
| --- | --- |
| YML 围栏代码块 | 根键 md-components，含 type、props |
| 行内反引号 | md-components:Type 加 JSON 属性，写在段落反引号内 |

##### 附加导出

| 名称 | 说明 |
| --- | --- |
| preset | 全局默认参数，可与组件 props 合并 |
| markdownComponentsPlugin | markdown-it 插件，解析 md-components 标记 |
| MarkdownComponents | 将 HTML 转为 React 树的底层组件 |
| HtmlBlock | 将 `props.html` 渲染为真实 DOM（非代码块） |
| HtmlMarkdown | 自动把 \`\`\`html 围栏转为 HtmlBlock 再渲染 |
| prepareHtmlMarkdown | 将 Markdown 中的 HTML 围栏预处理为 md-components |

##### 样式

使用 `@components/MarkdownRender` 时已包含 `@kne/markdown-components-render/dist/index.css`。若直接引用 npm 包，需自行导入该 CSS。

##### 与 CKEditor 配合

`CKEditor.Field` 设置 `isMarkdown` 后，`onChange` 得到 Markdown 字符串，可传给本组件：

```jsx
<MarkdownComponentsRender>{markdownFromEditor}</MarkdownComponentsRender>
```

富文本 HTML 请使用 `CKEditor.Content`，不要用本组件渲染。

# ModelView

### 概述

使用 @google/model-viewer 展示 3D 模型的组件，仅支持 GLB 格式，可配置自动旋转、相机控制、阴影效果等。


### 示例

#### 示例代码

- 基础用法
- 展示3D模型的基本使用，支持拖拽旋转和缩放
- _ModelView(@components/ModelView)

```jsx
const { default: ModelView } = _ModelView;

const BaseExample = () => {
  return (
    <div style={{ height: '800px', width: '600px', margin: '0 auto' }}>
      <ModelView
        src={window.PUBLIC_URL + '/3d/NeilArmstrong.glb'}
        alt="3D汽车模型"
        autoRotate
        cameraControls
        shadowIntensity={1}
        shadowSoftness={0.5}
      />
    </div>
  );
};

render(<BaseExample />);

```

### API

#### API 文档

##### 组件属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| src | string | 必填 | 3D模型文件路径（仅支持 .glb 格式） |
| poster | string | - | 加载前的预览图片路径 |
| alt | string | '3D model' | 模型描述文字，用于无障碍访问 |
| autoRotate | boolean | false | 是否自动旋转模型 |
| cameraControls | boolean | true | 是否启用相机控制（拖拽、缩放等） |
| disableZoom | boolean | false | 是否禁用缩放功能 |
| loading | string | 'auto' | 加载模式：'auto'、'lazy'、'eager' |
| reveal | string | 'auto' | 模型显示时机：'auto'、'interaction'、'manual' |
| backgroundColor | string | '#f5f5f5' | 背景颜色 |
| shadowIntensity | number | 1 | 阴影强度（0-1） |
| shadowSoftness | number | 1 | 阴影柔和度（0-1） |
| exposure | number | 1 | 曝光度 |
| className | string | - | 自定义类名 |
| style | object | - | 自定义样式 |

##### 使用示例

```jsx
// 基础用法
<ModelView src="/3d/model.glb" />

// 带预览图和自动旋转
<ModelView 
  src="/3d/model.glb"
  poster="/3d/model-poster.jpg"
  autoRotate
/>

// 禁用相机控制，自定义背景
<ModelView 
  src="/3d/model.glb"
  cameraControls={false}
  backgroundColor="#1a1a1a"
  shadowIntensity={0.5}
/>
```

##### 注意事项

- 模型文件仅支持 GLB 格式
- 首次使用会自动加载 model-viewer 库，并默认启用 Meshopt（`EXT_meshopt_compression`）解码
- 建议配合 poster 属性提供加载预览图
- cameraControls 和 autoRotate 可以同时启用

# Pixi

### 概述

#### 组件概述

Pixi 基于 PixiJS v8 与官方 React 绑定 `@pixi/react`，以声明式 JSX 渲染 2D 图形、精灵与文字，替代手写 Application 初始化与销毁逻辑。

#### 主要特性

- 默认自适应外层容器尺寸，并按设备像素比渲染（Retina 下自动 2 倍像素缓冲，CSS 尺寸不变）
- 支持通过 `options.background` / `backgroundAlpha` 动态切换画布背景色，便于配合外部控件实时调色
- 支持声明式 `<pixiContainer />`、`<pixiGraphics />`、`<pixiText />` 等 PixiJS 显示对象
- 已预注册常用显示对象，并可通过 `Pixi.extend` 扩展自定义类型
- 提供 `onInit` 与 ref 获取 `Application`、`canvas`，兼顾命令式绘制
- 支持通过 `assets` 声明自动预加载贴图等资源，通过 `sound` 声明按需懒加载 `@pixi/sound`，资源就绪后再渲染 children，并提供 `useAssets` / `useSound` 在子节点中读取
- 支持通过 `physics="matter" | "rapier"` 按需懒加载物理引擎（`matter-js` 或 Rust/WASM 的 `@dimforge/rapier2d-compat`），统一物理世界适配器与固定步长自动步进，可通过 `usePhysics` / ref 读取并在两种引擎间切换
- 支持通过 `features` 按需懒加载 11 个功能扩展（输入、音频、场景状态、摄像机、粒子、碰撞辅助、帧动画、性能、调试、屏幕与 HUD），未声明时不加载对应分包，切换声明时自动销毁旧实例
- 资源加载期间默认在容器内上下左右居中显示带动画的进度条与百分比，支持通过 `renderLoading` 自定义渲染；加载失败时显示错误信息并支持重试
- 基于 animejs v5 提供 `<Animate>` / `useAnimate` / `animate` 简洁动画 API，支持时间轴、交错与原生缓动
- 暴露 `useTick`、`useApplication`、`useExtend`，便于在 React 中编写逐帧逻辑
- 基于 `@pixi/react@9`，要求宿主提供 React 19+

#### 使用场景

适用于需要高性能 Canvas / WebGL 2D 渲染的场景，如互动动画、粒子效果、游戏画布、可视化叠层与贴图编辑等。


### 示例

#### 示例样式

```scss
.pixi-demo {
  height: 280px;
}
```

#### 示例代码

- 基础用法
- 用声明式 pixiContainer / pixiGraphics / pixiText 绘制图形，画布随容器自适应。
- _Pixi(@components/Pixi)

```jsx
const { default: Pixi } = _Pixi;

const drawRect = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xff6b6b });
  graphics.roundRect(0, 0, 120, 80, 12);
  graphics.fill();
};

const drawCircle = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xffd93d });
  graphics.circle(0, 0, 40);
  graphics.fill();
};

const BaseExample = () => {
  // <pixi*> 标签由 @pixi/react 的 extend 注册，首字母小写、无需 import
  return (
    <Pixi options={{ background: '#1099bb' }} height={280}>
      <pixiContainer x={80} y={80}>
        <pixiGraphics draw={drawRect} />
        <pixiText text="PixiJS" x={12} y={28} style={{ fill: 0xffffff, fontSize: 20, fontWeight: 'bold' }} />
      </pixiContainer>
      <pixiContainer x={280} y={120}>
        <pixiGraphics draw={drawCircle} />
      </pixiContainer>
    </Pixi>
  );
};

render(<BaseExample />);

```

- 资源加载进度条动画
- 通过 assets 声明 8 个分阶段返回的资源，加载期间在画布中央显示默认进度条与百分比，全部就绪后自动隐藏并渲染图片网格；切换 assets 时组件会重置旧资源并重新加载，点击「重新加载」可反复查看进度动画。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, Assets, ExtensionType, ImageSource, Texture, extensions, useAssets } = _Pixi;
const { Button, Flex, Space, Typography } = antd;
const { useEffect, useMemo, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 320;
const COLUMNS = 4;
const TILE_WIDTH = 140;
const TILE_HEIGHT = 110;
const GAP = 16;
const PHOTO_COUNT = 8;
const PHOTO_COLORS = [
  ['#38bdf8', '#6366f1'],
  ['#fb7185', '#f97316'],
  ['#34d399', '#0ea5e9'],
  ['#fbbf24', '#f43f5e'],
  ['#a78bfa', '#ec4899'],
  ['#22d3ee', '#2563eb'],
  ['#f472b6', '#8b5cf6'],
  ['#4ade80', '#14b8a6']
];

const createPhotoSvg = index => {
  const [from, to] = PHOTO_COLORS[index % PHOTO_COLORS.length];
  return &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220" width="280" height="220">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="280" height="220" fill="url(#g)"/>
  <circle cx="212" cy="58" r="34" fill="rgba(255,255,255,0.35)"/>
  <circle cx="170" cy="96" r="18" fill="rgba(255,255,255,0.22)"/>
  <text x="24" y="196" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="700" fill="rgba(255,255,255,0.92)">${index + 1}</text>
</svg>&#96;;
};

const loadImage = src =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

// 自定义 LoadParser：slow:// 资源按 delay 延迟返回一张生成的图片，用来模拟慢速网络，
// 方便观察默认加载进度条动画；实际项目中这里换成真实图片 URL 即可，无需此段
const SLOW_PARSER_NAME = 'pixi-demo-slow';
const slowParser = {
  name: SLOW_PARSER_NAME,
  extension: { type: ExtensionType.LoadParser, priority: 1, name: SLOW_PARSER_NAME },
  test(url) {
    return typeof url === 'string' && url.startsWith('slow://');
  },
  async load(url) {
    const params = new URL(url).searchParams;
    const index = Number(params.get('i')) || 0;
    const delay = Number(params.get('delay')) || 400;
    await new Promise(resolve => setTimeout(resolve, delay));
    const image = await loadImage(&#96;data:image/svg+xml;charset=utf-8,${encodeURIComponent(createPhotoSvg(index))}&#96;);
    return new Texture({ source: new ImageSource({ resource: image }) });
  },
  unload(texture) {
    texture.destroy(true);
  }
};

if (!Assets.loader.parsers.some(parser => parser.name === SLOW_PARSER_NAME)) {
  extensions.add(slowParser);
}

const PhotoGrid = ({ reloadKey }) => {
  const assets = useAssets();
  // 重新加载或卸载时销毁上一批纹理，避免反复加载累积 GPU 资源
  useEffect(() => {
    const textures = assets ? Object.values(assets) : [];
    return () => {
      textures.forEach(texture => texture?.destroy?.(true));
    };
  }, [assets]);
  return (
    <pixiContainer>
      {Array.from({ length: PHOTO_COUNT }, (_, index) => {
        const column = index % COLUMNS;
        const row = Math.floor(index / COLUMNS);
        return (
          <pixiSprite
            key={index}
            texture={assets[&#96;photo-${reloadKey}-${index}&#96;]}
            x={16 + column * (TILE_WIDTH + GAP)}
            y={42 + row * (TILE_HEIGHT + GAP)}
            width={TILE_WIDTH}
            height={TILE_HEIGHT}
          />
        );
      })}
    </pixiContainer>
  );
};

const LoadingExample = () => {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('loading');

  // 每次重新加载都换一批 alias 与 URL，绕开 Assets 缓存，让进度条重新走一遍
  const assets = useMemo(
    () =>
      Array.from({ length: PHOTO_COUNT }, (_, index) => ({
        alias: &#96;photo-${reloadKey}-${index}&#96;,
        src: &#96;slow://photo?i=${index}&delay=${350 + index * 350}&v=${reloadKey}&#96;
      })),
    [reloadKey]
  );

  const statusText =
    status === 'loading'
      ? '模拟慢速资源加载中：画布中央显示默认进度条与百分比…'
      : status === 'error'
        ? '资源加载失败'
        : '8 张图片加载完成，加载层自动隐藏；点击「重新加载」可再次查看进度动画';

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Button
          type="primary"
          onClick={() => {
            setStatus('loading');
            setReloadKey(value => value + 1);
          }}
        >
          重新加载
        </Button>
        <Text type="secondary">{statusText}</Text>
      </Space>
      <Pixi
        assets={assets}
        options={{ background: '#0f172a', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onAssetsLoaded={() => setStatus('loaded')}
        onAssetsError={() => setStatus('error')}
      >
        <PhotoGrid reloadKey={reloadKey} />
      </Pixi>
    </Flex>
  );
};

render(<LoadingExample />);

```

- 精灵收集场景（assets 自动加载 + 音效懒加载）
- 通过 assets 声明自动加载 SVG 贴图，通过 sound 声明按需懒加载 @pixi/sound；支持拖动、方向键与按钮操作，音效按 sfx 声道控制音量与静音。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, useAssets, useSound, useTick } = _Pixi;
const { Button, Flex, Slider, Space, Switch, Typography } = antd;
const { useCallback, useEffect, useMemo, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 320;
const HERO_RADIUS = 34;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// 用 SVG data URL 声明 assets，组件会按声明自动完成 Assets.load
const HERO_SVG = &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <circle cx="48" cy="48" r="40" fill="#ffd166"/>
  <circle cx="35" cy="40" r="5" fill="#0f172a"/>
  <circle cx="61" cy="40" r="5" fill="#0f172a"/>
  <path d="M34 54 A14 14 0 0 0 62 54" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
</svg>&#96;;
const STAR_SVG = &#96;<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M32 4 L40 24 L60 26 L45 40 L49 60 L32 49 L15 60 L19 40 L4 26 L24 24 Z" fill="#4cc9f0"/>
</svg>&#96;;
const asDataUrl = svg => &#96;data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}&#96;;

// 合成 AudioBuffer 作为音效源，配合 @pixi/sound 的声道音量/静音管理，无需外部音频文件
const createToneBuffer = (audioContext, frequency) => {
  const sampleRate = audioContext.sampleRate;
  const length = Math.floor(sampleRate * 0.18);
  const buffer = audioContext.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const decay = Math.pow(1 - i / length, 2);
    data[i] = Math.sin((2 * Math.PI * frequency * i) / sampleRate) * 0.3 * decay;
  }
  return buffer;
};

const randomPosition = () => ({
  x: 50 + Math.random() * (STAGE_WIDTH - 100),
  y: 50 + Math.random() * (STAGE_HEIGHT - 100)
});

const SceneContent = ({ movementRef, soundEnabled, volume, onCollect }) => {
  const assets = useAssets();
  const soundModule = useSound();
  const sound = soundModule?.sound;
  const heroRef = useRef(null);
  const draggingRef = useRef(false);
  const [stars, setStars] = useState(() => [
    { id: 1, ...randomPosition() },
    { id: 2, ...randomPosition() },
    { id: 3, ...randomPosition() }
  ]);
  const starsRef = useRef(stars);
  starsRef.current = stars;
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const onCollectRef = useRef(onCollect);
  onCollectRef.current = onCollect;

  useEffect(() => {
    if (!sound || sound.exists('tap')) {
      return;
    }
    const audioContext = sound.context.audioContext;
    sound.add('tap', { source: createToneBuffer(audioContext, 520), channel: 'sfx' });
    sound.add('pick', { source: createToneBuffer(audioContext, 880), channel: 'sfx' });
  }, [sound]);

  useEffect(() => {
    const sfx = sound?.channel('sfx');
    if (!sfx) {
      return;
    }
    sfx.muted = !soundEnabled;
    sfx.volume = volume;
  }, [sound, soundEnabled, volume]);

  const playEffect = alias => {
    if (soundEnabledRef.current) {
      soundRef.current?.play(alias);
    }
  };

  const tickRef = useRef(null);
  tickRef.current = ticker => {
    const movement = movementRef.current;
    const step = 0.18 * (ticker.deltaTime || 1);
    movement.x += (movement.targetX - movement.x) * step;
    movement.y += (movement.targetY - movement.y) * step;
    heroRef.current?.position.set(movement.x, movement.y);

    const hitIds = starsRef.current.filter(star => Math.hypot(star.x - movement.x, star.y - movement.y) < HERO_RADIUS + 14).map(star => star.id);
    if (hitIds.length) {
      playEffect('pick');
      onCollectRef.current(hitIds.length);
      setStars(prev => prev.map(star => (hitIds.includes(star.id) ? { id: star.id, ...randomPosition() } : star)));
    }
  };
  // 稳定的 tick 回调，避免每次渲染都重新注册 ticker
  const onTick = useCallback(ticker => {
    tickRef.current?.(ticker);
  }, []);
  useTick(onTick);

  return (
    <pixiContainer>
      {stars.map(star => (
        <pixiSprite key={star.id} texture={assets.star} x={star.x} y={star.y} anchor-x={0.5} anchor-y={0.5} />
      ))}
      <pixiSprite
        ref={heroRef}
        texture={assets.hero}
        x={movementRef.current.x}
        y={movementRef.current.y}
        anchor-x={0.5}
        anchor-y={0.5}
        eventMode="static"
        cursor="grab"
        onPointerDown={() => {
          draggingRef.current = true;
          playEffect('tap');
        }}
        onGlobalPointerMove={event => {
          if (!draggingRef.current) {
            return;
          }
          movementRef.current.targetX = clamp(event.global.x, HERO_RADIUS, STAGE_WIDTH - HERO_RADIUS);
          movementRef.current.targetY = clamp(event.global.y, HERO_RADIUS, STAGE_HEIGHT - HERO_RADIUS);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerUpOutside={() => {
          draggingRef.current = false;
        }}
        onPointerTap={() => {
          playEffect('tap');
        }}
      />
    </pixiContainer>
  );
};

const SceneExample = () => {
  const movementRef = useRef({ x: 160, y: 160, targetX: 160, targetY: 160 });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [score, setScore] = useState(0);
  const [soundReady, setSoundReady] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);

  const assets = useMemo(
    () => [
      { alias: 'hero', src: asDataUrl(HERO_SVG) },
      { alias: 'star', src: asDataUrl(STAR_SVG) }
    ],
    []
  );

  const moveBy = (dx, dy) => {
    const movement = movementRef.current;
    movement.targetX = clamp(movement.targetX + dx, HERO_RADIUS, STAGE_WIDTH - HERO_RADIUS);
    movement.targetY = clamp(movement.targetY + dy, HERO_RADIUS, STAGE_HEIGHT - HERO_RADIUS);
  };

  const handleKeyDown = event => {
    const keyMap = {
      ArrowUp: [0, -40],
      ArrowDown: [0, 40],
      ArrowLeft: [-40, 0],
      ArrowRight: [40, 0]
    };
    const delta = keyMap[event.key];
    if (delta) {
      event.preventDefault();
      moveBy(delta[0], delta[1]);
    }
  };

  return (
    <div tabIndex={0} onKeyDown={handleKeyDown} style={{ outline: 'none' }}>
      <Flex vertical gap={12}>
        <Space wrap>
          <Text>收集星星：</Text>
          <Text strong style={{ color: '#1677ff' }}>
            {score}
          </Text>
          <Text type="secondary">拖动小精灵、按方向键或点下方按钮移动，碰到星星有音效</Text>
          <Switch checked={soundEnabled} onChange={setSoundEnabled} checkedChildren="音效开" unCheckedChildren="静音" />
          <Text type="secondary">音量</Text>
          <Slider style={{ width: 120 }} min={0} max={1} step={0.1} value={volume} onChange={setVolume} />
        </Space>
        <Space wrap>
          <Text type="secondary">{&#96;资源：${assetsReady ? '已加载' : '加载中'} · 音效包：${soundReady ? '已懒加载' : '加载中'}&#96;}</Text>
        </Space>
        <Space wrap>
          <Button onClick={() => moveBy(0, -40)}>上</Button>
          <Button onClick={() => moveBy(0, 40)}>下</Button>
          <Button onClick={() => moveBy(-40, 0)}>左</Button>
          <Button onClick={() => moveBy(40, 0)}>右</Button>
          <Button
            onClick={() => {
              movementRef.current.targetX = 160;
              movementRef.current.targetY = 160;
              setScore(0);
            }}
          >
            重置
          </Button>
        </Space>
        <Pixi
          sound
          assets={assets}
          options={{ background: '#0f172a', antialias: true }}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          onSoundReady={() => setSoundReady(true)}
          onAssetsLoaded={() => setAssetsReady(true)}
        >
          <SceneContent movementRef={movementRef} soundEnabled={soundEnabled} volume={volume} onCollect={count => setScore(v => v + count)} />
        </Pixi>
      </Flex>
    </div>
  );
};

render(<SceneExample />);

```

- animejs 动画 API 与 ref 调用
- 基于 animejs v5 用 Animate 声明循环旋转与往返缩放，通过 ref 控制播放/暂停，并配合 antd 控件（Segmented 预设色与 ColorPicker 取色）实时调整画布背景色、速度与画布尺寸。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, Animate } = _Pixi;
const { Button, ColorPicker, Flex, Segmented, Space } = antd;
const { useRef, useState } = React;

const drawStar = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xffd166 });
  graphics.moveTo(0, -50);
  graphics.lineTo(14, -14);
  graphics.lineTo(50, 0);
  graphics.lineTo(14, 14);
  graphics.lineTo(0, 50);
  graphics.lineTo(-14, 14);
  graphics.lineTo(-50, 0);
  graphics.lineTo(-14, -14);
  graphics.closePath();
  graphics.fill();
};

const drawCircle = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0x4cc9f0 });
  graphics.circle(0, 0, 36);
  graphics.fill();
};

const InteractiveExample = () => {
  const pixiRef = useRef(null);
  const animateRef = useRef(null);
  const [background, setBackground] = useState('#1e293b');
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(true);

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={background}
          onChange={setBackground}
          options={[
            { label: '深色', value: '#1e293b' },
            { label: '蓝色', value: '#1099bb' },
            { label: '暖色', value: '#f97316' }
          ]}
        />
        <ColorPicker value={background} onChange={color => setBackground(color.toHexString())} showText />
        <Segmented
          value={speed}
          onChange={setSpeed}
          options={[
            { label: '正常', value: 1 },
            { label: '加速', value: 3 }
          ]}
        />
        <Button
          onClick={() => {
            if (playing) {
              animateRef.current?.pause();
            } else {
              animateRef.current?.play();
            }
            setPlaying(prev => !prev);
          }}
        >
          {playing ? '暂停旋转' : '继续旋转'}
        </Button>
        <Button onClick={() => animateRef.current?.restart()}>重新旋转</Button>
        <Button
          onClick={() => {
            const app = pixiRef.current?.getApplication();
            if (app) {
              app.renderer.resize(360, 280);
            }
          }}
        >
          固定 360 × 280
        </Button>
      </Space>
      <Pixi ref={pixiRef} options={{ background, antialias: true }} className="pixi-demo">
        {/* 动画参数透传 animejs：对象值属性为补间配置，其余属性直接透传给 pixiContainer */}
        <Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={3000} ease="linear" loop speed={speed}>
          <pixiGraphics draw={drawStar} />
        </Animate>
        <Animate x={360} y={140} scale={{ to: 1.4 }} duration={900} ease="inOutQuad" loop alternate>
          <pixiGraphics draw={drawCircle} />
        </Animate>
      </Pixi>
    </Flex>
  );
};

render(<InteractiveExample />);

```

- 物理引擎（matter / rapier 双引擎按需懒加载）
- 通过 physics="matter" | "rapier" 声明按需懒加载对应物理引擎，统一物理世界适配器自动按固定步长步进；Segmented 切换引擎会销毁旧世界并重新懒加载，点击画布空白处可投放箱子或小球。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const { default: Pixi, usePhysics, useTick } = _Pixi;
const { Button, Flex, Segmented, Space, Typography } = antd;
const { useCallback, useEffect, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 360;
const COLORS = ['#38bdf8', '#fb7185', '#fbbf24', '#34d399', '#a78bfa', '#f472b6'];

// 初始场景：静态地面/左右墙 + 5 个从上方掉落的多边形
const createInitialEntities = () => {
  const statics = [
    {
      id: 'ground',
      shape: 'rectangle',
      x: STAGE_WIDTH / 2,
      y: STAGE_HEIGHT - 12,
      width: STAGE_WIDTH,
      height: 24,
      isStatic: true,
      color: '#334155'
    },
    { id: 'wall-left', shape: 'rectangle', x: 8, y: STAGE_HEIGHT / 2, width: 16, height: STAGE_HEIGHT, isStatic: true, color: '#334155' },
    {
      id: 'wall-right',
      shape: 'rectangle',
      x: STAGE_WIDTH - 8,
      y: STAGE_HEIGHT / 2,
      width: 16,
      height: STAGE_HEIGHT,
      isStatic: true,
      color: '#334155'
    }
  ];
  const dynamic = [0, 1, 2, 3, 4].map(index => {
    const size = 18 + (index % 3) * 6;
    return {
      id: &#96;init-${index}&#96;,
      shape: index % 2 === 0 ? 'rectangle' : 'circle',
      x: 150 + index * 85,
      y: 60 + (index % 2) * 55,
      width: size * 2,
      height: size * 2,
      radius: size,
      angle: (index - 2) * 0.18,
      color: COLORS[index % COLORS.length]
    };
  });
  return [...statics, ...dynamic];
};

const PhysicsScene = ({ onCountChange }) => {
  const physics = usePhysics();
  const [entities, setEntities] = useState(createInitialEntities);
  const entitiesRef = useRef(entities);
  entitiesRef.current = entities;
  const bodiesRef = useRef(new Map());
  const spritesRef = useRef(new Map());
  const nextIdRef = useRef(1);

  // 挂载时把所有实体加入物理世界，卸载时移除（切换引擎或重置场景都会触发）
  useEffect(() => {
    if (!physics) {
      return undefined;
    }
    const bodies = new Map();
    entitiesRef.current.forEach(entity => {
      const body = physics.addBody({
        shape: entity.shape,
        x: entity.x,
        y: entity.y,
        width: entity.width,
        height: entity.height,
        radius: entity.radius,
        angle: entity.angle,
        isStatic: entity.isStatic,
        restitution: 0.55,
        friction: 0.4
      });
      if (body) {
        bodies.set(entity.id, body);
      }
    });
    bodiesRef.current = bodies;
    onCountChange?.(bodies.size);
    return () => {
      bodies.forEach(body => physics.removeBody(body));
      bodiesRef.current = new Map();
    };
  }, [physics, onCountChange]);

  // 每帧把刚体位姿同步到 Pixi 显示对象（组件内部已按固定步长自动推进物理世界）
  const tickRef = useRef(null);
  tickRef.current = () => {
    bodiesRef.current.forEach((body, id) => {
      const sprite = spritesRef.current.get(id);
      if (!sprite) {
        return;
      }
      const state = physics.getBodyState(body);
      sprite.position.set(state.x, state.y);
      sprite.rotation = state.angle;
    });
  };
  const onTick = useCallback(() => {
    tickRef.current?.();
  }, []);
  useTick(onTick);

  const spawnAt = (x, y) => {
    if (!physics) {
      return;
    }
    const sequence = nextIdRef.current + 1;
    const id = &#96;spawn-${sequence}&#96;;
    const shape = sequence % 2 === 0 ? 'circle' : 'rectangle';
    const size = 16 + Math.random() * 14;
    const spawnX = Math.min(Math.max(x, 40), STAGE_WIDTH - 40);
    const spawnY = Math.min(Math.max(y, 40), STAGE_HEIGHT - 60);
    // 新刚体若与现有刚体重叠（包括快速连续点击同一点），Rapier 的软接触解算会长时间保持穿插状态，
    // 因此投放前按刚体当前位姿做一次重叠检测，重叠时直接忽略本次点击
    const clearance = shape === 'circle' ? size : Math.hypot(size, size);
    const entityMap = new Map(entitiesRef.current.map(item => [item.id, item]));
    let blocked = false;
    bodiesRef.current.forEach((body, bodyId) => {
      if (blocked) {
        return;
      }
      const entity = entityMap.get(bodyId);
      if (!entity) {
        return;
      }
      const state = physics.getBodyState(body);
      const dx = spawnX - state.x;
      const dy = spawnY - state.y;
      const cos = Math.cos(-state.angle);
      const sin = Math.sin(-state.angle);
      const localX = dx * cos - dy * sin;
      const localY = dx * sin + dy * cos;
      const margin = 4;
      if (entity.shape === 'circle') {
        blocked = Math.hypot(localX, localY) < entity.radius + clearance + margin;
      } else {
        blocked = Math.abs(localX) < entity.width / 2 + clearance + margin && Math.abs(localY) < entity.height / 2 + clearance + margin;
      }
    });
    if (blocked) {
      return;
    }
    nextIdRef.current = sequence;
    const entity = {
      id,
      shape,
      x: spawnX,
      y: spawnY,
      width: size * 2,
      height: size * 2,
      radius: size,
      color: COLORS[sequence % COLORS.length]
    };
    const body = physics.addBody({
      shape,
      x: entity.x,
      y: entity.y,
      width: entity.width,
      height: entity.height,
      radius: entity.radius,
      restitution: 0.55,
      friction: 0.4
    });
    if (!body) {
      return;
    }
    bodiesRef.current.set(id, body);
    setEntities(prev => [...prev, entity]);
    onCountChange?.(bodiesRef.current.size);
  };

  return (
    <pixiContainer>
      {/* 背景层：点击空白处按坐标投放新的箱子或小球 */}
      <pixiGraphics
        draw={graphics => {
          graphics.clear();
          graphics.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT).fill('#111c33');
        }}
        eventMode="static"
        onPointerDown={event => spawnAt(event.global.x, event.global.y)}
      />
      {entities.map(entity => (
        <pixiGraphics
          key={entity.id}
          ref={element => {
            if (element) {
              spritesRef.current.set(entity.id, element);
            } else {
              spritesRef.current.delete(entity.id);
            }
          }}
          draw={graphics => {
            graphics.clear();
            if (entity.shape === 'circle') {
              graphics.circle(0, 0, entity.radius).fill(entity.color);
            } else {
              graphics.roundRect(-entity.width / 2, -entity.height / 2, entity.width, entity.height, 4).fill(entity.color);
            }
          }}
          x={entity.x}
          y={entity.y}
          eventMode="static"
          onPointerDown={event => event.stopPropagation()}
        />
      ))}
    </pixiContainer>
  );
};

const PhysicsExample = () => {
  const [engine, setEngine] = useState('matter');
  const [resetKey, setResetKey] = useState(0);
  const [status, setStatus] = useState('loading');
  const [count, setCount] = useState(0);

  const statusText =
    status === 'loading'
      ? &#96;正在按需懒加载 ${engine} 物理引擎…&#96;
      : status === 'error'
        ? '物理引擎加载失败，请点击重试'
        : &#96;当前引擎：${engine} · 刚体数：${count} · 点击画布空白处可投放新物体&#96;;

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={engine}
          onChange={value => {
            setStatus('loading');
            setCount(0);
            setEngine(value);
          }}
          options={[
            { label: 'Matter.js（纯 JS）', value: 'matter' },
            { label: 'Rapier（Rust + WASM）', value: 'rapier' }
          ]}
        />
        <Button onClick={() => setResetKey(value => value + 1)}>重置场景</Button>
        <Text type="secondary">{statusText}</Text>
      </Space>
      <Pixi
        physics={engine}
        physicsOptions={{ gravity: { x: 0, y: 980 }, fixedStep: 1 / 60, maxSubSteps: 4 }}
        options={{ background: '#0f172a', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onPhysicsReady={() => setStatus('ready')}
        onPhysicsError={() => setStatus('error')}
      >
        <PhysicsScene key={&#96;${engine}-${resetKey}&#96;} onCountChange={setCount} />
      </Pixi>
    </Flex>
  );
};

render(<PhysicsExample />);

```

- 小游戏功能扩展（按需懒加载 features）
- 通过 features 声明按需懒加载输入、音频、场景状态、摄像机、粒子、非物理碰撞、帧动画、性能、调试、屏幕与 HUD 扩展；Segmented 可在「完整扩展」与「精简模式」间切换，未声明的扩展模块不会加载，切换时会销毁旧实例并重新创建。
- _Pixi(@components/Pixi),antd(antd)

```jsx
const {
  default: Pixi,
  useSound,
  useTick,
  useInput,
  useAudio,
  useScene,
  useCamera,
  useCollision,
  useParticles,
  useFrameAnimation,
  usePerformance,
  useDebug,
  useScreen,
  useUi,
  Texture
} = _Pixi;
const { Button, Flex, Segmented, Space, Typography } = antd;
const { useCallback, useEffect, useMemo, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 360;
const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 560;
const PLAYER_RADIUS = 16;
const COIN_RADIUS = 12;
const PLAYER_SPEED = 220;
const COIN_COUNT = 5;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// 完整模式声明全部扩展，精简模式只加载输入、场景与 HUD，未声明的扩展模块不会进入主包
const LITE_FEATURES = ['input', 'scene', 'ui'];
const FULL_FEATURES = [
  'input',
  'audio',
  'scene',
  { name: 'camera', options: { zoom: 1.15, bounds: { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT } } },
  'particles',
  'collision',
  'frameAnimation',
  { name: 'performance', options: { maxDpr: 1.5 } },
  'debug',
  'screen',
  'ui'
];

// 合成 AudioBuffer 作为音效源，无需外部音频文件
const createToneBuffer = (audioContext, frequency) => {
  const sampleRate = audioContext.sampleRate;
  const length = Math.floor(sampleRate * 0.12);
  const buffer = audioContext.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const decay = Math.pow(1 - i / length, 2);
    data[i] = Math.sin((2 * Math.PI * frequency * i) / sampleRate) * 0.3 * decay;
  }
  return buffer;
};

// 用离屏 canvas 生成 4 帧金币旋转贴图，演示 frameAnimation 帧动画扩展
const createCoinFrames = () => {
  const scales = [1, 0.7, 0.35, 0.7];
  return scales.map(scaleX => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    context.translate(16, 16);
    context.scale(scaleX, 1);
    context.beginPath();
    context.arc(0, 0, 12, 0, Math.PI * 2);
    context.fillStyle = '#fbbf24';
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = '#f59e0b';
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 6, 0, Math.PI * 2);
    context.strokeStyle = '#fef3c7';
    context.stroke();
    return Texture.from(canvas);
  });
};

const createCoins = () =>
  Array.from({ length: COIN_COUNT }, (_, index) => ({
    id: index + 1,
    x: 120 + Math.random() * (WORLD_WIDTH - 240),
    y: 100 + Math.random() * (WORLD_HEIGHT - 200)
  }));

const CoinSprite = ({ coin, frames }) => {
  const frameAnimation = useFrameAnimation();
  const spriteRef = useRef(null);

  useEffect(() => {
    if (!frameAnimation || !spriteRef.current || frames.length === 0) {
      return undefined;
    }
    const controller = frameAnimation.create(spriteRef.current, { frames, fps: 8, loop: true });
    return () => controller?.destroy();
  }, [frameAnimation, frames]);

  return <pixiSprite ref={spriteRef} texture={frames[0]} x={coin.x} y={coin.y} anchor-x={0.5} anchor-y={0.5} />;
};

const FeatureGameScene = ({ onLoaded }) => {
  const input = useInput();
  const audio = useAudio();
  const scene = useScene();
  const camera = useCamera();
  const particles = useParticles();
  const collision = useCollision();
  const performance = usePerformance();
  const debug = useDebug();
  const screen = useScreen();
  const ui = useUi();
  const soundModule = useSound();

  const frames = useMemo(createCoinFrames, []);
  const player = useRef({ x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 });
  const playerRef = useRef(null);
  const [coins, setCoins] = useState(createCoins);
  const coinsRef = useRef(coins);
  coinsRef.current = coins;
  const scoreRef = useRef(0);
  const timeScaleRef = useRef(1);
  const emitterRef = useRef(null);
  const joystickRef = useRef(null);
  const monitorRef = useRef(null);
  const gridRef = useRef(null);
  const hudRef = useRef({});
  const apiRef = useRef({});
  apiRef.current = { input, audio, scene, camera, particles, collision, performance, debug, screen, ui, soundModule };

  // 注册可选的点击音效，演示 audio 扩展的分组音量与手势解锁
  useEffect(() => {
    const sound = soundModule?.sound;
    if (!sound || typeof sound.exists !== 'function' || sound.exists('coin')) {
      return;
    }
    const audioContext = sound.context?.audioContext;
    if (!audioContext) {
      return;
    }
    sound.add('coin', { source: createToneBuffer(audioContext, 880), channel: 'sfx' });
  }, [soundModule]);

  // 摄像机跟随玩家（精简模式下 camera 为 null）
  useEffect(() => {
    if (!camera) {
      return undefined;
    }
    camera.follow(player.current, { lerp: 0.15 });
    return () => camera.stopFollow();
  }, [camera]);

  // 粒子发射器与虚拟摇杆
  useEffect(() => {
    if (particles) {
      emitterRef.current = particles.createEmitter({
        texture: frames[0],
        rate: 0,
        maxParticles: 120,
        lifetime: { min: 0.25, max: 0.5 },
        speed: { min: 60, max: 180 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 1, end: 0 }
      });
    }
    return () => {
      emitterRef.current?.destroy();
      emitterRef.current = null;
    };
  }, [particles, frames]);

  useEffect(() => {
    if (!input) {
      return undefined;
    }
    joystickRef.current = input.createVirtualJoystick({ position: { right: '16px', bottom: '16px' }, size: 104 });
    return () => {
      joystickRef.current?.destroy();
      joystickRef.current = null;
    };
  }, [input]);

  // FPS 监控与调试网格
  useEffect(() => {
    if (performance) {
      monitorRef.current = performance.createMonitor({ sampleWindow: 500 });
    }
    return () => {
      monitorRef.current?.destroy();
      monitorRef.current = null;
    };
  }, [performance]);

  useEffect(() => {
    if (!debug) {
      return undefined;
    }
    gridRef.current = debug.showGrid({ x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT, size: 80, color: 0x1e3a5f, alpha: 0.6 });
    return () => {
      gridRef.current?.destroy();
      gridRef.current = null;
    };
  }, [debug]);

  // 通过 ui 扩展创建 DOM HUD：得分、能量条、暂停 / 速度 / 网格 / 全屏按钮
  useEffect(() => {
    if (!ui) {
      return undefined;
    }
    const layer = ui.createLayer({ position: 'top-left', gap: '8px', padding: '12px' });
    if (!layer) {
      return undefined;
    }
    const scoreText = ui.createText({ text: '得分 0 · 目标 10', layer, position: 'static', fontSize: '18px', fontWeight: 700 });
    const bar = ui.createProgressBar({ width: 180, height: 10, max: 10, value: 0, layer, position: 'static' });
    const fpsText = ui.createText({ text: performance ? 'FPS --' : 'FPS 未启用', layer, position: 'static', fontSize: '12px', color: '#94a3b8' });
    const pauseButton = ui.createButton({
      label: '暂停 (P)',
      layer,
      position: 'static',
      onClick: () => apiRef.current.scene?.toggle()
    });
    const speedButton = ui.createButton({
      label: '速度 1x',
      layer,
      position: 'static',
      onClick: () => {
        const next = timeScaleRef.current === 1 ? 0.5 : timeScaleRef.current === 0.5 ? 1.5 : 1;
        timeScaleRef.current = next;
        apiRef.current.scene?.setTimeScale(next);
        speedButton?.setLabel(&#96;速度 ${next}x&#96;);
      }
    });
    const gridButton = debug
      ? ui.createButton({
          label: '网格 开',
          layer,
          position: 'static',
          onClick: () => {
            if (gridRef.current) {
              gridRef.current.destroy();
              gridRef.current = null;
              gridButton?.setLabel('网格 关');
            } else {
              gridRef.current = apiRef.current.debug?.showGrid({
                x: 0,
                y: 0,
                width: WORLD_WIDTH,
                height: WORLD_HEIGHT,
                size: 80,
                color: 0x1e3a5f,
                alpha: 0.6
              });
              gridButton?.setLabel('网格 开');
            }
          }
        })
      : null;
    const fullscreenButton = screen
      ? ui.createButton({
          label: '全屏',
          layer,
          position: 'static',
          onClick: () => apiRef.current.screen?.toggleFullscreen()
        })
      : null;
    const handleFullscreenChange = () => {
      hudRef.current.fullscreenButton?.setLabel(document.fullscreenElement ? '退出全屏' : '全屏');
    };
    if (screen) {
      document.addEventListener('fullscreenchange', handleFullscreenChange);
    }
    hudRef.current = { layer, scoreText, bar, fpsText, pauseButton, speedButton, gridButton, fullscreenButton };
    onLoaded?.({
      hasCamera: Boolean(camera),
      hasParticles: Boolean(particles),
      hasCollision: Boolean(collision),
      hasDebug: Boolean(debug)
    });
    return () => {
      if (screen) {
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
      }
      layer.destroy();
      hudRef.current = {};
    };
  }, [ui, performance, debug, screen, camera, particles, collision, onLoaded]);

  // 键盘 P 切换暂停（暂停后 ticker 停止，无法在 tick 中读取按键，因此用事件监听）
  useEffect(() => {
    if (!input) {
      return undefined;
    }
    const offPause = input.on('keydown', ({ code }) => {
      if (code === 'KeyP') {
        apiRef.current.scene?.toggle();
      }
    });
    return () => offPause();
  }, [input]);

  const collectCoin = coin => {
    const next = {
      id: coin.id,
      x: 100 + Math.random() * (WORLD_WIDTH - 200),
      y: 80 + Math.random() * (WORLD_HEIGHT - 160)
    };
    coinsRef.current = coinsRef.current.map(item => (item.id === coin.id ? next : item));
    setCoins(coinsRef.current);
    scoreRef.current += 1;
    const score = scoreRef.current;
    hudRef.current.scoreText?.setText(&#96;得分 ${score} · 目标 10&#96;);
    hudRef.current.bar?.setValue(score % 10);
    emitterRef.current?.burst(14, { x: coin.x, y: coin.y, tint: 0xfbbf24 });
    apiRef.current.camera?.shake(6, 160);
    apiRef.current.audio?.playSfx('coin', { group: 'sfx', volume: 0.7 });
  };

  const tickRef = useRef(null);
  tickRef.current = ticker => {
    const dt = Math.min((ticker?.deltaMS ?? 16.6667) / 1000, 0.05);
    let dx = 0;
    let dy = 0;
    const currentInput = apiRef.current.input;
    if (currentInput) {
      if (currentInput.isDown('ArrowLeft') || currentInput.isDown('KeyA')) {
        dx -= 1;
      }
      if (currentInput.isDown('ArrowRight') || currentInput.isDown('KeyD')) {
        dx += 1;
      }
      if (currentInput.isDown('ArrowUp') || currentInput.isDown('KeyW')) {
        dy -= 1;
      }
      if (currentInput.isDown('ArrowDown') || currentInput.isDown('KeyS')) {
        dy += 1;
      }
    }
    const joystick = joystickRef.current;
    if (joystick?.vector?.active) {
      dx += joystick.vector.x;
      dy += joystick.vector.y;
    }
    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy) || 1;
      const position = player.current;
      position.x = clamp(position.x + (dx / length) * PLAYER_SPEED * dt, PLAYER_RADIUS, WORLD_WIDTH - PLAYER_RADIUS);
      position.y = clamp(position.y + (dy / length) * PLAYER_SPEED * dt, PLAYER_RADIUS, WORLD_HEIGHT - PLAYER_RADIUS);
      playerRef.current?.position.set(position.x, position.y);
    }
    const currentCollision = apiRef.current.collision;
    if (currentCollision) {
      coinsRef.current.forEach(coin => {
        const hit = currentCollision.circleCircle(
          { x: player.current.x, y: player.current.y, radius: PLAYER_RADIUS },
          { x: coin.x, y: coin.y, radius: COIN_RADIUS }
        );
        if (hit) {
          collectCoin(coin);
        }
      });
    }
    const monitor = monitorRef.current;
    if (monitor && monitor.fps > 0) {
      hudRef.current.fpsText?.setText(&#96;FPS ${monitor.fps} · ${monitor.frameTime}ms&#96;);
    }
  };
  const onTick = useCallback(ticker => {
    tickRef.current?.(ticker);
  }, []);
  useTick(onTick);

  // 监听暂停状态变化，同步暂停按钮文案
  useEffect(() => {
    if (!scene) {
      return undefined;
    }
    return scene.on('change', ({ paused }) => {
      hudRef.current.pauseButton?.setLabel(paused ? '继续 (P)' : '暂停 (P)');
    });
  }, [scene]);

  return (
    <pixiContainer>
      <pixiGraphics
        draw={graphics => {
          graphics.clear();
          graphics.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill('#0b1224');
          graphics.rect(0, 0, WORLD_WIDTH, 6).fill('#1d4ed8');
          graphics.rect(0, WORLD_HEIGHT - 6, WORLD_WIDTH, 6).fill('#1d4ed8');
        }}
      />
      {coins.map(coin => (
        <CoinSprite key={coin.id} coin={coin} frames={frames} />
      ))}
      <pixiGraphics
        ref={playerRef}
        draw={graphics => {
          graphics.clear();
          graphics.circle(0, 0, PLAYER_RADIUS).fill('#38bdf8');
          graphics.circle(0, 0, PLAYER_RADIUS - 6).fill('#e0f2fe');
        }}
        x={player.current.x}
        y={player.current.y}
      />
    </pixiContainer>
  );
};

const FeaturesExample = () => {
  const [mode, setMode] = useState('full');
  const [loaded, setLoaded] = useState([]);
  const [error, setError] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const [sceneInfo, setSceneInfo] = useState({});
  const pixiRef = useRef(null);

  const features = mode === 'full' ? FULL_FEATURES : LITE_FEATURES;

  const handleLoaded = useCallback(info => {
    setSceneInfo(info);
  }, []);

  const switchMode = value => {
    setLoaded([]);
    setError('');
    setMode(value);
  };

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={mode}
          onChange={switchMode}
          options={[
            { label: '完整扩展（11 个）', value: 'full' },
            { label: '精简模式（3 个）', value: 'lite' }
          ]}
        />
        <Button
          onClick={() => {
            setResetKey(value => value + 1);
          }}
        >
          重置场景
        </Button>
        <Text type="secondary">WASD / 方向键或左下角摇杆移动，收集金币；P 暂停</Text>
      </Space>
      <Space wrap>
        <Text type="secondary">{&#96;已懒加载扩展：${loaded.length ? loaded.join('、') : '加载中…'}&#96;}</Text>
        <Text type="secondary">{&#96;相机：${sceneInfo.hasCamera ? '启用' : '未加载'} · 粒子：${sceneInfo.hasParticles ? '启用' : '未加载'} · 碰撞：${sceneInfo.hasCollision ? '启用' : '未加载'}&#96;}</Text>
        {error ? <Text type="danger">{error}</Text> : null}
      </Space>
      <Pixi
        ref={pixiRef}
        features={features}
        options={{ background: '#0b1224', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onFeatureReady={featureName => {
          setLoaded(prev => (prev.includes(featureName) ? prev : [...prev, featureName]));
        }}
        onFeatureError={featureError => setError(featureError?.message || '扩展加载失败')}
      >
        <FeatureGameScene key={&#96;${mode}-${resetKey}&#96;} onLoaded={handleLoaded} />
      </Pixi>
    </Flex>
  );
};

render(<FeaturesExample />);

```

### API

#### Pixi

基于 `@pixi/react` 的 PixiJS v8 画布组件，默认随外层容器尺寸自适应。

##### 属性说明

| 属性名           | 说明                                                                                                                                                                                                                                                                                                                                                          | 类型                      | 默认值     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ---------- |
| options          | 传给 `@pixi/react` `<Application>` 的 PixiJS 初始化配置，如 `background`、`backgroundAlpha`、`antialias`、`resolution`、`autoDensity`、`preference`、`resizeTo` 等；默认 `{ resolution: window.devicePixelRatio \|\| 1, autoDensity: true }`，可覆盖；其中 `background` / `backgroundColor` / `backgroundAlpha` 支持运行时动态更新                            | object                    | 见说明     |
| width            | 外层容器 CSS 宽度；未传时跟随父容器；传数值时同时作为渲染器固定宽度，不再自动绑定容器 resize                                                                                                                                                                                                                                                                  | number \| string          | -          |
| height           | 外层容器 CSS 高度；未传时跟随父容器；传数值时同时作为渲染器固定高度，不再自动绑定容器 resize                                                                                                                                                                                                                                                                  | number \| string          | -          |
| autoResize       | 是否在未指定 `options.resizeTo` 且未固定渲染器尺寸（`options.width` / `options.height` 或数值型 `width` / `height`）时，自动将画布尺寸绑定到外层容器                                                                                                                                                                                                          | boolean                   | true       |
| assets           | 声明需要预加载的资源，组件自动调用 PixiJS `Assets.load`；支持 URL 字符串、数组（`'/a.png'` 或 `{ alias, src, data }`）、映射对象（`{ hero: '/hero.png' }`）或单个资源描述；加载完成前不渲染 `children`                                                                                                                                                        | string \| array \| object | -          |
| sound            | 是否按需懒加载 `@pixi/sound`（动态 `import`，未声明时不会加载该包）；声明后先加载音效包再加载 `assets`，以便注册音频 loader                                                                                                                                                                                                                                   | boolean                   | false      |
| physics          | 声明物理引擎并按需懒加载：`'matter'` 动态加载 `matter-js`，`'rapier'` 动态加载 `@dimforge/rapier2d-compat` 并完成 WASM 初始化；未声明时不会加载任何物理包；加载完成前不渲染 `children`，切换引擎会销毁旧物理世界并重新加载                                                                                                                                    | `'matter' \| 'rapier'`    | -          |
| physicsOptions   | 物理世界配置：`{ gravity, fixedStep, maxSubSteps, autoStep }`；`gravity` 单位为像素/秒²（默认 `{ x: 0, y: 980 }`，y 向下），`fixedStep` 固定步长（默认 `1 / 60` 秒），`maxSubSteps` 单帧最多补步数（默认 `5`），`autoStep` 是否每帧自动推进（默认 `true`）；仅在创建世界时读取，修改后需切换 `physics` 或重新挂载生效                                         | object                    | 见说明     |
| features         | 声明需要按需懒加载的功能扩展，支持字符串（`'input'`）、数组（`['scene', { name: 'camera', options: { zoom: 1.2 } }]`）或单个字符串；每个扩展通过动态 `import` 独立分包，未声明时不会加载对应模块；全部就绪后渲染 `children`，切换声明或卸载时销毁旧实例                                                                                                       | string \| array           | -          |
| featureOptions   | 按扩展名称配置选项，如 `{ camera: { zoom: 1.2 }, performance: { maxDpr: 1.5 } }`，与内联 `{ name, options }` 合并（内联优先）；`performance.maxDpr` 会在 `Application` 初始化前即限制渲染 `resolution`                                                                                                                                                        | object                    | -          |
| renderLoading    | 自定义加载与错误态渲染方法，参数为 `{ progress, percent, soundLoading, assetsLoading, physicsLoading, featuresLoading, loadingFeatures, error, retry }`；返回 `null` / `false` / `0` / 空字符串可隐藏遮罩；不传时默认显示进度条与百分比（仅加载音效或物理引擎时显示对应文案），加载失败时显示错误信息与「重试」按钮；加载层由组件内部上下左右居中覆盖在画布上 | function(state)           | 默认加载层 |
| onInit           | 应用初始化完成回调，参数为 PixiJS `Application` 实例                                                                                                                                                                                                                                                                                                          | function(app)             | -          |
| onAssetsLoaded   | `assets` 加载完成回调，参数为 `alias -> resource` 映射                                                                                                                                                                                                                                                                                                        | function(resources)       | -          |
| onAssetsProgress | `assets` 加载进度回调                                                                                                                                                                                                                                                                                                                                         | function(progress)        | -          |
| onAssetsError    | `assets` 加载失败回调                                                                                                                                                                                                                                                                                                                                         | function(error)           | -          |
| onSoundReady     | `@pixi/sound` 懒加载完成回调，参数为模块对象（含 `sound`、`Sound`、`filters` 等）                                                                                                                                                                                                                                                                             | function(module)          | -          |
| onSoundError     | `@pixi/sound` 懒加载失败回调                                                                                                                                                                                                                                                                                                                                  | function(error)           | -          |
| onPhysicsReady   | 物理引擎懒加载并创建世界完成回调，参数为统一物理世界适配器（见下方「物理引擎」）                                                                                                                                                                                                                                                                              | function(physics)         | -          |
| onPhysicsError   | 物理引擎懒加载或初始化失败回调                                                                                                                                                                                                                                                                                                                                | function(error)           | -          |
| onFeatureReady   | 单个功能扩展加载并创建实例完成回调，参数为 `(name, api)`；按 `features` 声明顺序逐个触发                                                                                                                                                                                                                                                                      | function(name, api)       | -          |
| onFeatureError   | 功能扩展懒加载或创建失败回调，参数为 `error`；加载层同时显示错误信息与「重试」按钮                                                                                                                                                                                                                                                                            | function(error)           | -          |
| children         | 声明式 PixiJS 子节点，如 `<pixiContainer />`、`<pixiGraphics />`、`<pixiText />`；仅在 `sound`、`assets`、`physics` 与 `features` 均就绪后渲染                                                                                                                                                                                                                | ReactNode                 | -          |
| className        | 外层容器类名                                                                                                                                                                                                                                                                                                                                                  | string                    | -          |
| style            | 外层容器样式                                                                                                                                                                                                                                                                                                                                                  | object                    | -          |
| ...props         | 其余属性直接透传给 `@pixi/react` 的 `<Application>`                                                                                                                                                                                                                                                                                                           | -                         | -          |

##### Ref 方法

| 方法名         | 参数                            | 返回值                    | 说明                                                                     |
| -------------- | ------------------------------- | ------------------------- | ------------------------------------------------------------------------ |
| getApplication | -                               | Application \| null       | 获取 PixiJS `Application` 实例                                           |
| getCanvas      | -                               | HTMLCanvasElement \| null | 获取画布元素                                                             |
| getContainer   | -                               | HTMLDivElement \| null    | 获取外层容器元素                                                         |
| getSound       | -                               | object \| null            | 获取懒加载完成的 `@pixi/sound` 模块，未声明 `sound` 或加载中返回 null    |
| getAssets      | -                               | object \| null            | 获取已加载的 `alias -> resource` 映射，未声明 `assets` 或加载中返回 null |
| getPhysics     | -                               | object \| null            | 获取统一物理世界适配器，未声明 `physics` 或加载中返回 null               |
| getFeature     | name: string                    | object \| null            | 按名称获取已创建的功能扩展 API，未声明或加载中返回 null                  |
| getFeatures    | -                               | Record<string, object>    | 获取全部已创建的功能扩展 API 映射                                        |
| hasFeature     | name: string                    | boolean                   | 判断某个功能扩展是否已加载就绪                                           |
| resize         | width?: number, height?: number | void                      | 调整渲染器尺寸；省略参数时使用容器当前宽高                               |

##### 预注册标签与导出

默认通过 `extend` 注册 `AnimatedSprite`、`Container`、`Graphics`、`HtmlText`、`Sprite`、`Text`、`TilingSprite`，对应 `<pixiAnimatedSprite />`、`<pixiContainer />`、`<pixiGraphics />`、`<pixiHtmlText />`、`<pixiSprite />`、`<pixiText />`、`<pixiTilingSprite />`。

这些 `pixi*` 标签由 `extend` 注册到 `@pixi/react` 的全局 catalogue，加载 Pixi 组件后即可直接使用，**无需 import，且首字母必须小写**（React 将小写标签作为 intrinsic 元素交给 `@pixi/react` 的 reconciler；`@pixi/react` 会去掉 `pixi` 前缀再匹配已注册的类）。若写成 `<PixiContainer />`，React 会按 JS 变量查找而报错。需要注册自定义类时可调用 `Pixi.extend({ MyPixiClass })`，然后使用 `<pixiMyPixiClass />`。

| 名称                                                                                                                                                      | 说明                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pixi.extend                                                                                                                                               | 暴露 `@pixi/react` 的 `extend`，用于注册更多 PixiJS 类                                                                                                    |
| useApplication                                                                                                                                            | 在子节点中获取当前 `Application` 上下文                                                                                                                   |
| useTick                                                                                                                                                   | 在当前 `Application` 的 ticker 上注册逐帧回调                                                                                                             |
| useExtend                                                                                                                                                 | 以 Hook 方式注册 PixiJS 类                                                                                                                                |
| useSound                                                                                                                                                  | 在 `children` 中获取懒加载完成的 `@pixi/sound` 模块，未声明 `sound` 或加载中返回 null                                                                     |
| useAssets                                                                                                                                                 | 在 `children` 中获取 `assets` 加载完成的 `alias -> resource` 映射                                                                                         |
| usePhysics                                                                                                                                                | 在 `children` 中获取统一物理世界适配器，未声明 `physics` 或加载中返回 null                                                                                |
| useFeature / useInput / useAudio / useScene / useCamera / useParticles / useCollision / useFrameAnimation / usePerformance / useDebug / useScreen / useUi | 在 `children` 中按名称或对应扩展获取已加载的功能扩展 API，未声明或加载中返回 null（`useFeature(name)` 可获取任意扩展）                                    |
| Pixi.loadFeature / loadFeatureModule                                                                                                                      | 手动按名称懒加载扩展模块，返回带模块级缓存的 Promise，失败后允许重试                                                                                      |
| Pixi.FEATURES / FEATURE_META、Pixi.featureNames / FEATURE_NAMES                                                                                           | 扩展元信息映射（`{ title, description }`）与支持的全部扩展名称列表                                                                                        |
| Pixi.loadSound / loadSound                                                                                                                                | 手动触发 `@pixi/sound` 懒加载，返回带模块级缓存的 Promise，多处调用只加载一次                                                                             |
| Pixi.loadPhysics / loadPhysics                                                                                                                            | 按引擎名称（`'matter'` / `'rapier'`）懒加载对应物理模块，返回带模块级缓存的 Promise                                                                       |
| Pixi.loadMatter / loadMatter、Pixi.loadRapier / loadRapier                                                                                                | 分别懒加载 `matter-js` 与 `@dimforge/rapier2d-compat`（后者包含 `await RAPIER.init()`）                                                                   |
| Pixi.createPhysicsWorld / createPhysicsWorld                                                                                                              | 根据引擎名称与模块创建统一物理世界适配器                                                                                                                  |
| Pixi.Application / Application                                                                                                                            | 从 `@pixi/react` 重新导出的 `Application` 组件                                                                                                            |
| Animate / useAnimate / animate                                                                                                                            | 基于 animejs v5 的声明式与命令式动画 API                                                                                                                  |
| createTimeline / stagger / easings                                                                                                                        | 从 `animejs` 重新导出，用于时间轴编排、交错延迟与缓动函数；`easings` 为 animejs 原生对象（含 `eases` 与 `parseEaseString`，如 `easings.eases.inOutQuad`） |
| Assets / Texture / ImageSource / extensions / ExtensionType / AnimatedSprite / Container / Graphics / HtmlText / Sprite / Text / TilingSprite             | 从 `pixi.js` 重新导出的常用对象与工具；`extensions` + `ExtensionType.LoadParser` 可注册自定义资源解析器                                                   |

##### 动画 API（animejs v5）

组件动画基于 [animejs](https://animejs.com/) v5，透传其原生参数与播放能力，仅对 PixiJS 的 `ObservablePoint`（`scale` / `position` / `pivot` / `anchor` / `skew`）做 `set()` 同步适配：支持 `scale={{ to: 1.4 }}`、`position={{ to: { x: 300, y: 50 } }}`、`position={{ to: [300, 50] }}`、`{ by }` 与 `{ from, by }` 等写法，x / y 两个分量分别补间并保留各自初始值。

声明式用法：`<Animate>` 渲染一个 `pixiContainer`，对象值属性作为补间配置，其余属性透传给该容器；也兼容 `{ by: 360 }`、`yoyo`、`repeat`、`easeInOutQuad` 等写法。

```jsx
<Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={3000} ease="linear" loop speed={2}>
  <pixiGraphics draw={drawStar} />
</Animate>
<Animate x={360} y={140} scale={{ to: 1.4 }} duration={900} ease="inOutQuad" loop alternate>
  <pixiGraphics draw={drawCircle} />
</Animate>
```

| 名称                          | 说明                                                                                                                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Animate                       | 声明式动画容器，支持 animejs 全部参数（`duration`、`delay`、`ease`、`loop`、`alternate`、`keyframes`、`onUpdate`、`onComplete` 等）；`speed` 映射为 `playbackRate` 并可实时调整；ref 提供 `play` / `pause` / `stop` / `restart` / `getTarget` / `getAnimation` |
| useAnimate(targetRef, config) | 给已有显示对象 ref 添加动画，返回动画控制器 ref，卸载时自动 `stop()`                                                                                                                                                                                           |
| animate(target, config)       | 命令式创建动画，直接返回 animejs 动画实例（附加 `stop()` / `getTarget()`），可配合 `createTimeline`、`stagger` 编排                                                                                                                                            |

动画事件回调（`onUpdate`、`onComplete` 等）的参数为 animejs 动画实例，回调更新后始终调用最新闭包且不会重建动画；缓动名称优先使用 animejs 原生写法（如 `inOutQuad`、`outBack`、`outElastic`），也兼容 `easeInOutQuad`、`easeOutBounce` 等全部 `easeIn*` / `easeOut*` / `easeInOut*` 别名，未知名称会在控制台给出警告。`easings` 为 animejs 原生导出对象（含 `eases`、`parseEaseString`），没有 `easings.easeInOutQuad` 这类扁平属性，可直接使用字符串或 `easings.eases.inOutQuad`。

##### 物理引擎（matter / rapier）

PixiJS 官方不提供物理引擎。组件通过 `physics` 声明按需懒加载第三方物理引擎，并把两者的差异收敛为同一套世界适配器，业务代码可在不感知引擎差异的情况下切换：

```jsx
const { default: Pixi, usePhysics, useTick } = _Pixi;

const Scene = () => {
  const physics = usePhysics(); // { engine, module, world, addBody, removeBody, getBodyState, step, destroy }
  const bodyRef = useRef(null);

  useEffect(() => {
    bodyRef.current = physics.addBody({ shape: 'rectangle', x: 200, y: 40, width: 40, height: 40, restitution: 0.5 });
    return () => physics.removeBody(bodyRef.current);
  }, [physics]);

  useTick(() => {
    const state = physics.getBodyState(bodyRef.current);
    spriteRef.current?.position.set(state.x, state.y);
  });

  return <pixiGraphics ref={spriteRef} draw={drawBox} />;
};

<Pixi physics="matter" physicsOptions={{ gravity: { x: 0, y: 980 } }}>
  <Scene />
</Pixi>;
```

| 适配器成员                                       | 说明                                                                                                                                                                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| engine                                           | 当前引擎名称：`'matter'` 或 `'rapier'`                                                                                                                                                                                                                 |
| module                                           | 懒加载得到的原始模块（`matter-js` 模块对象或 `@dimforge/rapier2d-compat` 的 RAPIER 对象）                                                                                                                                                              |
| world                                            | 原始物理世界：Matter 为 `Engine` 实例，Rapier 为 `World` 实例                                                                                                                                                                                          |
| gravity / fixedStep / maxSubSteps                | 创建时生效的物理世界配置                                                                                                                                                                                                                               |
| addBody(descriptor)                              | 创建刚体并加入世界，返回刚体句柄；`descriptor` 支持 `{ shape: 'rectangle' \| 'circle', x, y, width, height, radius, angle, isStatic, isKinematic, isSensor, collisionCategory, collisionMask, restitution, friction, density, label }`，`angle` 为弧度 |
| removeBody(body)                                 | 从世界中移除刚体；移除前会缓存其最近位姿并标记失效，世界销毁后调用安全跳过                                                                                                                                                                             |
| getBodyState(body)                               | 读取刚体位姿，返回 `{ x, y, angle }`（`angle` 为弧度）；刚体移除后或世界销毁后返回最近一次缓存位姿，避免旧场景 tick 访问已失效的刚体（Rapier 会触发 WASM panic）                                                                                       |
| setBodyState(body, state)                        | 传送刚体到指定位姿 `{ x, y, angle }`，并唤醒刚体；运动学刚体同样生效                                                                                                                                                                                   |
| getVelocity(body) / setVelocity(body, velocity)  | 读取或设置线速度，单位像素/秒；Matter 内部速度按每帧位移换算                                                                                                                                                                                           |
| applyForce(body, force)                          | 对刚体施加持续力（像素/秒² 量级），下一物理步生效                                                                                                                                                                                                      |
| applyImpulse(body, impulse)                      | 对刚体施加瞬时冲量，按质量换算为速度增量                                                                                                                                                                                                               |
| wakeUp(body)                                     | 唤醒休眠中的刚体                                                                                                                                                                                                                                       |
| setGravity(gravity)                              | 运行时修改重力 `{ x, y }`（像素/秒²）                                                                                                                                                                                                                  |
| getBodies()                                      | 获取当前世界所有有效刚体数组                                                                                                                                                                                                                           |
| getBodyMeta(body)                                | 获取创建时记录的刚体元信息（形状、尺寸、碰撞过滤、传感器、静态/运动学标记等）                                                                                                                                                                          |
| getDebugShapes()                                 | 获取所有刚体的调试绘制几何（`{ shape, x, y, angle, width, height, radius, isStatic, isKinematic, isSensor, label }`），配合 `debug.showColliders` 使用                                                                                                 |
| raycast(origin, direction, maxDistance, options) | 射线检测，返回最近命中 `{ body, distance, point, normal }` 或 `null`；`options` 支持 `{ includeSensors, filter }`                                                                                                                                      |
| queryPoint(point, options)                       | 点查询，返回包含该点的刚体数组（`options.includeSensors` 可包含传感器）                                                                                                                                                                                |
| queryArea(area, options)                         | 区域查询，`area` 支持 `{ x, y, width, height }` 或 `{ x, y, radius }`，返回相交刚体数组                                                                                                                                                                |
| createJoint(type, bodyA, bodyB, options)         | 创建关节约束，`type` 为 `'revolute'`（旋转关节）或 `'distance'` / `'spring'`（距离/弹簧约束），返回关节句柄                                                                                                                                            |
| removeJoint(joint)                               | 移除关节约束                                                                                                                                                                                                                                           |
| on(event, handler) / off(event, handler)         | 监听物理事件：`'collisionStart'`、`'collisionEnd'`、`'collisionActive'`，载荷为 `{ bodyA, bodyB, sensorA, sensorB }`；返回取消函数                                                                                                                     |
| step(deltaSeconds)                               | 按固定步长推进模拟：内部用累积器把帧间隔拆分为 `fixedStep` 的整数倍，最多补 `maxSubSteps` 步；返回本次实际步数                                                                                                                                         |
| destroy()                                        | 销毁物理世界（切换引擎或组件卸载时自动调用，重复调用安全）                                                                                                                                                                                             |

- 两种引擎统一使用 **PixiJS 像素坐标系**（y 向下）：`gravity` 以像素/秒² 表示，默认 `{ x: 0, y: 980 }`；Matter 侧会自动换算为其内部重力比例，Rapier 侧直接作为世界重力使用
- 声明 `physics` 后，组件在 `Application` 的 ticker 上每帧自动调用 `physics.step(ticker.deltaMS / 1000)`；将 `physicsOptions.autoStep` 设为 `false` 可关闭自动步进，由业务自行控制
- `physics` 变化（如从 `'matter'` 切到 `'rapier'`）时，组件会销毁旧物理世界、重新懒加载新引擎，并在加载期间显示加载层，完成后重新挂载 `children`
- 物理引擎加载失败时复用统一的错误态与「重试」按钮；`renderLoading` 参数新增 `physicsLoading`，`onPhysicsReady` / `onPhysicsError` 可监听加载结果
- `matter-js` 与 `@dimforge/rapier2d-compat` 的懒加载均在模块级缓存，失败后允许重试；Rapier 的 `loadRapier` 会等待 `RAPIER.init()` 完成 WASM 初始化

##### 功能扩展（features，按需懒加载）

小游戏常用的输入、音频、场景状态、摄像机、粒子、碰撞辅助、帧动画、性能、调试、屏幕与 HUD 能力拆分为 11 个独立扩展。调用方通过 `features` 声明所需扩展，组件用动态 `import` 分别打包与加载，未声明的扩展不会进入首屏加载；全部就绪后创建实例并通过 React Context 与 ref 暴露：

```jsx
const { default: Pixi, useInput, useCamera, useUi } = _Pixi;

const Scene = () => {
  const input = useInput(); // 键盘 / 指针 / 摇杆 / 按钮
  const camera = useCamera(); // 跟随、缩放、边界、震动
  const ui = useUi(); // DOM HUD / 按钮 / 进度条 / 文本
  useTick(() => {
    if (input?.isDown('ArrowRight')) {
      /* 移动角色 */
    }
  });
  return <pixiContainer />;
};

<Pixi features={['input', 'camera', { name: 'ui', options: {} }]} featureOptions={{ camera: { zoom: 1.2 } }} onFeatureReady={(name, api) => {}}>
  <Scene />
</Pixi>;
```

- `features` 支持 `'input'`、`['input', 'scene']`、`[{ name: 'camera', options: { zoom: 2 } }]`；`featureOptions` 按名称补充或覆盖选项（内联 `options` 优先）
- 扩展加载期间 `renderLoading` 会收到 `featuresLoading: true` 与 `loadingFeatures`（尚未就绪的扩展名数组），默认加载文案显示「扩展（a、b）」
- 扩展加载或创建失败时进入统一错误态（可重试），并回调 `onFeatureError(error)`；每个扩展创建成功时回调 `onFeatureReady(name, api)`
- 切换 `features` 声明或组件卸载时自动销毁旧扩展实例（逆序调用 `destroy()`）并重新创建
- 扩展实例可通过 `useFeature(name)` / `useInput()` 等 Hook 在 `children` 中读取，也可通过 ref 的 `getFeature(name)`、`getFeatures()`、`hasFeature(name)` 读取；`audio` 扩展会自动触发 `@pixi/sound` 懒加载
- 扩展运行时对象为 `{ app, container, canvas, getPhysics, getSound, getAssets, getFeatures }`，各扩展模块导出 `name` 与 `create(runtime, options)`，返回对象均含 `destroy()`

###### input：输入管理

键盘：`isDown(code)`、`wasPressed(code)`（读取并消耗）、`getKeys()`、`clearPressed()`，事件 `keydown` / `keyup`；默认阻止方向键与空格滚动，失焦或页面隐藏时清空按键。

指针与手势：`getPointer(id?)`、`getPointers()`、`isPointerDown(id?)`，支持多点；事件 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`tap`、`longpress`、`dragstart`、`dragmove`、`dragend`、`pinch`；`on(event, handler)` 返回取消函数。指针坐标已按画布尺寸换算为 `{ x, y }`。

DOM 控件：`createVirtualJoystick({ size, knobSize, deadzone, position, background, knobColor, opacity, onChange, onEnd })` 返回 `{ element, knob, vector, getVector(), reset(), destroy() }`（`vector` 为 `{ x, y, active, angle, magnitude }`）；`createButton({ label, size, position, style, onClick, onDown, onUp, onChange })` 返回 `{ element, isPressed(), setPressed(), setLabel(), destroy() }`；`getJoysticks()`、`getButtons()`。

###### audio：音频管理

基于 `@pixi/sound`：`play(alias, { group, volume, ... })`、`playSfx(alias, opts)`（`single: false`，支持叠播）、`stop(alias)`、`stopAll()`、`pause(alias)`、`resume(alias)`、`pauseAll()`、`resumeAll()`、`bgm(alias, opts)`（同曲不重播、切曲自动停旧曲，默认循环）、`stopBgm()`、`getBgm()`、`setMasterVolume(value)` / `getMasterVolume()`、`setMuted(value)` / `isMuted()` / `toggleMute()`、`setGroupVolume(group, value)` / `getGroupVolume(group)`、`unlock()` / `isUnlocked()`（首次用户手势自动解锁 WebAudio）。

###### scene：场景状态

`pause()`、`resume()`、`toggle()`、`isPaused()`、`setTimeScale(value)`（同步 `app.ticker.speed` 与已注册动画速度）、`restart()`、`on('pause' | 'resume' | 'change' | 'restart', handler)`；`registerAnimation(controller, baseSpeed)` 用于把 animejs 动画控制器纳入暂停与时间缩放联动（`<Animate>` / `useAnimate` 已自动注册）；页面隐藏时默认自动暂停（`autoPauseOnBlur: false` 可关闭）。

###### camera：摄像机

`setWorld(container)`（默认 `app.stage`）、`setPosition(x, y)`、`moveBy(dx, dy)`、`getPosition()`、`setZoom(value)`、`zoomTo(value, lerp)`、`getZoom()`、`follow(source | () => source, { offset, lerp })`、`stopFollow()`、`setBounds({ x, y, width, height })`、`getBounds()`、`shake(intensity, duration)`、`worldToScreen(x, y)`、`screenToWorld(x, y)`、`update()`。摄像机以视口中心对齐世界坐标并自动限制在边界内。

###### particles：粒子与对象池

`createEmitter(config)`：支持 `x, y, tint, maxParticles, rate, lifetime, speed, angle, gravity, scale: { start, end }, alpha: { start, end }, rotationSpeed, blendMode, autoStart, texture, parent`；返回 `{ container, x, y, activeCount, poolSize, isEmitting, setPosition, setConfig, emit(overrides), burst(count, overrides), start, stop, clear, update(deltaSeconds), destroy }`，内部复用精灵对象池。

`createPool({ create, reset, dispose, initial, max })` 返回通用对象池 `{ acquire(...args), release(item), available, created, clear(), destroy() }`。

###### collision：非物理碰撞辅助

纯函数：`normalizeBounds`、`rectRect`、`pointInRect`、`pointInCircle`、`circleCircle`、`circleRect`、`rayAabb(origin, direction, rect, maxDistance)`（返回 `{ distance, point, normal } | null`）、`createPixelMask(texture, { alphaThreshold })`、`pixelHitTest(spriteA, spriteB, { step, alphaThreshold })`（纹理不可读时退化为包围盒检测）。

空间分区：`createSpatialHash({ cellSize })` 返回 `{ insert, update, remove, query, queryRect, queryPoint, clear, size }`；`createQuadtree({ x, y, width, height, maxObjects, maxDepth })` 返回 `{ insert, query, queryRect, clear }`。

###### frameAnimation：帧动画

`create(target, config)`：`frames`（Texture 数组或帧名字符串数组）或 `sheet` + `animation`（spritesheet 的动画名），支持 `fps, loop, pingpong, speed, startFrame, autoplay, onFrame, onLoop, onComplete`；返回控制器 `{ currentFrame, totalFrames, isPlaying, isFinished, fps, speed, frames, play(), pause(), resume(), stop(), gotoAndStop(index), gotoAndPlay(index), setSpeed(value), setFps(value), setLoop(value), destroy() }`。

###### performance：性能与资源

`setMaxDpr(value)` / `getMaxDpr()` / `getResolution()` / `applyResolution()`（`maxDpr` 也会在 `Application` 初始化前限制 `resolution`，并监听窗口 resize）；`createMonitor({ sampleWindow, overlay })` 返回 `{ fps, frameTime, minFrameTime, maxFrameTime, frames, element, reset(), destroy() }`；`createCuller({ container, margin, getViewport, getBounds, autoUpdate })` 按视口裁剪 `container.children` 可见性（`child.cullable === false` 可跳过），返回 `{ update, setContainer, setEnabled, destroy }`；`unload(aliases)` / `unloadAll()` 卸载 `Assets` 资源并返回每个资源的成功布尔数组。

###### debug：调试工具

`showColliders(physics, { color, sensorColor, staticColor, lineWidth, fillAlpha, parent, autoUpdate })` 绘制物理碰撞体并逐帧刷新，返回 `{ graphics, refresh, destroy }`；`showGrid({ x, y, width, height, size, color, alpha, lineWidth, parent })` 绘制调试网格；`showStats({ sampleWindow, top, right })` 在容器内显示 FPS 面板，返回 `{ element, fps, frameTime, destroy }`。

###### screen：屏幕与设备

设置容器 `touchAction: 'none'`、禁止选择与长按菜单，阻止 `contextmenu` 与手势缩放事件；`orientation`（`'landscape' | 'portrait'`）不匹配时在容器内显示提示覆盖层（`orientationMessage` 可自定义文案，`setOrientationMode(mode)` 运行时切换）；`isFullscreen()`、`enterFullscreen(element?)`、`exitFullscreen()`、`toggleFullscreen(element?)`（默认对组件容器全屏，进入后自动将容器与渲染器铺满屏幕并在退出时恢复原尺寸，`resizeOnFullscreen: false` 可关闭）；`loadFonts([{ family, url, descriptors }] | string[])` 使用 `FontFace` 预加载 WebFont；`getOrientation()`、`onOrientationChange(handler)`。

###### ui：HUD 与按钮

懒加载的 DOM 叠加层：`createLayer({ position, inset, pointerEvents, display, flexDirection, alignItems, justifyContent, gap, padding, zIndex, style })` 返回 `{ element, add(child), remove(child), destroy() }`；`createButton({ label, position, style, background, color, padding, borderRadius, fontSize, zIndex, disabled, layer, onClick })` 返回 `{ element, setLabel(text), setDisabled(value), destroy() }`；`createProgressBar({ width, height, max, value, color, background, borderRadius, position, transition, zIndex, layer })` 返回 `{ element, setValue(value), setMax(max), getValue(), getMax(), destroy() }`；`createText({ text, color, fontSize, fontWeight, position, zIndex, textShadow, style, layer })` 返回 `{ element, setText(text), destroy() }`。子元素传入 `layer` 且 `position: 'static'` 时按层内流式布局排列，否则按绝对定位摆放。

##### 注意事项

- 默认按 `window.devicePixelRatio || 1` 设置 `resolution` 并开启 `autoDensity`：Retina 下画布像素缓冲为 2 倍，CSS 尺寸仍与容器一致；如需关闭可传 `options={{ resolution: 1, autoDensity: false }}`
- `useTick` 的回调参数直接是 PixiJS v8 的 `Ticker`，通过 `ticker.deltaTime` 编写逐帧逻辑；补间动画推荐使用 `<Animate>` / `animate`（animejs v5 自带 rAF 引擎）
- `<pixiGraphics>` 通过 `draw` 回调绘制图形，每次更新时先调用 `graphics.clear()` 再绘制
- 若传入 `options.resizeTo`，或同时指定 `options.width` / `options.height`（含数值型 `width` / `height`），则不再自动绑定容器尺寸
- `assets`、`sound`、`physics` 与 `features` 均为可选声明：未声明时不会加载对应依赖；声明后组件自动完成加载，并在全部就绪后渲染 `children`；`assets` 声明变化时会重置旧资源并重新加载，加载失败时显示错误信息与重试按钮，`sound` 加载失败不再阻塞 `assets` 加载
- 加载期间组件在容器内上下左右居中显示进度条与百分比（`progress` 取值 0 到 1、`percent` 取值 0 到 100），仅加载音效、物理引擎或功能扩展时显示对应文案（如「正在加载扩展（scene、ui）…」）；可通过 `renderLoading={({ percent, error, retry, featuresLoading, loadingFeatures }) => ...}` 自定义加载与错误态内容，返回 `null` / `false` / `0` / 空字符串隐藏遮罩；未声明 `assets` / `sound` / `physics` / `features` 时不显示
- `@pixi/react@9` 的 peer 依赖要求 React >= 19，作为远程组件被宿主加载时需宿主提供 React 19
- `options.background` / `backgroundColor` / `backgroundAlpha` 变化时会自动同步到 `app.renderer.background`，可用于配合 antd 等外部控件实时切换背景色；`backgroundAlpha` 是否支持透明画布仍由初始化时的值决定，其余初始化选项（如 `antialias`、`resolution`、`preference`）仅在初始化时生效
- `Assets.load` 自带缓存，重复别名直接复用已加载资源；`@pixi/sound` 与物理引擎的懒加载均在模块级缓存，失败后允许重试
- 组件卸载时由 `@pixi/react` 负责销毁 `Application` 与渲染器，组件自身负责销毁物理世界

# PostCat

### 概述

OpenAPI 文档管理与展示组件，参考 [components-postcat](https://github.com/kne-union/components-postcat) 用最新组件重新实现，采用与 LiveComponentEditor 相同的站点模式组织数据。

- 站点：左侧复用 LiveComponentEditor 的站点文件面板，`localStorage:KEY` 为浏览器本地站点，`http(s)` 地址为远程站点（协议与 LiveComponentEditor 一致）；用户可添加 / 编辑自定义站点
- 文件：每个文件存一份 OpenAPI JSON；空文件可导入 JSON 或一键导入示例，可写文件支持重新导入覆盖，任意文件可导出
- 文档：按 tag 分组的接口树，每个接口分「文档」「请求」两个页签；参数、请求体、响应的 schema 树表与示例，内置在线调试（选择环境、文档 servers 或自定义地址发送请求）
- 接口用例：参考 Apifox，在「请求」页签可把当前参数「保存为用例」，用例列在该接口「请求」页签左侧，点击即还原参数直接重新调用；用例存在文档文件的 `x-postcat-cases` 字段，随站点保存
- 调用记录：参考 Apifox，左侧「历史」页签按日期列出发送过的请求，点击还原请求参数与响应，支持搜索、删除、清空；按站点 + 文件存在浏览器本地
- 环境：传入 `envs` 时开启环境管理，`envs` 为只读预置环境，用户可按站点在本地追加环境；不传 `envs` 则不显示环境管理
- 支持 OpenAPI 3.x 与 Swagger 2.0，递归展开 `$ref`（循环引用会标记）、合并 `allOf`


### 示例(全屏)

#### 示例代码

- 站点模式
- 与 LiveComponentEditor 相同的站点管理：左侧站点文件树（localStorage:KEY 为本地站点，http 地址为远程站点，可添加自定义站点），每个文件是一份 OpenAPI JSON；右侧展示文档、在线调试，支持导入 / 导出与环境管理。演示首次进入会在本地站点写入 Petstore 示例
- _PostCat(@components/PostCat),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: PostCat, createSiteApi, loadSampleDoc } = _PostCat;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useEffect, useState } = React;

const DEMO_HOST = 'localStorage:postcat-demo';

const seedDemoSite = async () => {
  const api = createSiteApi(DEMO_HOST);
  const tree = await api.getFolderTree();
  if (tree.length === 0) {
    const doc = await loadSampleDoc();
    await api.create({ name: 'petstore.json', content: JSON.stringify(doc, null, 2) });
    await api.create({
      name: 'petstore-online.url',
      content: JSON.stringify({ url: 'https://petstore3.swagger.io/api/v3/openapi.json' }, null, 2)
    });
  }
};

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    seedDemoSite().finally(() => setReady(true));
  }, []);

  return (
    <PureGlobal preset={mockPreset}>
      {ready && (
        <PostCat
          height={720}
          sites={[{ host: DEMO_HOST, name: '本地文档' }]}
          envs={[{ id: 'petstore', name: 'Petstore', baseUrl: 'https://petstore3.swagger.io/api/v3' }]}
        />
      )}
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 文档展示
- 单独使用 OpenApiView 展示一份 OpenAPI 文档：按 tag 分组的接口菜单、参数与 schema 树表、响应、示例和在线调试
- _PostCat(@components/PostCat),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { OpenApiView, loadSampleDoc } = _PostCat;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Spin } = antd;
const { useEffect, useState } = React;

const ViewExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [doc, setDoc] = useState(null);

  useEffect(() => {
    loadSampleDoc().then(setDoc);
  }, []);

  return (
    <PureGlobal preset={mockPreset}>
      {doc ? (
        <OpenApiView
          data={doc}
          envs={[{ id: 'mock', name: 'Petstore', baseUrl: 'https://petstore3.swagger.io/api/v3', headers: '{"Accept": "application/json"}' }]}
        />
      ) : (
        <Spin />
      )}
    </PureGlobal>
  );
});

render(<ViewExample />);

```

### API

#### PostCat

站点模式工作台：左侧站点文件树，右侧 OpenAPI 文档。

| 属性名 | 说明 | 类型 | 默认值 |
|--------|------|------|--------|
| sites | 预置站点 `[{ host, name }]`，`host` 为 `localStorage:KEY` 或远程站点 base URL | array | `[]` |
| onSitesChange | 用户站点列表变化回调 | function | - |
| siteActionsOpen | 是否允许用户添加 / 编辑自定义站点 | boolean | true |
| userSitesStorageKey | 用户站点与选中状态的 localStorage key | string | `postcat:user-sites` |
| envs | 预置调试环境 `[{ id, name, baseUrl, headers }]`，只读；不传则不开启环境管理 | array | - |
| envActionsOpen | 是否允许用户按站点添加 / 编辑 / 删除本地环境 | boolean | true |
| userEnvsStorageKey | 用户环境的 localStorage key，结构 `{ [siteHost]: env[] }` | string | `postcat:user-envs` |
| tryIt | 是否显示在线调试 | boolean | true |
| historyStorageKey | 调用记录的 localStorage key，结构 `{ [siteHost:fileId]: record[] }` | string | `postcat:history` |
| maxHistory | 每个文件最多保留的调用记录条数 | number | 100 |
| width | 站点面板宽度 | number | 260 |
| height | 组件高度 | number \| string | 640 |
| bordered | 是否显示外边框 | boolean | true |
| className | 根节点 className | string | - |
| style | 根节点样式 | object | - |

##### 接口用例

每个接口分「文档」「请求」两个页签。参考 Apifox「保存为用例」：在「请求」页签填好参数后点「保存为用例」并命名；接口有用例时，「请求」页签改为左右布局：左侧是「临时请求 + 各用例」列表（悬停可重命名、删除），右侧是请求区；接口区域宽度小于 640px 时，左侧列表改为请求区上方的 SuperSelect 下拉选择，重命名、删除按钮跟在下拉旁。点击用例即还原其环境、参数与请求体，可直接重新发送。打开用例后可「保存」覆盖或「另存为」新用例。左侧接口树只在有用例的接口后显示用例数量。请求体的 Content-Type 为 JSON 且 schema 是 `object` 时，可在「表单」（jsonschema-form 按 schema 生成）和「JSON」编辑器之间切换，两边数据互通；JSON 不合法时不能切回表单。

用例保存在文档文件顶层的 `x-postcat-cases` 字段（OpenAPI 扩展字段），随站点文件一起存储（本地或服务端）并随「导出 API」导出；只读文件可查看和运行用例，但不能新增、修改或删除。

##### 编辑接口

可写的 `*.json` 文件可以维护接口：左侧搜索框旁「+」新增接口，接口标题右侧「编辑」「删除」（删除需二次确认）。编辑弹窗顶部可在「表单」和「JSON」之间切换，两边数据互通：「表单」用 FormInfo 填写方法、路径、名称、分组、说明、是否废弃，以及请求参数列表、请求体、响应列表（Swagger 2.0 文档不显示请求体）。Schema 用树形编辑器维护：每行填字段名、类型、必填、说明，`object` 可添加子字段，`array` 展开 `items` 设置元素类型，类型下拉中也可直接选择文档里的模型生成 `$ref`；「JSON」直接编辑整个接口定义（`method`、`path` 加 OpenAPI operation 字段），表单里没有的字段（如 `operationId`、`security`）在两种模式下都会原样保留。同一方法 + 路径不能重复；修改方法或路径时，该接口的用例会跟着迁移，删除接口时用例一起删除。空文件可点「新建空白文档」从零开始添加接口。订阅和只读文件不显示这些入口。

##### 文档文件与订阅

站点里的文件按扩展名分两种：

- `*.json`：静态文档，文件内容就是 OpenAPI JSON，可导入覆盖、维护用例。
- `*.url`：订阅，文件内容为 `{ "url": "https://..." }`，打开时从该地址请求 OpenAPI 文档。订阅内容只读（不能导入、不能增改用例），工具栏可「刷新」重新拉取，或「另存为文件」保存成 `*.json` 后再编辑。订阅地址需允许跨域访问。

「新建文件」弹窗先选「文件」或「订阅」，名称只填主体部分，后缀（`.json` / `.url`）自动补上；选「订阅」时还需填写订阅地址。

##### 站点协议

与 LiveComponentEditor 站点协议一致（`getFolderTree`、`get`、`create`、`createFolder`、`save`、`rename`、`remove` 等），文件内容为 OpenAPI JSON 字符串；`permission` 为 `r` 的文件只读，不能导入覆盖。

#### OpenApiView

单独展示一份 OpenAPI 文档。

| 属性名 | 说明 | 类型 | 默认值 |
|--------|------|------|--------|
| data | OpenAPI 3.x / Swagger 2.0 文档对象 | object | - |
| envs | 调试可选环境 `[{ id, name, baseUrl, headers }]`，`headers` 为 JSON 字符串或对象 | array | `[]` |
| tryIt | 是否显示在线调试（关闭后同时隐藏调用记录） | boolean | true |
| history | 调用记录（受控） | array | - |
| defaultHistory | 调用记录初始值（非受控，仅存内存） | array | `[]` |
| onHistoryChange | 调用记录变化回调 | function(list) | - |
| maxHistory | 最多保留的调用记录条数（服务端分页时传 `Infinity`，避免截断已加载记录） | number | 100 |
| historyTotal | 调用记录总条数（服务端分页时显示），不传为已加载条数 | number | - |
| historyHasMore | 是否还有更多调用记录；为 true 且传 `onHistoryLoadMore` 时开启下拉加载 | boolean | false |
| onHistoryLoadMore | 加载下一页调用记录，返回 Promise；结果需由调用方追加到 `history` | function | - |
| onHistorySearch | 传入后调用记录搜索交给调用方（如服务端），参数为关键字（输入停顿 300ms 后触发），不再本地过滤；结果需由调用方替换 `history` | function(keyword) | - |
| onHistoryClear | 点「清空」时回调（在 `onHistoryChange([])` 之前），服务端分页时用来清空未加载的记录 | function | - |
| caseCounts | 各接口的用例总数 `{ [operationKey]: count }`（服务端分页时传），接口树数量与「请求」页签是否显示用例列表以此为准 | object | - |
| onCasesLoadMore | 加载某接口下一页用例，参数 `operationKey`，返回 Promise；打开接口且未加载用例时自动加载第一页，结果需由调用方追加到 `cases` | function(operationKey) | - |
| cases | 接口用例（受控） | array | - |
| defaultCases | 接口用例初始值（非受控） | array | `[]` |
| onCasesChange | 接口用例变化回调 | function(list) | - |
| caseActionsOpen | 是否允许新增 / 修改 / 删除用例 | boolean | true |
| apiActionsOpen | 是否允许新增 / 编辑 / 删除接口（需同时传 `onDataChange`） | boolean | true |
| onDataChange | 接口增删改后的文档回调，`(doc, { fromKey, toKey })`：`fromKey` 为原接口 key（新增为 null），`toKey` 为新 key（删除为 null） | function | - |
| stickyTop | 左侧接口 / 调用记录列表吸顶时距视口顶部的距离（页面有固定 header 时传 header 高度），数字按 px | number \| string | 0 |
| className | 根节点 className | string | - |

分页与搜索相关属性（`historyTotal`、`historyHasMore`、`onHistoryLoadMore`、`onHistorySearch`、`onHistoryClear`、`caseCounts`、`onCasesLoadMore`）均为可选：不传时调用记录与用例按全量本地数据处理，PostCat 站点模式（本地站点 / 服务器站点）即为此方式。

调试参数按 schema 填写：类型只作为输入框 placeholder，初值只取 schema 声明的 `example` / `default`；`object` 类型的 query / header 参数用 jsonschema-form 按属性填写，query 中按 `name[key]=value` 展开（参数声明 `style: form` 且 explode 时按属性平铺）；数组参数重复参数名（`name=a&name=b`，输入框可填 JSON 数组或逗号分隔），对象内的数组用 `name[key][]=value`。

##### 接口用例结构

```js
{ id, name, operationKey, request: { target, baseUrl, customBaseUrl, path, query, header, body }, createdAt, updatedAt }
```

`operationKey` 为 `${method}:${path}`。

##### 调用记录

每次在「请求」页签发送请求后新增一条记录，最新的在前：

```js
{
  id, time, operationKey, method, path, summary, url,
  request: { target, baseUrl, customBaseUrl, path, query, header, body },
  response: { status, statusText, duration, headers, data } // 请求失败时为 { error, duration }
}
```

左侧「历史」页签按日期分组展示，可搜索、单条删除、清空；点击记录会切到对应接口并还原请求参数与响应结果。接口已不在文档中的记录置灰不可点。响应体超过 100KB 时截断后保存。

#### EnvPanel

环境列表：`presetEnvs` 只读展示，`userEnvs` 在 `envActionsOpen` 时可增删改，变更通过 `onUserEnvsChange(list)` 回调。

#### 其他导出

| 导出 | 说明 |
|------|------|
| parseOpenApiData | 把 OpenAPI 文档解析为 `{ info, servers, tags, operations }` |
| isOpenApiDoc | 判断对象是否为 OpenAPI / Swagger 文档 |
| loadSampleDoc | 异步加载内置 Petstore 示例文档 |
| downloadJSON | `downloadJSON(data, filename)` 下载 JSON 文件 |
| ImportButton | 选择本地 JSON 文件的按钮，`onImport(data)` / `onError(error)` |
| createSiteApi | 同 LiveComponentEditor，按 host 生成站点读写接口 |
| isLocalStorageHost | 判断 host 是否为本地站点 |

# TemplateEditor

### 概述

#### 组件概述

TemplateEditor 是邮件 / 通知模板编辑器，基于 CKEditor 的邮件工具栏与 Liquid 模板变量、条件、循环插件，提供「编辑 / 预览」两种模式：编辑时可插入变量、条件块与循环块，预览时用示例数据渲染出真实邮件效果，并可切换电脑、手机宽度。

#### 主要特性

- 邮件专用工具栏与样式预设（标题、按钮、提示条、页脚等），预览时自动 inline 样式，贴近邮件客户端效果
- 插入模板变量（`{{ name }}`）、条件块（`{% if %}`）与循环块（`{% for %}`，含 `forloop` / 空集合 else），输出标准 Liquid 语法
- 预览使用 liquidjs 渲染示例数据，未提供示例值的变量显示为 `[变量名]`；语法错误时给出提示
- 可选的邮件主题预览（信封头），主题同样支持变量
- 预览在沙箱 iframe 中渲染，样式与页面隔离、模版脚本不执行；链接一律在新标签页打开（页内锚点除外）；支持电脑 / 手机宽度切换
- 与 JSONEditor 用法一致：默认导出可直接作为 FormInfo 表单字段，`TemplateEditor.Field` 可独立使用
- 导出 `renderTemplate`，业务侧可用同一套规则渲染模板

#### 使用场景

适用于营销邮件、面试邀约、录用通知、系统通知等需要「可视化编辑 + 变量替换 + 效果预览」的模板管理场景。


### 示例

#### 示例代码

- 基础用法
- 使用 TemplateEditor.Field 编辑 AI 面试邀请邮件：工具栏可插入变量与循环，正文含准备清单 {% for %}；切换到预览后用 previewData 渲染正文与 subject 主题，并可切换电脑 / 手机宽度
- _TemplateEditor(@components/TemplateEditor)

```jsx
const { default: TemplateEditor } = _TemplateEditor;
const { useState } = React;

const variables = [
  { name: 'candidateName', label: '候选人姓名' },
  { name: 'jobTitle', label: '应聘岗位' },
  { name: 'interviewTime', label: '面试时间' },
  { name: 'interviewLink', label: '面试链接' }
];

const loopVariables = [
  {
    name: 'checklist',
    label: '准备清单',
    itemSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', title: '准备项' }
      }
    }
  }
];

const previewData = {
  candidateName: '王芳',
  jobTitle: '高级前端工程师',
  interviewTime: '2026-11-05 14:00',
  interviewLink: 'https://interview.example.com/room/8F3K2',
  checklist: [{ name: '检查摄像头与麦克风' }, { name: '准备安静的网络环境' }, { name: '提前 10 分钟进入面试间' }]
};

const initContent = &#96;<h2 class="email-title">AI 面试邀请</h2>
<p class="email-lead">{{ candidateName }}，您好！</p>
<p class="email-text">感谢您投递 <strong>{{ jobTitle }}</strong> 岗位，诚邀您参加 AI 视频面试。</p>
<p class="email-tip">面试时间：{{ interviewTime }}，请提前 10 分钟进入面试间并检查摄像头与麦克风。</p>
<p class="email-text">面试前请确认：</p>
{% for item in checklist %}<p class="email-text">{{ forloop.index }}. {{ item.name }}</p>{% else %}<p class="email-text">暂无额外准备项</p>{% endfor %}
<p class="email-text"><a href="{{ interviewLink }}"><span class="email-btn">进入面试间</span></a></p>
<p class="email-footer">此邮件由系统自动发送，请勿直接回复。</p>&#96;;

const BaseExample = () => {
  const [content, setContent] = useState(initContent);
  return (
    <TemplateEditor.Field
      value={content}
      onChange={setContent}
      variables={variables}
      loopVariables={loopVariables}
      previewData={previewData}
      subject="【面试邀请】{{ candidateName }}，邀请您参加{{ jobTitle }}岗位 AI 面试"
    />
  );
};

render(<BaseExample />);

```

- 在Form中使用
- 作为 FormInfo 表单字段编辑入职通知模板，支持 name、label、rule 校验；condition={false} 关闭条件块，仍可循环列出携带材料；height 控制编辑区高度
- _TemplateEditor(@components/TemplateEditor),antd(antd),remoteLoader(@kne/remote-loader)

```jsx
const { default: TemplateEditor } = _TemplateEditor;
const { createWithRemoteLoader } = remoteLoader;
const { Typography } = antd;

const variables = [
  { name: 'employeeName', label: '员工姓名' },
  { name: 'department', label: '部门' },
  { name: 'entryDate', label: '入职日期' }
];

const loopVariables = [
  {
    name: 'materials',
    label: '携带材料',
    itemSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', title: '材料名' }
      }
    }
  }
];

const initData = {
  name: '入职欢迎通知',
  content: &#96;<p class="email-lead">{{ employeeName }}，欢迎加入{{ department }}！</p>
<p class="email-text">您的入职日期为 {{ entryDate }}，请携带以下材料到前台办理入职手续：</p>
{% for item in materials %}<p class="email-text">{{ forloop.index }}. {{ item.name }}</p>{% else %}<p class="email-text">请按 HR 另行通知准备材料</p>{% endfor %}
<p class="email-footer">人力资源部</p>&#96;
};

const FormExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules }) => {
  const [FormInfo] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const { Input } = FormInfo.fields;
  return (
    <Form
      data={initData}
      onSubmit={data => {
        console.log(data);
      }}>
      <FormInfo
        column={1}
        list={[
          <Input name="name" label="模板名称" rule="REQ" />,
          <TemplateEditor
            name="content"
            label="模板内容"
            rule="REQ"
            variables={variables}
            loopVariables={loopVariables}
            condition={false}
            height={280}
            previewData={{
              employeeName: '张伟',
              department: '技术部',
              entryDate: '2026-11-16',
              materials: [{ name: '身份证原件' }, { name: '学历证书原件' }, { name: '一寸白底照片' }]
            }}
          />
        ]}
      />
      <Typography.Paragraph type="secondary">本示例关闭了条件块（condition=false），仍可插入循环；提交后在控制台查看表单数据。</Typography.Paragraph>
      <SubmitButton>保存模板</SubmitButton>
    </Form>
  );
});

render(<FormExample />);

```

- 文本模式（短信）
- type="text" 时仍用 CKEditor 插入变量、行内条件与循环，但 value / onChange 是纯文本（每行一段、丢弃格式），预览以短信气泡展示渲染结果与字数；contactPhone 未提供示例值，预览中以 [联系电话] 占位
- _TemplateEditor(@components/TemplateEditor),antd(antd)

```jsx
const { default: TemplateEditor } = _TemplateEditor;
const { Flex, Typography } = antd;
const { useState } = React;

const variables = [
  { name: 'candidateName', label: '候选人姓名' },
  { name: 'interviewTime', label: '面试时间' },
  { name: 'shortLink', label: '短链接' },
  { name: 'contactPhone', label: '联系电话' }
];

const loopVariables = [
  {
    name: 'tips',
    label: '温馨提示',
    itemSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', title: '提示文案' }
      }
    }
  }
];

const previewData = {
  candidateName: '王芳',
  interviewTime: '11月5日 14:00',
  shortLink: 'https://s.example.com/8F3K2',
  tips: [{ name: '保持网络畅通' }, { name: '提前调试设备' }]
};

const initContent = &#96;【AI面试】{{ candidateName }}您好，您的AI视频面试安排在{{ interviewTime }}，请点击 {{ shortLink }} 进入。
温馨提示：{% for item in tips %}{{ forloop.index }}.{{ item.name }} {% else %}无{% endfor %}
{% if contactPhone != blank %}如有疑问请致电{{ contactPhone }}。{% else %}如有疑问请回复本短信。{% endif %}&#96;;

const SmsExample = () => {
  const [content, setContent] = useState(initContent);
  return (
    <Flex vertical gap={12}>
      <TemplateEditor.Field type="text" value={content} onChange={setContent} variables={variables} loopVariables={loopVariables} previewData={previewData} />
      <Typography.Text type="secondary">onChange 输出的纯文本：</Typography.Text>
      <Typography.Paragraph code style={{ whiteSpace: 'pre-wrap' }}>
        {content}
      </Typography.Paragraph>
    </Flex>
  );
};

render(<SmsExample />);

```

- 条件块与示例数据切换
- 通过 condition 配置条件算子，并用 {% for %} 列出赠品；切换 VIP/普通示例数据可在预览中对比条件与循环效果，并演示 renderTemplate 渲染主题
- _TemplateEditor(@components/TemplateEditor),antd(antd)

```jsx
const { default: TemplateEditor, renderTemplate } = _TemplateEditor;
const { Flex, Segmented, Typography } = antd;
const { useState } = React;

const variables = [
  { name: 'user.name', label: '用户姓名' },
  { name: 'user.level', label: '会员等级' },
  { name: 'couponCode', label: '优惠码' }
];

const loopVariables = [
  {
    name: 'gifts',
    label: '赠品列表',
    itemSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', title: '赠品名' }
      }
    }
  }
];

const condition = {
  operators: ['truthy', 'falsy', 'filled', 'empty', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  allowElse: true,
  allowNesting: true
};

const samples = {
  vip: {
    label: 'VIP 会员',
    data: {
      user: { name: '李娜', level: 'VIP' },
      couponCode: 'VIP2026',
      gifts: [{ name: '限定帆布袋' }, { name: '会员积分 x200' }]
    }
  },
  normal: {
    label: '普通会员',
    data: { user: { name: '陈强', level: '普通' }, couponCode: '', gifts: [] }
  }
};

const initContent = &#96;<h2 class="email-title">双十一会员专享</h2>
<p class="email-lead">{% if user.level == 'VIP' %}尊敬的 VIP 会员 {{ user.name }}{% else %}亲爱的 {{ user.name }}{% endif %}，您好！</p>
<p class="email-text">{% if couponCode != blank %}您的专属优惠码 {{ couponCode }} 已到账，下单立减 200 元。{% else %}升级 VIP 即可领取专属优惠码。{% endif %}</p>
<p class="email-text">赠品清单：</p>
{% for item in gifts %}<p class="email-text">{{ forloop.index }}. {{ item.name }}</p>{% else %}<p class="email-text">暂无赠品，升级 VIP 可解锁</p>{% endfor %}
<p class="email-footer">活动时间：2026-11-01 至 2026-11-11</p>&#96;;

const subject = '{{ user.name }}，您的双十一专属福利已送达';

const ConditionExample = () => {
  const [content, setContent] = useState(initContent);
  const [sample, setSample] = useState('vip');
  const { data } = samples[sample];
  return (
    <Flex vertical gap={12}>
      <Flex gap={8} align="center" wrap>
        <Typography.Text>预览示例数据：</Typography.Text>
        <Segmented value={sample} onChange={setSample} options={Object.entries(samples).map(([value, { label }]) => ({ value, label }))} />
      </Flex>
      <TemplateEditor.Field value={content} onChange={setContent} variables={variables} loopVariables={loopVariables} condition={condition} previewData={data} subject={subject} height={320} />
      <Typography.Text type="secondary">renderTemplate 渲染主题：{renderTemplate(subject, data)}</Typography.Text>
    </Flex>
  );
};

render(<ConditionExample />);

```

- 循环块与示例数据切换
- 用 {% for item in roles %} 渲染岗位列表，支持 forloop.index 与空集合 else；切换示例数据可在预览中对比效果
- _TemplateEditor(@components/TemplateEditor),antd(antd)

```jsx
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

const initContent = &#96;<h2 class="email-title">岗位清单</h2>
<p class="email-lead">{{ user.name }}，您好！</p>
{% for item in roles %}<p class="email-text">{{ forloop.index }}. {{ item.name }}（{{ item.score }}）技能：{% for item2 in item.skills %}{{ item2.name }}{% if forloop.last == false %}、{% endif %}{% endfor %}</p>{% else %}<p class="email-text">暂无岗位</p>{% endfor %}
<p class="email-footer">如有疑问请回复本邮件</p>&#96;;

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

```

### API

#### TemplateEditor.Field

不带表单装饰器的模板编辑器，需手动传入 `value` 和 `onChange`。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 模板类型：`html` 富文本邮件；`text` 纯文本（短信等），编辑器内仍可插入变量与行内条件，但 `value` / `onChange` 为纯文本 | `'html'` \| `'text'` | `'html'` |
| value | 模板内容（Liquid 语法）；`type="html"` 为 HTML，`type="text"` 为纯文本 | string | - |
| onChange | 内容变化回调 | function(value: string) | - |
| variables | 可插入的普通模板变量（标量），`name` 支持 `a.b` 路径 | `{ name: string, label?: string }[]` | `[]` |
| loopVariables | 循环可遍历的列表变量，与 `variables` 分开传，对应数据必须是数组；`itemSchema` 为数组元素的 JSON Schema，光标在循环体内时「变量」下拉会按它列出 `item.字段`（`title` 为显示名）及 `forloop.*`；`itemSchema` 里的数组字段（如 `item.skills`）可在循环体内作为内层循环的集合，内层别名自动取 `item2`… | `{ name: string, label?: string, itemSchema: JSONSchema }[]` | `[]` |
| previewData | 预览用的示例数据，按变量 `name` 取值（支持嵌套对象）；缺失的变量显示为 `[label]` | object | - |
| subject | 邮件主题模板；传入后预览顶部展示渲染后的主题（信封头），仅 `type="html"` 生效 | string | - |
| condition | 是否启用条件块；传对象时作为 CKEditor `templateCondition` 配置（如 `operators`、`allowElse`、`allowNesting`） | boolean \| object | `true` |
| loop | 是否启用循环块；传对象时作为 CKEditor `templateLoop` 配置（如 `allowElse`、`allowNesting`、`defaultItem`） | boolean \| object | `true` |
| config | 透传给 CKEditor 的额外配置，会覆盖同名默认项 | object | - |
| readOnly | 只读模式：CKEditor 进入只读并隐藏工具栏，保留「内容 / 预览」切换，适合详情页展示模板 | boolean | false |
| copyable | 在「内容 / 预览」切换栏右侧显示「复制」按钮，复制模板源码（`value`） | boolean | false |
| uploadAdapter | 透传给 CKEditor 的图片上传适配，同 `CKEditor.Field` 的 `uploadAdapter` | object | - |
| height | 编辑区最小高度与预览区高度（px） | number | `html` 为 480，`text` 为 160 |
| className | 外层容器类名 | string | - |

说明：

- 没有 `variables` 时工具栏不显示「插入变量」，没有 `loopVariables` 时不显示「循环」；`condition={false}` 时不显示「条件」；`loop={false}` 时不显示「循环」
- 预览流程：`validateTemplateHtml` 校验 → `toEmailHtml` inline 邮件样式 → liquidjs 渲染（`outputEscape: 'escape'`，`{{ name | raw }}` 原样输出；支持 `{% for %}`）→ 链接统一加 `target="_blank" rel="noopener noreferrer"` → 沙箱 iframe（不允许脚本，允许弹出新标签页）
- 文本模式：工具栏只保留撤销、重做、插入变量、条件、循环；条件/循环只能是行内（块级会跨段落，转成文本后无法识别回壳）；每个段落输出为一行，`<br>` 输出为换行，粗体等格式不进入输出；预览不做 HTML 转义，以短信气泡展示并统计字数
- `variables` / `loopVariables` / `condition` / `loop` / `config` 建议在组件外定义或 `useMemo`，避免每次渲染生成新对象

#### TemplateEditor（默认导出）

通过 `createWithRemoteLoader` 包装的表单字段组件，在 FormInfo 表单中使用时通过 `useDecorator` 自动绑定表单上下文，支持 `name`、`label`、`rule` 等表单字段属性，其余属性同 `TemplateEditor.Field`。

#### renderTemplate

以下工具函数由 [@kne/message-template](https://github.com/kne-union/message-template) 提供并在此转出，前端与 Node 端（如服务端发送）可直接依赖该包使用同一套渲染与校验规则。

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| template | Liquid 模板字符串 | string |
| data | 渲染数据 | object |
| options.type | `html`（默认）转义 HTML；`text` 不转义，用于短信等纯文本 | `'html'` \| `'text'` |

返回渲染后的字符串（同步）。`html` 下 `{{ name }}` 转义 HTML，`{{ name | raw }}` 原样输出。语法错误时抛出异常。

#### htmlToText / textToHtml

文本模式使用的转换函数：`htmlToText(html)` 将编辑器 HTML 转为纯文本（每段一行）；`textToHtml(text)` 将纯文本按行转为段落 HTML。

<!--END_SECTION:DOC_MD-->
