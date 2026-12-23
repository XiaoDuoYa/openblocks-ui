# Browser extension

[Download the extension ZIP](https://github.com/XiaoDuoYa/openblocks-ui/releases/latest) and extract it to a permanent folder. In Chrome or Edge open the extensions manager, turn on developer mode and choose **Load unpacked**. Select the directory containing `manifest.json`. From source, run `npm ci && npm run build` at the repository root and load `extension/dist`. This is a sideloaded Manifest V3 preview.

1. Open a supported HTTPS chat site. Click OpenBlocks UI in the browser toolbar. Enable the current site and approve the browser's site access prompt.
2. Type a question first. An empty composer stays empty if you click the button. In the default mode, click **+ OpenBlocks** near the composer. Review the appended instructions and use the site's normal send control. The extension never presses Send. In a plain textarea, click again to remove the exact suffix.
3. The site receives the visible instructions with your question. They can appear in history and count against context or usage. When a matching assistant code block appears, toggle **Source** and **Preview**. A normal text reply is fine.

| Site | Insert button | Append on send | Render only |
| --- | --- | --- | --- |
| chat.deepseek.com | Yes | Opt-in, recognizable textarea and send events | Yes |
| chatgpt.com | Experimental | — | Experimental |
| claude.ai | Experimental | — | Experimental |
| gemini.google.com | Experimental | — | Experimental |

**Append on send** checks the supported textarea on a trusted Enter, submit or recognized send-button event. It skips empty input, composition, Shift+Enter and duplicate instructions. It cannot guarantee coverage of site-specific keyboard shortcuts, all send buttons or every editor revision. Use the visible button if the page handles the draft differently. **Render only** never changes a draft.

The extension requests `activeTab` for the toolbar action, `scripting` for per-site content registration and `storage` for local modes. The four exact host permissions are optional. The extension reads compatible editor and response DOM in enabled tabs. It saves site settings, not conversations, API keys or generated choices. It does not proxy the site's transport. No OpenBlocks server is involved.

The composer instructions apply to the current question. They do not contain a sample program. In Gemini the interactive view replaces the full code card, including its toolbar. **Source** brings back the original card and its copy and download controls. Other code samples stay in place. If a provider has already responded to older instructions, ask a fresh question or start a new conversation.

## Updating an unpacked install

Replace the files in the directory you loaded, then choose **Reload** on the OpenBlocks UI card in the browser's extension manager. Reload open chat tabs to reconnect them to the new script. Previously generated `<SVG>` blocks work from 0.2.1 onward without asking the model to regenerate them.

During streaming, the extension displays complete parts as they arrive. It checks the reply's busy state and the latest reply's stop control before treating a pause as completion. If the site exposes neither signal, it estimates completion after 2.5 seconds of inactivity. A longer pause can still trigger an early notice on these sites. More text resumes rendering. A broken continuation keeps the last working controls with an inline notice. **Source** always shows the site's original code.

## Troubleshooting and removal

- No button? Check the per-site toggle, access grant and mode. Reload a tab after an extension update. The editor may have changed.
- Raw code? The page must expose a recognizable assistant code block with language `openblocks` or a leading `// @openblocks` line. The button requests this marker. A model may ignore the prompt. The extension deliberately leaves ambiguous code alone.
- Empty or blocked display? Switch to Source. The site may block frames or alter syntax-highlighted markup. Do not disable browser protections.
- Turn the site off in the popup to remove injected views and restore the original code. Already submitted instructions remain in chat history. Disable or remove the extension in the browser manager and reload open tabs for a clean uninstall.
- For a site adapter change, edit [sites.ts](src/sites.ts), the two explicit host lists in [manifest.json](manifest.json) and the [fixture tests](../tests/extension.mjs). Scope discovery to assistant regions. Never intercept provider traffic or bypass site controls.
