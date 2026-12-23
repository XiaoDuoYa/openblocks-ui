# OpenBlocks UI

This repository has two delivery paths. The browser extension serves people who cannot change a chat client. The SDK serves application developers. The multi-provider chat demo is a reference integration. Do not import a private host, introduce a service dependency, or turn the examples into runtime templates.

## Start here

- Integrating in another project? Read [INSTALL.md](INSTALL.md). The [agent prompt](prompts/agent.md) and [skills](skills) are for consumers.
- Changing the engine? Read [the protocol](docs/protocol.md), [host API](docs/api.md) and [security model](SECURITY.md). The assistant-only boundary belongs to the host. Treat every generated view, attribute and state update as untrusted.
- Changing site behavior? Read [extension/README.md](extension/README.md). Keep opt-in per origin. Use synthetic fixtures with the packaged scripts. Do not send live messages or collect chat content.
- Changing the chat demo? Read [demo/README.md](demo/README.md). Keep offline examples local, preserve the request lifecycle and use the same SDK exports as consumers. Only remember a key after explicit opt-in using the device store. Keep raw credentials out of storage, logs and chat history. Never redirect authenticated requests or pass a compatible provider key to DeepSeek features. Each conversation stays bound to its original endpoint.

## Workflows

Use Node 22.12+ and npm. Run `npm ci`, `npx playwright install chromium --no-shell`, then `npm run check`. `npm test` reads built files, so rebuild after source edits. For changes to the package run `npm run package && npm run test:consumer`. Verify the docs and examples from the tarball. Use `npm run dev` for the reference chat.

Edit the catalog and profiles under `src/prompt`. Regenerate the three model prompts and `docs/components.json` with `npm run build`. Keep the standalone coding-agent prompt in `prompts/agent.md`. Avoid copying secrets or local paths into the repository.

Original work uses [MITNC-1.0](LICENSE) from commit [ffd3b3f](https://github.com/XiaoDuoYa/openblocks-ui/commit/ffd3b3f) onward. Preserve all upstream licenses, [NOTICE](NOTICE), generated distribution notices and the [demo license scope](demo/LICENSING.md). Ask before changing license terms, publishing packages, or sending data to a model.
