import { build } from 'esbuild'
import {
  readFileSync as read,
  copyFileSync as copy,
  mkdirSync,
  writeFileSync as write,
  rmSync,
} from 'node:fs'
import { PNG } from 'pngjs'
const dir = 'extension/dist'
rmSync(dir, { force: true, recursive: true })
mkdirSync(dir, { recursive: true })
for (const file of ['manifest.json', 'bridge.html', 'popup.html'])
  copy('extension/' + file, dir + '/' + file)
for (const file of ['LICENSE', 'NOTICE']) copy(file, dir + '/' + file)
copy('dist/worker.js', dir + '/worker.js')
copy('dist/THIRD_PARTY_NOTICES.txt', dir + '/THIRD_PARTY_NOTICES.txt')
const css = ['base', 'controls'].map((n) => read('src/components/' + n + '.css', 'utf8')).join('\n')
await build({
  entryPoints: ['popup', 'background', 'bridge', 'content'].map((f) => 'extension/src/' + f + '.ts'),
  format: 'iife',
  bundle: true,
  outdir: dir,
  minify: true,
  legalComments: 'eof',
  target: 'chrome115',
  define: { __FRAME_CSS__: JSON.stringify(css), __WORKER_SOURCE__: '""' },
})
for (const size of [16, 48, 128]) {
  const image = new PNG({ width: size, height: size })
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size,
        v = (y + 0.5) / size
      const rect = (a, b, w, h, r) =>
        Math.hypot(
          Math.max(0, Math.abs(u - a - w / 2) - w / 2 + r),
          Math.max(0, Math.abs(v - b - h / 2) - h / 2 + r),
        ) <= r
      const color =
        rect(0.21, 0.21, 0.255, 0.255, 0.055) ||
        rect(0.21, 0.535, 0.255, 0.255, 0.055) ||
        rect(0.535, 0.535, 0.255, 0.255, 0.055)
          ? [255, 255, 255]
          : rect(0.555, 0.17, 0.255, 0.255, 0.1275)
            ? [186, 250, 205]
            : [78, 70, 224]
      image.data.set([...color, rect(0.02, 0.02, 0.96, 0.96, 0.2) ? 255 : 0], (x + y * size) * 4)
    }
  write(dir + '/icon' + size + '.png', PNG.sync.write(image))
}
console.log('Chrome MV3 bundle: ' + dir)
