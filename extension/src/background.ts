import { known, origin, scriptId, key, sites } from './sites'
chrome.permissions.onRemoved.addListener(({ origins }) => {
  for (const host of Object.keys(sites)) {
    if (!known(host) || !origins?.includes(origin(host))) continue
    void chrome.storage.local.remove(key(host))
    void chrome.scripting.unregisterContentScripts({ ids: [scriptId(host)] }).catch(() => {})
  }
})
