import { ApiError } from './client.js'
import { readServerSentEvents } from './sse.js'
import { readMessageEvent } from './parseEvent.js'
import type { MessageParam, MessageStreamEvent, StopReason } from './types.js'
import type { Connection } from './connection.js'

type TextMessage = { role: 'user' | 'assistant'; content: string }
type ObjectRecord = Record<string, unknown>
const record = (v: unknown): ObjectRecord =>
  typeof v === 'object' && v !== null ? (v as ObjectRecord) : {}
const parse = (text: string): ObjectRecord => {
  try {
    return record(JSON.parse(text))
  } catch {
    throw new ApiError('protocol', '')
  }
}
function textOnly(messages: MessageParam[]): TextMessage[] {
  return messages.flatMap(({ role, content }): TextMessage[] => {
    if (role === 'latest_reminder') return []
    const text =
      typeof content === 'string'
        ? content
        : content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n')
    return text.trim() ? [{ role, content: text }] : []
  })
}

// No proxy, ambient cookies, URL credentials, redirects or raw server errors.
// Some error bodies echo the credential or include the user's prompt.
async function call(c: Connection, path: string, signal: AbortSignal, body?: unknown) {
  const headers: Record<string, string> = {
    Accept: body ? 'text/event-stream, application/json' : 'application/json',
  }
  if (c.protocol === 'messages') {
    headers['anthropic-version'] = '2023-06-01'
    if (c.key) headers['x-api-key'] = c.key
    if (c.provider === 'anthropic') headers['anthropic-dangerous-direct-browser-access'] = 'true'
  } else if (c.key) headers.Authorization = 'Bearer ' + c.key
  if (body) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(c.baseURL + path, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal,
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new ApiError('network', '')
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    throw new ApiError('http', '', response.status)
  }
  return response
}

export async function listModels(c: Connection, signal: AbortSignal) {
  const response = await call(c, '/models', signal)
  const json = record(await response.json())
  const entries = Array.isArray(json.data) ? json.data : []
  return [
    ...new Set(
      entries.flatMap((e) => {
        const id = record(e).id
        return typeof id === 'string' && id.length <= 200 && id && !/\s/.test(id) ? [id] : []
      }),
    ),
  ].sort()
}

const part = (text: string): MessageStreamEvent => ({
  type: 'content_block_delta',
  index: 0,
  delta: { type: 'text_delta', text },
})
function* finish(reason: StopReason): Generator<MessageStreamEvent> {
  yield { type: 'content_block_stop', index: 0 }
  yield { type: 'message_delta', delta: { stop_reason: reason, stop_sequence: null } }
  yield { type: 'message_stop' }
}
function reason(s: unknown): StopReason {
  if (s === 'length' || s === 'max_tokens') return 'max_tokens'
  if (s === 'content_filter' || s === 'refusal') return 'refusal'
  if (s === 'tool_calls' || s === 'function_call' || s === 'error') throw new ApiError('protocol', '')
  return 'end_turn'
}

function textFrom(content: unknown) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map((x) => record(x))
    .flatMap((c) => (c.type === 'text' && typeof c.text === 'string' ? [c.text] : []))
    .join('')
}
const firstChoice = (obj: ObjectRecord) =>
  record(Array.isArray(obj.choices) ? obj.choices[0] : undefined)

export async function* streamCompatible(
  c: Connection,
  system: string,
  messages: MessageParam[],
  signal: AbortSignal,
): AsyncGenerator<MessageStreamEvent> {
  const plain = textOnly(messages)
  const anthropic = c.protocol === 'messages'
  const body = anthropic
    ? { model: c.model, messages: plain, ...(system ? { system } : {}), stream: true, max_tokens: 8192 }
    : {
        model: c.model,
        messages: [...(system ? [{ role: 'system', content: system }] : []), ...plain],
        stream: true,
      }
  const res = await call(c, anthropic ? '/messages' : '/chat/completions', signal, body)
  const type = res.headers.get('content-type')?.toLowerCase() || ''
  if (!res.body) throw new ApiError('protocol', '')
  const start: MessageStreamEvent = {
    type: 'content_block_start',
    index: 0,
    content_block: { type: 'text', text: '' },
  }
  if (type.includes('application/json')) {
    const data = parse(await res.text())
    if (data.error) throw new ApiError('stream', '')
    const choice = firstChoice(data)
    const text = textFrom(anthropic ? data.content : record(choice.message).content)
    const stopped = reason(anthropic ? data.stop_reason : choice.finish_reason)
    if (!text && stopped !== 'refusal') throw new ApiError('protocol', '')
    yield start
    if (text) yield part(text)
    yield* finish(stopped)
    return
  }
  if (!type.includes('text/event-stream')) {
    await res.body.cancel().catch(() => {})
    throw new ApiError('protocol', '')
  }
  let started = false,
    hasText = false
  for await (const event of readServerSentEvents(res.body, signal)) {
    if (!event.data.trim() || event.event === 'ping') continue
    if (event.event === 'error') throw new ApiError('stream', '')
    if (!anthropic && event.data.trim() === '[DONE]') {
      if (!hasText) throw new ApiError('protocol', '')
      yield* finish('end_turn')
      return
    }
    const data = parse(event.data)
    if (data.error || data.type === 'error') throw new ApiError('stream', '')
    if (anthropic) {
      const ev = readMessageEvent(data)
      if (!ev) continue
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta' && ev.delta.text)
        hasText = true
      if (
        ev.type === 'content_block_start' &&
        ev.content_block.type === 'text' &&
        ev.content_block.text
      )
        hasText = true
      if (ev.type === 'message_delta' && ev.delta.stop_reason === 'refusal') hasText = true
      if (ev.type === 'message_stop' && !hasText) throw new ApiError('protocol', '')
      yield ev
      if (ev.type === 'message_stop') return
      continue
    }
    const choice = firstChoice(data)
    const delta = record(choice.delta)
    const text = textFrom(delta.content)
    if (text) {
      if (!started) {
        yield start
        started = true
      }
      hasText = true
      yield part(text)
    }
    // Chat Completions finish_reason is terminal for this single-choice client.
    // Some compatible providers omit the [DONE] marker.
    if (choice.finish_reason || delta.refusal) {
      const stop = delta.refusal ? 'refusal' : reason(choice.finish_reason)
      if (!hasText && stop !== 'refusal') throw new ApiError('protocol', '')
      yield* finish(stop)
      return
    }
  }
  signal.throwIfAborted()
  throw new ApiError('interrupted', '')
}
