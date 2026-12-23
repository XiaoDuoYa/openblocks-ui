import { useEffect, useRef, useState } from 'react'
import { useTranslate } from '../../i18n/index.js'
import { useSettings, setConnection } from '../../services/settings.js'
import { ApiError, verifyApiKey } from '../../services/api/client.js'
import { listModels } from '../../services/api/compatible.js'
import {
  connection,
  compatible,
  providers,
  loopback,
  type Connection,
  type Provider,
  type Protocol,
} from '../../services/api/connection.js'
import { useChatStore, newChat } from '../../services/chat/store.js'
import { stopReadAloud } from '../../services/speech/readAloud.js'
import { closeSettings } from './settingsDialogState.js'
import './connection.css'

export const ApiKeyField = () => {
  const t = useTranslate()
  const zh = useSettings((s) => s.locale === 'zh-CN')
  const say = (cn: string, en: string) => (zh ? cn : en)
  const saved = useSettings((s) => s.connection)
  const profiles = useSettings((s) => s.remembered)
  const [remember, rememberKey] = useState(
    () => !!saved && profiles.some((c) => c.route === saved.route)
  )
  const active = useChatStore((s) => (s.activeId ? s.sessionCache[s.activeId] : null))
  const busy = useChatStore((s) => Object.keys(s.streaming).length > 0)
  const [provider, select] = useState<Provider>(saved?.provider ?? 'deepseek')
  const [protocol, format] = useState<Protocol>(saved?.protocol ?? 'deepseek')
  const [base, host] = useState(saved?.baseURL ?? providers.deepseek.url)
  const [model, choose] = useState<string>(saved?.model ?? providers.deepseek.model)
  const [key, enter] = useState('')
  const [options, models] = useState<string[]>([])
  const [error, report] = useState('')
  const [working, pending] = useState(false)
  const controller = useRef<AbortController>()
  const custom = provider === 'custom'
  const native = provider === 'deepseek'
  const matches = (c: Connection) =>
    provider === c.provider && base === c.baseURL && protocol === c.protocol
  const same = saved && matches(saved) ? saved : profiles.find(matches)
  const storageError = say(
    '浏览器未能更新本地密钥。请检查网站存储权限，或取消勾选后重试。',
    'Could not update saved keys. Check site storage permissions or uncheck Remember and retry.'
  )
  let local = false
  try {
    local = custom && loopback(new URL(base))
  } catch {
    /* An incomplete URL is normal during entry. */
  }
  useEffect(() => () => controller.current?.abort(), [])
  const reset = () => {
    enter('')
    models([])
    report('')
    rememberKey(false)
  }
  function useProfile(profile: Connection) {
    reset()
    select(profile.provider)
    host(profile.baseURL)
    format(profile.protocol)
    choose(profile.model)
    rememberKey(profiles.some((c) => c.route === profile.route))
  }
  function changeProvider(next: Provider) {
    const profile = saved?.provider === next ? saved : profiles.find((c) => c.provider === next)
    if (profile) {
      useProfile(profile)
      return
    }
    const preset = providers[next]
    reset()
    select(next)
    format(preset.protocol)
    host(preset.url)
    choose(preset.model)
  }
  async function submit(list = false) {
    if (busy || working) return
    const ctrl = new AbortController()
    controller.current = ctrl
    pending(true)
    report('')
    const timer = window.setTimeout(() => ctrl.abort('timeout'), 15000)
    try {
      const next = await connection({
        provider,
        model: list ? 'list-models' : model,
        baseURL: base,
        protocol,
        key: key || same?.key || '',
      })
      if (list) {
        const items = await listModels(next, ctrl.signal)
        if (!items.length) throw Error('empty')
        models(items)
        if (!items.includes(model)) choose(items[0])
        return
      }
      if (native && next.key !== saved?.key) await verifyApiKey(next.key, ctrl.signal)
      if (ctrl.signal.aborted) return
      if (Object.keys(useChatStore.getState().streaming).length) return
      stopReadAloud()
      await setConnection(next, remember)
      if (active && !compatible(active.destination, next)) newChat()
      closeSettings()
    } catch (e) {
      if (ctrl.signal.aborted && ctrl.signal.reason !== 'timeout') return
      const reason = e instanceof Error ? e.message : ''
      if (reason === 'storage') report(storageError)
      else if (reason === 'key') report(t('apiKeyInvalid'))
      else if (reason === 'model') report(say('请输入有效的模型 ID。', 'Enter a valid model ID.'))
      else if (e instanceof TypeError || ['url', 'https', 'protocol'].includes(reason))
        report(
          say(
            '请输入对应格式的 HTTPS 接口地址，不包含密钥、参数或片段。',
            'Use an HTTPS base URL matching the API format, without credentials, query or fragment.'
          )
        )
      else if (e instanceof ApiError && [401, 403].includes(e.status ?? 0)) report(t('apiKeyInvalid'))
      else if (list)
        report(
          say(
            '没有取到模型列表，可手动填写模型 ID。请检查服务是否允许浏览器访问。',
            'Could not load models. Enter a model ID manually and check browser access.'
          )
        )
      else report(t('providerNetwork'))
    } finally {
      window.clearTimeout(timer)
      pending(false)
    }
  }
  const status = say(
    remember ? '共用设备请勿勾选，本机用户可使用已保存的密钥。' : '仅在当前页面使用，刷新即清除。',
    remember
      ? 'Anyone using this browser profile can use the saved key.'
      : 'This key clears on reload.'
  )
  return (
    <form
      className="ob-connect"
      data-connection=""
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <fieldset disabled={working || busy}>
        <div role="radiogroup" aria-label={say('服务商', 'Provider')} className="ob-providers">
          {(Object.keys(providers) as Provider[]).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="provider"
                value={id}
                checked={provider === id}
                onChange={() => changeProvider(id)}
              />
              <span>{id === 'custom' ? say('自定义', 'Custom') : providers[id].name}</span>
            </label>
          ))}
        </div>
        {custom && profiles.some((c) => c.provider === 'custom') && (
          <label>
            <span>{say('已保存的接口', 'Saved endpoints')}</span>
            <select
              name="saved"
              value={profiles.findIndex(matches)}
              onChange={(e) => {
                const choice = profiles[Number(e.target.value)]
                if (choice) useProfile(choice)
                else {
                  reset()
                  host('')
                  choose('')
                }
              }}
            >
              <option value="-1">{say('新接口', 'New endpoint')}</option>
              {profiles.map(
                (c, i) =>
                  c.provider === 'custom' && (
                    <option key={c.route} value={i}>
                      {c.baseURL} · {c.protocol}
                    </option>
                  )
              )}
            </select>
          </label>
        )}
        {custom && (
          <>
            <label>
              <span>{say('接口格式', 'API format')}</span>
              <select
                name="protocol"
                value={protocol}
                onChange={(e) => {
                  reset()
                  format(e.target.value as Protocol)
                }}
              >
                <option value="chat">OpenAI Chat Completions</option>
                <option value="messages">Anthropic Messages</option>
              </select>
            </label>
            <label>
              <span>Base URL</span>
              <input
                name="base"
                autoComplete="off"
                spellCheck={false}
                type="url"
                value={base}
                onChange={(e) => {
                  reset()
                  host(e.target.value)
                }}
                placeholder="https://your-provider.example/v1"
              />
            </label>
          </>
        )}
        <label>
          <span>API Key{local ? say('（可选）', ' (optional)') : ''}</span>
          <input
            key={provider + protocol}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={key}
            onChange={(e) => {
              if (!key && same && e.target.value) rememberKey(false)
              enter(e.target.value)
              report('')
              models([])
            }}
            placeholder={
              same
                ? say('已配置，留空继续使用', 'Leave blank to keep this key')
                : say('粘贴服务商的密钥', 'Enter your provider key')
            }
          />
        </label>
        <div className="ob-select-model">
          <label>
            <span>{say('模型 ID', 'Model ID')}</span>
            {native ? (
              <select name="model" value={model} onChange={(e) => choose(e.target.value)}>
                <option value="deepseek-flash">deepseek-flash</option>
                <option value="deepseek-v4-pro">deepseek-v4-pro</option>
              </select>
            ) : (
              <input
                name="model"
                autoComplete="off"
                spellCheck={false}
                value={model}
                list="ob-model-ids"
                placeholder={say('输入模型名称', 'Enter a model ID')}
                onChange={(e) => choose(e.target.value)}
              />
            )}
          </label>
          {!native && (
            <button type="button" onClick={() => void submit(true)}>
              {say('获取列表', 'List models')}
            </button>
          )}
          <datalist id="ob-model-ids">
            {options.map((id) => (
              <option key={id} value={id} />
            ))}
          </datalist>
        </div>
        {options.length > 0 && (
          <small role="status">
            {say(
              '已获取 ' + options.length + ' 个模型。可在上方输入框选择或搜索。',
              options.length + ' models available. Choose or type above.'
            )}
          </small>
        )}
        <label className="ob-remember">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(e) => rememberKey(e.target.checked)}
          />
          <span>{say('在此设备记住密钥', 'Remember key on this device')}</span>
        </label>
        <small>
          {status}{' '}
          {custom
            ? say('只连接可信任的接口。', 'Use an endpoint you trust.')
            : zh
              ? '直连 ' + new URL(base).hostname + '。'
              : 'Connects directly to ' + new URL(base).hostname + '.'}{' '}
          {say('服务商可能收费。', 'Provider charges may apply.')}
        </small>
        {active && (
          <small>
            {say(
              '切换服务商会开启新对话，保留原记录。',
              'Changing providers starts a new chat. Previous conversations stay on this device.'
            )}
          </small>
        )}
        {busy && (
          <small>
            {say('请先停止正在生成的回答。', 'Stop the current reply before switching models.')}
          </small>
        )}
        {error && <div role="alert">{error}</div>}
        <div className="ob-connection-actions">
          {(saved || profiles.length > 0) && (
            <button
              type="button"
              onClick={async () => {
                stopReadAloud()
                try {
                  await setConnection(null)
                  closeSettings()
                } catch {
                  report(storageError)
                }
              }}
            >
              {profiles.length > 1 || profiles.some((c) => c.route !== saved?.route)
                ? say('清除全部密钥', 'Clear all keys')
                : say('清除密钥', 'Clear key')}
            </button>
          )}
          <button type="submit">
            {working
              ? t('apiKeyVerifying')
              : saved
                ? say('保存设置', 'Save changes')
                : say('连接模型', 'Connect model')}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
