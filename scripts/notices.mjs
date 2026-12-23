import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'

const text = (file) => readFileSync(file, 'utf8').trim()
const paths = JSON.parse(text('package-lock.json')).packages
function license(dir) {
  const pkg = JSON.parse(text(dir + '/package.json'))
  const licenses = readdirSync(dir)
    .filter((f) => /^(licen[cs]e|copying|notice)([.-].+)?$/i.test(f))
    .sort()
  if (!licenses.length && existsSync(dir + '/README.md')) {
    const section = text(dir + '/README.md')
      .split(/^## Licen[cs]e\s*$/im)[1]
      ?.split(/^## /m)[0]
      ?.trim()
    if (section?.includes('Permission is hereby granted'))
      return pkg.name + ' ' + pkg.version + '\n\n' + section
  }
  if (!licenses.length) throw Error('Missing license file for ' + dir)
  return [
    pkg.name + ' ' + pkg.version + ' · ' + (pkg.license || 'see notice'),
    ...licenses.map((file) => text(dir + '/' + file)),
  ].join('\n\n')
}

export function bundleNotices(...graphs) {
  const packages = new Set()
  for (const graph of graphs)
    for (const file of Object.keys(graph.inputs)) {
      const dir = file.match(/^(.+\/)?node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]
      if (dir) packages.add(dir)
    }
  const included = [text('NOTICE'), text('LICENSE'), text('src/components/LICENSE')]
  const join = (parts) => parts.join('\n\n-----------------------------------------\n\n') + '\n'
  writeFileSync(
    'dist/THIRD_PARTY_NOTICES.txt',
    join([...included, ...[...packages].sort().map(license)]),
  )
  const demo = Object.keys(paths)
    .filter(
      (p) =>
        p.includes('node_modules/') &&
        (!paths[p].dev || p.endsWith('@swc/helpers')) &&
        !paths[p].link &&
        existsSync(p) &&
        !packages.has(p),
    )
    .sort()
  mkdirSync('artifacts/internal', { recursive: true })
  writeFileSync(
    'artifacts/internal/demo-notices.txt',
    join([text('dist/THIRD_PARTY_NOTICES.txt'), text('demo/LICENSE'), ...demo.map(license)]),
  )
}
