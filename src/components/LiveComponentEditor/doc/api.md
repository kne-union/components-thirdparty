### API 文档

#### 组件属性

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

#### 显示模式 (mod)

| 模式值 | 说明 | 图标 |
|--------|------|------|
| editor | 仅显示编辑器 | MenuOutlined |
| mix | 编辑器和预览分屏显示 | SplitCellsOutlined |
| preview | 仅显示预览 | EyeOutlined |

#### 组件配置结构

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

#### 可用类型说明

| 类型 | 说明 | 默认值格式 |
|------|------|------------|
| string | 字符串类型 | 直接字符串值 |
| number | 数字类型 | 数字值 |
| boolean | 布尔类型 | true/false |
| array | 数组类型 | JSON 字符串 |
| object | 对象类型 | JSON 字符串 |
| function | 函数类型 | 固定为 " ()=>null " |

#### 工具栏操作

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

#### 多站点文件系统 (`sites`)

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

#### 混合模式源码双向定位

在 `mix` 且 `enableSourceLocate`（默认 `true`）时：

- **预览 → 编辑器**：双击预览区，解析最近带源码标记的节点（无标记时几何就近），左侧 Monaco 跳到对应行列；悬停时外部 overlay 虚线框提示目标。
- **编辑器 → 预览**：光标移动时，外部 overlay 实线框高亮预览中对应节点。
- **高亮**：只读测量目标 `getBoundingClientRect`，在预览内容外渲染 overlay，不修改预览 DOM 结构/样式。
- **关闭**：`enableSourceLocate={false}` 时关闭全部定位交互，且不注入 `data-live-*`。
- **降级**：预览未就绪或无法映射时轻提示；空白内容不提示。
- **`.live` 包**：编辑 `.live` 时同样生效；预览节点额外带 `data-live-file`，双击可切换到对应源文件再定位行列，光标高亮只匹配当前打开的文件。

#### 集成功能

- **CodeEditor**: 基于 Monaco Editor 的代码编辑器
- **LiveComponentView**: 实时组件渲染和预览
- **FormInfo**: 参数管理和表单配置
- **Antd**: UI 组件库支持
- **lodash**: 工具函数库
- **dayjs**: 日期处理库
- **@kne/file-system-view**: 站点文件树

#### 注意事项

- 预览区通过外层 `usePreset()` 注入完整 `preset`（含 `apis.file.getUrl`），需将编辑器置于 `Global` / `PureGlobal` 上下文中使用
- 函数类型参数仅支持占位符，无法编辑实际函数内容
- 组件代码会自动包装在 ErrorBoundary 中进行错误保护
- 支持使用 props.* 和 scope.* 中的变量和组件
