import { known } from './sites'
// Translate a single transferred port into a private packaged Worker. This
// document has no storage, extension action or arbitrary fetch RPC.
function connect(event: MessageEvent) {
  if (event.source !== parent || event.data !== 'openblocks:connect' || !event.ports[0]) return
  let origin: URL
  try {
    origin = new URL(event.origin)
  } catch {
    return
  }
  if (origin.protocol !== 'https:' || !known(origin.host)) return
  removeEventListener('message', connect)
  const port = event.ports[0]
  const worker = new Worker('worker.js')
  port.onmessage = (e) => worker.postMessage(e.data)
  worker.onmessage = (e) => port.postMessage(e.data)
  worker.onerror = () => port.postMessage({ failed: true })
  addEventListener(
    'pagehide',
    () => {
      worker.terminate()
      port.close()
    },
    { once: true },
  )
}
addEventListener('message', connect)
