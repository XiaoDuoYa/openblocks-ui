# OpenBlocks chat demo

This is a reference client for the SDK. It adapts [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) v0.1.4 whose original code keeps its [MIT license](LICENSE). OpenBlocks UI additions use [MITNC-1.0](LICENSING.md). See [the upstream description](UPSTREAM.md) for the original project. OpenBlocks UI is independent of DeepSeek.

From the parent directory run `npm ci` and `npm run dev`. For an offline build use `npm run build:all` and open `demo/dist/index.html`. The [release ZIP](https://github.com/XiaoDuoYa/openblocks-ui/releases/latest) includes the build.

The demo starts in English on a fresh profile. Use the language switch to choose Chinese. The browser remembers your preference.

The example tab contains five authored Markdown responses from [examples](../examples/). Replay simulates incoming text. Source shows the exact input to the renderer. No account or network is needed for these actions. Use a modern browser with Workers, WebAssembly and IndexedDB. If local file access is restricted, use the development server.

**New chat** uses the real DeepSeek API only after you supply your own key. Requests and uploads are billable or subject to the provider's policies. A key is held in memory until reload. This fork uses separate local storage keys and an IndexedDB database named `openblocks-demo`. Local history survives reload and is independent of the gallery. Do not use sensitive data in a demonstration.

## Integration points

- [Prompt](src/services/chat/store.ts) chooses the prompt once per request, before streaming.
- [AssistantMessage](src/components/messages/AssistantMessage.tsx) gives only the answer channel to the React adapter. Other Markdown retains the host parser, citations and refusal handling.
- [ChatInput](src/components/chatInput/ChatInput.tsx) toggles prompt and rendering together.
- [Welcome](src/components/session/Welcome.tsx) offers an offline preview, replay and source inspection. [Locale mapping](src/openblocks/examples.ts) translates the prose. The live client does not match inputs against these examples.
- [Fixture config](rspack.fixture.ts) uses a separate build folder and a local endpoint for the browser tests.

This fork updates Mermaid and KaTeX. The workspace override keeps the same KaTeX version across diagram and math parsers. The browser suite renders both in a real response. The SDK and extension do not depend on the reference client.
