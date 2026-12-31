// Only the local harness uses SDK Markdown. DSH supplies its own MarkdownText.
import { markdown } from 'openblocks-ui/markdown'

export function MarkdownText({ text, streaming, textInteractionSource, variant }) {
  return (
    <div
      className={`harness-markdown${variant === 'compact' ? ' compact' : ''}`}
      data-streaming={streaming || undefined}
      data-text-interaction-source={textInteractionSource ? '' : undefined}
      dangerouslySetInnerHTML={{ __html: markdown(text) }}
    />
  )
}

export function DisclosureRow({ title, open, onToggle, children, collapsedContent }) {
  return (
    <div className="harness-disclosure">
      <button type="button" onClick={onToggle} aria-expanded={open}>
        <span>{title}</span>
        {!open && collapsedContent}
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}

export function IconThinkOutlineRegular() {
  return <span aria-hidden="true">◌</span>
}

export function TextShimmer({ children }) {
  return <span>{children}</span>
}

export function JsonBlock({ payload }) {
  return <pre className="md-pre"><code>{JSON.stringify(payload, null, 2)}</code></pre>
}
