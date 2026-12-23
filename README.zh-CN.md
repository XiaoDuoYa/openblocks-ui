<h1 align="center">OpenBlocks UI</h1>

<p align="center"><strong>在对话里，直接用起来。</strong></p>
<p align="center">
  <a href="https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-demo-0.1.0.zip">体验 Demo</a> ·
  <a href="#浏览器扩展">浏览器扩展</a> ·
  <a href="#开发者接入">开发者接入</a> ·
  <a href="#交给编程-agent">Agent 接入指令</a> ·
  <a href="README.md">English</a>
</p>

回答还在生成，你就能拖动票价，后面出现的图表会沿用新价格。复习完第一科，再把计划改成均衡复习，进度会按新的时间分配重新计算。

<p align="center">
  <a href="examples/workshop.md"><img src="docs/media/workshop-zh.gif" width="62%" alt="工作坊预算随票价、报名人数和推广费变化，图表可以反向调节人数"></a>
  <a href="examples/study.md"><img src="docs/media/study-zh.gif" width="33%" alt="复习调度器按时间、科目和完成情况重新安排进度"></a>
</p>

OpenBlocks UI 让模型在 Markdown 正文中插入小段 JSX 和计算逻辑。每条回答的代码都在本地独立的 QuickJS 环境中运行，多个交互区可以共享状态。操作控件不需要再次请求模型。

**[下载聊天 Demo](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-demo-0.1.0.zip)**，解压后打开 `index.html`，点击右上角的「中文」。五个例子都可以直接体验。点击「源码」查看回答原文，点击「新对话」可以用自己的 DeepSeek API Key 聊天。[参考客户端](demo/)基于 [DeepSeek 官方 chat-demo](https://github.com/deepseek-ai/chat-demo) 改造。

## 浏览器扩展

1. [下载扩展 ZIP](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-extension-0.1.0.zip) 并解压。
2. Chrome 或 Edge 打开扩展管理，启用开发者模式，选择「加载已解压的扩展程序」，选中含有 `manifest.json` 的文件夹。
3. 打开支持的对话网站，点击浏览器工具栏里的 OpenBlocks UI，启用当前网站。写好问题后点「+ OpenBlocks」，检查指令，再用网站原有的发送按钮。

| 模式 | 行为 |
| --- | --- |
| 手动添加 | 点按钮把可见指令放进草稿，自己决定何时发送 |
| 发送时自动添加 | 在 DeepSeek 能识别的发送操作中附加指令，需单独开启 |
| 仅展示交互内容 | 保持输入框原样，只渲染带标记的回答 |

优先适配 DeepSeek。ChatGPT、Claude 和 Gemini 的手动添加与渲染属于实验性支持。网页结构和模型响应可能变化。附加指令会发送给当前对话服务，可能占用上下文和额度。无需 OpenBlocks 账号或中转服务。[网站权限与卸载](extension/README.md)

## 开发者接入

沿用现有模型、消息历史和流式传输。在构造请求时加入一次指令，在助手正文位置接入渲染器。

```sh
gh release download v0.1.0 -R XiaoDuoYa/openblocks-ui -p 'openblocks-ui-0.1.0.tgz'
npm install ./openblocks-ui-0.1.0.tgz
```

### 交给编程 Agent

```text
把 OpenBlocks UI 接入当前聊天项目。先阅读
https://github.com/XiaoDuoYa/openblocks-ui 的 INSTALL.md，使用 v0.1.0 Release。
保留原来的模型、流式传输、Markdown 和鉴权。
提供开关，只添加一次提示词，只渲染助手正文。
用本地样例验证生成中可操作、跨区域联动、停止和关闭恢复。
完成改动并运行项目检查，给我可用的结果。
```

安装后执行 `npx --no-install openblocks-ui init --skills --yes`，生成适配文件和三份项目 Skill，覆盖[接入](skills/openblocks-integrate/SKILL.md)、[生成](skills/openblocks-generate/SKILL.md)和[排错](skills/openblocks-troubleshoot/SKILL.md)。去掉 `--yes` 可以先预览文件列表。现有项目里的调用点交给 Agent 接好。[Agent 索引](llms.txt) · [安装指南](INSTALL.md)

### 自己接入

**请求侧**

```ts
import { withOpenBlocks } from 'openblocks-ui/prompt'

const system = withOpenBlocks(existingSystemPrompt)
```

**React 客户端**

```tsx
import { OpenBlocks } from 'openblocks-ui/react'

<OpenBlocks
  messageId={answer.id}
  content={answer.text}
  streaming={answer.streaming}
  locale="zh-CN"
  theme="auto"
/>
```

**普通网页和其他前端框架**

```js
import { mount } from 'openblocks-ui/web'

const reply = mount(element, { messageId: answer.id, locale: 'zh-CN' })
for await (const delta of textStream) reply.append(delta)
reply.finish()
// 消息卸载时调用 reply.dispose()
```

同一次回答保持 ID 稳定，重新生成时换一个 ID。只传入助手可见的正文，用户消息、推理过程和工具返回值保留原来的处理路径。只有提示词时，模型可以生成文本。浏览器扩展或已接入 SDK 的客户端负责把文本变成可操作的界面。

[React、DOM、Web Component 与 Markdown-it](docs/api.md) · [组件目录](docs/components.json) · [提示词](prompts/) · [安全边界](SECURITY.md)

## 一条回答，两个区域

````markdown
准备邀请多少人？

```openblocks
const [n,set] = useValue("guests",4)
return <Slider label="人数" min={1} max={12} value={n} onChange={set}/>
```

按每人两片来准备。

```openblocks
const [n] = useValue("guests",4)
return <Metric label="总片数" value={2*n}/>
```
````

第二段还没生成完，第一段就能操作。不同回答里相同的状态名互不影响。简单问题直接回答，需要试算、比较或学习时再组合控件、图形与计算逻辑。

<details>
<summary><strong>一条回答还可以做什么？</strong></summary>

<p align="center"><a href="examples/skyline.md"><img src="docs/media/preview.gif" width="534" alt="熄灭全城灯光后，星鲸从窗前游过"></a></p>

试试[窗边夜景](examples/skyline.md)、[光学实验](examples/light.md)和[三维点云](examples/shapes.md)。[查看演示录屏](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-zh.mp4)。

</details>

## 从源码运行

需要 Node.js 22.12+ 和 npm。构建及测试不需要模型密钥。

```sh
gh repo clone XiaoDuoYa/openblocks-ui
cd openblocks-ui
npm ci
npm run dev
```

打开 [本地客户端](http://127.0.0.1:8090)。`npm run build:all` 生成 `dist/`、`extension/dist/` 和 `demo/dist/`。[测试与打包](CONTRIBUTING.md) · [架构](docs/architecture.md) · [协议](docs/protocol.md)

## 许可

自 [ffd3b3f](https://github.com/XiaoDuoYa/openblocks-ui/commit/ffd3b3f863776211d9427cf4bf3b7c735a0200f1) 起，OpenBlocks UI 的原创内容采用 [MITNC-1.0](LICENSE)。该协议属于源码可用许可，独立第三方可依条款商用。第 2 条排除了 Anthropic 及条款定义的相关主体，分发时须保留排除条款和必要声明。

较早版本沿用各自记录的许可。上游代码和依赖保留原许可。[来源声明](NOTICE) · [协议原文出处](https://github.com/the-shop/mitnc) · [Demo 许可范围](demo/LICENSING.md)
