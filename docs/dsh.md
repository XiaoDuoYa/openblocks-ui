# OpenBlocks UI for DeepSeek Harness

This bundle adds the OpenBlocks UI v1 interactive answer format to the existing Harness chat. It does not replace the model provider, authentication, conversation storage, streaming transport, or Markdown renderer.

## How it works

- **Prompt side (Host):** the plugin registers one system-prompt section. A new session starts with one OpenBlocks v1 guide when enabled and no guide when disabled. In an existing session, Harness preserves earlier turns and can append a withdrawal or replacement notice. Re-enabling can therefore leave multiple historical copies of the guide in the request.
- **Render side (Client):** while enabled, the plugin shadows only the `assistant-step` chat row. It extracts the assistant's text blocks (never user text, reasoning, tool calls, or tool results) and uses the SDK’s `parseMessage` and a single `createRenderer` per attempt to preserve the order of text and images. Prose is still rendered by Harness's existing `MarkdownText`. Messages without an `openblocks` fence keep the original Markdown path and do not start a Worker.
- **Toggle:** the `OpenBlocks` switch in the composer dock reads and writes the Host-backed `openblocks-ui.enabled` configuration form. Turning it off disposes the assistant renderer override, restoring the native Markdown renderer immediately. The preference is persisted by Harness settings.
- **Streaming, stop, retry:** the cumulative assistant text is passed to OpenBlocks with the current streaming state. The message ID is stable across deltas and settlement and changes when Harness starts a new attempt (retry/regeneration), so earlier complete controls stay usable while later blocks are still arriving, stopping keeps the last working controls and readable prose (an unfinished fence retains its last working controls, or shows stopped source if none were ready), and a new attempt starts with fresh choices.

## Runtime asset

OpenBlocks runs guest JSX in a QuickJS Web Worker. For HTTP(S) deployments the Host serves the packaged worker from `GET /openblocks-ui/worker.js` with a worker-only CSP that permits WebAssembly, so strict connect-page-style policies do not need to allow `blob:` Workers. In the Electron Desktop shell (`dsh-app://app`), where the app document has no restrictive CSP, the renderer falls through to OpenBlocks' embedded self-contained blob Worker. The frame is still sandboxed and has no network or host callbacks.

## Compatibility and trust

Tested with DSH 0.4.0-rc.2. Keep the bundle linked to the generated folder. The switch applies across the profile. Disable it before opening untrusted imports. The chat slot does not reliably distinguish imported assistant text from live replies. Never enter secrets into generated controls.

The SDK's `npm run check` exercises the generated Host and Client against synthetic messages and DSH slot fixtures. It checks streaming, shared controls around images, interruption, retry, Markdown fallback, both Worker paths and narrow layouts without a model account.
