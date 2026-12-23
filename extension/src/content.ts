import { createRenderer } from '../../src/web/index.js'
import { limits, type Transport } from '../../src/core/index.js'
import { getComposerPrompt } from '../../src/prompt/index.js'
import { sites, known, key, settings, normalize, type Settings, type Site } from './sites'

const zh = navigator.language.startsWith('zh')
const l = (cn: string, en: string) => (zh ? cn : en)
const marker = '[OpenBlocks v1]'
const prompt = getComposerPrompt(navigator.language)

function bridge(): Transport {
  const target = chrome.runtime.getURL('bridge.html')
  const iframe = document.createElement('iframe')
  iframe.hidden = true
  iframe.style.display = 'none'
  const pair = new MessageChannel()
  iframe.onload = () =>
    iframe.contentWindow?.postMessage(
      'openblocks:connect',
      new URL(target).origin === 'null'
        ? target.split('/').slice(0, 3).join('/')
        : new URL(target).origin,
      [pair.port2],
    )
  iframe.src = target
  document.body.append(iframe)
  return {
    send: (message) => pair.port1.postMessage(message),
    listen(receive, fail) {
      pair.port1.onmessage = (e) => (e.data.failed ? fail() : receive(e.data))
      iframe.onerror = fail
    },
    close() {
      pair.port1.close()
      iframe.remove()
    },
  }
}

type Input = HTMLTextAreaElement | HTMLElement
const draft = (el: Input) => (el instanceof HTMLTextAreaElement ? el.value : el.innerText)
const hasQuestion = (text: string) => text.replace(/[\s\u200b-\u200d\ufeff]/g, '').length > 0
function enhance(el: Input, manual: boolean) {
  const text = draft(el)
  if (!hasQuestion(text)) return false
  const suffix = '\n\n' + prompt
  if (el instanceof HTMLTextAreaElement) {
    if (el.disabled || el.readOnly) return false
    const clean =
      text === prompt ? '' : text.endsWith('\n\n' + prompt) ? text.slice(0, -prompt.length - 2) : null
    if (text.includes(marker) && (!manual || clean === null)) return false
    const value = clean ?? text + suffix
    if (el.maxLength >= 0 && value.length > el.maxLength) return false
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    if (manual) el.focus()
    return true
  }
  if (!manual || !el.isContentEditable || text.includes(marker)) return false
  el.focus()
  const selection = getSelection(),
    range = document.createRange()
  range.selectNodeContents(el)
  range.collapse(false)
  selection?.removeAllRanges()
  selection?.addRange(range)
  return document.execCommand('insertText', false, suffix)
}
// A finished answer may be re-highlighted as one element per line. Reading
// textContent alone in that case can extend a leading // comment over the
// whole program. innerText is also unreliable on our hidden source nodes.
function codeText(code: Element) {
  const lines = 'div,li,.line,.token-line,[data-line]'
  if (!code.querySelector('br,' + lines)) return code.textContent || ''
  let text = ''
  let boundary = false
  const append = (part: string) => {
    if (!part) return
    if (boundary && text && !text.endsWith('\n') && !part.startsWith('\n')) text += '\n'
    text += part
    boundary = false
  }
  function walk(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      append(node.textContent || '')
      return
    }
    if (!(node instanceof Element)) return
    if (node.localName === 'br') {
      append('\n')
      return
    }
    if (node.matches('.line-number,.linenumber,.hljs-ln-numbers,[data-line-number-gutter]')) return
    const line = node.matches(lines)
    if (line) boundary = true
    node.childNodes.forEach(walk)
    if (line) boundary = true
  }
  code.childNodes.forEach(walk)
  return text
}
// Place the preview beside the complete code card, outside its toolbar,
// copy/download controls, dark surface and overflow clipping. Never replace
// the answer itself or a container with multiple code samples or prose.
function sourceContainer(pre: HTMLElement, owner: Element, host: Site) {
  let result = pre
  const config = sites[host]
  const selector = 'codeShell' in config ? config.codeShell : '.md-code-block'
  for (let el = pre.parentElement; el && el !== owner; el = el.parentElement) {
    if (!el.matches(selector)) continue
    if (el.querySelectorAll('pre').length !== 1) break
    if (
      [...el.querySelectorAll('p,ul,blockquote,h1,h2,h3')].some(
        (n) => !pre.contains(n) && !n.closest('.code-block-decoration'),
      )
    )
      break
    result = el
  }
  return result
}

function sources(owner: Element, host: Site) {
  return [...owner.querySelectorAll<HTMLElement>('pre')]
    .flatMap((pre) => {
      const code = pre.querySelector('code') ?? pre
      const source = codeText(code)
      const info = [pre, code, pre.parentElement].some(
        (el) =>
          el?.classList.contains('language-openblocks') ||
          el?.getAttribute('data-language') === 'openblocks' ||
          el?.getAttribute('lang') === 'openblocks',
      )
      if (!info && !/^\s*\/\/ @openblocks\s*\n/.test(source)) return []
      const wrapper = sourceContainer(pre, owner, host)
      return [{ wrapper, source }]
    })
    .slice(0, limits.blocks)
}
function theme(el: Element): 'light' | 'dark' {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor.match(/^rgb\((\d+), (\d+), (\d+)\)/)
    if (c)
      return Number(c[1]) * 0.21 + Number(c[2]) * 0.72 + Number(c[3]) * 0.07 < 137 ? 'dark' : 'light'
  }
  return matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'
}

// Preserve the host's original inline style, including priority, through
// preview/source switches, syntax highlighting clones and site disable.
function showSource(el: HTMLElement, show: boolean, release = false) {
  if (el.dataset.obDisplay === undefined) {
    el.dataset.obDisplay = el.style.display
    el.dataset.obPriority = el.style.getPropertyPriority('display')
  }
  if (show) el.style.setProperty('display', el.dataset.obDisplay, el.dataset.obPriority || '')
  else el.style.setProperty('display', 'none', 'important')
  if (release) {
    delete el.dataset.obDisplay
    delete el.dataset.obPriority
  }
}

// A DOM snapshot has no fence-close event. While the host explicitly reports
// generation, a long pause is still a draft. A page-wide stop button belongs
// only to the newest answer, never to earlier responses in history.
function generating(owner: Element, latest: Element | undefined) {
  if (owner.closest('[data-is-streaming="true"],[aria-busy="true"]')) return true
  if (!latest || !owner.contains(latest)) return false
  const stop = document.querySelector(
    'button[data-test-id="stop-button"],button[data-testid="stop-button"],button.send-button.stop,button[aria-label="Stop response" i],button[aria-label="停止回答"],button[aria-label="停止生成"]',
  )
  return !!stop?.getClientRects().length
}

function answer(owner: Element) {
  const slots = new Map<string, { mount: HTMLElement; box: HTMLElement; raw: HTMLElement }>()
  const renderer = createRenderer({
    transport: bridge,
    theme: theme(owner),
    locale: zh ? 'zh-CN' : 'en',
  })
  let signature = '',
    streaming = false,
    settle = 0
  function remove(id: string) {
    const slot = slots.get(id)
    if (!slot) return
    showSource(slot.raw, true, true)
    slot.box.remove()
    slots.delete(id)
  }
  function update(items: ReturnType<typeof sources>, busy: boolean) {
    let moved = false
    for (const [index, { wrapper }] of items.entries()) {
      const id = 'b' + index
      const current = slots.get(id)
      if (current?.raw === wrapper && current.box.isConnected) continue
      // Replacing syntax-highlighted siblings should leave a focused iframe
      // mounted. Retarget the Source button instead of recreating the frame.
      if (current && current.box.isConnected && current.box.nextElementSibling === wrapper) {
        showSource(current.raw, true, true)
        current.raw = wrapper
        showSource(wrapper, current.mount.hidden)
        continue
      }
      remove(id)
      moved = true
      const box = document.createElement('div'),
        head = document.createElement('div'),
        mount = document.createElement('div'),
        swap = document.createElement('button')
      box.dataset.openblocksExtension = ''
      box.style.cssText = 'display:block;max-width:100%;min-width:0;margin:12px 0'
      head.style.cssText =
        'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;opacity:.8;font:500 12px system-ui'
      head.textContent = 'OpenBlocks'
      swap.type = 'button'
      swap.style.cssText =
        'font:inherit;color:inherit;cursor:pointer;background:none;border:0;padding:5px 8px'
      const slot = { mount, box, raw: wrapper }
      const toggle = (source: boolean) => {
        swap.textContent = source ? l('交互', 'Preview') : l('源码', 'Source')
        showSource(slot.raw, source)
        mount.hidden = source
      }
      swap.onclick = () => toggle(!mount.hidden)
      toggle(false)
      head.append(swap)
      box.append(head, mount)
      wrapper.before(box)
      slots.set(id, slot)
    }
    for (const id of slots.keys()) if (!items[Number(id.slice(1))]) remove(id)
    const blocks = items.map(({ source }, i) => ({
      id: 'b' + i,
      code: source.slice(0, limits.characters + 1),
    }))
    const next = JSON.stringify(blocks)
    renderer.appearance({ theme: theme(owner) })
    const changed = moved || next !== signature
    if (!changed && streaming === busy) return
    const finished = streaming && !busy
    streaming = busy
    signature = next
    const host = (id: string) => slots.get(id)?.mount
    clearTimeout(settle)
    if (changed)
      renderer.update(
        blocks.map((b) => ({ ...b, pending: true })),
        host,
      )
    if (!busy) {
      // Allow the site's final highlighter pass. On sites without a stream
      // signal, keep showing closed subtrees through short gaps in delivery.
      settle = window.setTimeout(() => renderer.update(blocks, host), finished ? 150 : 2500)
    }
  }
  return {
    update,
    dispose() {
      clearTimeout(settle)
      renderer.dispose()
      for (const id of slots.keys()) remove(id)
    },
  }
}

function start(host: Site) {
  const site = sites[host]
  let config: Settings,
    control: HTMLDivElement | undefined,
    editor: Input | undefined,
    scanTimer = 0
  const groups = new Map<Element, ReturnType<typeof answer>>()
  const updates = new MutationObserver(schedule)
  function find() {
    return [...document.querySelectorAll<HTMLElement>(site.composer)].find((e) => {
      if (e.closest('form[role=search],[aria-hidden=true],[inert]')) return false
      const r = e.getBoundingClientRect()
      const style = getComputedStyle(e)
      return (
        r.width > 1 &&
        r.height > 1 &&
        r.right > 0 &&
        r.left < innerWidth &&
        style.visibility !== 'hidden' &&
        style.opacity !== '0'
      )
    })
  }
  function position() {
    if (!control || !editor || !config.enabled) return
    const r = editor.getBoundingClientRect()
    const gemini = host === 'gemini.google.com'
    control.style.left = Math.max(4, Math.min(innerWidth - 154, r.right - (gemini ? 10 : 146))) + 'px'
    control.style.top = Math.max(4, r.top - (gemini ? 58 : 39)) + 'px'
    control.hidden = r.bottom < 0 || r.top >= innerHeight
  }
  function compose(input: Input) {
    editor = input
    const div = document.createElement('div'),
      shadow = div.attachShadow({ mode: 'open' })
    div.style.cssText = 'position:fixed;z-index:10000;line-height:1'
    div.dataset.openblocksPrompt = ''
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.style.cssText =
      'font:500 12px/18px system-ui;min-height:30px;border:1px solid #8885;box-shadow:0 2px 6px #0001;border-radius:18px;padding:5px 12px;color:inherit;background:var(--ob-button);cursor:pointer'
    let hint = ''
    const label = () => {
      const text = draft(input)
      const included = text.includes(marker)
      if (hasQuestion(text)) hint = ''
      const next =
        hint ||
        (included ? '✓ ' : config.mode === 'auto' ? l('自动 · ', 'Auto · ') : '+ ') + 'OpenBlocks'
      if (btn.textContent !== next) btn.textContent = next
      btn.title = included
        ? l('已添加，检查输入框中的指令', 'Instructions in the composer')
        : l('加入交互式回答提示词', 'Insert instructions for interactive answers')
    }
    btn.onmousedown = (e) => e.preventDefault()
    btn.onclick = () => {
      if (!hasQuestion(draft(input))) {
        hint = l('先输入问题', 'Type a question first')
        input.focus()
        label()
        return
      }
      if (enhance(input, true)) label()
      else if (!draft(input).includes(marker)) btn.textContent = l('请检查输入框', 'Check composer')
    }
    const dark = theme(input) === 'dark'
    div.style.setProperty('--ob-button', dark ? '#232326' : '#fff')
    div.style.color = dark ? '#fafafd' : '#292934'
    shadow.append(btn)
    document.body.append(div)
    control = div
    label()
    return label
  }
  let refresh: (() => void) | undefined
  function scan() {
    scanTimer = 0
    if (!config.enabled) return
    const input = config.mode === 'render' ? undefined : find()
    if (input !== editor || !control?.isConnected) {
      control?.remove()
      editor = input
      refresh = input ? compose(input) : undefined
    }
    // Rich-text editors often clear after send through a DOM update only.
    refresh?.()
    position()
    const live = new Map<Element, ReturnType<typeof sources>>()
    const roots = document.querySelectorAll(site.assistant)
    for (const root of roots) {
      if (
        root.closest(
          '[data-message-author-role=user],[data-role=user],.ds-message--user,.ds-message--user-message',
        ) ||
        root.parentElement?.closest(site.assistant)
      )
        continue
      const items = sources(root, host)
      if (!items.length) continue
      // Keep the conversation boundary when only the Markdown body changes.
      // Source discovery stays confined to the same assistant-only nodes.
      const owner = site.name === 'DeepSeek' ? (root.closest('.ds-message') ?? root) : root
      live.set(owner, [...(live.get(owner) ?? []), ...items].slice(0, limits.blocks))
    }
    for (const [owner, items] of live) {
      if (!groups.has(owner)) groups.set(owner, answer(owner))
      groups.get(owner)!.update(items, generating(owner, roots[roots.length - 1]))
    }
    for (const [root, group] of groups)
      if (!live.has(root)) {
        group.dispose()
        groups.delete(root)
      }
  }
  function schedule() {
    if (!scanTimer && config?.enabled) scanTimer = window.setTimeout(scan, 65)
  }
  function beforeSend(e: Event) {
    if (
      !e.isTrusted ||
      !config?.enabled ||
      config.mode !== 'auto' ||
      !site.auto ||
      !editor?.isConnected
    )
      return
    if (e instanceof KeyboardEvent) {
      if (
        e.key !== 'Enter' ||
        e.shiftKey ||
        e.altKey ||
        e.keyCode === 229 ||
        e.isComposing ||
        e.target !== editor
      )
        return
    } else if (e.type === 'click') {
      if (!site.send || !(e.target instanceof Element) || !e.target.closest(site.send)) return
      const form = editor.closest('form')
      if (form && !form.contains(e.target)) return
    } else if (!(e.target instanceof HTMLFormElement) || !e.target.contains(editor)) return
    enhance(editor, false)
    refresh?.()
  }
  function configure(next?: Settings) {
    config = next ?? { enabled: false, mode: 'manual' }
    updates.disconnect()
    control?.remove()
    control = undefined
    editor = undefined
    refresh = undefined
    if (config.enabled) {
      updates.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          'class',
          'data-theme',
          'data-is-streaming',
          'aria-busy',
          'aria-label',
          'hidden',
        ],
      })
      schedule()
    } else {
      for (const g of groups.values()) g.dispose()
      groups.clear()
    }
  }
  for (const k of ['keydown', 'click', 'submit']) addEventListener(k, beforeSend, true)
  addEventListener(
    'input',
    (e) => {
      if (e.target === editor) refresh?.()
    },
    true,
  )
  addEventListener('resize', position)
  addEventListener('scroll', position, true)
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && key(host) in changes) configure(normalize(changes[key(host)]?.newValue))
  })
  void settings(host).then(configure)
}
const own = globalThis as typeof globalThis & { __openblocksActive?: boolean }
if (!own.__openblocksActive && known(location.host)) {
  own.__openblocksActive = true
  start(location.host)
}
