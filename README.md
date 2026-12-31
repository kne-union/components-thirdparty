# components-thirdparty

### 描述

用于封装一些体积较大的需要使用时再加载的第三方库

### 安装

```shell
npm i --save @kne-components/components-thirdparty
```

### 示例

### API

<!--START_SECTION:DOC_MD-->

| 组件 | 简介 |
|------|------|
| [CKEditor](docs/CKEditor.md) | 基于 CKEditor 5 的富文本编辑器封装，面向表单与内容生产场景，提供完整工具栏、图片/表格编辑、Markdown 输出，以及 3D 模型、视频、交互组件、FormCreator 表单、邮件模版变量 / 条件 / 循环等富媒体能力。… |
| [CodeEditor](docs/CodeEditor.md) | ### 组件概述 CodeEditor 是基于 Monaco Editor 的代码编辑器组件，提供了强大的代码编辑功能。Monaco Editor 是 VS Code 的编辑器核心，支持语法高亮、代码补全、错误检测等特性。 ###… |
| [DiffEditor](docs/DiffEditor.md) | ### 组件概述 DiffEditor 是基于 Monaco Editor 差异编辑器的内容对比组件，用于并排或内联展示两份文本 / JSON 的修改内容，与 CodeEditor 使用同一套 Monaco 加载配置。 ### 主要特性… |
| [Echart](docs/Echart.md) | ### 组件概述 Echart 是基于 Apache ECharts 的图表组件，提供了丰富的数据可视化功能。该组件封装了 ECharts 的初始化、配置更新和响应式调整等核心功能，简化了图表的使用流程。 ### 主要特性 - 支持所有… |
| [FormCreator](docs/FormCreator.md) | 配置式表单搭建组件：通过字段列表 UI 产出 Schema，并用 `@kne/form-info` 实时预览与运行时渲染。 |
| [JSONEditor](docs/JSONEditor.md) | JSON数据编辑器，支持代码编辑与预览切换，可作为表单字段使用。 |
| [JSONSchemaForm](docs/JSONSchemaForm.md) | ### 项目概述 `@kne/jsonschema-form` 将 **JSON Schema** 转换为 `@kne/form-creator` Schema，并用 `SchemaRenderer` 渲染可提交表单。v1 以… |
| [LiveComponentEditor](docs/LiveComponentEditor.md) | ### 组件概述 LiveComponentEditor 是一个实时的组件编辑器，允许用户在运行时动态编辑和预览 React 组件。该组件提供了代码编辑、参数配置、作用域管理等功能，并支持多种布局模式。 ### 主要特性 -… |
| [LiveComponentsAdmin](docs/LiveComponentsAdmin.md) | # LiveComponentsAdmin 管理 Live 组件远程站点及其文件内容。 - 列表：`components-admin:BizUnit` 对接站点 CRUD / 开闭 - 详情：`LiveComponentEditor`… |
| [LiveComponentView](docs/LiveComponentView.md) | 动态 React 组件渲染器：解析 `LiveComponentEditor` 导出的 `content` 配置，经 Babel 转译后在运行环境中执行 JSX，用于内容预览、文档演示及 CKEditor 交互组件阅读态。 ###… |
| [LottiePlayer](docs/LottiePlayer.md) | ### 组件概述 LottiePlayer 是基于 Lottie Web 的动画播放器组件，用于播放 Adobe After Effects 导出的动画文件。该组件支持 JSON 格式的动画数据，提供了流畅的动画播放体验。 ###… |
| [MarkdownRender](docs/MarkdownRender.md) | 基于 `@kne/markdown-components-render` 的 Markdown 渲染封装，在标准 Markdown 上支持通过 YML 代码块与行内语法嵌入 React 组件，并可用 `variables`… |
| [ModelView](docs/ModelView.md) | 使用 @google/model-viewer 展示 3D 模型的组件，仅支持 GLB 格式，可配置自动旋转、相机控制、阴影效果等。 |
| [Pixi](docs/Pixi.md) | ### 组件概述 Pixi 基于 PixiJS v8 与官方 React 绑定 `@pixi/react`，以声明式 JSX 渲染 2D 图形、精灵与文字，替代手写 Application 初始化与销毁逻辑。 ### 主要特性 -… |
| [PostCat](docs/PostCat.md) | OpenAPI 文档管理与展示组件，参考 [components-postcat](https://github.com/kne-union/components-postcat) 用最新组件重新实现，采用与… |
| [TemplateEditor](docs/TemplateEditor.md) | ### 组件概述 TemplateEditor 是邮件 / 通知模板编辑器，基于 CKEditor 的邮件工具栏与 Liquid 模板变量、条件、循环插件，提供「编辑 /… |

<!--END_SECTION:DOC_MD-->
