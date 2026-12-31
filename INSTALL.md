# Connect an existing chat app

OpenBlocks UI needs two connections. Let the model see a small format guide and let the client recognize the result. Providers still receive normal text and return normal text. A prompt alone can produce source code. An enabled browser extension or the SDK turns that source into controls.

## Install the release

Use Node 22.12 or newer to build or run the CLI. In the application package, use the package manager the app already uses. The following example uses npm and GitHub CLI. A private repository needs read access.

```sh
gh release download v0.2.3 --repo XiaoDuoYa/openblocks-ui --pattern 'openblocks-ui-0.2.3.tgz'
npm install ./openblocks-ui-0.2.3.tgz
npx --no-install openblocks-ui doctor --json
npx --no-install openblocks-ui test --json
```

Keep the tarball available to subsequent installs and CI, for example in a versioned vendor directory. There is no npm registry release. From a source checkout, run `npm ci && npm run build:all && npm run package` to make the same kind of package under `artifacts/release/`.

## Let an agent apply it

Give your coding agent the [integration prompt](prompts/agent.md). Inside the app, the CLI can generate small adapters, one sample and three optional project skills.

```sh
npx --no-install openblocks-ui init --skills --json
npx --no-install openblocks-ui init --skills --yes
npx --no-install openblocks-ui validate openblocks/sample.md --require-block --json
```

The first command previews. The second creates missing files, refuses conflicting files and skips identical files. Use `--framework react` or `--framework dom` to override detection. Omit `--skills` to skip `.agents/skills`. The CLI leaves your existing call sites, package configuration, other skills and credentials alone. You or your agent connect the generated helpers at the two points below. You can also import the SDK directly.

## DeepSeek Harness

For DSH 0.4.0-rc.2, use an SDK built from this revision or a release whose CLI help lists `dsh`. The v0.2.3 release predates this adapter. In a persistent project directory with the SDK installed, preview and generate the local bundle.

```sh
npx --no-install openblocks-ui init --framework dsh
npx --no-install openblocks-ui init --framework dsh --yes
```

In Desktop, choose the local bundle folder `openblocks/dsh` under Plugins. For Web, run `dsh plugin --profile web add "link:$PWD/openblocks/dsh"` in a POSIX shell, then restart the profile. The bundle needs no separate npm install. Keep the directory in place while linked. The CLI never edits your DSH profile.

Open an existing chat and use the **OpenBlocks** switch below the composer. Turning it off restores Markdown immediately. Harness keeps prior instructions in conversation history. Start a new session with the switch off to send a request without the guide. Disable it before opening untrusted imported history. To uninstall, remove the bundle from DSH first, then run `npx --no-install openblocks-ui remove --framework dsh --yes` with the same SDK version. Edited files are preserved.

See [how the DSH adapter works](docs/dsh.md). The two manual wiring steps below are for applications that own their request and rendering code.

## 1 · Keep the request path

```ts
import { withOpenBlocks } from 'openblocks-ui/prompt'

const system = enabled ? withOpenBlocks(originalSystem) : originalSystem
```

Use that value once, wherever the application already constructs its system instructions. Preserve current tools, history, authorization, streaming, cancellation and retry logic. Keep the original transcript. When the API has no system slot, append a visible, user-approved instruction to the outgoing text or use the browser extension. See [prompt profiles](prompts/standard.md).

## 2 · Render the assistant's answer

### React 18 or 19

```tsx
'use client'
import { OpenBlocks } from 'openblocks-ui/react'

// Within your existing message component
if (enabled && message.role === 'assistant' && message.kind === 'answer') {
  return <OpenBlocks
    messageId={message.attemptId}
    content={message.text}
    streaming={message.streaming}
    theme="auto"
    locale="en"
    renderMarkdown={text => <YourSafeMarkdown content={text} />}
  />
}
return <OriginalMessage message={message} />
```

Map the field names to your app. Send cumulative text, retain the current message ID across deltas and assign a new ID on regeneration. Omit `renderMarkdown` for the bundled HTML-disabled Markdown renderer. Preserve citations in a custom renderer as in [the demo](demo/src/components/messages/AssistantMessage.tsx). Apply spacing to `[data-openblocks]` with CSS grid and a gap if needed.

### DOM, Vue, Svelte and other frameworks

```js
import { mount } from 'openblocks-ui/web'

// Give one assistant attempt an empty element.
const reply = mount(element, { messageId: attemptId, theme: 'auto' })
try {
  for await (const delta of existingTextStream) reply.append(delta)
} finally {
  reply.finish()
}
// Call reply.dispose() when this message is removed.
```

For frameworks with cumulative snapshots, use `reply.update(allText, { streaming, messageId })`. Choose one update mechanism for each input. Use a mounted lifecycle hook and dispose on unmount. A new message ID starts a fresh session. Never pass API responses, SSE frames, hidden reasoning, raw tool results, imported HTML or user messages directly to this renderer. Extract the assistant answer string first.

### Static HTML

Copy the packaged `dist/browser.js` to your own assets. It includes a local Worker and registers a custom element. Set the content **as text**.

```html
<script src="./browser.js"></script>
<openblocks-message id="reply" theme="auto" lang="en"></openblocks-message>
<script>
  const reply = document.querySelector('#reply')
  reply.setAttribute('message-id', 'answer-1')
  reply.content = ['Try it', '```openblocks',
    'const [n,set]=useState(2);return <Slider label="Count" value={n} onChange={set}/>',
    '```'].join('\n')
</script>
```

When scripting is restricted, put the initialization in a permitted local script. For a strict Worker policy see [security](SECURITY.md). The [Markdown plugin and renderer API](docs/api.md) cover hosts that own the surrounding DOM.

## Check the result

- A one-line question can stay plain Markdown. An ordinary JSX code example remains code. User messages never run.
- Feed [counter.md](examples/counter.md) in pieces. Adjust the first slider before the second fence arrives. At 7 guests expect 14 slices and 7 drinks. Verify focus after the last chunk.
- Stop mid-fence. The prose and earlier complete blocks should stay readable. A new attempt starts with fresh choices.
- Turn the feature off. Verify the original prompt, original Markdown view and normal cancellation still work. Test light and dark at 320 px.

## Remove

Switch back to the original request and renderer and dispose mounted sessions. Remove the imports. Preview `npx --no-install openblocks-ui remove --skills` then add `--yes` to delete unchanged generated files. Use the same framework flag as at setup. Edited files stay in place. Finally remove the dependency using your package manager. The stored messages remain ordinary text.
