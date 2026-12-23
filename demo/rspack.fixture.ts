import { defineConfig } from '@rspack/cli'
import { createConfig } from './rspack.config.ts'
import { fileURLToPath } from 'node:url'

const config = createConfig({ apiOrigin: '/fixture' })
export default defineConfig({
  ...config,
  output: { ...config.output, path: fileURLToPath(new URL('../artifacts/fixture/', import.meta.url)) },
})
