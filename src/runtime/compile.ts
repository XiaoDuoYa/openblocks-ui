import { parser } from '@lezer/javascript'
import { transform } from 'sucrase'
import { limits } from '../core/parse.js'
const jsx = parser.configure({ dialect: 'ts jsx' })
const wrap = (s: string) => 'function Answer(){\n' + (s.startsWith('<') ? 'return ' : '') + s

// Find the latest complete item in the outer return. Never synthesize the
// closing brace of an expression or a handler. This code runs off the UI thread.
export function prefix(code: string) {
  const trimmed = code.trim()
  const src = wrap(trimmed)
  if (!src.includes('>') || !src.includes('return')) return
  let candidate = '',
    cut = 0,
    broken = false
  jsx.parse(src).iterate({
    enter(ref) {
      if (ref.type.isError) broken = true
      if (broken || ref.to <= cut) return false
      const node = ref.node,
        last = node.lastChild
      const closed =
        ref.name === 'JSXElement' &&
        ((last?.name === 'JSXCloseTag' && last.lastChild?.name === 'JSXEndTag') ||
          (last?.name === 'JSXSelfClosingTag' && last.lastChild?.name === 'JSXSelfCloseEndTag'))
      const expression = ref.name === 'JSXEscape' && last?.name === '}'
      const text = ref.name === 'JSXText' && src.slice(ref.from, ref.to).trim()
      if (!closed && !expression && !text) return
      let parent = node.parent,
        tail = ''
      while (parent?.name === 'JSXElement') {
        const tag = parent.firstChild
        if (tag?.name === 'JSXFragmentTag') tail += '</>'
        else if (tag?.name === 'JSXOpenTag') {
          const id = src.slice(tag.from, tag.to).match(/^<([\w.-]+)/)?.[1]
          if (!id) return
          tail += '</' + id + '>'
        } else return
        parent = parent.parent
      }
      while (parent?.name === 'ParenthesizedExpression') {
        tail += ')'
        parent = parent.parent
      }
      if (parent?.name !== 'ReturnStatement' || parent.parent?.parent?.parent?.name !== 'Script') return
      cut = ref.to
      candidate = src.slice(0, cut) + tail + '\n}'
    },
  })
  if (!candidate) return
  let valid = true
  jsx.parse(candidate).iterate({
    enter(node) {
      if (node.type.isError) valid = false
    },
  })
  // Only actual source bytes, never the synthetic closing tags, identify
  // whether a later snapshot extends this working prefix.
  return valid
    ? { source: candidate, head: trimmed.slice(0, cut - (src.length - trimmed.length)).trimEnd() }
    : undefined
}

export function moduleSource(code: string, pending = false) {
  if (code.length > limits.characters) throw Error('Block exceeds the source limit')
  const head = code.trim()
  return pending ? prefix(head) : { source: wrap(head) + '\n}', head }
}
export function compile(source: string) {
  return transform(source, { transforms: ['typescript', 'jsx'], production: true }).code
}
