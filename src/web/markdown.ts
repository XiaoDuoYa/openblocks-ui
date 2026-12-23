import MarkdownIt from 'markdown-it'
import { parseMessage } from '../core/parse.js'
const md = new MarkdownIt({ html: false, breaks: false, linkify: false })
md.renderer.rules.image = (tokens, i) => md.utils.escapeHtml(tokens[i]?.content || '')
md.validateLink = (url) => /^https?:\/\//i.test(url)
md.renderer.rules.link_open = (tokens, i, options, _env, self) => {
  tokens[i]!.attrSet('rel', 'noopener noreferrer')
  tokens[i]!.attrSet('target', '_blank')
  return self.renderToken(tokens, i, options)
}
export function markdown(text: string) {
  return md.render(text)
}

// HTML placeholders contain no generated source. Hydrate using the original
// assistant message and the matching data-ob-slot nodes, never arbitrary HTML.
export function openBlocksPlugin(parser: MarkdownIt) {
  const fallback = parser.renderer.rules.fence
  parser.renderer.rules.fence = (tokens, i, opts, env, self) => {
    const token = tokens[i]!
    if (token.info.trim() !== 'openblocks' || token.level !== 0 || !env?.openblocks)
      return fallback ? fallback(tokens, i, opts, env, self) : self.renderToken(tokens, i, opts)
    const index = tokens
      .slice(0, i)
      .filter((t) => t.type === 'fence' && t.level === 0 && t.info.trim() === 'openblocks').length
    return '<div data-ob-slot="b' + index + '"></div>\n'
  }
}
export { parseMessage }
