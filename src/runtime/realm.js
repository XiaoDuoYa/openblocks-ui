// Compiled as text for QuickJS only. The only data crossing the boundary are
// serialized views, local numeric/boolean choices and sanitized input events.
function boot(options, limits) {
  const shared = new Map(Object.entries(options.initialState || {}))
  const blocks = new Map()
  let scope,
    cursor,
    owner,
    serial = 0
  const ref = () => scope + ':' + cursor++
  const compute = (x, prev) => (typeof x === 'function' ? x(prev) : x)
  function useState(initial) {
    const name = ref()
    const { id, cells } = owner
    if (!cells.has(name)) cells.set(name, compute(initial))
    return [
      cells.get(name),
      (next) => {
        if (owner) throw Error('Update state in an event handler')
        // Memoized callbacks can outlive the source revision that made them.
        const slot = blocks.get(id)
        if (!slot) return
        const old = slot.cells.get(name),
          value = compute(next, old)
        if (!Object.is(old, value)) {
          slot.cells.set(name, value)
          slot.changed = true
        }
      },
    ]
  }
  function useValue(name, initial) {
    if (typeof name !== 'string' || !name || name.length > 80) throw Error('Use a short state key')
    owner.watch.add(name)
    if (!shared.has(name) && !owner.initial.has(name)) owner.initial.set(name, compute(initial))
    return [
      shared.has(name) ? shared.get(name) : owner.initial.get(name),
      (next) => {
        if (owner) throw Error('Update state in an event handler')
        const value = compute(next, shared.get(name))
        if (Object.is(value, shared.get(name))) return
        shared.set(name, value)
        for (const block of blocks.values()) if (block.watch.has(name)) block.changed = true
      },
    ]
  }
  function useMemo(factory, deps) {
    const cells = owner.cells
    const name = ref(),
      prev = cells.get(name)
    if (
      !prev ||
      !deps ||
      !prev.deps ||
      deps.length !== prev.deps.length ||
      deps.some((d, i) => !Object.is(prev.deps[i], d))
    )
      cells.set(name, { deps, value: factory() })
    return cells.get(name).value
  }
  function createElement(tag, props, ...children) {
    const p = { ...props }
    if (children.length) p.children = children.length === 1 ? children[0] : children
    return { tag, props: p }
  }
  const React = {
    createElement,
    Fragment: ({ children }) => children,
    useState,
    useMemo,
    useRef: (value) => useMemo(() => ({ current: value }), []),
    useId: () => useMemo(() => 'ob' + ++serial, []),
    useCallback: (fn, deps) => useMemo(() => fn, deps),
    useReducer: (fn, init) => {
      const [x, set] = useState(init)
      return [x, (a) => set((p) => fn(p, a))]
    },
  }
  const locale = options.locale || 'en'
  const en = !locale.toLowerCase().startsWith('zh')
  Object.assign(
    globalThis,
    { React, ...React, locale, reducedMotion: !!options.reducedMotion },
    createControls(React, useValue, en),
    createGraphics({ React, en, components: options.components }),
  )

  function expand(node, path, level) {
    if (node == null || typeof node === 'boolean') return null
    if (++owner.size > limits.nodes || level > limits.depth) throw Error('View is too large')
    if (Array.isArray(node))
      return node.map((child, index) =>
        expand(child, path + '/' + encodeURIComponent(child?.props?.key ?? index), level + 1),
      )
    if (typeof node !== 'object') return String(node).slice(0, 32000)
    const { tag, props } = node
    if (typeof tag === 'function') {
      scope = path + '@' + tag.name
      cursor = 0
      return expand(tag(props), scope, level + 1)
    }
    if (typeof tag !== 'string' || !props) throw Error('Expected a component, number or text')
    const attrs = Object.create(null),
      events = Object.create(null)
    for (const [k, v] of Object.entries(props)) {
      if (k === 'key' || k === 'children' || k === 'ref') continue
      if (/^on[A-Z]/.test(k) && typeof v === 'function') {
        const id = path + ':' + k
        owner.handlers.set(id, v)
        events[k] = id
      } else attrs[k] = v
    }
    const children =
      props.children == null ? [] : Array.isArray(props.children) ? props.children : [props.children]
    return { tag, attrs, events, key: path, children: expand(children, path, level + 1) }
  }
  function dispatch({ handler, payload }) {
    for (const slot of blocks.values())
      if (slot.handlers.has(handler)) {
        try {
          slot.handlers.get(handler)({
            ...payload,
            currentTarget: payload.target,
            preventDefault() {},
            stopPropagation() {},
          })
        } catch (error) {
          slot.fault = String(error).slice(0, 200)
          slot.changed = true
        }
        break
      }
  }
  function draw(slot) {
    owner = slot
    slot.size = 0
    try {
      if (slot.fault) throw Error(slot.fault)
      const tree = expand(createElement(slot.fn, null), slot.id, 0)
      if (!tree) throw Error('Return visible JSX')
      return { id: slot.id, tree }
    } catch (error) {
      return { id: slot.id, error: String(error).slice(0, 200) }
    } finally {
      owner = undefined
    }
  }
  function publish(slot) {
    for (const [key, value] of slot.initial) shared.set(key, value)
    slot.initial.clear()
    blocks.set(slot.id, slot)
  }

  // A new source revision gets a private handler table, subscriptions and
  // hook slots. No published handler is cleared to try an unfinished tail.
  let candidate
  function prepare(id, fn) {
    candidate = {
      id,
      fn,
      handlers: new Map(),
      watch: new Set(),
      initial: new Map(),
      cells: new Map(blocks.get(id)?.cells),
      changed: false,
    }
    return JSON.stringify(draw(candidate))
  }
  function complete(accepted) {
    if (accepted) publish(candidate)
    candidate = undefined
  }

  function collect() {
    const views = []
    for (const slot of blocks.values()) {
      if (!slot.changed) continue
      slot.changed = false
      slot.handlers.clear()
      slot.watch.clear()
      const view = draw(slot)
      if (view.error) {
        slot.handlers.clear()
        slot.initial.clear()
      } else publish(slot)
      views.push(view)
    }
    const choices = Object.create(null)
    for (const [k, v] of shared) {
      if (typeof v === 'boolean' || Number.isFinite(v)) choices[k] = v
    }
    return JSON.stringify({ views, choices })
  }
  return {
    prepare,
    complete,
    drop(id) {
      blocks.delete(id)
    },
    dispatch,
    collect,
  }
}
