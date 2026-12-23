---
name: openblocks-integrate
description: Add OpenBlocks UI to an existing chatbot or model client. Use for adapter selection, prompt wiring, streamed assistant rendering, and integration verification.
---

Find the installed `openblocks-ui/INSTALL.md` or use `INSTALL.md` at the SDK checkout root. Inspect the actual code that assembles the system message and renders assistant content. Respect the app's package manager and existing provider.

- Use the installed `openblocks-ui doctor --json` and preview `openblocks-ui init --json`. Apply generated files with `--yes` if useful in this project. Adapting the two imports directly is fine.
- On the request side use `withOpenBlocks` once, without changing persisted user text. Keep transport, tools, permissions, retries and billing intact. In a prompt-only host explain the renderer requirement.
- On the UI side use `OpenBlocks` in a React client component, or `mount` for DOM ownership. Route only final assistant content. Retain the application's safe Markdown renderer and citations. Keep an ID stable across deltas, give a retry its own ID and dispose when removed. Leave a switch that restores the original behavior.
- Run `openblocks-ui test --json` locally. Exercise the host with ordinary Markdown, a streamed field edited before the tail arrives, the two linked fences in `examples/counter.md`, an interrupted fence and a new attempt. Check that disabling restores the original viewer. Run project checks and report what was actually observed.

Unless explicitly asked, keep this local and use fixtures. Do not send test prompts, change accounts or deploy.
