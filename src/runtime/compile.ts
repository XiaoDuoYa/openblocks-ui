import { parser } from '@lezer/javascript'
import { transform } from 'sucrase'
import { limits } from '../core/parse.js'
const jsx = parser.configure({ dialect: 'ts jsx' })
const wrap = (s: string) => 'function Answer(){\n' + (s.startsWith('<') ? 'return ' : '') + s
const answer = (s: string, name?: string) => wrap(s) + (name ? '\nreturn <' + name + '/>' : '') + '\n}'

// Lezer expects an expression even in a valid JSX comment container.
// Ignore only that missing token immediately before a real closing brace.
function commentGap(node: ReturnType<typeof jsx.parse>['topNode'], src: string) {
  if (node.from !== node.to || src[node.from] !== '}' || node.parent?.name !== 'JSXEscape') return false
  let before = node.prevSibling
  if (!before || !['BlockComment', 'LineComment'].includes(before.name)) return false
  while (before && ['BlockComment', 'LineComment'].includes(before.name)) before = before.prevSibling
  return before?.name === '{'
}

// Some models emit a component instead of a function body. Only mount a
// single, parameterless component with a direct JSX return. Never pick a
// helper from a program or override an explicit top-level return.
function standalone(code: string) {
  if (!code.includes('function') || !code.includes('return') || !code.includes('<')) return
  const tree = jsx.parse(code)
  const root = tree.topNode
  const fn = root.getChild('FunctionDeclaration')
  const body = fn?.getChild('Block')
  if (!fn || !body) return
  const name = /^function\s+([A-Z][\w$]*)\s*\(\s*\)\s*$/.exec(code.slice(fn.from, body.from))?.[1]
  if (!name) return
  for (let node = root.firstChild; node; node = node.nextSibling) {
    if (node.from === fn.from || ['LineComment', 'BlockComment', ';'].includes(node.name)) continue
    return
  }
  const result = body.getChild('ReturnStatement')
  if (!result) return
  const value = result.getChild('ParenthesizedExpression') ?? result
  if (value.getChild('JSXElement')) return { name, tree }
}

// Find the latest complete item in the outer return. Never synthesize the
// closing brace of an expression or a handler. This code runs off the UI thread.
export function prefix(code: string) {
  const trimmed = code.trim()
  const component = standalone(trimmed)
  const src = component ? trimmed : wrap(trimmed)
  if (!src.includes('>') || !src.includes('return')) return
  let candidate = '',
    cut = 0,
    broken = false
  const tree = component?.tree ?? jsx.parse(src)
  tree.iterate({
    enter(ref) {
      if (ref.type.isError && !commentGap(ref.node, src)) broken = true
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
      if (node.type.isError && !commentGap(node.node, candidate)) valid = false
    },
  })
  // Only actual source bytes, never the synthetic closing tags, identify
  // whether a later snapshot extends this working prefix.
  if (!valid) return
  return {
    source: component ? answer(candidate, component.name) : candidate,
    head: trimmed.slice(0, cut - (src.length - trimmed.length)).trimEnd(),
  }
}

export function moduleSource(code: string, pending = false) {
  if (code.length > limits.characters) throw Error('Block exceeds the source limit')
  const head = code.trim()
  return pending ? prefix(head) : { source: answer(head, standalone(head)?.name), head }
}
export function compile(source: string) {
  return transform(source, { transforms: ['typescript', 'jsx'], production: true }).code
}
