/**
 * Assistant answer renderer used while OpenBlocks UI is enabled.
 *
 * Only the assistant's own text blocks reach OpenBlocks. Reasoning stays in
 * its original disclosure presentation and is rendered with the existing
 * Harness MarkdownText; tool calls stay in Chat's process rows; user messages,
 * hidden reasoning, and tool results never enter the OpenBlocks session.
 */
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DisclosureRow, IconThinkOutlineRegular, JsonBlock, MarkdownText, TextShimmer,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { createRenderer } from '../web/index.js'
import { STYLES } from './styles.js'
import {
  answerParts, attemptBaseId, localPathMediaUrl, markdownLabels, nextAttemptId, reasoningText,
  resolvePath, workerURLFor,
} from './helpers.js'

const DEFAULT_WORKER_URL = typeof window !== 'undefined' && window.location
  ? workerURLFor(window.location.href, window.location.protocol)
  : undefined

const THINK_ICON = <IconThinkOutlineRegular size={14} />
const FALLBACK_APPEARANCE = { theme: 'auto', locale: 'en', palette: {} }
const FALLBACK_POLICY = { foldedReplies: 'all', settledReasoningPreview: false }
const useFallbackAppearance = (selector) => selector(FALLBACK_APPEARANCE)
const useFallbackPresentation = (selector) => selector(FALLBACK_POLICY)
function useFallbackGroupAction() { return useRef(null) }
function useFallbackDisclosure() {
  const [expanded, setExpanded] = useState(false)
  return { expanded, setExpanded, toggle: () => setExpanded((value) => !value) }
}

function firstLine(text) {
  const newline = text.indexOf('\n')
  return newline === -1 ? text : text.slice(0, newline)
}

function latestCompletedParagraphFirstLine(text) {
  let summary = ''
  let paragraphStart = 0
  const separator = /\r?\n(?:[\t ]*\r?\n)+/g
  while (true) {
    const nextParagraph = separator.exec(text)
    const paragraphEnd = nextParagraph === null ? text.length
      : nextParagraph.index + nextParagraph[0].indexOf('\n')
    const newline = text.indexOf('\n', paragraphStart)
    if (newline !== -1 && newline <= paragraphEnd) {
      const candidate = text.slice(paragraphStart, newline).trim()
      if (candidate !== '') summary = candidate
    }
    if (nextParagraph === null) return summary
    paragraphStart = nextParagraph.index + nextParagraph[0].length
  }
}

/** One reasoning disclosure, using Harness primitives and MarkdownText without a child Slot. */
const ReasoningRow = memo(function ReasoningRow({
  rawText, running, labels, textInteractionSource = false, usePresentation, useDisclosure, t,
}) {
  const { expanded, toggle } = useDisclosure()
  const { text, hidden } = useMemo(() => {
    const display = reasoningText(rawText)
    return { text: display, hidden: display !== rawText && display.trim() === '' }
  }, [rawText])
  const summaryText = running ? latestCompletedParagraphFirstLine(text) : firstLine(text)
  const summary = useMemo(() => summaryText.replaceAll('**', ''), [summaryText])
  const preview = usePresentation((policy) => !expanded && summary !== ''
    && (running || policy.settledReasoningPreview))
  const collapsedContent = useMemo(() => (
    <>
      <span className="dsh-ob-reasoning-sep" data-shimmer-decoration aria-hidden />
      <span className="dsh-ob-reasoning-summary" data-streaming={running || undefined}>
        <span className="dsh-ob-reasoning-summary-text">
          <TextShimmer>{summary}</TextShimmer>
        </span>
      </span>
    </>
  ), [running, summary])
  const content = useMemo(() => (expanded ? (
    <div
      className="dsh-ob-reasoning-body"
      data-text-interaction-source={textInteractionSource && !running ? '' : undefined}
    >
      <MarkdownText text={text} streaming={running} labels={labels} variant="compact" />
    </div>
  ) : undefined), [expanded, labels, running, text, textInteractionSource])

  if (hidden) return null

  return (
    <div
      className="dsh-ob-reasoning"
      data-variant="think"
      data-state={running ? 'running' : 'ok'}
      data-expanded={expanded || undefined}
      data-preview={preview || undefined}
    >
      {running && <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{t('row.running')}</span>}
      <DisclosureRow
        rowClassName="dsh-ob-reasoning-row"
        titleClassName="dsh-ob-reasoning-title"
        icon={THINK_ICON}
        title={t('message.think')}
        running={running}
        open={expanded}
        expandable
        expandOnRowClick
        onToggle={toggle}
        collapsedContent={collapsedContent}
      >
        {content}
      </DisclosureRow>
    </div>
  )
})

/** Minimal image block fallback; the official gallery slot is owned by Chat's own registration. */
function AttachmentImage({ attachment, loadImage }) {
  const [src, setSrc] = useState(() => loadImage?.peek?.(attachment))
  useEffect(() => {
    if (src || typeof loadImage !== 'function') return undefined
    let alive = true
    Promise.resolve(loadImage(attachment)).then((url) => {
      if (alive) setSrc(url)
    }).catch(() => {})
    return () => { alive = false }
  }, [attachment, loadImage, src])
  if (!src) return null
  return <img className="dsh-ob-image" src={src} alt={attachment.name ?? 'image'} loading="lazy" />
}

/**
 * Feed one assistant attempt to OpenBlocks with a stable message id across
 * deltas and settlement. Harness resets the step's visible anchor when a retry
 * starts, so a running render with a new anchor yields a new message id and a
 * fresh OpenBlocks session while stop/settlement keep the existing id.
 */
function useAttemptMessageId(sessionId, node) {
  const idRef = useRef(null)
  idRef.current = nextAttemptId(idRef.current, attemptBaseId(sessionId, node), node.data.status)
  return idRef.current
}

// Resolve all fence hosts in one renderer, even when DSH inserts images between them.
function useAnswerRenderer(messageId, blocks, status, workerURL, appearance) {
  const hosts = useRef(new Map())
  const renderer = useRef(null)
  const pending = useRef(null)
  const answer = useMemo(() => {
    if (!blocks) return null
    const draft = status === 'interrupted' && pending.current?.messageId === messageId
      ? pending.current.block : null
    return answerParts(blocks, status, draft && renderer.current?.hasView(draft.id) ? draft : null)
  }, [blocks, status, messageId])
  const fences = answer?.fences
  const active = !!fences?.length
  useEffect(() => {
    if (!active) return
    const app = createRenderer({ workerURL, ...appearance })
    renderer.current = app
    return () => {
      app.dispose()
      renderer.current = null
    }
  }, [active, messageId, workerURL])
  useEffect(() => {
    const last = fences?.at(-1)
    pending.current = last?.pending ? { messageId, block: last } : null
    renderer.current?.update(fences, id => hosts.current.get(id))
  }, [fences, messageId, workerURL])
  useEffect(() => renderer.current?.appearance(appearance), [appearance])
  return { answer, hosts: hosts.current }
}

function ProcessReasoning({ hidden, reveal, useGroupAction, children }) {
  const ref = useGroupAction(hidden, reveal)
  return <div ref={ref} className="dsh-ob-reasoning-seat">{children}</div>
}

/**
 * Full replacement for the `assistant-step` Chat node while enabled.
 */
export const OpenBlocksAssistantNode = memo(function OpenBlocksAssistantNode(props) {
  const {
    node, groupPart, useDisclosure, useGroupAction, useTurnData, turnProcess, openFile, loadImage,
    fileMentions, usePresentation, t, sessionId, useContextMenu, useOpenblocksAppearance,
    renderFactorySlot,
  } = props
  const data = node.data
  const blocks = data.blocks
  const streaming = data.status === 'running'
  const interrupted = data.status === 'interrupted'

  const contextMenu = typeof useContextMenu === 'function' ? useContextMenu() : undefined
  const getTriggerProps = contextMenu?.getTriggerProps ?? (() => ({}))
  const tail = typeof useTurnData === 'function' ? useTurnData('turn-tail') : undefined
  const turn = node.location?.kind === 'turn' || node.location?.kind === 'step'
    ? node.location.turn
    : undefined
  const cwd = props.cwd

  const resolveFilePath = useCallback((path) => resolvePath(cwd, path), [cwd])
  const getFileTriggerProps = useCallback((path) => getTriggerProps(() => ({
    kind: 'file',
    value: { sessionId, path: resolveFilePath(path) },
  })), [getTriggerProps, resolveFilePath, sessionId])

  const owner = useMemo(() => {
    if (turn?.status !== 'closed' || data.finalNode === undefined) return undefined
    if (tail?.closing?.finalNode.seq !== data.finalNode.seq) return undefined
    return { turn, seq: data.finalNode.seq, openFile }
  }, [data.finalNode, openFile, tail, turn])

  const mentions = useMemo(() => (
    owner === undefined || typeof fileMentions !== 'function'
      ? undefined
      : fileMentions(owner, getFileTriggerProps)
  ), [fileMentions, owner, getFileTriggerProps])

  const labels = useMemo(() => markdownLabels(t), [t])
  const pathImages = useMemo(() => ({
    resolve: (value) => localPathMediaUrl(document.baseURI, value),
  }), [])

  const usePresentationHook = typeof usePresentation === 'function' ? usePresentation : useFallbackPresentation
  const useGroupActionHook = typeof useGroupAction === 'function' ? useGroupAction : useFallbackGroupAction
  const useDisclosureHook = typeof useDisclosure === 'function' ? useDisclosure : useFallbackDisclosure
  const useAppearanceHook = typeof useOpenblocksAppearance === 'function'
    ? useOpenblocksAppearance
    : useFallbackAppearance
  const keepReplies = usePresentationHook((policy) => policy.foldedReplies === 'all')
  const reasoningHidden = turnProcess !== undefined
    && turnProcess.foldable
    && (keepReplies
      ? groupPart !== 'reasoning'
      : turnProcess.spec.answerStep === data.step && turnProcess.spec.inlineReasoning)
    && !turnProcess.open
  const revealProcess = useCallback(() => { turnProcess?.setOpen(true) }, [turnProcess])

  const appearance = useAppearanceHook((snapshot) => snapshot)
  const messageId = useAttemptMessageId(sessionId, node)
  const { answer, hosts } = useAnswerRenderer(
    messageId, groupPart === 'reasoning' ? null : blocks, data.status, DEFAULT_WORKER_URL, appearance,
  )

  const truncatedLabel = useCallback((total) => t('json.truncated', { total }), [t])
  const hasVisible = streaming || interrupted || blocks.some((block) => block.kind !== 'tool-call')
  if (!hasVisible) return null

  const textInteractionSource = data.status === 'settled' && data.finalNode?.messageId !== undefined
  const rendered = []

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]
    if (block === undefined) continue
    if (groupPart === 'reasoning' && block.kind !== 'reasoning') continue
    if (groupPart === 'response' && block.kind === 'reasoning') continue
    switch (block.kind) {
      case 'reasoning': {
        if (block.text.trim() === '') break
        rendered.push(
          <ProcessReasoning
            key={`r-${i}`}
            hidden={reasoningHidden}
            reveal={revealProcess}
            useGroupAction={useGroupActionHook}
          >
            <ReasoningRow
              rawText={block.text}
              running={streaming && i === blocks.length - 1}
              labels={labels}
              textInteractionSource={textInteractionSource}
              usePresentation={usePresentationHook}
              useDisclosure={useDisclosureHook}
              t={t}
            />
          </ProcessReasoning>,
        )
        break
      }
      case 'text': {
        if (groupPart === 'reasoning') break
        const run = answer?.runs.get(i)
        const parts = run?.parts ?? [block]
        for (const [index, part] of parts.entries()) {
          if (part.kind === 'block') {
            rendered.push(
              <div key={part.id} data-ob-part={part.id} ref={el => {
                if (el) hosts.set(part.id, el)
                else hosts.delete(part.id)
              }} />,
            )
          } else if (part.kind === 'stopped') {
            rendered.push(
              <div key="stopped" className="dsh-ob-incomplete" data-testid="openblocks-incomplete">
                <div className="dsh-ob-incomplete-title">
                  <span>OpenBlocks</span>
                  <span>{t('message.stopped')}</span>
                </div>
                <pre className="dsh-ob-incomplete-source"><code>{part.text}</code></pre>
              </div>,
            )
          } else if (part.text) {
            rendered.push(
              <MarkdownText
                key={`t-${i}-${index}`}
                text={part.text}
                streaming={streaming}
                labels={labels}
                fileMentions={mentions}
                pathImages={pathImages}
                textInteractionSource={textInteractionSource}
              />,
            )
          }
        }
        if (run) i = run.end
        break
      }
      case 'image': {
        if (groupPart === 'reasoning') break
        rendered.push(
          <Fragment key={`i-${i}`}>
            {typeof renderFactorySlot === 'function'
              ? renderFactorySlot('conversation.images.content', {
                images: [{ attachment: block.attachment }], loadImage, align: 'start',
              })
              : <AttachmentImage key={block.attachment.attachmentId} attachment={block.attachment} loadImage={loadImage} />}
          </Fragment>,
        )
        break
      }
      case 'tool-call':
        break
      default:
        rendered.push(
          <JsonBlock
            key={`u-${i}`}
            label={t('message.unknownBlock')}
            payload={block.block}
            truncatedLabel={truncatedLabel}
          />,
        )
    }
  }

  const showStopped = interrupted && !answer?.stopped
    && (groupPart === undefined || groupPart === 'response'
      || !blocks.some((block) => block.kind !== 'reasoning' && block.kind !== 'tool-call'))

  return (
    <>
      <style>{STYLES}</style>
      <div
        className="dsh-ob-root"
        data-streaming={streaming || undefined}
        data-openblocks-answer=""
        data-message-id={answer?.fences.length ? messageId : undefined}
      >
        <div className="dsh-ob-body">
          {rendered}
          {showStopped && <span className="dsh-ob-stopped">{t('message.stopped')}</span>}
        </div>
      </div>
    </>
  )
})
