import { createVM } from './vm.js'
import type { Request } from '../core/types.js'
let vm: Awaited<ReturnType<typeof createVM>> | undefined
self.onmessage = async ({ data }: { data: Request }) => {
  try {
    vm ??= await createVM(data.options)
    self.postMessage({ seq: data.seq, result: vm.update(data.command) })
  } catch {
    self.postMessage({ seq: data.seq, result: { views: [], fatal: 'The isolated runtime stopped.' } })
  }
}
