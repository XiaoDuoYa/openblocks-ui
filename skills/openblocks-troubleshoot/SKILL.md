---
name: openblocks-troubleshoot
description: Diagnose OpenBlocks rendering failures, lost focus, broken streaming state, or missing extension prompt controls in a chat app.
---

First isolate the layer using a small synthetic reply. Avoid recording conversation text, authorization headers or secrets.

1. Check that the model returned a top-level openblocks fence. User, tool, retrieval, quoted and reasoning content should bypass the renderer. In an extension, inspect the site adapter's assistant boundary, code language and marker, current site's grant and selected mode. A missing marker should leave the original code visible.
2. Run `openblocks-ui doctor --json` and `openblocks-ui test --json`. Validate the fixture with `openblocks-ui validate fixture.md --require-block --json`. Check for unfinished fences, unsupported tags, undefined components and limits. Avoid executing the reply in the browser console or Node.
3. Verify a stable renderer and message identity per attempt. Pass cumulative text to update, deltas to append. Confirm stream completion and disposal. Reproduce with an early input and a late second block using the same key.
4. For browser-only failures, inspect the CSP and Worker errors. Use a bundled same-origin workerURL if blob workers are disallowed. Preserve the sandbox and existing CSP. Verify the actual controls, focus, frame size and computed colors. Use the original Markdown path when the feature is off.
5. Add a regression test at the failing boundary, repeat the reproduction and document remaining gaps. Keep normal requests, retry policy and credentials intact.
