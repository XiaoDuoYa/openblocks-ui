import { build, transform } from 'esbuild'
import { bundleNotices } from './notices.mjs'
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  chmodSync,
  existsSync,
  rmSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
const text = (p) => read(p, 'utf8')
rmSync('dist', { force: true, recursive: true })
mkdirSync('dist', { recursive: true })
const guest = (
  await transform(
    ['src/components/controls.jsx', 'src/components/graphics.jsx', 'src/runtime/realm.js']
      .map(text)
      .join('\n'),
    { loader: 'jsx', target: 'es2020', minifySyntax: true, minifyWhitespace: true },
  )
).code
const css = (
  await transform(['src/components/base.css', 'src/components/controls.css'].map(text).join('\n'), {
    loader: 'css',
    minify: true,
  })
).code
const licenseBanner = '/*!\n' + text('LICENSE').trim() + '\nSee also THIRD_PARTY_NOTICES.txt.\n*/'
const config = {
  bundle: true,
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  metafile: true,
  jsx: 'automatic',
}
const worker = await build({
  ...config,
  entryPoints: ['src/runtime/worker.ts'],
  banner: { js: licenseBanner },
  format: 'iife',
  external: ['fs'],
  outfile: 'dist/worker.js',
  define: { __GUEST__: JSON.stringify(guest) },
})
const define = {
  __WORKER_SOURCE__: JSON.stringify(text('dist/worker.js')),
  __FRAME_CSS__: JSON.stringify(css),
}
const sdk = await build({
  ...config,
  entryPoints: {
    index: 'src/index.ts',
    web: 'src/web/index.ts',
    core: 'src/core/index.ts',
    react: 'src/react/index.tsx',
    prompt: 'src/prompt/index.ts',
    markdown: 'src/markdown.ts',
  },
  outdir: 'dist',
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  format: 'esm',
  external: ['react', 'react/jsx-runtime'],
  define,
})
await build({
  ...config,
  entryPoints: ['src/browser.ts'],
  banner: { js: licenseBanner },
  outfile: 'dist/browser.js',
  globalName: 'OpenBlocksUI',
  format: 'iife',
  define,
})
await build({
  ...config,
  entryPoints: ['src/runtime/vm.ts'],
  platform: 'node',
  format: 'esm',
  outfile: 'dist/vm.js',
  banner: {
    js: "import {createRequire} from 'node:module';const require=createRequire(import.meta.url);",
  },
  define: { __GUEST__: JSON.stringify(guest) },
})
// DSH supplies React and its UI primitives. The CLI embeds the existing worker at generation time.
const manifest = JSON.parse(text('src/dsh/manifest.json'))
const host = await build({
  ...config,
  entryPoints: ['src/dsh/host.js'],
  outfile: 'dist/dsh/host.js',
  platform: 'node',
  format: 'esm',
})
const client = await build({
  ...config,
  entryPoints: ['src/dsh/entry.jsx'],
  outfile: 'dist/dsh/client.cjs',
  format: 'cjs',
  external: manifest.dsh.client.external,
  define: { __FRAME_CSS__: define.__FRAME_CSS__ },
})
bundleNotices(worker.metafile, sdk.metafile, host.metafile, client.metafile)
if (existsSync('scripts/cli.mjs')) {
  write('dist/cli.js', text('scripts/cli.mjs'))
  chmodSync('dist/cli.js', 0o755)
}
execFileSync('node', ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.build.json'], {
  stdio: 'inherit',
})
const { catalog, getSystemPrompt } = await import('../dist/prompt.js')
for (const mode of ['minimal', 'standard', 'extended'])
  write('prompts/' + mode + '.md', getSystemPrompt(mode) + '\n')
write('docs/components.json', JSON.stringify(catalog, null, 2) + '\n')
console.log('Built SDK and offline worker.')
if (!process.argv.includes('--sdk')) await import('./extension.mjs')
