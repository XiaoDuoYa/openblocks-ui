# One runtime, two delivery paths

```text
Existing provider → assistant Markdown stream
                        │
     ┌──────────────────┴─────────────────┐
     │ SDK                                │ Extension
     │ parseMessage(text, streaming)      │ discover marked assistant code
     │ host Markdown or built-in prose    │ keep original site prose
     └──────────────────┬─────────────────┘
                 createRenderer
                        │
        createSession per assistant answer
                        │
               Worker / QuickJS
         ↙ serialized views   ↑ input snapshots
   validateTree → scriptless frames
```

The model stays on the host's text channel. Prompt profiles are generated alongside a component catalog and work independently of any model client. Only the host knows its message roles, provider, retries, billing, permissions and app actions. The optional chat demo is a consumer of the public API.

The prompt asks the model to group related controls, comparable values and list items. The model chooses the structure. The browser wraps rows and fits grid columns to the width of each embedded answer, preserving the same controls as the host resizes. This applies to generated answers without any task-specific template or rearrangement of existing messages.

## Streaming

The scanner identifies fenced regions without interpreting ordinary JSX examples. The web host reuses keyed nodes and keeps earlier prose and controls mounted as later text arrives. The React adapter uses one renderer per message ID. In the extension, a site can replace a highlighted code element while streaming. Stable logical slots and cached views let a new placeholder recover without losing the shared choices.

A worker parses an unfinished block with Lezer. It selects the last closed child under the outer return and validates a minimally closed prefix. Sucrase transforms the result. Equivalent revisions reuse the previous compiled function. Completed controls remain usable during subsequent updates. The input queue combines adjacent snapshots and continuous events on the same control. It preserves the order of separate clicks.

For a [standalone component](protocol.md#guest-code), the worker selects complete children inside its JSX return. It uses the same component identity during streaming and at completion. A closed JSX comment can produce a missing-expression marker in Lezer. The parser accepts that specific marker only when the braces contain comments and the closing brace is present. Component code still goes through the isolated runtime and the same view checks.

## Execution and display

Before replacing a working block, the worker prepares the next revision inside QuickJS, checks the serialized tree and only then publishes its handlers and subscriptions. The renderer independently checks the tree again. A rejected continuation leaves the last valid block live. The warning travels separately from the tree, so the host can surface an incomplete answer without destroying focused controls. This protects registered state and callbacks. Local calculations should still be pure and should not mutate shared objects in place.

A QuickJS context owns local hook cells, a named state map and an event-handler table. Blocks subscribe to the shared keys they read. State updates schedule the corresponding subscribers. Only plain views, event identifiers and optional numeric or boolean state snapshots cross back to the host. Generated code never becomes host functions.

The host validates view data, resolves trusted glyphs and point-cloud drawing, then patches a DOM tree inside each scriptless frame. A ResizeObserver follows content height. SVG motion is paused when hidden. Repeated graphics reuse native drawing paths. The host separately enforces a response deadline and owns disposal.

When a section supplies a very light or dark solid hex background, the web renderer scopes the corresponding theme colors to that section. Explicit foreground styles still win. Theme variables, translucent fills and gradients keep the inherited palette.

## Where to extend

| Concern | Source |
| --- | --- |
| Fence grammar and message lifetime | [core](../src/core/) |
| Compilation, guest hooks, QuickJS and worker | [runtime](../src/runtime/) |
| Trusted rendering, theme and iframe sizing | [web](../src/web/) |
| Layout, inputs, charts and graphics | [components](../src/components/) |
| React lifecycle | [React adapter](../src/react/index.tsx) |
| Prompt contracts and catalog | [prompt](../src/prompt/index.ts) |
| Per-site integration and consent | [extension](../extension/src/) |
| Developer adapters and validation | [CLI](../scripts/cli.mjs) |

A local custom component can use the guest `components` option. Changes to trusted host rendering require a review of [security boundaries](../SECURITY.md). New examples should be ordinary Markdown files without registry additions or intent matching. The CLI, generated skills and extension consume the same protocol.

## Known limits

- Block identity follows order in an append-only answer. Treat rewrites and retries as new attempts.
- The guest has a small React-like programming model, no DOM and no external actions. State resets on unmount unless the host deliberately saves and restores permitted choices.
- One Worker per active interactive answer trades memory for isolation. Virtualize long histories in large clients.
- Site integrations depend on visible markup. Optional permissions, content security policies, rich-text editors and UI changes can affect them. The [extension guide](../extension/README.md) describes the fallback.
- Local tests exercise the engine, controlled site fixtures and the reference client. They do not establish an end-to-end success rate for any model.
