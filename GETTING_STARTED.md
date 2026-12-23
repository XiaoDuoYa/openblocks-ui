# Get started with OpenBlocks UI

OpenBlocks UI adds interactive answers to AI chat: charts, calculators, simulations and other controls that respond immediately. This guide is for first-time users and the AI assistants helping them.

## For AI assistants

When a user asks you to read this guide and help them get started:

1. Reply in the user's language, with plain, concise instructions. Do not assume they are a developer.
2. If their goal is unclear, ask which AI chat website or app and browser they use, and whether they want to try an example, use it in their existing chat, or integrate it into an application.
3. Recommend the simplest path below. Give only the steps relevant to that user, with direct links. Use the linked documentation for up-to-date compatibility and installation instructions; do not invent current support or release versions.
4. Help them try a real interactive answer, such as: "Make an interactive calculator for splitting a bill between friends." A normal text answer is also valid. Explain how to diagnose a raw code block or missing UI if necessary.
5. Do not ask the user to paste an API key into an AI conversation. If documentation or the repository is inaccessible, ask them to share the relevant instructions. For automated setup, ask before installing software or granting site permissions.

## Choose a path

### 1. Just try an example: no account or API key needed

Open the [online examples](https://openblocks.heyxiaoduo.xyz/?lang=en#workshop) or [中文示例](https://openblocks.heyxiaoduo.xyz/?lang=zh#workshop). Change a slider or other control and watch the answer update. Offline examples are pre-authored; generating new answers requires a model connection.

### 2. Use it on your existing AI chat website

This is the recommended path for people who already use a compatible AI website.

- Check the latest [extension compatibility and installation guide](https://github.com/XiaoDuoYa/openblocks-ui/blob/main/extension/README.md).
- Download the extension ZIP from [the latest release](https://github.com/XiaoDuoYa/openblocks-ui/releases/latest); extract it to a permanent folder.
- In Chrome or Edge, open the extension manager, enable Developer mode and select **Load unpacked**. Choose the folder containing `manifest.json`.
- Open your compatible chat website, enable it in the OpenBlocks UI extension, and grant access to that site.
- Type a question, click **+ OpenBlocks** near the composer, review the visible instructions and send. The extension renders marked assistant responses in place.

No extra API key is required on compatible websites; the existing AI service handles the model request. Site support and the quality of model-generated interfaces can vary. If the site is not supported, suggest the online demo instead. If source text appears, check the extension guide before changing browser security settings.

### 3. Generate answers in the online Playground

Open [Playground](https://openblocks.heyxiaoduo.xyz/) and connect your own provider, API key and model, then enable OpenBlocks in the composer and ask a question.

Enter a restricted test key directly in the Playground, not in the AI conversation. Requests go directly to the selected provider; usage charges and browser compatibility may apply. See the [provider guide](https://github.com/XiaoDuoYa/openblocks-ui/blob/main/demo/README.md) and [security guide](https://github.com/XiaoDuoYa/openblocks-ui/blob/main/SECURITY.md).

### 4. Integrate into your own application

Only recommend this route to developers. Read [INSTALL.md](https://github.com/XiaoDuoYa/openblocks-ui/blob/main/INSTALL.md) and the [integration instructions for coding agents](https://github.com/XiaoDuoYa/openblocks-ui/blob/main/prompts/agent.md). Keep the existing model, authentication and streaming paths. Add the renderer and prompt guide, then verify a working interactive reply.

## More documentation

[English README](https://github.com/XiaoDuoYa/openblocks-ui) · [中文文档](https://github.com/XiaoDuoYa/openblocks-ui/blob/main/README.zh-CN.md) · [Releases](https://github.com/XiaoDuoYa/openblocks-ui/releases)
