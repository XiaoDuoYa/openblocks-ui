import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function generateDSH() {
  const cwd = mkdtempSync(join(tmpdir(), 'openblocks-dsh-'))
  process.once('exit', () => rmSync(cwd, { recursive: true, force: true }))
  execFileSync(process.execPath, [resolve('dist/cli.js'), 'init', '--framework', 'dsh', '--yes'], {
    cwd,
  })
  return pathToFileURL(join(cwd, 'openblocks', 'dsh') + '/')
}
