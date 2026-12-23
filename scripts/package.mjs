import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { zipSync, unzipSync } from 'fflate'
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const version = pkg.version
const manifest = JSON.parse(readFileSync('extension/dist/manifest.json', 'utf8'))
if (manifest.version !== version) throw Error('Manifest and SDK versions differ')
const out = 'artifacts/release'
mkdirSync(out, { recursive: true })
const files = []
const collect = (base, folder = '', items = {}) => {
  for (const entry of readdirSync(base + '/' + folder, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    const name = folder + entry.name
    if (entry.name.startsWith('.') || entry.isSymbolicLink() || entry.name.endsWith('.map'))
      throw Error('Unexpected file ' + name)
    if (entry.isDirectory()) collect(base, name + '/', items)
    else items[name] = readFileSync(base + '/' + name)
  }
  return items
}
function archive(label, base, required) {
  const file = 'openblocks-ui-' + label + '-' + version + '.zip'
  const bytes = zipSync(collect(base), { level: 9, mtime: new Date(2020, 0, 1) })
  const check = unzipSync(bytes)
  if (!readFileSync('LICENSE').equals(check.LICENSE)) throw Error('Wrong project license in ' + label)
  if (label === 'demo' && !readFileSync('demo/LICENSE').equals(check['LICENSE.DeepSeek']))
    throw Error('Missing upstream notice')
  for (const filename of [...required, 'LICENSE', 'THIRD_PARTY_NOTICES.txt'])
    if (!check[filename]?.length) throw Error('Missing ' + filename)
  writeFileSync(out + '/' + file, bytes)
  files.push(file)
}
archive('extension', 'extension/dist', [
  'manifest.json',
  'popup.html',
  'worker.js',
  'bridge.js',
  'content.js',
  'background.js',
])
archive('demo', 'demo/dist', ['index.html', 'LICENSE.DeepSeek'])
const [pack] = JSON.parse(
  execFileSync(
    process.execPath,
    [
      process.env.npm_execpath,
      'pack',
      '--ignore-scripts',
      '--json',
      '--pack-destination',
      resolve(out),
    ],
    { encoding: 'utf8' },
  ),
)
for (const key of [
  'LICENSE',
  'NOTICE',
  'src/components/LICENSE',
  'dist/cli.js',
  'dist/worker.js',
  'dist/browser.js',
  'dist/index.js',
  'dist/THIRD_PARTY_NOTICES.txt',
  'INSTALL.md',
  'skills/openblocks-integrate/SKILL.md',
]) {
  if (!pack.files.some((item) => item.path === key)) throw Error('SDK missing ' + key)
}
if (pack.files.some((f) => /^(demo|artifacts|extension|node_modules|tests|docs\/media)\//.test(f.path)))
  throw Error('Unexpected SDK contents')
files.push(pack.filename)
writeFileSync(
  out + '/SHA256SUMS',
  files
    .map((file) => {
      const path = out + '/' + file
      console.log(file, statSync(path).size, 'bytes')
      return createHash('sha256').update(readFileSync(path)).digest('hex') + '  ' + file
    })
    .join('\n') + '\n',
)
