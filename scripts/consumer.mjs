// Exercise what consumers actually install. Work in an empty project, outside
// the workspace so neither the local sources nor hoisted imports can mask a bug.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
const temp = mkdtempSync(join(tmpdir(), 'openblocks-consumer-'))
const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const tar = resolve('artifacts/release/openblocks-ui-' + version + '.tgz')
const run = (...args) =>
  execFileSync(process.execPath, args, { cwd: temp, encoding: 'utf8', maxBuffer: 1024 * 1024 })
const cli = (...args) => JSON.parse(run('node_modules/openblocks-ui/dist/cli.js', ...args, '--json'))
try {
  writeFileSync(
    join(temp, 'package.json'),
    JSON.stringify({ name: 'consumer', private: true, type: 'module' }),
  )
  run(
    process.env.npm_execpath,
    'install',
    tar,
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--prefer-offline',
  )
  assert.ok(existsSync(join(temp, 'node_modules/.bin/openblocks-ui')))
  assert.equal(cli('doctor').installed, version)
  assert.ok(
    readFileSync(join(temp, 'node_modules/openblocks-ui/LICENSE')).equals(readFileSync('LICENSE')),
  )
  assert.equal(cli('init', '--skills', '--yes').framework, 'dom')
  assert.equal(cli('validate', 'openblocks/sample.md').blocks, 2)
  assert.equal(cli('test').interaction, 'passed')
  assert.ok(cli('init', '--skills', '--yes').changes.every((o) => o.action === 'unchanged'))
  const result = run(
    '--input-type=module',
    '-e',
    `
 import {systemForChat} from './openblocks/system.mjs'
 import {attachAnswer} from './openblocks/answer.mjs'
 import {parseMessage} from 'openblocks-ui'
 if(!systemForChat().includes('OpenBlocks')||typeof attachAnswer!=='function'||parseMessage('answer').length!==1)throw Error('Export failed')
 console.log('ok')`,
  )
  assert.equal(result.trim(), 'ok')
  assert.equal(cli('remove', '--yes', '--skills').applied, true)
  assert.ok(!existsSync(join(temp, 'openblocks/answer.mjs')))
  console.log('✓ Empty project · packaged SDK, CLI, adapters, prompts, VM and removal')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
