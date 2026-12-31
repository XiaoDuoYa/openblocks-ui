/**
 * Browser half of OpenBlocks UI for DeepSeek Harness.
 *
 * The Host owns the volatile `openblocks-ui.enabled` setting. This module
 * observes that form, installs the assistant-step shadow only while enabled,
 * and always registers the composer-dock switch.
 */
import { OpenBlocksAssistantNode } from './assistant.jsx'
import { OpenBlocksToggle } from './toggle.jsx'
import { NS, dictionaries } from './locales.js'
import { createObservable, readAppearance } from './theme.js'

const SETTINGS_NAMESPACE = 'openblocks-ui'

export const inject = ['slots', 'locale', 'remote', 'configForms']

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, dictionaries), 'openblocks-ui: dictionaries')

  const form = ctx.configForms.get(SETTINGS_NAMESPACE)
  const read = () => readAppearance(ctx.locale.getLocale().active)
  const appearance = createObservable(read())
  const refreshAppearance = () => {
    const next = read()
    if (JSON.stringify(next) !== JSON.stringify(appearance.getSnapshot())) appearance.set(next)
  }
  ctx.effect(() => {
    const offTheme = ctx.on('theme/change', refreshAppearance)
    const offLocale = ctx.locale.subscribe(refreshAppearance)
    let observer
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(refreshAppearance)
      if (document.body) {
        observer.observe(document.body, {
          attributes: true, attributeFilter: ['data-ds-dark-theme', 'class', 'style'],
        })
      }
      observer.observe(document.documentElement, {
        attributes: true, attributeFilter: ['data-ds-theme-source', 'class', 'style'],
      })
    }
    refreshAppearance()
    return () => {
      offTheme()
      offLocale()
      observer?.disconnect()
    }
  }, 'openblocks-ui: appearance')

  let disposeAssistant
  const syncAssistant = () => {
    const snapshot = form.getSnapshot()
    const enabled = snapshot.status === 'ready' && snapshot.value?.enabled === true
    if (enabled && disposeAssistant === undefined) {
      disposeAssistant = ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
        name: 'conversation.chat.node',
        key: 'assistant-step',
        priority: -10,
        locale: 'chat',
        inject: (sessionId) => ({
          hooks: { openblocksAppearance: appearance },
          fileMentions: (owner, getFileTriggerProps) => ctx.get('chatFileMentions')
            ?.forClosing(owner, sessionId, getFileTriggerProps),
        }),
      }, OpenBlocksAssistantNode))
    } else if (!enabled && disposeAssistant !== undefined) {
      disposeAssistant()
      disposeAssistant = undefined
    }
  }
  ctx.effect(() => {
    syncAssistant()
    const off = form.subscribe(syncAssistant)
    return () => {
      off()
      if (disposeAssistant !== undefined) {
        disposeAssistant()
        disposeAssistant = undefined
      }
    }
  }, 'openblocks-ui: assistant renderer')

  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'openblocks-ui',
    order: 2,
    locale: NS,
    inject: () => ({
      hooks: { openblocksConfig: form },
      setOpenBlocksEnabled: async (value) => {
        try {
          return await form.set('enabled', value)
        } catch {
          return false
        }
      },
    }),
  }, OpenBlocksToggle))
}
