# LiveComponentEditor

### 概述

### 组件概述

LiveComponentEditor 是一个实时的组件编辑器，允许用户在运行时动态编辑和预览 React 组件。该组件提供了代码编辑、参数配置、作用域管理等功能，并支持多种布局模式。

### 主要特性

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


### 使用场景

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
