# Security model

Treat model output, imported answers, generated UI labels, calculated values, error strings and events as untrusted. This project is a local renderer. It has not been independently audited.

## What runs where

- The host parses top-level fences from an explicitly selected assistant answer. It owns Markdown sanitization, site integration, user controls and message lifetime.
- A dedicated Worker transforms JSX and runs the resulting JavaScript in a fresh QuickJS context per message. No host callbacks, network APIs, modules, DOM, credentials, storage or app tools are exposed to guest code. The transformer and VM themselves are part of the trusted computing base.
- A bounded serialized view travels back. The renderer checks element, event, attribute and style allowlists. It creates nodes in a sandboxed iframe with no script permission. The frame allows same-origin access so the **host** can patch a stable tree and measure height. The frame CSP denies default loads, navigation through forms and base URLs. Only embedded raster image data is accepted by the image component.
- QuickJS has its own allocation, stack and time limits. The host can terminate the Worker independently. See [budgets](docs/protocol.md). These controls reduce risk. Complex input can still consume CPU, memory and rendering time. Virtualize long histories, cap source length and mounted messages, and dispose removed sessions.
- In the extension a packaged bridge document accepts a single transferred port from a supported HTTPS parent. It can create a packaged Worker and relay render data. There is no arbitrary network, storage or privileged action operation on this channel.

## Integrator responsibilities

1. Select the assistant answer channel explicitly. Keep user messages, tool output, search results, quoted conversations, hidden reasoning and untrusted imported history on a safe text path. Fence syntax is a format, not an authorization check. A model can repeat attacker-controlled content.
2. Preserve the authored message. A generated view can be deceptive or incorrect, just like prose. Do not invite users to enter passwords, card data, tokens or other secrets into a block. The surrounding page and other installed extensions may see the rendered UI and input values. The iframe does not protect data from the host.
3. Treat `onState` as an untrusted snapshot. Only numeric and boolean choices are forwarded, but a malicious block could encode information in them. Do not persist or forward changes by default. Require a visible user decision, validation and the app's normal authorization for external actions.
4. Do not evaluate JSX in a browser, server, app process or content script. Retain the isolated runtime and host allowlists. A custom renderer, transport, Markdown engine or component library needs its own review. Test external resource blocking and focus retention.
5. Do not ship API keys. The optional reference demo keeps a user-supplied key in memory by default. Use only short-lived, restricted test keys. **Remember key on this device** is off by default. Opting in saves the connection using Web Crypto AES-GCM, a fresh random nonce and a non-exportable key in the same origin's IndexedDB. Only the encrypted payload, opaque custom route IDs and provider IDs are kept in the connection record in localStorage. This reduces casual disclosure of the stored text. It cannot protect against same-origin script execution, a malicious browser extension or a person using the same browser profile. Use **Clear key** or **Clear all keys** to disconnect and remove saved records, and revoke secrets at the provider if exposed. The demo sends requests directly to the chosen provider when you connect, request its model list or use live features. It has no hosted proxy or shared credentials. Custom endpoints must use HTTPS, except for localhost and 127.0.0.1. Credentials never follow a redirect. Switching to another provider or custom endpoint starts a new conversation. Saved chats and attachments are separate local browser data. File uploads, provider requests and model usage are governed by that provider. Use a server-side credential path for deployed applications.

## Content Security Policy

The default SDK creates a self-contained blob Worker. Sites permitting self-hosted workers can copy `dist/worker.js` to their own static asset path and pass `workerURL: '/assets/openblocks-worker.js'`. The Worker needs WebAssembly compilation. Its response policy should permit `'wasm-unsafe-eval'` where required. The scriptless frame needs inline styles. Host CSP, Trusted Types, iframe restrictions, disabled WebAssembly or a security extension may prevent rendering. Retain a source/prose fallback instead of relaxing page-wide script restrictions. The extension bundles its own runtime and asks for access per site.

## Reporting

Use GitHub's **Report a vulnerability** control if enabled, or contact the repository owner privately. Include affected versions, a minimal local reproduction and expected behavior. Redact credentials, chat content, URLs with private identifiers and customer data. Do not submit sensitive details in a public issue.
