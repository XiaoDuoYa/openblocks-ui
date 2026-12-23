import { newQuickJSWASMModuleFromVariant, type QuickJSContext } from 'quickjs-emscripten-core'
import variantImport from '@jitl/quickjs-singlefile-cjs-release-sync'
import { limits } from '../core/parse.js'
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
  const revisions = new Map<string, string>()
  const pending = new Set<string>()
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
    const skipped: View[] = []
    if (msg.type === 'input') {
      run('ob.dispatch(' + JSON.stringify(msg.event) + ');void 0')
    } else {
      const active = new Set(msg.blocks.map((b) => b.id))
      for (const id of revisions.keys())
        if (!active.has(id)) {
          run('ob.drop(' + JSON.stringify(id) + ')')
          revisions.delete(id)
          pending.delete(id)
        }
      for (const b of msg.blocks.slice(0, limits.blocks)) {
        if (!/^b\d{1,3}$/.test(b.id)) throw Error('Invalid block key')
        const id = JSON.stringify(b.id)
        try {
          if (b.error) throw Error(b.error)
          const prev = revisions.get(b.id)
          const src = moduleSource(b.code, b.pending)
          if (b.pending) pending.add(b.id)
          else pending.delete(b.id)
          if (!src || (b.pending && prev && prev.length > src.length)) continue
          if (prev === src) continue
          run('ob.set(' + id + ',(function(){\n' + compile(src) + '\nreturn Answer;})());void 0')
          revisions.set(b.id, src)
        } catch (e) {
          if (!b.pending) {
            run('ob.drop(' + id + ')')
            revisions.delete(b.id)
            skipped.push({ id: b.id, error: failure(e) })
          }
        }
      }
    }
    const raw = run('ob.collect()')
    if (raw.length > 2400000) throw Error('View payload exceeded budget')
    const out = JSON.parse(raw) as Update
    // The guest can replace its own built-ins. Enforce the outward contract again here.
    if (!Array.isArray(out.views) || out.views.length > limits.blocks)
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
    for (const v of out.views)
      if (pending.has(v.id) && v.error) {
        v.pending = true
        revisions.delete(v.id)
      }
    out.views.push(...skipped)
    return out
  }
  return { update, dispose }
}
