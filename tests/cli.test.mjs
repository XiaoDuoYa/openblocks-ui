import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
const cli = resolve('dist/cli.js')
function project(t, dependencies = {}) {
  const root = mkdtempSync(join(tmpdir(), 'openblocks-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies }))
  const run = (args, input) => {
    const { stdout, stderr, status } = spawnSync(
      process.execPath,
      [cli, ...args.split(' '), '--json'],
      { input, cwd: root, encoding: 'utf8' },
    )
    assert.equal(stderr, '')
    const data = JSON.parse(stdout)
    assert.equal(status, data.ok === false ? 1 : 0)
    return data
  }
  return { root, run }
}
test('preview, idempotent init, adapters and safe removal', (t) => {
  const { run, root } = project(t, { react: '18', typescript: '5' })
  assert.equal(run('doctor').framework, 'react')
  assert.equal(run('init --skills').applied, false)
  assert.ok(!existsSync(join(root, 'openblocks')))
  const result = run('init --yes --skills')
  assert.equal(result.changes.length, 10)
  assert.equal(result.applied, true)
  const adapter = join(root, 'openblocks/Answer.tsx')
  assert.match(readFileSync(adapter, 'utf8'), /openblocks-ui\/react/)
  assert.ok(run('init --yes --skills').changes.every((change) => change.action === 'unchanged'))
  writeFileSync(adapter, 'user edits')
  assert.equal(run('init --yes').applied, false)
  run('remove --yes --skills')
  assert.equal(readFileSync(adapter, 'utf8'), 'user edits')
  assert.ok(!existsSync(join(root, 'openblocks/sample.md')))
})
test('DOM install uses pure JavaScript, refuses linked output directories', (t) => {
  const { run, root } = project(t)
  assert.equal(run('init --yes').framework, 'dom')
  assert.ok(existsSync(join(root, 'openblocks/answer.mjs')))
  if (process.platform !== 'win32') {
    symlinkSync(root, join(root, '.agents'), 'dir')
    assert.match(run('init --yes --skills').error, /symlink/)
  }
})
test('CLI validates real JSX from stdin, checks interaction, distinguishes plain text and failure', (t) => {
  const { run } = project(t)
  assert.equal(run('validate -', 'Hello').blocks, 0)
  assert.equal(run('validate - --require-block', 'Hello').ok, false)
  assert.equal(run('validate -', '\x60\x60\x60openblocks\n<Missing/>\n\x60\x60\x60').ok, false)
  assert.equal(run('validate -', '\x60\x60\x60openblocks\n<iframe/>\n\x60\x60\x60').ok, false)
  assert.equal(run('test').interaction, 'passed')
  assert.match(run('prompt --mode agent'), /INSTALL.md/)
})

test('DSH is opt-in, coexists with React and preserves edited files', (t) => {
  const { run, root } = project(t, { react: '18' })
  const file = join(root, 'openblocks/dsh/client.js')
  assert.equal(run('init --yes').framework, 'react')
  assert.equal(run('init --framework dsh').applied, false)
  assert.ok(!existsSync(file))
  assert.ok(run('init --framework dsh --yes').applied)
  assert.ok(run('init --framework dsh --yes').changes.every((c) => c.action === 'unchanged'))
  writeFileSync(file, 'local changes')
  assert.equal(run('init --framework dsh --yes').applied, false)
  assert.ok(run('remove --framework dsh --yes').applied)
  assert.equal(readFileSync(file, 'utf8'), 'local changes')
  assert.ok(!existsSync(join(root, 'openblocks/dsh/worker.js')))
  assert.ok(existsSync(join(root, 'openblocks/Answer.jsx')))
  if (process.platform !== 'win32') {
    const other = project(t)
    other.run('init --yes')
    symlinkSync(root, join(other.root, 'openblocks/dsh'), 'dir')
    assert.match(other.run('init --framework dsh --yes').error, /symlink/)
  }
})
