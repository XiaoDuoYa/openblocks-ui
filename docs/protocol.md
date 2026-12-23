# OpenBlocks v1

The wire format is UTF-8 Markdown. Use an explicit top-level fence with the exact lowercase language `openblocks` on its own line. Triple backticks or tildes are supported. A longer enclosing example fence stays plain code. One answer can contain independent regions and intervening prose. A normal answer can contain none.

````markdown
Choose the number of tables.

```openblocks
const [n,set]=useValue("tables",3)
return <Slider label="Tables" min={1} max={12} value={n} onChange={set}/>
```

Allow six seats per table.

```openblocks
const [n]=useValue("tables",3)
return <Metric label="Seats" value={n*6}/>
```
```

## Guest code

Each block is the body of one synchronous function. A bare JSX expression starting with `<` is also accepted. Prefer an explicit return. Simple TypeScript annotations are stripped by the transformer. No imports, exports, app APIs, network, storage, timers or asynchronous host actions. Use ordinary JavaScript calculations, local function components, safe HTML/SVG and the [component catalog](components.json). There is no full browser React runtime in the guest.

- `useValue(key, initial)` returns a shared value and setter scoped to one message. A key keeps its first initial value. Updater functions receive the previous value. Use different keys for unrelated inputs.
- `useState`, `useReducer`, `useRef`, `useMemo`, `useId` and `useCallback` provide local state. Keep hook order stable. Use keys for reorderable lists. The supported subset has no effects, lifecycle callbacks or DOM refs.
- Components send values to `onChange`. Native inputs send a small event with `target` and `currentTarget` snapshots containing value, checked and valueAsNumber. Pointer input includes local offsets, width, height and buttons. No privileged host event crosses the boundary.
- For native SVG write `<svg viewBox="0 0 320 130">` with lowercase elements. `SVG` and `Svg` are compatibility aliases for older replies. Numeric width and height supply a default viewBox for these aliases. Explicitly registered guest components with those names take precedence. The same tag, attribute and URL checks apply.
- `locale` and `reducedMotion` describe the host at initialization. Prefer `Scene` for diagrams, `Dots` for repeated points, `Motion` for SVG timelines and `PointCloud` for large animated data. The trusted renderer animates samples locally. See [examples](../examples).
- Keep changing conclusions in the same state-driven region. Label assumptions, check units and handle zero and empty inputs. Local choices have no external effects.

Prefer hooks and a top-level `return` in the fence. If you define a component, return an instance from the outer body. For compatibility, a block containing only one capitalized, zero-argument function declaration with a direct JSX return also renders that component. Comments and a trailing semicolon are allowed. With helper functions, parameters or other statements, keep the explicit outer return. The original source stays unchanged.

## Streaming and limits

The host supplies ordered snapshots or text deltas. A completed JSX subtree under the outer return may render before its closing fence. The worker parses a conservative complete prefix. It only closes outer JSX and parentheses when a full item can be identified. It never invents missing handler bodies. A draft renders with a separate set of event handlers, subscriptions and hook slots. Its initial shared values become visible only on acceptance. Update state from event handlers, not during render.

If later source extends the same accepted prefix but cannot be compiled, rendered or validated, the visible controls keep their last accepted handlers. A failed final continuation or interrupted fence displays a partial-answer warning. Correcting the source clears that warning. A failed first render, a different answer or an unrelated invalid replacement does not reuse a previous answer. Source limits and fatal Worker failures still fail closed.

Current per-message budgets are 8 blocks, 32,768 UTF-16 code units per block, 3,200 guest traversal entries per block, depth 50 and 16,000 points per point cloud. The runtime has a 32 MiB QuickJS heap limit, a 512 KiB stack and a 500 ms guest update deadline. The independent host watchdog allows 12 seconds for startup and 3 seconds for subsequent work. These are safety ceilings. Prefer smaller answers.

The Markdown scanner is deliberately a small line-based protocol, not a CommonMark document model. An explicit standalone marker is required. Keep surrounding examples in longer fences. Do not rely on list, HTML, math or quote nesting to isolate untrusted material. Only pass the assistant's own answer channel.

## Compatibility

Version 1 uses ordinal IDs within an append-only message. Inserting earlier blocks or editing prior content in place should use a new message ID. A renderer that does not understand the fence will display source. Preserve the source and explanatory text so disabling the feature is reversible. Future incompatible formats need a new marker and fixtures.
