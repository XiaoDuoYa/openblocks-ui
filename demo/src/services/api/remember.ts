import { openDB } from 'idb'
import { connection, destination, type Connection } from './connection.js'

// Explicit opt-in. Keep only versioned ciphertext in localStorage. The
// non-exportable key lives in this origin's IndexedDB, outside chat backups.
// This does not defend against code executing in the same browser origin.
export const STORAGE = 'openblocks:connections:v1'
type Envelope = { iv: number[]; data: string }
type Saved = { active: string | null; entries: Record<string, Envelope> }
const encoder = new TextEncoder()
const namespaced = (id: string) => encoder.encode(STORAGE + ' / ' + id)
const blank = (): Saved => ({ active: null, entries: {} })

function read() {
  const text = localStorage.getItem(STORAGE)
  if (!text) return blank()
  const state = JSON.parse(text) as Saved
  if (!state || typeof state.entries !== 'object' || !state.entries) throw Error('Invalid storage')
  return state
}
async function deviceKey(create: boolean): Promise<CryptoKey> {
  const db = await openDB('openblocks-local-keys', 1, {
    upgrade(db) {
      db.createObjectStore('keys')
    },
  })
  try {
    const existing = await db.get('keys', 'device')
    if (existing) return existing
    if (!create) throw Error('Local key unavailable')
    const fresh = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ])
    // Two tabs can opt in for the first time at the same instant.
    const tx = db.transaction('keys', 'readwrite')
    const other = await tx.store.get('device')
    if (!other) await tx.store.put(fresh, 'device')
    await tx.done
    return other ?? fresh
  } finally {
    db.close()
  }
}
export async function restore() {
  const state = read()
  const choices: Connection[] = []
  if (!Object.keys(state.entries).length) return { choices, active: null }
  const key = await deviceKey(false)
  for (const [id, value] of Object.entries(state.entries)) {
    try {
      const clear = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(value.iv), additionalData: namespaced(id) },
        key,
        Uint8Array.from(atob(value.data), (x) => x.charCodeAt(0))
      )
      const c = await connection(JSON.parse(new TextDecoder().decode(clear)))
      if (destination(c) === id) choices.push(c)
    } catch {
      /* Ignore an invalid entry without redirecting a key or erasing others. */
    }
  }
  return { choices, active: choices.find((c) => destination(c) === state.active) ?? null }
}

export async function saveLocal(next: Connection, remember: boolean) {
  const id = destination(next)
  let item: Envelope | undefined
  if (remember) {
    const key = await deviceKey(true)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const bytes = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: namespaced(id) },
      key,
      encoder.encode(JSON.stringify(next))
    )
    item = { iv: [...iv], data: btoa(String.fromCharCode(...new Uint8Array(bytes))) }
  }
  const state = read()
  state.active = remember ? id : null
  if (item) state.entries[id] = item
  else delete state.entries[id]
  if (Object.keys(state.entries).length) localStorage.setItem(STORAGE, JSON.stringify(state))
  else if (localStorage.getItem(STORAGE) !== null) localStorage.removeItem(STORAGE)
}
export function clearLocal() {
  localStorage.removeItem(STORAGE)
}
