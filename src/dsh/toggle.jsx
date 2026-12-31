/** Composer-dock switch backed by the Host configuration form. */
import { useState } from 'react'
import { STYLES } from './styles.js'

const UNAVAILABLE = { status: 'unavailable', writable: false, value: undefined }
const useFallbackConfig = (selector) => selector(UNAVAILABLE)

export function OpenBlocksToggle({ useOpenblocksConfig, setOpenBlocksEnabled, t }) {
  const configHook = typeof useOpenblocksConfig === 'function' ? useOpenblocksConfig : useFallbackConfig
  const snapshot = configHook((value) => value)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const enabled = snapshot?.value?.enabled === true
  const ready = snapshot?.status === 'ready'
  const writable = snapshot?.writable === true
  const disabled = pending || !ready || !writable
  const stateLabel = pending
    ? t('toggle.saving')
    : error
      ? t('toggle.error')
      : !ready || !writable
        ? t('toggle.unavailable')
        : enabled ? t('toggle.on') : t('toggle.off')
  const title = !ready || !writable ? t('toggle.unavailableTitle') : t('toggle.aria')

  const click = async () => {
    if (disabled) return
    setPending(true)
    setError(false)
    try {
      const accepted = typeof setOpenBlocksEnabled === 'function'
        ? await setOpenBlocksEnabled(!enabled)
        : false
      if (!accepted) setError(true)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <style>{STYLES}</style>
      <button
        type="button"
        className="dsh-ob-toggle"
        role="switch"
        aria-checked={enabled}
        aria-label={t('toggle.aria')}
        title={title}
        data-on={enabled ? 'true' : 'false'}
        data-error={error ? 'true' : 'false'}
        disabled={disabled}
        onClick={click}
      >
        <span className="dsh-ob-dot" aria-hidden="true" />
        <span>{t('toggle.label')}</span>
        <span className="dsh-ob-toggle-state">{stateLabel}</span>
      </button>
    </>
  )
}
