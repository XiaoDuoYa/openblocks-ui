/** A message consists of unchanged markdown and explicit, top-level fences. */
export type Part =
  | { kind: 'markdown'; text: string }
  | { kind: 'block'; id: string; code: string; pending: boolean; error?: 'incomplete' | 'limit' }
export type Block = Extract<Part, { kind: 'block' }>
export const limits = { blocks: 8, characters: 32768, nodes: 3200, depth: 50 } as const

export function parseMessage(text: string, streaming = false): Part[] {
  const result: Part[] = []
  let start = 0,
    offset = 0,
    count = 0
  let open: { mark: string; active: boolean; index: number } | undefined
  function prose(end: number) {
    const chunk = text.slice(start, end)
    if (chunk.trim()) result.push({ kind: 'markdown', text: chunk })
  }
  function block(from: number, to: number, pending: boolean) {
    const code = text.slice(from, to).trimEnd()
    const error =
      ++count > limits.blocks || code.length > limits.characters
        ? 'limit'
        : pending && !streaming
          ? 'incomplete'
          : undefined
    result.push({
      kind: 'block',
      id: 'b' + (count - 1),
      code: error === 'limit' ? '' : code,
      pending: pending && streaming,
      ...(error ? { error } : {}),
    })
  }
  while (offset < text.length) {
    const lf = text.indexOf('\n', offset)
    const end = lf < 0 ? text.length : lf + 1
    const row = text.slice(offset, lf < 0 ? end : lf).replace(/\r$/, '')
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(row)
    if (match) {
      const mark = match[1]!,
        info = match[2]!.trim()
      if (open) {
        if (!info && mark.startsWith(open.mark)) {
          if (open.active) {
            block(open.index, offset, false)
            start = end
          }
          open = undefined
        }
      } else if (mark[0] !== '`' || !info.includes('`')) {
        const active = info === 'openblocks' && (lf >= 0 || !streaming)
        if (active) prose(offset)
        open = { active, mark, index: end }
      }
    }
    if (
      streaming &&
      lf < 0 &&
      !open?.active &&
      (!open || open.index === end) &&
      /^ {0,3}(`{1,}|~{1,})\s*\w*$/.test(row) &&
      'openblocks'.startsWith(row.replace(/^[ `~]+/, ''))
    ) {
      prose(offset)
      return result
    }
    offset = end
  }
  if (open?.active) block(open.index, text.length, true)
  else prose(text.length)
  return result
}

export function readable(text: string) {
  return parseMessage(text)
    .flatMap((p) => (p.kind === 'markdown' ? [p.text.trim()] : []))
    .join('\n\n')
}
