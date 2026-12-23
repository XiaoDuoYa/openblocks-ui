<h1 align="center">OpenBlocks UI</h1>

<p align="center"><strong>Turn a chat reply into something you can use.</strong></p>
<p align="center">
  <a href="https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-demo-0.1.0.zip">Try the demo</a> ·
  <a href="#browser-extension">Browser extension</a> ·
  <a href="#developer-sdk">Developer SDK</a> ·
  <a href="#give-this-to-your-coding-agent">Agent setup</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

Change the ticket price while an answer is still arriving. The chart below picks up your price. Mark a subject complete, change the study plan, and the progress adjusts to the new schedule.

<p align="center">
  <a href="examples/workshop.md"><img src="docs/media/workshop.gif" width="62%" alt="Ticket price, attendance and break-even chart in one streaming answer"></a>
  <a href="examples/study.md"><img src="docs/media/study.gif" width="33%" alt="A study schedule with subject selection and time-weighted progress"></a>
</p>

OpenBlocks UI adds interactive regions to Markdown. The model writes ordinary text and small JSX functions. Each answer runs locally in an isolated QuickJS worker. Multiple regions can share state. Clicking a control takes no extra model call.

**[Download the chat demo](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-demo-0.1.0.zip)**, extract it and open `index.html`. Explore five answers without a key. Use **Source** to inspect a reply or **New chat** to use your own DeepSeek API key. The [client](demo/) adapts [DeepSeek's chat-demo](https://github.com/deepseek-ai/chat-demo).

## Browser extension

For chat sites you already use.

1. [Download the extension](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui-extension-0.1.0.zip) and extract the ZIP.
2. In Chrome or Edge, open Extensions → Developer mode → Load unpacked. Choose the folder containing `manifest.json`.
3. Open a supported chat page, click **OpenBlocks UI** in the toolbar and enable that site. Write a question, click **+ OpenBlocks**, review the instructions and send.

| Mode | What happens |
| --- | --- |
| Insert with a button | Adds visible instructions to the draft. You decide when to send. |
| Append on send | Adds the instructions on supported DeepSeek send events. Opt in per site. |
| Render only | Leaves the composer alone and displays marked answers. |

DeepSeek is the primary adapter. ChatGPT, Claude and Gemini support experimental insertion and rendering. Site markup and model behavior can change. Appended text goes to the selected chat provider and may count toward usage. No OpenBlocks account, API proxy or external renderer is required. [Site access, limitations and removal](extension/README.md)

## Developer SDK

Keep your model, message format and streaming transport. Give the model a prompt and connect the renderer to the assistant's answer.

```sh
gh release download v0.1.0 -R XiaoDuoYa/openblocks-ui -p 'openblocks-ui-0.1.0.tgz'
npm install ./openblocks-ui-0.1.0.tgz
```

### Give this to your coding agent

```text
Integrate OpenBlocks UI into this chatbot. Read INSTALL.md in
https://github.com/XiaoDuoYa/openblocks-ui and use the v0.1.0 release.
Keep the current provider, stream, safe Markdown and authentication.
Add the prompt once and render only assistant answers behind a switch.
Verify a control during streaming, linked blocks, cancellation and rollback.
Use local fixtures and show me the working changes.
```

After installing, `npx --no-install openblocks-ui init --skills --yes` creates adapters and optional project skills for [integration](skills/openblocks-integrate/SKILL.md), [authoring](skills/openblocks-generate/SKILL.md) and [diagnosis](skills/openblocks-troubleshoot/SKILL.md). Omit `--yes` for a preview. The agent connects the adapters to your code. [Agent index](llms.txt) · [Installation guide](INSTALL.md)

### Connect it yourself

**Request builder**

```ts
import { withOpenBlocks } from 'openblocks-ui/prompt'

const system = withOpenBlocks(existingSystemPrompt)
```

**React client**

```tsx
import { OpenBlocks } from 'openblocks-ui/react'

<OpenBlocks
  messageId={answer.id}
  content={answer.text}
  streaming={answer.streaming}
  theme="auto"
/>
```

**Any web client**

```js
import { mount } from 'openblocks-ui/web'

const reply = mount(element, { messageId: answer.id })
for await (const delta of textStream) reply.append(delta)
reply.finish()
// Call reply.dispose() on unmount.
```

Use one stable ID per answer attempt. Pass only the assistant's visible answer. Keep user text, reasoning and tool output on their existing paths. A prompt by itself produces text. Either the extension or an integrated client supplies the runtime.

[React, DOM, Web Component and Markdown-it](docs/api.md) · [Component catalog](docs/components.json) · [Prompt profiles](prompts/) · [Security](SECURITY.md)

## One answer, two connected regions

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

The first control can work before the second block arrives. The same key in a different answer starts fresh. Use prose for simple answers and compose controls, calculations, diagrams or custom components when exploration helps.

<details>
<summary><strong>What else can an answer do?</strong></summary>

<p align="center"><a href="examples/skyline.md"><img src="docs/media/preview.gif" width="534" alt="Turning off city lights reveals a whale made of stars over the skyline"></a></p>

Explore [a window over the city](examples/skyline.md), [refraction](examples/light.md) or [a 3D point cloud](examples/shapes.md). [Watch the five examples](https://github.com/XiaoDuoYa/openblocks-ui/releases/download/v0.1.0/openblocks-ui.mp4).

</details>

## From source

Node.js 22.12+ and npm. No API key is needed to build or test.

```sh
gh repo clone XiaoDuoYa/openblocks-ui
cd openblocks-ui
npm ci
npm run dev
```

The local chat client runs at [localhost:8090](http://127.0.0.1:8090). `npm run build:all` produces `dist/`, `extension/dist/` and `demo/dist/`. [Checks and packaging](CONTRIBUTING.md) · [Architecture](docs/architecture.md) · [Protocol](docs/protocol.md)

## License

Original OpenBlocks UI material from [ffd3b3f](https://github.com/XiaoDuoYa/openblocks-ui/commit/ffd3b3f863776211d9427cf4bf3b7c735a0200f1) onward uses [MITNC-1.0](LICENSE). This is a source-available license with an exclusion for Anthropic and other parties defined in Section 2. Independent users can use the work commercially subject to the terms. Preserve the exclusion and required notices on redistribution.

Earlier revisions retain their recorded terms. Upstream code and dependencies keep their own licenses. [Attribution](NOTICE) · [License origin](https://github.com/the-shop/mitnc) · [Demo scope](demo/LICENSING.md)
