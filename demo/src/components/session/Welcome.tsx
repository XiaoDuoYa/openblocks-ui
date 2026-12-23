import { useEffect, useRef, useState } from 'react'
import { OpenBlocks } from 'openblocks-ui/react'
import { useIsMobile } from '../../app/viewport.js'
import { useTheme } from '../../app/theme.js'
import { setLocale, setThemePreference, useSettings } from '../../services/settings.js'
import { showGallery, useBlocks } from '../../openblocks/state.js'
import { examples, message } from '../../openblocks/examples.js'
import { ChatInput } from '../chatInput/ChatInput.js'
import { MobileHeader } from './MobileHeader.js'
import '../../openblocks/chat.css'

const Mark = () => (
  <svg className="ob-mark" viewBox="0 0 32 32" width="28" height="28" fill="white" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#5047df" />
    <rect width="8" height="8" x="6" y="7" rx="1.8" />
    <rect width="8" height="8" x="6" y="17" rx="1.8" />
    <rect width="8" height="8" x="17" y="17" rx="1.8" />
    <circle r="4.3" cx="21.6" cy="10.1" fill="#b8f8ce" />
  </svg>
)

const glyphs = {
  moon: 'M21 13A9 9 0 0111 3a9 9 0 1010 10Z',
  sun: 'M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5 M17 12a5 5 0 11-10 0 5 5 0 0110 0',
  replay: 'M3 4v6h6M3.7 9a8.5 8.5 0 1 1 1.2 8',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  chat: 'M20 12a8 8 0 0 1-11.5 7.2L4 20l.9-4.4A8 8 0 1 1 20 12Z',
  stop: 'M6 6h12v12H6Z',
}
const Icon = ({ name }: { name: keyof typeof glyphs }) => (
  <svg
    viewBox="0 0 24 24"
    width="17"
    height="17"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    fill="none"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d={glyphs[name]} />
  </svg>
)

function Sample({ index, zh }: { index: number; zh: boolean }) {
  const item = examples[index]
  const theme = useTheme()
  const text = message(index, zh)
  const [original, source] = useState(false)
  const [run, replay] = useState(0)
  const [limit, setLimit] = useState(text.length)
  const streaming = limit < text.length
  const locale = zh ? 'zh-CN' : 'en'
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!streaming) return
    const timer = setInterval(
      () => setLimit((p) => Math.min(p + Math.ceil(text.length / 140), text.length)),
      34
    )
    return () => clearInterval(timer)
  }, [streaming, text])
  return (
    <article className="ob-sample" data-example={item.id}>
      <div className="ob-question">{item.ask[zh ? 1 : 0]}</div>
      <div className="ob-meta">
        <span className="ob-author">
          <Mark />
          OpenBlocks
        </span>
        <div className="ob-tools">
          <button
            type="button"
            data-action="replay"
            onClick={() => {
              source(false)
              if (streaming) setLimit(text.length)
              else {
                setError(false)
                setLimit(0)
                replay((n) => n + 1)
              }
            }}
          >
            <Icon name={streaming ? 'stop' : 'replay'} />
            {streaming ? (zh ? '显示全部' : 'Finish') : zh ? '流式回放' : 'Replay'}
          </button>
          <button
            type="button"
            aria-pressed={original}
            data-action="source"
            onClick={() => source(!original)}
          >
            <Icon name="code" />
            {original ? (zh ? '预览' : 'Preview') : zh ? '源码' : 'Source'}
          </button>
        </div>
      </div>
      {original && (
        <pre className="ob-original" tabIndex={0}>
          <code>{text}</code>
        </pre>
      )}
      <div hidden={original}>
        <OpenBlocks
          className="ob-answer"
          content={text.slice(0, limit)}
          messageId={item.id + '-' + run}
          locale={locale}
          streaming={streaming}
          theme={theme}
          onError={() => setError(true)}
        />
        {error && (
          <div role="status">
            {zh
              ? '这段内容未能运行，可查看源码或重新回放。'
              : 'Try replaying the message or inspect the source.'}
          </div>
        )}
      </div>
    </article>
  )
}

export const Welcome = () => {
  const mobile = useIsMobile()
  const zh = useSettings((s) => s.locale === 'zh-CN')
  const theme = useTheme()
  const gallery = useBlocks((s) => s.gallery)
  const [index, select] = useState(() =>
    Math.max(
      0,
      examples.findIndex((item) => location.hash === '#' + item.id)
    )
  )
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const chooseFromLink = () => {
      const next = examples.findIndex((item) => location.hash === '#' + item.id)
      if (next >= 0) {
        select(next)
        showGallery(true)
      }
    }
    addEventListener('hashchange', chooseFromLink)
    return () => removeEventListener('hashchange', chooseFromLink)
  }, [])
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
  }, [index, gallery])
  const toggle = () => showGallery(!gallery)
  const label = zh ? '切换主题' : 'Switch theme'
  return (
    <div className="ob-chat">
      <header className="ob-top">
        {mobile ? <MobileHeader /> : null}
        <div className="ob-title">
          <Mark />
          <span>OpenBlocks UI</span>
        </div>
        <div className="ob-tools">
          <button
            type="button"
            aria-label="Language"
            onClick={() => setLocale(zh ? 'en-US' : 'zh-CN')}
          >
            {zh ? 'EN' : '中文'}
          </button>
          <button
            type="button"
            aria-label={label}
            title={label}
            onClick={() => setThemePreference(theme === 'dark' ? 'light' : 'dark')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <button type="button" className="ob-switch" data-action="chat" onClick={toggle}>
            <Icon name="chat" />
            {gallery ? (zh ? '新对话' : 'New chat') : zh ? '离线示例' : 'Examples'}
          </button>
        </div>
      </header>
      {gallery ? (
        <div className="ob-history" ref={scroll}>
          <div className="ob-thread">
            <nav className="ob-samples" aria-label={zh ? '离线示例' : 'Offline samples'}>
              <span>{zh ? '离线示例' : 'Examples'}</span>
              {examples.map((ex, i) => (
                <button
                  type="button"
                  key={ex.id}
                  data-choose={ex.id}
                  aria-pressed={index === i}
                  onClick={() => {
                    select(i)
                    history.replaceState(null, '', '#' + ex.id)
                  }}
                >
                  {ex.tab[zh ? 1 : 0]}
                </button>
              ))}
            </nav>
            <Sample key={index + '-' + zh} index={index} zh={zh} />
            <footer>
              <span>
                {zh ? '查看源码，了解这条回答的写法。' : 'Choose Source to see the full reply.'}
              </span>
              <button type="button" onClick={toggle}>
                {zh ? '用自己的模型对话' : 'Chat with your model'}　→
              </button>
            </footer>
          </div>
        </div>
      ) : (
        <div className="ob-live">
          <div className="ob-greeting">
            <Mark />
            <h1>{zh ? '想一起试试什么？' : 'What would you like to explore?'}</h1>
          </div>
          <ChatInput sessionId={null} />
          <p>
            {zh
              ? '浏览器直连所选服务商，可能产生费用。请使用限额测试密钥。'
              : 'Your browser connects directly to your provider. Use a restricted test key. Charges may apply.'}
          </p>
          <button type="button" className="ob-back" onClick={toggle}>
            {zh ? '体验离线示例' : 'Explore offline examples'}
          </button>
        </div>
      )}
    </div>
  )
}
