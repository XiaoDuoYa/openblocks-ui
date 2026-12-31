# SDK reference

All public entries are ESM. The browser bundle is available separately. Use the server-safe prompt entry in the request builder. No model SDK is required.

| Entry | Responsibility |
| --- | --- |
| `openblocks-ui/prompt` | `getSystemPrompt(mode)`, `withOpenBlocks(original, mode)`, `getComposerPrompt(locale)`, `catalog` |
| `openblocks-ui/core` | `parseMessage`, `readable`, `limits`, `createSession`, `validateTree`, protocol types |
| `openblocks-ui/web` | `mount`, `createRenderer`, `createFrame`, `defineElement` |
| `openblocks-ui/react` | `OpenBlocks`, `OpenBlocksProps`. Bring React 18 or 19 |
| `openblocks-ui/markdown` | `openBlocksPlugin`, `markdown`, `parseMessage`, `createRenderer` |
| `openblocks-ui` | Web and prompt exports plus `parseMessage`, `readable` and `createSession` |
| `openblocks-ui/browser.js` | Classic script. Registers `openblocks-message` and exposes `window.OpenBlocksUI` |
| `openblocks-ui/worker.js` | Self-contained classic Worker for a same-origin static asset |

## Prompt and message

`getSystemPrompt('minimal' | 'standard' | 'extended')` defaults to standard. `withOpenBlocks(original, mode)` recognizes the marker `[OpenBlocks v1]` to avoid duplication. Use a short product-specific addition to describe your custom components. The [full catalog](components.json) and the [profiles](../prompts/) are generated at build time.

`getComposerPrompt(locale)` returns a visible suffix in English or Chinese for clients without a system message. Only append it to an existing user question. The browser extension uses this helper. The instructions include layout choices and prop hints. Keep runnable samples in documentation or developer examples so the model does not mistake them for the request.

All profiles distinguish vertical sections (`Stack`), wrapping actions (`Row`) and comparable values (`Grid`). The standard and extended profiles and both composer languages include guidance on hierarchy and list rows. For an adaptive grid, pass a numeric minimum column width such as `min={118}`. For a pair, use `cols={2}` instead. The browser fits columns to the answer container. Explicit vertical stacks keep their order and layout.

`parseMessage(text, streaming = false)` emits Markdown parts with `text` and block parts with `id`, `code`, `pending` and optional `error`. `readable(text)` returns the prose, useful for a quote or speech engine. Store the complete source for future rendering. See [the protocol](protocol.md).

## Hosts

`mount(element, options)` owns its target. Each mounted message has independent keys and a lazy Worker. Call `update(fullText, {streaming, messageId})`, or `append(delta)` followed by `finish()`. Use `appearance({theme, palette})` for live theme changes and `dispose()` once the message leaves the tree. Do not recycle a disposed instance. A renderer callback can take over the Markdown slots with `renderMarkdown(target, text, streaming)`.

`<OpenBlocks messageId={id} content={text} streaming={pending} />` uses the same engine. Its `renderMarkdown(text, partIndex)` returns a React node. The component accepts `className`. Unmounting or changing the message ID disposes the old session.

| Shared option | Contract |
| --- | --- |
| `theme` | `auto`, `light` or `dark` |
| `palette` | CSS colors for bg, panel, ink, line, muted, accent, pill, good, warn, bad, brand and on-brand |
| `locale` | Guest locale string. Built-in labels use Chinese for zh variants and English otherwise |
| `reducedMotion` | Optional boolean override for guest initialization. System preference is used by default |
| `initialState` | Named numeric and boolean choices at message creation |
| `onState(choices)` | A snapshot of numeric and boolean shared values. Treat all values as untrusted |
| `onError(message, id)` | A local failure. Error text may contain model content. Avoid forwarding it to logs |
| `onWarning(message, id)` | The final continuation failed and the last working controls are still mounted. Treat diagnostics as untrusted. |
| `components` | Record of component names to JSX function bodies. Guest-only. No host callbacks |
| `workerURL` | Optional URL for your packaged Worker, typically `/assets/openblocks-worker.js` |
| `transport` | Optional trusted factory supplying send, listen and close. See the extension bridge |

Other than theme, palette and callback updates, treat creation options as immutable. Remount for a new locale, component set or initial state. The custom element takes `theme`, `lang`, `message-id`, a boolean `streaming` attribute and a string `.content` property. Remove the streaming attribute at EOF.

## Theme and component extension

```js
const reply = mount(element, {
  theme: 'dark',
  palette: { accent: '#76debc', panel: '#1b2124' },
  components: {
    Amount: 'return <Metric label={props.label} value={Number(props.value).toFixed(2)} />'
  }
})
```

The model can now use `<Amount label="Balance" value={net}/>` if you teach that signature in the prompt. Names start with A–Z, have at most 49 alphanumeric characters and cannot shadow existing globals. Up to 32 bodies of 12,000 characters each are accepted. Built-ins and additions have the same execution limits. Keep privileged operations in trusted host UI.

## Markdown-it

For an existing Markdown-it pipeline, enable placeholders explicitly only when rendering trusted assistant slots. Keep raw HTML disabled. Here the renderer owns the surrounding UI and reuses one session.

```js
import MarkdownIt from 'markdown-it'
import {openBlocksPlugin, parseMessage, createRenderer} from 'openblocks-ui/markdown'

const md = new MarkdownIt({html: false}).use(openBlocksPlugin)
const renderer = createRenderer({theme: 'auto'})
root.innerHTML = md.render(assistantText, {openblocks: true})
const blocks = parseMessage(assistantText).filter(p => p.kind === 'block')
renderer.update(blocks, id => root.querySelector('[data-ob-slot="'+id+'"]'))
// renderer.dispose() on removal
```

This example is for complete messages. Preserve the same placeholder DOM nodes during streaming, or use `mount`. Replacing the whole host with `innerHTML` during every delta destroys browser selection and focus. Use your own safe image and link policy for any custom Markdown renderer.

## Lower-level rendering

`createRenderer(options)` accepts `update(blocks, resolveElement)`, `appearance(next)` and `dispose()`. `hasView(id)` reports whether the renderer has a working view for that block. A single instance links all supplied blocks of a message. The extension uses it to leave chat prose and existing code highlighters in place.

`createSession({onUpdate, ...options})` schedules `render(blocks)`, `dispatch({handler, payload, continuous?})` and `dispose()`. A reply contains changed views, optional choices or a fatal error. A view with `warning` and no tree means keep the previous tree and handlers for that ID, and mark the section incomplete. An updated tree without `warning` clears the notice. Use `validateTree` and a renderer with an explicit element allowlist before mapping any view to another UI system. See [security](../SECURITY.md) and the [TypeScript types](../src/core/types.ts).
