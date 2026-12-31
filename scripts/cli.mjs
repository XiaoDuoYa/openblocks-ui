#!/usr/bin/env node
import { createRequire } from 'node:module'
import { lstatSync, readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { getSystemPrompt } from './prompt.js'
import { parseMessage, validateTree, limits } from './core.js'

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const read = (path) => readFileSync(path, 'utf8')
const own = (path) => read(resolve(packageRoot, path))
const pkg = JSON.parse(own('package.json'))
const here = process.cwd()
const exists = (path) => lstatSync(path, { throwIfNoEntry: false })
const help = `OpenBlocks UI ${pkg.version}

  openblocks-ui doctor                  Inspect this project without running its code
  openblocks-ui init [--yes] [--skills] Prepare a React, DOM or DSH adapter
  openblocks-ui remove [--yes] [--skills] Remove unchanged generated files only
  openblocks-ui prompt [--mode minimal|standard|extended|agent]
  openblocks-ui validate <file.md|-> [--require-block]
  openblocks-ui test                    Exercise two connected UI regions

Use --framework react|dom|dsh to override detection. Add --json for scripts.
init and remove preview changes until --yes is passed. No network calls.`

function inspect() {
  const project = exists('package.json') ? JSON.parse(read('package.json')) : {}
  const deps = { ...project.dependencies, ...project.devDependencies, ...project.peerDependencies }
  const resolver = createRequire(resolve(here, 'package.json'))
  let installed
  try {
    installed = JSON.parse(read(resolver.resolve('openblocks-ui/package.json'))).version
  } catch {}
  const framework = deps.react || deps.next ? 'react' : 'dom'
  return {
    cli: pkg.version,
    installed: installed || null,
    framework,
    typescript: !!(deps.typescript || exists('tsconfig.json')),
    packageManager:
      project.packageManager?.split('@')[0] ||
      ['pnpm-lock.yaml', 'yarn.lock', 'bun.lock'].find((f) => exists(f))?.split(/[-.]/)[0] ||
      'npm',
    next: installed
      ? 'Run openblocks-ui init, then wire the two imports in INSTALL.md.'
      : 'Install the SDK release tarball in this app before importing the adapter.',
  }
}
function dshFiles() {
  const manifest = JSON.parse(own('src/dsh/manifest.json'))
  const worker = own('dist/worker.js')
  const files = {
    'openblocks/dsh/package.json':
      JSON.stringify({ ...manifest, version: pkg.version }, null, 2) + '\n',
    'openblocks/dsh/index.js': own('dist/dsh/host.js'),
    'openblocks/dsh/client.js': `window.__ModuleLoader__.load({
  id: ${JSON.stringify(manifest.name)},
  factory(require) {
    const module = { exports: {} }
    const exports = module.exports
    const __WORKER_SOURCE__ = ${JSON.stringify(worker)};
    ${own('dist/dsh/client.cjs')}
    return module.exports
  }
})
`,
    'openblocks/dsh/worker.js': worker,
    'openblocks/dsh/docs/DETAIL.md': own('docs/dsh.md'),
    'openblocks/dsh/LICENSE': own('LICENSE'),
    'openblocks/dsh/NOTICE': own('NOTICE'),
    'openblocks/dsh/THIRD_PARTY_NOTICES.txt': own('dist/THIRD_PARTY_NOTICES.txt'),
  }
  for (const file of ['cordis.patch.yml', 'icon.svg', 'locale/en.json', 'locale/zh.json'])
    files['openblocks/dsh/' + file] = own('src/dsh/' + file)
  return files
}

function generate(options, remove) {
  const detected = inspect()
  const framework = options.framework ?? detected.framework
  if (!['dom', 'react', 'dsh'].includes(framework)) throw Error('Expected react, dom or dsh')
  const ext = detected.typescript ? 'ts' : 'mjs'
  const files =
    framework === 'dsh'
      ? dshFiles()
      : {
          ['openblocks/system.' + ext]: `import { withOpenBlocks } from 'openblocks-ui/prompt'

// Call once when constructing the system message. Keep the stored transcript intact.
export function systemForChat(original = '', enabled = true) {
  return enabled ? withOpenBlocks(original) : original
}
`,
          'openblocks/sample.md': own('examples/counter.md'),
          'openblocks/LICENSE': own('LICENSE'),
        }
  if (framework === 'react') {
    files['openblocks/Answer.' + (detected.typescript ? 'tsx' : 'jsx')] = `'use client'
import * as React from 'react'
import { OpenBlocks${detected.typescript ? ', type OpenBlocksProps' : ''} } from 'openblocks-ui/react'

// Pass assistant text only. Keep messageId stable throughout the stream.
export function Answer(props${detected.typescript ? ': OpenBlocksProps' : ''}) {
  return React.createElement(OpenBlocks, props)
}
`
  } else if (framework === 'dom') {
    files['openblocks/answer.' + ext] =
      `import { mount${detected.typescript ? ', type ContentOptions' : ''} } from 'openblocks-ui/web'

// Give each assistant message its own container. Call dispose on unmount.
export function attachAnswer(container${detected.typescript ? ': HTMLElement' : ''}, options${detected.typescript ? ': ContentOptions' : ''} = {}) {
  return mount(container, options)
}
`
  }
  if (options.skills)
    for (const suffix of ['integrate', 'generate', 'troubleshoot']) {
      const file = 'skills/openblocks-' + suffix + '/SKILL.md'
      files['.agents/' + file] = own(file)
      files['.agents/skills/openblocks-' + suffix + '/LICENSE'] = own('LICENSE')
    }
  const changes = Object.entries(files).map(([file, body]) => {
    const parts = file.split('/')
    for (let i = 1; i < parts.length; i++) {
      const parent = exists(parts.slice(0, i).join('/'))
      if (parent && !parent.isDirectory())
        throw Error('Refusing to traverse file or symlink in ' + file)
    }
    const info = exists(file)
    const same = info?.isFile() && info.size === Buffer.byteLength(body) && read(file) === body
    const action = remove
      ? same
        ? 'remove'
        : info
          ? 'preserve'
          : 'absent'
      : same
        ? 'unchanged'
        : info
          ? 'conflict'
          : 'create'
    return { file, action }
  })
  const ok = changes.every((c) => c.action !== 'conflict')
  if (options.yes && ok)
    for (const { action, file } of changes) {
      if (action === 'create') {
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, files[file], { flag: 'wx' })
      }
      if (action === 'remove') unlinkSync(file)
    }
  return {
    ok,
    framework,
    applied: !!options.yes && ok,
    changes,
    next: !ok
      ? 'Resolve file conflicts. No changes made.'
      : !options.yes
        ? 'Add --yes to apply.'
        : remove
          ? framework === 'dsh'
            ? 'Check the DSH profile for remaining links.'
            : 'Review the remaining imports and dependency.'
          : framework === 'dsh'
            ? 'Install openblocks/dsh as a local DeepSeek Harness bundle. See INSTALL.md.'
            : 'Import systemForChat in the request builder and the answer adapter in your message list. See INSTALL.md.',
  }
}

async function check(source, requireBlock = false, smoke = false) {
  const blocks = parseMessage(source).filter((b) => b.kind === 'block')
  if (blocks.length > limits.blocks) throw Error('Too many blocks')
  if (requireBlock && !blocks.length) throw Error('Expected an openblocks fence')
  if (!blocks.length) return { ok: true, blocks: 0, views: [] }
  const { createVM } = await import('./vm.js')
  const vm = await createVM()
  try {
    const result = vm.update({ type: 'render', blocks })
    const views = blocks.map((block) => {
      const item = result.views.find((x) => x.id === block.id)
      try {
        if (!item?.tree || item.error) throw Error(item?.error || 'No visible output')
        validateTree(item.tree)
        return { id: block.id, characters: block.code.length, ok: true }
      } catch (e) {
        return { id: block.id, ok: false, error: clean(e) }
      }
    })
    if (smoke) {
      const find = (node) =>
        node && typeof node === 'object'
          ? node.events?.onInput ||
            node.events?.onChange ||
            (Array.isArray(node) ? node : node.children).map(find).find(Boolean)
          : undefined
      const handler = find(result.views[0]?.tree)
      if (!handler) throw Error('First control did not mount')
      const next = vm.update({ type: 'input', event: { handler, payload: { target: { value: '8' } } } })
      if (
        next.choices?.people !== 8 ||
        next.views.length !== 2 ||
        !JSON.stringify(next.views[1].tree).includes('"16"')
      )
        throw Error('Linked control did not update')
    }
    return {
      ok: views.every((x) => x.ok),
      blocks: blocks.length,
      views,
      ...(smoke ? { interaction: 'passed' } : {}),
    }
  } finally {
    vm.dispose()
  }
}
function clean(error) {
  return String(error instanceof Error ? error.message : error)
    .replace(/[\x00-\x1f\x7f-\x9f]/g, ' ')
    .slice(0, 240)
}
async function main() {
  const {
    values,
    positionals: [action, arg, ...rest],
  } = parseArgs({
    options: {
      yes: { type: 'boolean' },
      json: { type: 'boolean' },
      skills: { type: 'boolean' },
      mode: { type: 'string' },
      framework: { type: 'string' },
      'require-block': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
    allowPositionals: true,
  })
  const emit = (value) => {
    if (value.ok === false) process.exitCode = 1
    if (typeof value === 'string' && !values.json) console.log(value)
    else console.log(JSON.stringify(value, null, values.json ? undefined : 2))
  }
  if (values.version) return emit(pkg.version)
  if (values.help || !action || action === 'help') return emit(help)
  if (rest.length || (arg && action !== 'validate')) throw Error('Unexpected argument. See --help.')
  switch (action) {
    case 'doctor':
      return emit({ ok: true, ...inspect() })
    case 'init':
    case 'remove':
      return emit(generate(values, action === 'remove'))
    case 'test':
      return emit(await check(own('examples/counter.md'), true, true))
    case 'prompt': {
      const mode = values.mode || 'standard'
      if (!['minimal', 'standard', 'extended', 'agent'].includes(mode))
        throw Error('Unknown prompt mode')
      return emit(mode === 'agent' ? own('prompts/agent.md').trim() : getSystemPrompt(mode))
    }
    case 'validate': {
      if (!arg) throw Error('Supply a Markdown file or - for stdin')
      const source = read(arg === '-' ? 0 : arg)
      if (source.length > 1000000) throw Error('Input exceeds 1 million characters')
      return emit(await check(source, values['require-block']))
    }
    default:
      throw Error('Unknown command. See --help.')
  }
}
main().catch((e) => {
  const error = clean(e)
  if (process.argv.includes('--json')) console.log(JSON.stringify({ ok: false, error }))
  else console.error(error)
  process.exitCode = 1
})
