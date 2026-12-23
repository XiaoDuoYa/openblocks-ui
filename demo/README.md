# OpenBlocks chat demo

This is a reference client for the SDK. It adapts [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) v0.1.4 whose original code keeps its [MIT license](LICENSE). OpenBlocks UI additions use [MITNC-1.0](LICENSING.md). See [the upstream description](UPSTREAM.md) for the original project. OpenBlocks UI is independent of DeepSeek.

[Open in English](https://openblocks.heyxiaoduo.xyz/?lang=en) · [中文体验](https://openblocks.heyxiaoduo.xyz/?lang=zh#workshop)

From the parent directory run `npm ci` and `npm run dev`. For an offline build use `npm run build:all` and open `demo/dist/index.html`. The [release ZIP](https://github.com/XiaoDuoYa/openblocks-ui/releases/latest) includes the build.

The demo starts in English on a fresh profile. Use the language switch to choose Chinese. The browser remembers your preference.

The four categories offer 12 interactive [answers](../examples/). **Replay** shows a reply as it arrives. **Source** shows the complete Markdown and JSX. Use a modern browser with Workers, WebAssembly and IndexedDB. If local file access is restricted, use the development server.

### Example collection

| Category | Source |
| --- | --- |
| Work | [Budget](../examples/workshop.md) · [Team capacity](../examples/sprint.md) · [Spam classifier](../examples/inbox.md) |
| Everyday | [Study](../examples/study.md) · [Expense settlement](../examples/split.md) · [Pizza dough](../examples/dough.md) |
| Learn | [Seasons](../examples/daylight.md) · [Refraction](../examples/light.md) · [English practice](../examples/english.md) |
| Creative | [Point cloud](../examples/shapes.md) · [Window](../examples/skyline.md) · [Contrast](../examples/contrast.md) |

The daylight model uses [NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) for a non-leap year, with a geometric horizon. The contrast example compares relative luminance with the [W3C minimum contrast thresholds](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). It evaluates one regular-weight sample.

## Use your own provider

Go to **New chat → Connect model**. Use a restricted test key issued by your provider. Keep the model ID if your account supports it or select another. **List models** is optional and sends a request to the selected endpoint. You can type a model ID directly even if the service does not expose a list.

| Choice | API | Capabilities |
| --- | --- | --- |
| DeepSeek | Native DeepSeek Messages | Existing file, voice, thinking and search controls |
| OpenAI, Gemini, OpenRouter | Chat Completions | Text chat and interactive answers |
| Claude | Anthropic Messages | Text chat and interactive answers |
| Custom | Chat Completions or Messages | Your own compatible endpoint and model ID |

<p align="center">
 <img src="../docs/media/custom.png" width="48%" alt="Custom endpoint settings">
 <img src="../docs/media/provider-zh.png" width="48%" alt="Chinese model settings">
</p>

Use a trusted HTTPS base URL including the version path, such as `https://api.example.com/v1`. A matching full endpoint works too. The client appends `/chat/completions` or `/messages` once. Localhost and 127.0.0.1 can use HTTP and omit the key. The browser may require explicit local network access. There is no open relay. Services that reject cross-origin browser requests require their own supported gateway. Use only providers you trust and keep production keys server-side.

**Remember key on this device** starts unchecked. By default, the key is kept only for the current page. If you opt in, the connection is encrypted locally and restored on reload. Uncheck it and save to keep using this key for the current page only. **Clear key** or **Clear all keys** removes stored connections and disconnects the page. This preference is specific to the browser profile and origin. Other users of the profile can use saved connections. Changing destinations starts a separate chat. Only the selected provider receives the text of a live request. Provider charges may apply. Previous chats and attachments are kept in the browser's `openblocks-demo` IndexedDB database. The examples do not access saved chat history. See [Security](../SECURITY.md).

## Hosting

The Cloudflare Pages project builds from the repository root with `npm run build:all` and serves only `demo/dist`. Deployment is manual. The [headers](public/_headers) restrict scripts and allow the embedded worker and browser-to-provider requests. The site does not need any model credentials in its build configuration. Only the interface language and example ID are read from the public URL.

## Provider boundary

[Connection handling](src/services/api/connection.ts) binds a conversation to a provider or an opaque ID for a custom endpoint. The [adapter](src/services/api/compatible.ts) translates provider text streams to the existing message events. It strips provider-specific reminders and tool data from outgoing text chat. Native DeepSeek controls use the original API paths with a DeepSeek key only.

## Integration points

- [Prompt](src/services/chat/store.ts) chooses the prompt once per request, before streaming.
- [AssistantMessage](src/components/messages/AssistantMessage.tsx) gives only the answer channel to the React adapter. Other Markdown retains the host parser, citations and refusal handling.
- [ChatInput](src/components/chatInput/ChatInput.tsx) toggles prompt and rendering together.
- [Welcome](src/components/session/Welcome.tsx) offers an offline preview, replay and source inspection. [Locale mapping](src/openblocks/examples.ts) translates the prose. The live client does not match inputs against these examples.
- [Fixture config](rspack.fixture.ts) uses a separate build folder and a local endpoint for the browser tests.

This fork updates Mermaid and KaTeX. The workspace override keeps the same KaTeX version across diagram and math parsers. The browser suite renders both in a real response. The SDK and extension do not depend on the reference client.
