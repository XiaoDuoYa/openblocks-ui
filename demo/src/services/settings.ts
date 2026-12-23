import { create } from 'zustand'
import { destination, type Connection } from './api/connection.js'
import { clearLocal, restore, saveLocal, STORAGE } from './api/remember.js'
import type { TtsVoice } from './api/speech.js'
import { normalizeLocation, type UserLocation } from './location.js'

export type Locale = 'zh-CN' | 'en-US'

/** 主题偏好；默认跟随系统 */
export type ThemePreference = 'light' | 'dark' | 'system'

/** 连接默认只在当前页面使用。用户可按接口单独选择记住密钥。 */
type Settings = {
  // Only native DeepSeek features can read apiKey.
  apiKey: string | null
  connection: Connection | null
  remembered: Connection[]
  locale: Locale
  themePreference: ThemePreference
  location: UserLocation | null
  ttsVoice: TtsVoice
  thinking: boolean
  search: boolean
  siderCollapsed: boolean
}

const KEYS = {
  locale: 'openblocks-chat:locale',
  location: 'openblocks-chat:location',
  themePreference: 'openblocks-chat:theme-preference',
  ttsVoice: 'openblocks-chat:tts-voice',
  thinking: 'openblocks-chat:thinking',
  search: 'openblocks-chat:search',
  siderCollapsed: 'openblocks-chat:sider-collapsed',
} as const

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, value)
    }
  } catch {
    // 存储不可用时只在内存中生效
  }
}

/** 位置选择模式跟随浏览器语言，与应用内选择的界面语言无关。 */
export const isChineseBrowser = (): boolean =>
  (typeof navigator === 'undefined' ? 'zh' : navigator.language).toLowerCase().startsWith('zh')

const initialLocale = (): Locale => {
  const lang = new URLSearchParams(location.search).get('lang')
  if (lang === 'zh' || lang === 'zh-CN') return 'zh-CN'
  if (lang === 'en' || lang === 'en-US') return 'en-US'
  const saved = read(KEYS.locale)
  if (saved === 'zh-CN' || saved === 'en-US') {
    return saved
  }
  return 'en-US'
}

const initialLocation = (): UserLocation | null => {
  try {
    const location = normalizeLocation(JSON.parse(read(KEYS.location) ?? 'null'))
    if (!location) {
      return null
    }
    return isChineseBrowser()
      ? location.region === 'CN' && location.province
        ? location
        : null
      : { region: location.region }
  } catch {
    return null
  }
}

/** 未保存过时跟随系统 */
const initialThemePreference = (): ThemePreference => {
  const saved = read(KEYS.themePreference)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

/** 未保存过时使用服务端默认音色 stella（海星） */
const initialTtsVoice = (): TtsVoice => (read(KEYS.ttsVoice) === 'tide' ? 'tide' : 'stella')

export const useSettings = create<Settings>(() => ({
  apiKey: null,
  connection: null,
  remembered: [],
  locale: initialLocale(),
  location: initialLocation(),
  themePreference: initialThemePreference(),
  ttsVoice: initialTtsVoice(),
  thinking: read(KEYS.thinking) === 'true',
  search: read(KEYS.search) === 'true',
  siderCollapsed: read(KEYS.siderCollapsed) !== 'false',
}))

export const setLocale = (locale: Locale) => {
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang')
    history.replaceState(null, '', url.href)
  }
  write(KEYS.locale, locale)
  useSettings.setState({ locale })
}

export const setLocation = (value: UserLocation | null) => {
  const location = normalizeLocation(value)
  write(KEYS.location, location ? JSON.stringify(location) : null)
  useSettings.setState({ location })
}

export const setThemePreference = (themePreference: ThemePreference) => {
  write(KEYS.themePreference, themePreference)
  useSettings.setState({ themePreference })
}

export const setTtsVoice = (ttsVoice: TtsVoice) => {
  write(KEYS.ttsVoice, ttsVoice)
  useSettings.setState({ ttsVoice })
}

function applyConnection(connection: Connection | null, remembered: Connection[]) {
  useSettings.setState({
    connection,
    remembered,
    apiKey: connection?.provider === 'deepseek' ? connection.key : null,
  })
}

export async function restoreConnections() {
  try {
    const { active, choices } = await restore()
    if (!useSettings.getState().connection) applyConnection(active, choices)
  } catch {
    /* Disabled storage or a lost device key must not block the demo. */
  }
}

export async function setConnection(next: Connection | null, remember = false) {
  const { remembered } = useSettings.getState()
  if (!next) {
    try {
      clearLocal()
    } catch {
      if (remembered.length) throw Error('storage')
    }
    applyConnection(null, [])
    return
  }
  try {
    await saveLocal(next, remember)
  } catch {
    if (remember || remembered.length) throw Error('storage')
  }
  const rest = remembered.filter((profile) => destination(profile) !== destination(next))
  applyConnection(next, remember ? [next, ...rest] : rest)
}

// Clearing keys in one tab also disconnects remembered keys in other tabs.
// A storage event can never silently select another endpoint.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE && event.key !== null) return
  const { connection, remembered } = useSettings.getState()
  if (!remembered.length) return
  applyConnection(
    connection && remembered.some((c) => destination(c) === destination(connection))
      ? null
      : connection,
    []
  )
})

export const setThinking = (thinking: boolean) => {
  write(KEYS.thinking, String(thinking))
  useSettings.setState({ thinking })
}

export const setSearch = (search: boolean) => {
  write(KEYS.search, String(search))
  useSettings.setState({ search })
}

export const setSiderCollapsed = (siderCollapsed: boolean) => {
  write(KEYS.siderCollapsed, String(siderCollapsed))
  useSettings.setState({ siderCollapsed })
}
