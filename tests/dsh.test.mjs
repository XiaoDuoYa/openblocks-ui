import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { withOpenBlocks } from 'openblocks-ui/prompt'
import { generateDSH } from './dsh/fixture.mjs'
import {
  answerParts,
  attemptBaseId,
  localPathMediaUrl,
  markdownLabels,
  nextAttemptId,
  reasoningText,
  resolvePath,
  splitTrailingOpenBlocksFence,
  workerURLFor,
} from '../src/dsh/helpers.js'

const bundle = generateDSH()
const { Config, PROMPT_ORDER, SETTINGS_NAMESPACE, WORKER_PATH, apply, createPromptSection } =
  await import(new URL('index.js', bundle))
const root = fileURLToPath(bundle)
const read = (relative) => readFileSync(path.join(root, relative), 'utf8')

function mockContext() {
  const sections = []
  const routes = []
  let settingsPolicy
  const ctx = {
    fiber: {},
    systemPrompt: {
      section(section) {
        sections.push(section)
        return () => {}
      },
    },
    effect(fn) {
      return fn()
    },
    inject(names, callback) {
      const child = {
        effect(fn) {
          return fn()
        },
        settings: {
          configure(policy, owner) {
            settingsPolicy = { policy, owner }
            return () => {}
          },
        },
        webServer: {
          register(route) {
            routes.push(route)
            return () => {}
          },
        },
      }
      return callback(child)
    },
  }
  return { ctx, sections, routes, getSettingsPolicy: () => settingsPolicy }
}

function callRoute(route, method) {
  let status
  let headers
  let body
  route.handler(
    { method },
    {
      writeHead(code, nextHeaders) {
        status = code
        headers = nextHeaders
      },
      end(value) {
        body = value
      },
    },
  )
  return { status, headers, body }
}

test('manifest, metadata, icon, patch, and built artifacts are complete', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(SETTINGS_NAMESPACE, 'openblocks-ui')
  assert.equal(pkg.version, JSON.parse(readFileSync('package.json', 'utf8')).version)
  assert.equal(pkg.name, '@local/dsh-openblocks-ui')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-chat'))
  assert.ok(pkg.dsh.client.external.includes('@deepseek-ai/dsh-client-ui-primitives'))
  assert.ok(pkg.dsh.client.external.includes('react'))
  assert.equal(pkg.engines.dsh, '0.4.0-rc.2')
  assert.match(read('cordis.patch.yml'), /id: openblocks-ui/)
  assert.match(read('cordis.patch.yml'), /name: "@local\/dsh-openblocks-ui"/)

  for (const locale of ['en', 'zh']) {
    const metadata = JSON.parse(read(`locale/${locale}.json`))
    assert.ok(metadata.meta.title.length > 0)
    assert.ok(metadata.meta.description.length > 0)
    assert.equal(metadata.meta.detail, 'docs/DETAIL.md')
  }
  assert.ok(existsSync(path.join(root, 'docs/DETAIL.md')))
  assert.ok(statSync(path.join(root, 'icon.svg')).size < 256 * 1024)
  assert.match(read('icon.svg'), /^<svg /)

  assert.match(read('client.js'), /id: "@local\/dsh-openblocks-ui"/)
  assert.equal(
    readFileSync(path.join(root, 'worker.js'), 'utf8'),
    readFileSync('dist/worker.js', 'utf8'),
  )
})

test('volatile Host config defaults on and validates booleans', () => {
  const resolved = Config({})
  assert.equal(resolved.enabled.get(), true)
  assert.equal(Config({ enabled: false }).enabled.get(), false)
  assert.throws(() => Config({ enabled: 'yes' }), /expected boolean/)
  assert.equal(typeof resolved.enabled.get, 'function')
  // schemastery/cordis store the volatile writer under a symbol key.
  assert.ok(
    Object.getOwnPropertySymbols(resolved.enabled).some((symbol) =>
      String(symbol).includes('volatile'),
    ),
  )
})

test('prompt section adds the OpenBlocks guide once only while enabled', () => {
  let enabled = true
  const section = createPromptSection({ enabled: { get: () => enabled } })
  assert.equal(section.name, 'openblocks-ui')
  assert.equal(section.order, PROMPT_ORDER)
  assert.equal(section.interpolate, false)

  const on = section.text()
  assert.equal((on.match(/\[OpenBlocks v1\]/g) ?? []).length, 1)
  assert.match(on, /useValue\(key, initial\)/)
  assert.match(on, /OpenBlocks/)
  // Same assembly repeated: still one marker, no per-turn accumulation.
  assert.equal(section.text(), on)

  const original = 'You are an existing Harness assistant with tools and persona.'
  const combined = [original, on].filter(Boolean).join('\n\n')
  assert.ok(combined.startsWith(original))
  assert.equal((combined.match(/\[OpenBlocks v1\]/g) ?? []).length, 1)
  // The library's own idempotence marker protects callers that already carry it.
  assert.equal(withOpenBlocks(combined), combined)

  enabled = false
  assert.equal(section.text(), '')
  assert.equal([original, section.text()].filter(Boolean).join('\n\n'), original)
})

test('apply registers one prompt section, settings policy, and same-origin worker route', () => {
  const { ctx, sections, routes, getSettingsPolicy } = mockContext()
  const config = { enabled: { get: () => true } }
  apply(ctx, config)

  assert.equal(sections.length, 1)
  assert.equal(sections[0].name, 'openblocks-ui')
  assert.match(sections[0].text(), /\[OpenBlocks v1\]/)
  assert.deepEqual(getSettingsPolicy().policy, { auto: false })
  assert.equal(routes.length, 1)
  assert.equal(routes[0].kind, 'exact')
  assert.equal(routes[0].path, WORKER_PATH)
  assert.equal(routes[0].auth, 'anonymous')

  const get = callRoute(routes[0], 'GET')
  assert.equal(get.status, 200)
  assert.equal(get.headers['content-type'], 'text/javascript; charset=utf-8')
  assert.equal(get.headers['x-content-type-options'], 'nosniff')
  assert.match(get.headers['content-security-policy'], /wasm-unsafe-eval/)
  assert.equal(get.headers['content-length'], String(get.body.byteLength))
  assert.equal(get.body.byteLength, statSync(path.join(root, 'worker.js')).size)

  const head = callRoute(routes[0], 'HEAD')
  assert.equal(head.status, 200)
  assert.equal(head.body, undefined)

  const post = callRoute(routes[0], 'POST')
  assert.equal(post.status, 405)
  assert.equal(post.headers.allow, 'GET, HEAD')
})

test('client helper extracts only assistant text, never reasoning or tool calls', () => {
  const blocks = ['reasoning', 'tool-call', 'text', 'image', 'text', 'tool-result'].map((kind) => ({
    kind,
    text: '```openblocks\n' + kind + '\n```',
  }))
  const { runs, fences } = answerParts(blocks, 'settled')
  assert.deepEqual([...runs.keys()], [2, 4])
  assert.deepEqual(
    fences.map(({ id, code }) => [id, code]),
    [
      ['b0', 'text'],
      ['b1', 'text'],
    ],
  )
})

test('message id is stable across deltas/settlement and changes on a new running attempt', () => {
  const node = (anchorSeq, status = 'running') => ({
    anchorSeq,
    data: { turn: 1, step: 2, status },
  })
  const first = attemptBaseId('s', node(100, 'running'))
  assert.equal(first, 'openblocks:s:1:2:100')
  let id = null
  id = nextAttemptId(id, first, 'running')
  assert.equal(id, first)
  id = nextAttemptId(id, first, 'running')
  assert.equal(id, first)
  id = nextAttemptId(id, first, 'settled')
  assert.equal(id, first)
  // Harness resets its visible anchor when a retry starts, even in the same step.
  const retried = attemptBaseId('s', node(200, 'running'))
  assert.notEqual(retried, first)
  id = nextAttemptId(id, retried, 'running')
  assert.equal(id, retried)
  // Stopping keeps the running attempt's id even if the boundary changes its anchor.
  const stopped = attemptBaseId('s', {
    anchorSeq: 999,
    data: { turn: 1, step: 2, status: 'interrupted' },
  })
  assert.equal(nextAttemptId(id, stopped, 'interrupted'), retried)
})

test('path, reasoning, Markdown label, and image helpers preserve Harness behavior', () => {
  assert.equal(resolvePath('/work/project', 'src/app.ts'), '/work/project/src/app.ts')
  assert.equal(resolvePath('/work/project', './src/app.ts'), '/work/project/src/app.ts')
  assert.equal(resolvePath('/work/project', '/abs/file.ts'), '/abs/file.ts')
  assert.equal(resolvePath('C:\\work', 'src\\app.ts'), 'C:\\work\\src\\app.ts')
  assert.equal(resolvePath(undefined, 'file.ts'), 'file.ts')

  assert.equal(reasoningText('<signature>opaque</signature>\nvisible reasoning'), 'visible reasoning')
  assert.equal(reasoningText('plain reasoning'), 'plain reasoning')

  const labels = markdownLabels((key) => `T:${key}`)
  assert.equal(labels.code.copyLabel, 'T:copy')
  assert.equal(labels.code.toolbarLabels.wrapLabel, 'T:codeBlock.wrap')
  assert.equal(labels.footnotes, 'T:markdown.footnotes')

  assert.equal(
    localPathMediaUrl('http://127.0.0.1:56514/', '/work/a b.png'),
    'http://127.0.0.1:56514/api/file?path=%2Fwork%2Fa%20b.png',
  )
  assert.equal(localPathMediaUrl('http://127.0.0.1:56514/', 'relative.png'), undefined)
  assert.equal(
    localPathMediaUrl('dsh-app://app/', '/work/a.png'),
    'dsh-app://app/api/file?path=%2Fwork%2Fa.png',
  )

  assert.equal(
    workerURLFor('http://127.0.0.1:56514/session/1', 'http:'),
    'http://127.0.0.1:56514/openblocks-ui/worker.js',
  )
  assert.equal(
    workerURLFor('https://chat.example/app', 'https:'),
    'https://chat.example/openblocks-ui/worker.js',
  )
  // Electron's dsh-app shell has no restrictive CSP; retain the embedded blob Worker there.
  assert.equal(workerURLFor('dsh-app://app/', 'dsh-app:'), undefined)

  const interrupted =
    'Intro.\n\n```openblocks\nreturn <Metric label="Slices" value={8}/>\n```\n\nTail.\n\n```openblocks\nreturn <Grid>'
  const split = splitTrailingOpenBlocksFence(interrupted)
  assert.equal(
    split?.complete,
    'Intro.\n\n```openblocks\nreturn <Metric label="Slices" value={8}/>\n```\n\nTail.\n\n',
  )
  assert.match(split?.pending ?? '', /^```openblocks\nreturn <Grid>$/)
  assert.equal(
    splitTrailingOpenBlocksFence(
      'A complete answer.\n\n```openblocks\nreturn <Metric value={1}/>\n```',
    ),
    null,
  )
  assert.equal(splitTrailingOpenBlocksFence('```markdown\n```openblocks\nnot a real block\n```'), null)
})
