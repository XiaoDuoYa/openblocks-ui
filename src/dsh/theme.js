/** Tiny observable plus Host-theme → OpenBlocks appearance projection. */

/**
 * Create an identity-stable observable snapshot.
 * @param {unknown} initial
 */
export function createObservable(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      value = next
      for (const listener of [...listeners]) listener()
    },
  }
}

/**
 * Read the current Harness appearance. The OpenBlocks frame is a separate
 * document, so its OpenBlocks palette receives resolved CSS colors instead of
 * unresolved `--dsw-*` custom properties.
 * @param {string} locale active Harness locale id
 */
export function readAppearance(locale) {
  if (typeof document === 'undefined') {
    return { theme: 'auto', locale: locale || 'en', palette: {} }
  }
  const dark = document.body?.hasAttribute('data-ds-dark-theme') === true
  // Theme tokens live on the body in Harness (`body[data-ds-dark-theme]`
  // overrides the root palette), so read body first and inherit up to :root
  // only when the body has no value.
  const rootStyle = getComputedStyle(document.documentElement)
  const bodyStyle = document.body ? getComputedStyle(document.body) : rootStyle
  const read = (name) => bodyStyle.getPropertyValue(name).trim() || rootStyle.getPropertyValue(name).trim()
  const palette = {}
  const pick = (key, ...tokens) => {
    for (const token of tokens) {
      const value = read(token)
      if (value) { palette[key] = value; return }
    }
  }
  pick('bg', '--dsw-alias-bg-base')
  pick('panel', '--dsw-alias-bg-layer-2', '--dsw-alias-bg-layer-1')
  pick('ink', '--dsw-alias-label-primary')
  pick('line', '--dsw-alias-border-l1', '--dsw-alias-border-l2')
  pick('muted', '--dsw-alias-label-secondary', '--dsw-alias-label-tertiary')
  pick('accent', '--dsw-alias-brand-primary')
  pick('brand', '--dsw-alias-brand-primary')
  pick('good', '--dsw-alias-state-success-primary')
  pick('warn', '--dsw-alias-state-warn-primary')
  pick('bad', '--dsw-alias-state-error-primary')
  return {
    theme: dark ? 'dark' : 'light',
    locale: locale || 'en',
    palette,
  }
}
