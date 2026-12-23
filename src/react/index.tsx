import { useEffect, useRef, type ReactNode } from 'react'
import { parseMessage, type Block } from '../core/index.js'
import { createRenderer, type Options } from '../web/index.js'
import { markdown } from '../web/markdown.js'

export interface OpenBlocksProps extends Options {
  content: string
  messageId: string
  streaming?: boolean
  className?: string
  renderMarkdown?: (text: string, index: number) => ReactNode
}
export function OpenBlocks({ messageId, ...props }: OpenBlocksProps) {
  return <Answer key={messageId} {...props} />
}
function Answer(props: Omit<OpenBlocksProps, 'messageId'>) {
  const parts = parseMessage(props.content, props.streaming)
  const slots = useRef(new Map<string, HTMLElement>())
  const app = useRef<ReturnType<typeof createRenderer>>()
  const latest = useRef(props)
  latest.current = props
  useEffect(() => {
    const renderer = createRenderer({
      ...latest.current,
      onError: (e, id) => latest.current.onError?.(e, id),
      onWarning: (e, id) => latest.current.onWarning?.(e, id),
      onState: (s) => latest.current.onState?.(s),
    })
    app.current = renderer
    return () => {
      renderer.dispose()
      app.current = undefined
    }
  }, [])
  useEffect(() => {
    app.current?.update(
      parseMessage(props.content, props.streaming).filter((p): p is Block => p.kind === 'block'),
      (id) => slots.current.get(id),
    )
  }, [props.content, props.streaming])
  useEffect(
    () => app.current?.appearance({ theme: props.theme, locale: props.locale, palette: props.palette }),
    [props.theme, props.locale, props.palette],
  )
  return (
    <div className={props.className} data-openblocks="">
      {parts.map((p, i) =>
        p.kind === 'block' ? (
          <div
            key={p.id}
            data-ob-part={p.id}
            ref={(el) => {
              if (el) slots.current.set(p.id, el)
              else slots.current.delete(p.id)
            }}
          />
        ) : props.renderMarkdown ? (
          <div key={'m' + i}>{props.renderMarkdown(p.text, i)}</div>
        ) : (
          <div key={'m' + i} dangerouslySetInnerHTML={{ __html: markdown(p.text) }} />
        ),
      )}
    </div>
  )
}
