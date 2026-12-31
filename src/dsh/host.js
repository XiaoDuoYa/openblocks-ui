/**
 * Host half of the OpenBlocks UI integration.
 *
 * The Host owns the persisted switch, contributes the format guide exactly
 * once to the assembled system prompt while enabled, and serves the packaged
 * QuickJS worker from this origin so Harness's CSP does not need to allow
 * blob: Workers.
 */
import { readFileSync } from 'node:fs'
import z from '@deepseek-ai/schemastery'
import { withOpenBlocks } from '../prompt/index.js'

/** Profile row id; also the namespace read by ctx.configForms on the Client. */
export const SETTINGS_NAMESPACE = 'openblocks-ui'

/** Worker path under the Harness web origin. */
export const WORKER_PATH = '/openblocks-ui/worker.js'

/** Section order after Harness persona suffixes; keeps the original prompt prefix untouched. */
export const PROMPT_ORDER = 10250

/** Volatile Host settings projected to the browser settings mirror. */
export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
})

/** Services required for the prompt contribution. */
export const inject = ['systemPrompt']

export function createPromptSection(config) {
  return {
    name: SETTINGS_NAMESPACE,
    order: PROMPT_ORDER,
    interpolate: false,
    text: () => (config.enabled.get() ? withOpenBlocks('') : ''),
  }
}

/**
 * Register the prompt section and optional compose-time surfaces.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ enabled: { get(): boolean } }} config
 */
export function apply(ctx, config) {
  ctx.effect(
    () => ctx.systemPrompt.section(createPromptSection(config)),
    'openblocks-ui: prompt section',
  )

  // Keep the plugin off the auto-generated Settings pages; its switch lives in
  // the composer dock and edits the same Host-backed configuration form.
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), 'openblocks-ui: settings policy')
  })

  ctx.inject(['webServer'], (child) => {
    child.effect(() => child.webServer.register(workerRoute), 'openblocks-ui: worker route')
  })
}

let workerBytes
export const workerRoute = {
  kind: 'exact',
  path: WORKER_PATH,
  // Static, self-contained QuickJS runtime; the page must be able to start
  // a same-origin Worker without the page CSP being widened.
  auth: 'anonymous',
  handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD', 'content-type': 'text/plain; charset=utf-8' })
      res.end('Method Not Allowed')
      return
    }
    try {
      workerBytes ??= readFileSync(new URL('./worker.js', import.meta.url))
      res.writeHead(200, {
        'content-type': 'text/javascript; charset=utf-8',
        'content-length': String(workerBytes.byteLength),
        'cache-control': 'no-cache',
        'x-content-type-options': 'nosniff',
        // Worker responses carry their own CSP. Only the worker may compile
        // its embedded WebAssembly; no network, eval or host access.
        'content-security-policy': "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'",
      })
      res.end(req.method === 'HEAD' ? undefined : workerBytes)
    } catch {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('OpenBlocks worker unavailable')
    }
  },
}
