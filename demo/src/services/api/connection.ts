// Browser-only preferences. Only the explicit device storage option may
// persist credentials. Never source a connection from URLs or chat history.
export const providers = {
  deepseek: {
    name: 'DeepSeek',
    model: 'deepseek-flash',
    url: 'https://api.deepseek.com',
    protocol: 'deepseek',
  },
  openai: {
    name: 'OpenAI',
    model: 'gpt-6.2-sol',
    url: 'https://api.openai.com/v1',
    protocol: 'chat',
  },
  anthropic: {
    name: 'Claude',
    model: 'claude-sonnet-4-6',
    url: 'https://api.anthropic.com/v1',
    protocol: 'messages',
  },
  gemini: {
    name: 'Gemini',
    model: 'gemini-helium',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai',
    protocol: 'chat',
  },
  openrouter: {
    name: 'OpenRouter',
    model: 'openai/gpt-4o',
    url: 'https://openrouter.ai/api/v1',
    protocol: 'chat',
  },
  custom: { name: 'Custom', model: '', url: '', protocol: 'chat' },
} as const
export type Provider = keyof typeof providers
export type Protocol = 'chat' | 'messages' | 'deepseek'
export type Connection = Readonly<{
  provider: Provider
  model: string
  baseURL: string
  protocol: Protocol
  key: string
  route?: string
}>

export const loopback = (url: URL) => ['localhost', '127.0.0.1'].includes(url.hostname)

export function normalizedBaseURL(input: string, protocol: Protocol) {
  // Accept a pasted endpoint too. Leave any version prefix chosen by the user.
  const url = new URL(input.trim())
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback(url))) throw Error('https')
  if (url.username || url.password || url.search || url.hash || /\s|\\/.test(input.trim()))
    throw Error('url')
  const path = url.pathname.replace(/\/+$/, '')
  if (
    (protocol === 'chat' && path.endsWith('/messages')) ||
    (protocol === 'messages' && path.endsWith('/chat/completions'))
  )
    throw Error('protocol')
  return url.origin + path.replace(/\/(chat\/completions|messages)$/, '')
}

export async function connection(config: Connection): Promise<Connection> {
  const service = providers[config.provider]
  if (!Object.hasOwn(providers, config.provider) || !service) throw Error('provider')
  const custom = config.provider === 'custom'
  const protocol = custom ? (config.protocol === 'messages' ? 'messages' : 'chat') : service.protocol
  const baseURL = custom ? normalizedBaseURL(config.baseURL, protocol) : service.url
  const model = config.model.trim()
  if (!model || model.length > 200 || /\s/.test(model)) throw Error('model')
  const key = config.key.trim()
  if (!key && !(custom && loopback(new URL(baseURL)))) throw Error('key')
  if (key.length > 4096 || /[^\x21-\x7e]/.test(key)) throw Error('key')
  if (baseURL.length > 2048) throw Error('url')
  const route = custom ? await endpointID(protocol, baseURL) : config.provider
  return Object.freeze({ provider: config.provider, protocol, baseURL, key, model, route })
}

// A gateway may host several tenants on the same origin. Pin each chat to
// the full endpoint, while keeping its path and credentials out of history.
async function endpointID(protocol: Protocol, url: string) {
  const id = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(protocol + ' ' + url))
  return 'custom:' + Array.from(new Uint8Array(id), (b) => b.toString(16).padStart(2, '0')).join('')
}
export function destination(c: Connection) {
  return c.route ?? c.provider
}
export const compatible = (saved: string | undefined, c: Connection) =>
  (saved ?? 'deepseek') === destination(c)
