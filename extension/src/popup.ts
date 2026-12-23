import { known, origin, sites, key, scriptId, settings, type Settings } from './sites'
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T
const toggle = $<HTMLInputElement>('enable')
const zh = navigator.language.startsWith('zh')
const say = (c: string, e: string) => (zh ? c : e)
document.documentElement.lang = zh ? 'zh-CN' : 'en'
document.querySelectorAll<HTMLElement>('[data-en]').forEach((el) => {
  if (!zh) el.textContent = el.dataset.en!
})
async function start() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = new URL(tab?.url || 'about:blank'),
    host = url.host
  if (!tab?.id || url.protocol !== 'https:' || !known(host)) return
  const tabId = tab.id,
    match = origin(host),
    id = scriptId(host)
  const config = await settings(host)
  $('site').textContent = sites[host].name
  $('unsupported').hidden = true
  toggle.disabled = false
  $('auto').hidden = !sites[host].auto
  function show() {
    toggle.checked = config.enabled
    $<HTMLFieldSetElement>('modes').disabled = !config.enabled
    for (const input of document.querySelectorAll<HTMLInputElement>('input[name=mode]'))
      input.checked = input.value === config.mode
  }
  show()
  toggle.onchange = async () => {
    const enabled = toggle.checked
    toggle.disabled = true
    try {
      if (enabled) {
        if (!(await chrome.permissions.request({ origins: [match] }))) throw Error('permission')
        if (!(await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length)
          await chrome.scripting.registerContentScripts([
            {
              id,
              js: ['content.js'],
              matches: [match],
              runAt: 'document_idle',
              persistAcrossSessions: true,
            },
          ])
        await chrome.storage.local.set({ [key(host)]: { ...config, enabled: true } })
        await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] })
      } else {
        await chrome.storage.local.set({ [key(host)]: { ...config, enabled: false } })
        await chrome.scripting.unregisterContentScripts({ ids: [id] }).catch(() => {})
        await chrome.permissions.remove({ origins: [match] })
      }
      config.enabled = enabled
      $('status').textContent = ''
    } catch {
      if (enabled) {
        await chrome.scripting.unregisterContentScripts({ ids: [id] }).catch(() => {})
        await chrome.storage.local.remove(key(host))
        await chrome.permissions.remove({ origins: [match] }).catch(() => {})
      }
      $('status').textContent = say(
        '未能切换，请刷新网页并检查网站权限。',
        'Check site access and reload this tab.',
      )
    } finally {
      toggle.disabled = false
      show()
    }
  }
  $('modes').onchange = async (e) => {
    config.mode = (e.target as HTMLInputElement).value as Settings['mode']
    await chrome.storage.local.set({ [key(host)]: config })
    show()
  }
}
start().catch(() => {
  $('status').textContent = say('未能读取设置。', 'Settings unavailable.')
})
