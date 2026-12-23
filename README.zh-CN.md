# <img src="docs/media/openblocks.png" width="36" align="absmiddle" alt=""> OpenBlocks UI

> **Intelligent UI for everyone.**<br>**让每个人都能体验 AI 交互式回答。**

让你常用的 AI 也能生成可操作的图表、计算器和模拟实验，直接在聊天中探索答案，而不只是阅读文字。

项目参考 [OpenAI 的 Intelligent UI 工程文章](https://openai.com/index/how-we-built-intelligent-ui/)，由 OpenBlocks UI 独立实现，与 OpenAI 无隶属关系。

<p>
  <a href="https://github.com/XiaoDuoYa/openblocks-ui/releases/latest"><img src="docs/media/button-extension.svg" alt="获取浏览器扩展" height="44"></a>
  <a href="https://openblocks.heyxiaoduo.xyz/?lang=zh"><img src="docs/media/button-demo.svg" alt="在线体验" height="44"></a>
  <a href="#开发者接入"><img src="docs/media/button-sdk.svg" alt="开发者 SDK" height="44"></a>
</p>

---

> [!TIP]
> **🤖 不想看文档？直接问你的 AI。**
>
> ```text
> 阅读 https://github.com/XiaoDuoYa/openblocks-ui/blob/main/GETTING_STARTED.md，教我使用 OpenBlocks UI。
> ```

> [!IMPORTANT]
> **[🧩 安装浏览器扩展](#浏览器扩展)**<br>在兼容的聊天网站上，无需编程、无需部署、无需额外 API Key。
>
> **[▶ 中文体验](https://openblocks.heyxiaoduo.xyz/?lang=zh)　·　[English demo](https://openblocks.heyxiaoduo.xyz/?lang=en)**<br>免密钥体验交互示例，也可连接自己的模型实时生成。

## 快速上手

| 你想做什么 | 从这里开始 |
| :--- | :--- |
| 🧩 在聊天网站里用 | [下载扩展](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-extension-0.2.2.zip) · [安装教程](#浏览器扩展) |
| 🛠 接入自己的应用 | [SDK](#开发者接入) · [复制 Agent 指令](#交给编程-agent) |
| 🗂 在电脑上体验 | [离线 Demo](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-demo-0.2.2.zip) · [模型设置](#连接模型) |

## 动手试试

<table>
<tr><th width="65%">预算试算</th><th width="35%">复习排程</th></tr>
<tr>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#workshop"><img src="docs/media/workshop-zh.gif" width="100%" alt="联动的票价、报名人数和盈亏曲线"></a></td>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#study"><img src="docs/media/study-zh.gif" width="100%" alt="按复习时长重新计算进度"></a></td>
</tr>
<tr><td>上面调票价，下面看结余。点选图表，还可以反过来改变报名人数。</td><td>勾选第一科，切换复习策略，进度会按分配的分钟数重新计算。</td></tr>
</table>

**它怎么工作？** 模型在 Markdown 正文里插入小段 JSX 和计算逻辑。每条回答在本地独立的 QuickJS 环境运行，多个区域可以共享状态。调整参数时，浏览器直接计算结果。

## 连接模型

<table>
<tr>
<td width="56%" valign="top"><img src="docs/media/provider-zh.png" width="100%" alt="选择服务商并填写 API Key 和模型 ID"></td>
<td valign="top">

**1 · 选择服务商**<br>DeepSeek、OpenAI、Claude、Gemini 或 OpenRouter。

**2 · 填写密钥**<br>建议使用限额测试密钥。点击「获取列表」，或手动填写模型 ID。

**3 · 开始对话**<br>保持输入框里的 OpenBlocks 开关开启，直接问你想探索的问题。

</td>
</tr>
</table>

<details>
<summary><strong>使用自定义接口或记住密钥</strong></summary>

- **自定义接口**　支持 OpenAI Chat Completions 和 Anthropic Messages。填写 HTTPS 接口地址与模型 ID。
- **在此设备记住密钥**　默认不勾选。勾选并保存后，下次打开页面会恢复这组连接。共用同一浏览器配置的人也能使用它。
- **取消保存**　取消勾选并保存，仅在当前页面使用。点击「清除密钥」可断开连接并删除本机记录。

<img src="docs/media/custom-zh.png" width="610" alt="自定义服务商的地址、接口格式与密钥记忆选项">

浏览器直连选定的服务商，对方需允许浏览器跨域访问。实际请求可能产生费用。切换服务商或自定义地址会新开对话，原有记录保留在本地。

[服务商说明](demo/README.md) · [安全边界](SECURITY.md) · [DeepSeek 上游客户端](https://github.com/deepseek-ai/chat-demo)

</details>

## 浏览器扩展

<table>
<tr>
<td width="60%" valign="top">

**① 安装扩展**<br>[下载 ZIP](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-extension-0.2.2.zip) 并解压。在 Chrome 或 Edge 的扩展管理页开启「开发者模式」，加载含有 `manifest.json` 的文件夹。

**② 启用网站**<br>打开对话网站，点击工具栏里的 OpenBlocks UI，启用当前网站。

**③ 发送问题**<br>写好问题，点输入框旁的「+ OpenBlocks」，检查指令后发送。

</td>
<td align="center"><img src="docs/media/extension-zh.png" width="295" alt="当前网站的扩展开关与三种模式"></td>
</tr>
</table>

| 模式 | 行为 |
| --- | --- |
| **手动添加** | 点击按钮把可见指令放进草稿，自行决定何时发送。 |
| **发送时自动添加** | 在 DeepSeek 可识别的发送操作中自动附加指令。 |
| **仅展示交互内容** | 保持输入框原样，渲染带标记的回答。 |

优先适配 DeepSeek。ChatGPT、Claude 和 Gemini 的手动添加及渲染属于实验性支持。网站结构和模型表现可能变化。指令会进入当前对话，可能计入用量。[权限与卸载 →](extension/README.md)

## 开发者接入

### 交给编程 Agent

复制下面的指令给正在编辑你项目的 Agent。

```text
把 OpenBlocks UI 接入当前聊天项目。
先阅读 https://github.com/XiaoDuoYa/openblocks-ui 的 INSTALL.md，
使用 v0.2.2 Release，保留现有模型、鉴权、流式传输和 Markdown。
增加开关，只加一次提示词，并且只渲染助手正文。
用本地样例验证生成中可操作、跨区域联动、停止和重试。
直接完成修改，运行检查，展示实际效果。
```

[接入 Skill](skills/openblocks-integrate/SKILL.md) · [创作 Skill](skills/openblocks-generate/SKILL.md) · [排错 Skill](skills/openblocks-troubleshoot/SKILL.md) · [llms.txt](llms.txt)

### 1. 安装 SDK

```sh
gh release download v0.2.2 -R XiaoDuoYa/openblocks-ui -p 'openblocks-ui-0.2.2.tgz'
npm install ./openblocks-ui-0.2.2.tgz
```

### 2. 在请求里添加一次提示词

```ts
import { withOpenBlocks } from 'openblocks-ui/prompt'

const system = withOpenBlocks(existingSystemPrompt)
```

### 3. 渲染助手正文

```tsx
import { OpenBlocks } from 'openblocks-ui/react'

<OpenBlocks
  messageId={answer.id}
  content={answer.text}
  streaming={answer.streaming}
  locale="zh-CN"
/>
```

<details>
<summary><strong>普通网页、Vue、Svelte 等框架</strong></summary>

```js
import { mount } from 'openblocks-ui/web'

const reply = mount(element, { messageId: answer.id, locale: 'zh-CN' })
try {
  for await (const delta of textStream) reply.append(delta)
} finally {
  reply.finish()
}
// 消息卸载时调用 reply.dispose()
```

</details>

<details>
<summary><strong>模型实际会写出什么？</strong></summary>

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

第二段还没生成完，第一段就能操作。不同回答里名称相同的状态彼此独立。

</details>

同一次回答的 ID 保持稳定，重新生成时换一个 ID。只传入助手可见的正文，用户输入、推理过程和工具返回值仍走原来的显示路径。

| 目标 | 入口 |
| --- | --- |
| 生成适配文件 | `npx --no-install openblocks-ui init --skills --yes` · [安装指南](INSTALL.md) |
| 嵌入与定制 | [React、DOM、Web Component、Markdown-it](docs/api.md) |
| 改进模型回答 | [提示词](prompts/) · [组件目录](docs/components.json) · [协议](docs/protocol.md) |

## 12 个互动示例

| 分类 | 打开示例 |
| :--- | :--- |
| 🛠 工作 | [预算试算](https://openblocks.heyxiaoduo.xyz/?lang=zh#workshop)　·　[项目排期](https://openblocks.heyxiaoduo.xyz/?lang=zh#sprint)　·　[邮件分类](https://openblocks.heyxiaoduo.xyz/?lang=zh#inbox) |
| ☕ 生活 | [复习排程](https://openblocks.heyxiaoduo.xyz/?lang=zh#study)　·　[旅行分账](https://openblocks.heyxiaoduo.xyz/?lang=zh#split)　·　[披萨配方](https://openblocks.heyxiaoduo.xyz/?lang=zh#dough) |
| ☀️ 学习 | [四季日照](https://openblocks.heyxiaoduo.xyz/?lang=zh#daylight)　·　[光学实验](https://openblocks.heyxiaoduo.xyz/?lang=zh#light)　·　[英语练习](https://openblocks.heyxiaoduo.xyz/?lang=zh#english) |
| 🎨 创意 | [流动点云](https://openblocks.heyxiaoduo.xyz/?lang=zh#shapes)　·　[窗边夜景](https://openblocks.heyxiaoduo.xyz/?lang=zh#skyline)　·　[配色检查](https://openblocks.heyxiaoduo.xyz/?lang=zh#contrast) |

<table>
<tr><th width="47%">🔬 光学实验</th><th width="53%">✦ 流动点云</th></tr>
<tr>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#light"><img src="docs/media/light-zh.png" width="100%" alt="拖动光源寻找临界角"></a></td>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#shapes"><img src="docs/media/shape-zh.png" width="100%" alt="旋转点云，切换不同形态"></a></td>
</tr>
<tr><th>☀️ 四季日照</th><th>🎨 配色检查</th></tr>
<tr>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#daylight"><img src="docs/media/daylight-zh.png" width="100%" alt="太阳高度与日照时长"></a></td>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#contrast"><img src="docs/media/contrast-zh.png" width="100%" alt="文字与背景的对比度"></a></td>
</tr>
</table>

### 🌙 窗边夜景

[等到傍晚六点，试试关掉全城的灯 →](https://openblocks.heyxiaoduo.xyz/?lang=zh#skyline)

<a href="https://openblocks.heyxiaoduo.xyz/?lang=zh#skyline"><img src="docs/media/preview.gif" width="534" alt="窗前的小猫看着星鲸游过天空"></a>

[观看演示录屏](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-zh.mp4) · [下载离线客户端](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-demo-0.2.2.zip)

## 从源码运行

准备 Node.js 22.12+ 和 npm。

```sh
gh repo clone XiaoDuoYa/openblocks-ui
cd openblocks-ui
npm ci
npm run dev
```

[本地客户端](http://127.0.0.1:8090) · [测试与打包](CONTRIBUTING.md) · [架构](docs/architecture.md)

## 许可

自 [ffd3b3f](https://github.com/XiaoDuoYa/openblocks-ui/commit/ffd3b3f863776211d9427cf4bf3b7c735a0200f1) 起，原创内容采用 [MITNC-1.0](LICENSE)。该协议属于源码可用许可，独立第三方可依条款商用。第 2 条排除 Anthropic 及条款定义的相关主体，分发时须保留排除条款和必要声明。

较早版本和上游材料沿用各自记录的许可。[来源声明](NOTICE) · [协议出处](https://github.com/the-shop/mitnc) · [Demo 许可范围](demo/LICENSING.md)
