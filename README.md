# <img src="docs/media/openblocks.png" width="36" align="absmiddle" alt=""> OpenBlocks UI

> **Intelligent UI for everyone.**<br>**让每个人都能体验 AI 交互式回答。**

Bring generative UI to the AI you already use. Turn answers into interactive charts, calculators and simulations, right inside your chat.

让你常用的 AI 也能生成可操作的图表、计算器和模拟实验。

Inspired by [OpenAI’s engineering article on Intelligent UI](https://openai.com/index/how-we-built-intelligent-ui/). OpenBlocks UI is an independent project with no OpenAI affiliation.

<p>
  <a href="https://github.com/XiaoDuoYa/openblocks-ui/releases/latest"><img src="docs/media/button-extension.svg" alt="Get browser extension" height="44"></a>
  <a href="https://openblocks.heyxiaoduo.xyz/?lang=en"><img src="docs/media/button-demo.svg" alt="Try live demo" height="44"></a>
  <a href="#developer-sdk"><img src="docs/media/button-sdk.svg" alt="Developer SDK" height="44"></a>
</p>

---

> [!TIP]
> **🤖 Don't want to read the docs? Ask your AI. · 不想看文档？直接问 AI。**
>
> ```text
> Read https://github.com/XiaoDuoYa/openblocks-ui/blob/main/GETTING_STARTED.md and help me get started with OpenBlocks UI.
> ```

> [!IMPORTANT]
> **[🧩 Get the browser extension](#browser-extension) · [下载扩展](README.zh-CN.md#浏览器扩展)**<br>No coding, no self-hosting, no extra API key on compatible chat websites.<br>在兼容的聊天网站上，无需编程、无需部署、无需额外 API Key。
>
> **[▶ 中文体验](https://openblocks.heyxiaoduo.xyz/?lang=zh)　·　[Live demo ↗](https://openblocks.heyxiaoduo.xyz/?lang=en)**<br>Explore interactive examples without a key, or connect your own model for live generation.<br>免密钥体验交互示例，也可连接自己的模型实时生成。

## Get Started in Seconds · 快速上手

| Get started | 快速上手 |
| :--- | :--- |
| 🧩 [Extension](#browser-extension) | [下载扩展](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-extension-0.2.2.zip) · [安装教程](README.zh-CN.md#浏览器扩展) |
| 🛠 [SDK](#developer-sdk) | [接入应用](README.zh-CN.md#开发者接入) · [Agent 指令](README.zh-CN.md#交给编程-agent) |
| 📖 [Offline demo](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-demo-0.2.2.zip) | [中文文档](README.zh-CN.md) · [模型设置](README.zh-CN.md#连接模型) |

## Try it · 动手试试

<table>
<tr>
<th width="65%">Budget · 预算试算</th>
<th width="35%">Study · 复习</th>
</tr>
<tr>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=en#workshop"><img src="docs/media/workshop.gif" width="100%" alt="Adjusting price and attendance updates profit and the chart"></a></td>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=en#study"><img src="docs/media/study.gif" width="100%" alt="Changing study strategy recalculates progress"></a></td>
</tr>
<tr>
<td>Adjust price or attendance. Watch the margin change.</td>
<td>Switch strategies and track progress.</td>
</tr>
</table>

**How it works.** The model writes Markdown and small JSX functions. Each answer runs in its own local QuickJS worker. Regions share state by name, and every click updates the interface locally.

## Connect a model

<table>
<tr>
<td width="56%" valign="top"><img src="docs/media/provider.png" width="100%" alt="Model picker with DeepSeek, OpenAI, Claude, Gemini, OpenRouter and Custom"></td>
<td valign="top">

**1 · Choose a provider**<br>DeepSeek, OpenAI, Claude, Gemini or OpenRouter.

**2 · Enter your key**<br>Use a restricted test key. Choose **List models** or enter the model ID.

**3 · Start chatting**<br>Turn **OpenBlocks** on in the composer. Ask a question with something to explore.

</td>
</tr>
</table>

<details>
<summary><strong>Custom endpoints and local key storage</strong></summary>

- **Custom** supports OpenAI Chat Completions and Anthropic Messages. Enter the HTTPS base URL and model ID.
- **Remember key on this device** is off by default. When enabled, the browser saves this connection locally. Use **Clear key** to remove it. Anyone with the same browser profile may use remembered keys.
- Requests go directly to your provider. It must accept browser requests. Provider charges may apply. Switching destinations starts a separate chat.

[Provider guide](demo/README.md) · [Security](SECURITY.md) · [DeepSeek upstream](https://github.com/deepseek-ai/chat-demo)

</details>

## Browser extension

<table>
<tr>
<td width="60%" valign="top">

**① Install**<br>[Download the ZIP](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-extension-0.2.2.zip) and extract it. In Chrome or Edge, open **Extensions → Developer mode → Load unpacked**.

**② Enable the current site**<br>Open your chat page, click **OpenBlocks UI** in the browser toolbar and grant access to that site.

**③ Ask your question**<br>Select **+ OpenBlocks** beside the composer. Review the visible instructions and send.

</td>
<td align="center"><img src="docs/media/extension.png" width="295" alt="Extension controls for the current chat site"></td>
</tr>
</table>

| Mode | What it does |
| --- | --- |
| **Insert with a button** | Adds instructions to the draft for review. |
| **Append on send** | Adds them automatically on supported DeepSeek send events. |
| **Render only** | Displays marked answers and leaves the composer alone. |

DeepSeek is the primary adapter. ChatGPT, Claude and Gemini support experimental insertion and rendering. Site markup can change. Appended instructions are part of the conversation and may count toward usage. [Permissions and removal →](extension/README.md)

## Developer SDK

### 🤖 Give this to your coding agent

```text
Integrate OpenBlocks UI into this chatbot.
Read INSTALL.md at https://github.com/XiaoDuoYa/openblocks-ui.
Use the v0.2.2 release. Keep the existing provider, stream,
authentication and Markdown renderer. Add a feature switch.
Verify early interaction, two linked blocks, stop and retry.
Use local fixtures and show the working changes.
```

[Integration skill](skills/openblocks-integrate/SKILL.md) · [Authoring skill](skills/openblocks-generate/SKILL.md) · [Troubleshooting](skills/openblocks-troubleshoot/SKILL.md) · [llms.txt](llms.txt)

### 1. Install the SDK

```sh
gh release download v0.2.2 -R XiaoDuoYa/openblocks-ui -p 'openblocks-ui-0.2.2.tgz'
npm install ./openblocks-ui-0.2.2.tgz
```

### 2. Add the prompt once

```ts
import { withOpenBlocks } from 'openblocks-ui/prompt'

const system = withOpenBlocks(existingSystemPrompt)
```

### 3. Render assistant answers

```tsx
import { OpenBlocks } from 'openblocks-ui/react'

<OpenBlocks
  messageId={answer.id}
  content={answer.text}
  streaming={answer.streaming}
/>
```

<details>
<summary><strong>Vanilla JS, Vue, Svelte and other frameworks</strong></summary>

```js
import { mount } from 'openblocks-ui/web'

const reply = mount(element, { messageId: answer.id })
try {
  for await (const delta of textStream) reply.append(delta)
} finally {
  reply.finish()
}
// Call reply.dispose() on unmount.
```

</details>

<details>
<summary><strong>What does the model actually write?</strong></summary>

````markdown
How many guests are coming?

```openblocks
const [n,set] = useValue("guests",4)
return <Slider label="Guests" min={1} max={12} value={n} onChange={set}/>
```

Allow two slices per person.

```openblocks
const [n] = useValue("guests",4)
return <Metric label="Slices" value={2*n}/>
```
````

The first control can work before the second region arrives. A new answer starts fresh.

</details>

Use one stable ID per answer attempt. Render only the assistant’s visible answer. Keep user messages, hidden reasoning and tool output on their existing paths.

| Need | Reference |
| --- | --- |
| Generate adapter files | `npx --no-install openblocks-ui init --skills --yes` · [Install guide](INSTALL.md) |
| Embed, theme or extend | [React, DOM, Web Component, Markdown-it](docs/api.md) |
| Write better answers | [Prompt profiles](prompts/) · [Components](docs/components.json) · [Protocol](docs/protocol.md) |

## 12 examples · 示例库

| Collection | Open an example |
| :--- | :--- |
| 🛠 Work | [Workshop budget](https://openblocks.heyxiaoduo.xyz/?lang=en#workshop)　·　[Project planning](https://openblocks.heyxiaoduo.xyz/?lang=en#sprint)　·　[Spam filter](https://openblocks.heyxiaoduo.xyz/?lang=en#inbox) |
| ☕ Everyday | [Study plan](https://openblocks.heyxiaoduo.xyz/?lang=en#study)　·　[Bill split](https://openblocks.heyxiaoduo.xyz/?lang=en#split)　·　[Pizza dough](https://openblocks.heyxiaoduo.xyz/?lang=en#dough) |
| ☀️ Learn | [Daylight](https://openblocks.heyxiaoduo.xyz/?lang=en#daylight)　·　[Refraction](https://openblocks.heyxiaoduo.xyz/?lang=en#light)　·　[Phrasal verbs](https://openblocks.heyxiaoduo.xyz/?lang=en#english) |
| 🎨 Creative | [Point cloud](https://openblocks.heyxiaoduo.xyz/?lang=en#shapes)　·　[Night window](https://openblocks.heyxiaoduo.xyz/?lang=en#skyline)　·　[Color contrast](https://openblocks.heyxiaoduo.xyz/?lang=en#contrast) |

<table>
<tr><th width="47%">🔬 Refraction · 光学实验</th><th width="53%">✦ Point cloud · 流动点云</th></tr>
<tr>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=en#light"><img src="docs/media/light.png" width="100%" alt="Drag the light source to explore refraction"></a></td>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=en#shapes"><img src="docs/media/shape.png" width="100%" alt="Rotate the trefoil and change its shape"></a></td>
</tr>
<tr><th>☀️ Seasons · 四季日照</th><th>🎨 Contrast · 配色检查</th></tr>
<tr>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=en#daylight"><img src="docs/media/daylight.png" width="100%" alt="Solar elevation by season"></a></td>
<td valign="top"><a href="https://openblocks.heyxiaoduo.xyz/?lang=en#contrast"><img src="docs/media/contrast.png" width="100%" alt="Color contrast and typography"></a></td>
</tr>
</table>

### 🌙 A window over the city · 窗边夜景

[Turn the city lights off after sunset →](https://openblocks.heyxiaoduo.xyz/?lang=en#skyline)

<a href="https://openblocks.heyxiaoduo.xyz/?lang=en#skyline"><img src="docs/media/preview.gif" width="534" alt="A whale made of stars swims past a cat by a window"></a>

[Watch the demo](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui.mp4) · [Download the offline client](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.2.2/openblocks-ui-demo-0.2.2.zip)

## From source

Node.js 22.12+ and npm.

```sh
gh repo clone XiaoDuoYa/openblocks-ui
cd openblocks-ui
npm ci
npm run dev
```

[Local client](http://127.0.0.1:8090) · [Checks and packaging](CONTRIBUTING.md) · [Architecture](docs/architecture.md)

## License

Original work from [ffd3b3f](https://github.com/XiaoDuoYa/openblocks-ui/commit/ffd3b3f863776211d9427cf4bf3b7c735a0200f1) onward uses [MITNC-1.0](LICENSE). This source-available license permits commercial use by independent parties subject to its terms. Section 2 excludes Anthropic and related parties. Retain the exclusion and required notices when redistributing covered work.

Earlier revisions and upstream materials retain their own terms. [Attribution](NOTICE) · [License origin](https://github.com/the-shop/mitnc) · [Demo scope](demo/LICENSING.md)
