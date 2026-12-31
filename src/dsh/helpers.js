import { parseMessage } from 'openblocks-ui/core'

/** Pure helpers shared by the assistant renderer and Node-side unit tests. */

/** Localized Markdown chrome copy for Harness's Chat locale seat. */
export function markdownLabels(t) {
  return {
    code: {
      copyLabel: t('copy'),
      copiedLabel: t('copied'),
      toolbarLabels: {
        codeLabel: t('codeBlock.title'),
        wrapLabel: t('codeBlock.wrap'),
        unwrapLabel: t('codeBlock.unwrap'),
      },
    },
    footnotes: t('markdown.footnotes'),
  }
}

/** Strip provider reasoning signatures before display, matching Harness. */
export function reasoningText(text) {
  if (text[0] !== '<') return text
  const opening = '<signature>'
  if (opening.startsWith(text)) return ''
  if (!text.startsWith(opening)) return text
  const closing = '</signature>'
  const end = text.indexOf(closing, opening.length)
  if (end === -1) return ''
  let start = end + closing.length
  while (start < text.length) {
    if (text[start] === '\n') start++
    else if (text[start] === '\r' && text[start + 1] === '\n') start += 2
    else break
  }
  return text.slice(start)
}

/** Absolute in POSIX, Windows-drive, or UNC spelling. */
export function isAbsolutePath(path) {
  return path.startsWith('/') || /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
}

/** Resolve a recorded path against a Session cwd without snapshotting earlier directory changes. */
export function resolvePath(cwd, path) {
  if (isAbsolutePath(path)) return path
  if (!cwd) return path
  const separator = /^[A-Za-z]:[/\\]/.test(cwd) && cwd.includes('\\') ? '\\' : '/'
  return `${cwd.replace(/[/\\]+$/, '')}${separator}${path.replace(/^(?:\.?[/\\])+/, '')}`
}

/** Harness-compatible local image URL resolution for standalone Markdown images. */
export function localPathMediaUrl(base, value) {
  let path
  try { path = decodeURIComponent(value.split(/[?#]/u)[0] ?? '') } catch { return undefined }
  if ((!/^https?:/u.test(base) && !base.startsWith('dsh-app://app/')) || !isAbsolutePath(path)
    || /^[/\\]{2}/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href
}

// Only adjacent text may form a fence. Keep factory slots and reasoning in their original positions.
export function answerParts(blocks, status, draft) {
  const runs = new Map()
  const fences = []
  const lastText = status === 'interrupted' ? blocks.findLastIndex(b => b?.kind === 'text') : -1
  let stopped = false
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i]?.kind !== 'text') continue
    const start = i
    while (blocks[i + 1]?.kind === 'text') i++
    const text = blocks.slice(start, i + 1).map(b => typeof b.text === 'string' ? b.text : '').join('\n\n')
    const split = i === lastText ? splitTrailingOpenBlocksFence(text) : null
    const parts = parseMessage(split?.complete ?? text, status === 'running')
    if (!split && !parts.some(part => part.kind === 'block')) continue
    for (const part of parts) {
      if (part.kind !== 'block') continue
      part.id = 'b' + fences.length
      fences.push(part)
    }
    if (split) {
      // Freeze the accepted draft without evaluating the interrupted suffix.
      const tail = draft && parseMessage(split.pending)[0]
      if (draft?.id === 'b' + fences.length && tail?.error === 'incomplete' && tail.code.startsWith(draft.code)) {
        parts.push(draft)
        fences.push(draft)
      } else {
        stopped = true
        parts.push({ kind: 'stopped', text: split.pending })
      }
    }
    runs.set(start, { end: i, parts })
  }
  return { runs, fences, stopped }
}

/** Stable per-attempt id: same for delta/settlement/stop, new when a running retry resets its anchor. */
export function attemptBaseId(sessionId, node) {
  const { turn, step } = node.data
  return `openblocks:${sessionId}:${turn}:${step}:${node.anchorSeq}`
}

/**
 * Retain the OpenBlocks session across deltas, settlement, and interruption.
 * Only a newly running render updates the id; Harness resets its visible
 * anchor when a model retry starts, making that a fresh attempt.
 */
export function nextAttemptId(previousId, baseId, status) {
  return previousId === null || status === 'running' ? baseId : previousId
}

/**
 * Same-origin packaged Worker URL for HTTP(S) Web hosts. Electron's
 * `dsh-app:` shell has no CSP allowing only local scripts, so it intentionally
 * falls through to OpenBlocks' embedded self-contained blob Worker there.
 */
export function workerURLFor(href, protocol) {
  if (!/^https?:$/.test(protocol)) return undefined
  try {
    return new URL('/openblocks-ui/worker.js', href).href
  } catch {
    return undefined
  }
}

/**
 * Split a trailing unclosed `openblocks` fence from an interrupted answer.
 * Mirrors the line-based fence framing used by OpenBlocks so an interrupted
 * fence can be shown as stopped source instead of a runtime failure.
 * @param {string} text UTF-8 assistant answer source.
 * @returns {{ complete: string, pending: string } | null}
 */
export function splitTrailingOpenBlocksFence(text) {
  let offset = 0
  let open = null
  for (const rawLine of text.split('\n')) {
    const line = rawLine.replace(/\r$/, '')
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (match) {
      const mark = match[1]
      const info = match[2].trim()
      if (open) {
        if (!info && mark.startsWith(open.mark)) open = null
      } else if (mark[0] !== '`' || !info.includes('`')) {
        open = { mark, active: info === 'openblocks', start: offset }
      }
    }
    offset += rawLine.length + 1
  }
  if (open?.active !== true) return null
  return { complete: text.slice(0, open.start), pending: text.slice(open.start) }
}
