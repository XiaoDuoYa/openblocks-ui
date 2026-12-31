// Stand in for DSH's external modules and slot registry. Load the CLI output unchanged.
import * as React from 'react'
import * as jsx from 'react/jsx-runtime'
import { useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import * as primitives from './primitives-shim.jsx'
import counterMd from '../../examples/counter.md'
import plainMd from './plain.md'

const modules = {
  react: React,
  'react/jsx-runtime': jsx,
  '@deepseek-ai/dsh-client-ui-primitives/client': primitives,
}
const slots = new Map()
const listeners = new Set()
const unavailable = new URLSearchParams(location.search).has('unavailable')
let snapshot = unavailable
  ? { status: 'unavailable' }
  : { status: 'ready', writable: true, value: { enabled: true } }
const form = {
  getSnapshot: () => snapshot,
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  set(key, enabled) {
    if (key !== 'enabled') throw Error(key)
    snapshot = { ...snapshot, value: { enabled } }
    for (const fn of listeners) fn()
    return true
  },
}
let labels
window.__ModuleLoader__ = {
  load({ factory }) {
    factory((name) => modules[name]).apply({
      effect: (fn) => fn(),
      on: () => () => {},
      locale: {
        register: (_, dictionaries) => {
          labels = dictionaries.zh
        },
        getLocale: () => ({ active: 'zh-CN' }),
        subscribe: () => () => {},
      },
      configForms: { get: (name) => name === 'openblocks-ui' && form },
      slots: {
        inject: (_, fn) => fn(),
        register(def, Component) {
          if (def.key === 'assistant-step' && def.priority !== -10)
            throw Error('Unexpected slot priority')
          const key = def.key || def.id
          slots.set(key, { Component, ...def.inject('local-fixture') })
          return () => slots.delete(key)
        },
      },
    })
    createRoot(document.getElementById('root')).render(<Harness />)
  },
}

const first = counterMd.slice(0, counterMd.indexOf('Allow **two slices'))
const stopText = counterMd.slice(0, counterMd.lastIndexOf('</Grid>'))

const chatLabels = {
  copy: '复制',
  copied: '已复制',
  'codeBlock.title': '代码',
  'codeBlock.wrap': '自动换行',
  'codeBlock.unwrap': '取消换行',
  'markdown.footnotes': '脚注',
  'message.stopped': '已停止',
  'message.think': '思考过程',
  'message.unknownBlock': '未知内容',
  'row.running': '思考中',
  'json.truncated': '已截断，共 {{total}} 项',
}
const chatT = (key) => chatLabels[key] ?? key
function makeNode({ status, text, blocks, anchorSeq, attempt }) {
  const content = blocks ?? [{ kind: 'text', text: text ?? '' }]
  const finalNode =
    status === 'settled'
      ? {
          kind: 'assistant',
          seq: 100 + attempt,
          messageId: `msg-${attempt}`,
          time: 100 + attempt,
          turn: 1,
          step: 1,
          blocks: content,
        }
      : undefined
  return {
    kind: 'assistant-step',
    key: 'assistant-step',
    anchorSeq,
    location: {
      kind: 'step',
      turn: { turn: 1, status: status === 'running' ? 'open' : 'closed' },
      step: { turn: 1, step: 1, status: status === 'running' ? 'open' : 'closed' },
    },
    data: {
      status,
      turn: 1,
      step: 1,
      time: 100 + attempt,
      blocks: content,
      ...(finalNode === undefined ? {} : { finalNode }),
    },
  }
}

const initial = { status: 'settled', text: counterMd, anchorSeq: 10, attempt: 1 }

function Harness() {
  const config = useSyncExternalStore(form.subscribe, form.getSnapshot)
  const toggle = slots.get('openblocks-ui')
  const row = slots.get('assistant-step')
  const [state, setState] = useState(initial)
  const runRef = useRef(0)
  const node = makeNode(state)
  const api = {
    startStreaming() {
      setState({ status: 'running', text: first, anchorSeq: 1000 + ++runRef.current * 10, attempt: 1 })
    },
    draft(ready) {
      const text = first.slice(0, ready ? first.lastIndexOf('```') : first.indexOf('return'))
      setState({ status: 'running', text, anchorSeq: ++runRef.current })
    },
    appendSecond() {
      setState({ ...state, status: 'running', text: counterMd, blocks: undefined })
    },
    finish() {
      setState({ ...state, status: 'settled' })
    },
    stopMidFence() {
      setState({ ...state, status: 'interrupted', text: stopText, blocks: undefined })
    },
    retry() {
      setState({
        status: 'running',
        text: first,
        anchorSeq: state.anchorSeq + 100,
        attempt: state.attempt + 1,
      })
    },
    plain() {
      setState({ ...initial, text: plainMd, anchorSeq: 20 })
    },
    boundary() {
      const blocks = [
        {
          kind: 'reasoning',
          text: 'Reasoning is not assistant正文:\n```openblocks\nreturn <Metric label="REASONING_LEAK" value={99}/>\n```',
        },
        { kind: 'text', text: first },
        {
          kind: 'image',
          attachment: {
            attachmentId: 'fixture-image',
            name: 'demo.png',
            bytes: 1,
            width: 1,
            height: 1,
            mediaType: 'image/png',
          },
        },
        { kind: 'text', text: counterMd.slice(first.length) },
        { kind: 'tool-call', id: 'call-1', name: 'bash', arguments: '{}' },
      ]
      setState({ ...initial, blocks, anchorSeq: 30 })
    },
    splitStop() {
      const blocks = [
        { kind: 'text', text: 'Intro.\n\n```openblocks\nconst pending = 1' },
        { kind: 'text', text: 'return <Grid>' },
      ]
      setState({ ...initial, status: 'interrupted', blocks, anchorSeq: 40 })
    },
    image(id) {
      setState({ ...initial, blocks: [{ kind: 'image', attachment: { attachmentId: id, name: id } }] })
    },
    reset() {
      setState(initial)
    },
  }
  const harnessImageFactory = (name, props) => (
    <div data-testid="image-factory" data-factory={name} data-images={props?.images?.length ?? 0}>
      image:{name}:{props?.images?.length ?? 0}
    </div>
  )
  return (
    <main>
      <section data-testid="assistant-reply">
        {row ? (
          <row.Component
            node={node}
            useOpenblocksAppearance={(selector) => {
              const { subscribe, getSnapshot } = row.hooks.openblocksAppearance
              return selector(useSyncExternalStore(subscribe, getSnapshot))
            }}
            t={chatT}
            sessionId="local-fixture"
            loadImage={async (attachment) =>
              'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#' +
              attachment.attachmentId
            }
            renderFactorySlot={state.blocks?.length === 1 ? undefined : harnessImageFactory}
          />
        ) : (
          <primitives.MarkdownText text={state.text} />
        )}
      </section>
      <div data-testid="composer-dock">
        <toggle.Component
          useOpenblocksConfig={(selector) => selector(config)}
          setOpenBlocksEnabled={toggle.setOpenBlocksEnabled}
          t={(key) => labels[key]}
        />
      </div>
      <button data-action="theme" onClick={() => document.body.toggleAttribute('data-ds-dark-theme')}>
        Theme
      </button>
      <button data-action="image-a" onClick={() => api.image('a')}>
        Image A
      </button>
      <button data-action="image-b" onClick={() => api.image('b')}>
        Image B
      </button>
      <button data-action="empty-draft" onClick={() => api.draft(false)}>
        Pending
      </button>
      <button data-action="draft" onClick={() => api.draft(true)}>
        Draft
      </button>
      <button data-action="interrupt" onClick={() => setState({ ...state, status: 'interrupted' })}>
        Interrupt
      </button>
      <button type="button" data-action="start" onClick={api.startStreaming}>
        开始生成
      </button>
      <button type="button" data-action="append" onClick={api.appendSecond}>
        追加第二块
      </button>
      <button type="button" data-action="finish" onClick={api.finish}>
        生成完成
      </button>
      <button type="button" data-action="stop" onClick={api.stopMidFence}>
        停止在围栏中
      </button>
      <button type="button" data-action="retry" onClick={api.retry}>
        重试（新尝试）
      </button>
      <button type="button" data-action="plain" onClick={api.plain}>
        纯 Markdown
      </button>
      <button type="button" data-action="boundary" onClick={api.boundary}>
        仅正文边界
      </button>
      <button type="button" data-action="split-stop" onClick={api.splitStop}>
        跨文本块中断
      </button>
      <button type="button" data-action="reset" onClick={api.reset}>
        重置
      </button>
    </main>
  )
}
