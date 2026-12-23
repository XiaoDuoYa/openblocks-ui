import { newQuickJSWASMModuleFromVariant, type QuickJSContext } from 'quickjs-emscripten-core'
import variantImport from '@jitl/quickjs-singlefile-cjs-release-sync'
import { limits } from '../core/parse.js'
import { validateTree } from '../core/policy.js'
import type { Command, RuntimeOptions, Update, View } from '../core/types.js'
import { moduleSource, compile } from './compile.js'
declare const __GUEST__: string
const variant =
  'default' in variantImport ? (variantImport.default as typeof variantImport) : variantImport
let loaded: ReturnType<typeof newQuickJSWASMModuleFromVariant> | undefined
const failure = (e: unknown) => String(e instanceof Error ? e.message : e).slice(0, 220)

export async function createVM(options: RuntimeOptions = {}) {
  const engine = await (loaded ??= newQuickJSWASMModuleFromVariant(variant))
  const vm: QuickJSContext = engine.newContext()
  let deadline = 0,
    closed = false
  type Revision = { source: string; head: string; warning?: string }
  const revisions = new Map<string, Revision>()
  vm.runtime.setMemoryLimit(32 * 1024 * 1024)
  vm.runtime.setMaxStackSize(512 * 1024)
  vm.runtime.setInterruptHandler(() => Date.now() > deadline)
  function run(code: string) {
    const result = vm.unwrapResult(vm.evalCode(code, 'openblocks.js'))
    try {
      return vm.typeof(result) === 'string' ? vm.getString(result) : ''
    } finally {
      result.dispose()
    }
  }
  function dispose() {
    if (!closed) {
      closed = true
      vm.dispose()
    }
  }
  try {
    deadline = Date.now() + 1000
    run(__GUEST__ + '\nconst ob=boot(' + JSON.stringify(options) + ',' + JSON.stringify(limits) + ');')
    const custom = Object.entries(options.components || {})
    if (custom.length > 32) throw Error('Too many custom components')
    for (const [name, code] of custom) {
      if (!/^[A-Z][A-Za-z0-9]{0,48}$/.test(name) || code.length > 12000)
        throw Error('Invalid component')
      const label = JSON.stringify(name)
      run(
        'if(' +
          label +
          ' in globalThis)throw Error("Component name taken");globalThis[' +
          label +
          ']=(function(){\n' +
          compile('function ' + name + '(props){\n' + code + '\n}') +
          '\nreturn ' +
          name +
          ';})();void 0',
      )
    }
  } catch (err) {
    dispose()
    throw err
  }
  function update(msg: Command): Update {
    if (closed) throw Error('Disposed')
    deadline = Date.now() + 500
    const views: View[] = []
    let remaining = 2400000
    if (msg.type === 'input') {
      run('ob.dispatch(' + JSON.stringify(msg.event) + ');void 0')
    } else {
      const active = new Set(msg.blocks.slice(0, limits.blocks).map((b) => b.id))
      for (const key of revisions.keys())
        if (!active.has(key)) {
          run('ob.drop(' + JSON.stringify(key) + ')')
          revisions.delete(key)
        }
      for (const b of msg.blocks.slice(0, limits.blocks)) {
        if (!/^b\d{1,3}$/.test(b.id)) throw Error('Invalid block key')
        const id = JSON.stringify(b.id)
        const prev = revisions.get(b.id)
        const code = b.code.replace(/\r\n?/g, '\n')
        const follows = !!prev && code.trimStart().startsWith(prev.head)
        try {
          if (b.error) throw Error(b.error)
          if (b.code.length > limits.characters) throw Error('Block exceeds the source limit')
          const next = moduleSource(code, b.pending)
          if (!next || (b.pending && follows && prev && next.head.length < prev.head.length)) continue
          if (prev?.source === next.source && !prev.warning) continue
          const fn = compile(next.source)
          const raw = run('ob.prepare(' + id + ',(function(){\n' + fn + '\nreturn Answer;})())')
          if (raw.length > remaining) throw Error('View payload exceeded budget')
          const view = JSON.parse(raw) as View
          if (view.id !== b.id || view.error || !view.tree)
            throw Error(view.error || 'Invalid candidate')
          // Keep the previous callbacks live until the complete candidate can
          // cross the boundary. Hosts still verify the data before drawing.
          validateTree(view.tree)
          run('ob.complete(true)')
          remaining -= raw.length
          revisions.set(b.id, next)
          views.push({ id: b.id, tree: view.tree })
        } catch (e) {
          run('ob.complete(false)')
          const reason = failure(e)
          if (b.pending && !b.error && b.code.length <= limits.characters) continue
          if (prev && follows && b.error !== 'limit' && b.code.length <= limits.characters) {
            // No source guessing, retries or replay of old code. Keep the
            // exact last accepted handlers for this append-only answer.
            if (prev.warning !== reason) {
              prev.warning = reason
              views.push({ id: b.id, warning: reason })
            }
          } else {
            run('ob.drop(' + id + ')')
            revisions.delete(b.id)
            views.push({ id: b.id, error: reason })
          }
        }
      }
    }
    const raw = run('ob.collect()')
    if (raw.length > remaining) throw Error('View payload exceeded budget')
    const out = JSON.parse(raw) as Update
    // The guest can replace its own built-ins. Enforce the outward contract again here.
    if (!Array.isArray(out.views) || out.views.length + views.length > limits.blocks)
      throw Error('Invalid view update')
    if (out.choices)
      out.choices = Object.fromEntries(
        Object.entries(out.choices)
          .filter(
            ([k, v]) =>
              k.length <= 80 &&
              !['__proto__', 'prototype', 'constructor'].includes(k) &&
              (typeof v === 'boolean' || Number.isFinite(v)),
          )
          .slice(0, 128),
      )
    for (const view of out.views) {
      const warning = revisions.get(view.id)?.warning
      if (view.tree && warning) view.warning = warning
    }
    if (views.length) out.views.unshift(...views)
    return out
  }
  return { update, dispose }
}
