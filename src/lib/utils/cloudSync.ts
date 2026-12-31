// Cloud sync utility — client side only

import { mergeStoreValues } from './mergeStores'

const STORE_KEYS = [
  'kingdom-notes', 'kingdom-tasks', 'kingdom-habits',
  'kingdom-finance', 'kingdom-ministry', 'kingdom-pomodoro', 'kingdom-routine',
  'kingdom-physical', 'kingdom-vault', 'kingdom-detox',
  'kingdom-goals',
]

// Added to the sync later than the ones above: a device can hold local data for
// these that was never uploaded, so the first pull merges instead of overwriting.
const LATE_KEYS = [
  'kingdom-daily-logs', 'kingdom-planner', 'kingdom-daily-command', 'kingdom-spiritual',
  'kingdom-study', 'kingdom-winter-arc', 'kingdom-season', 'kingdom-vision',
  'kingdom-mental', 'kingdom-biblical', 'kingdom-learning15', 'kingdom-reto40',
  'kingdom-year-plan', 'kingdom-mini-challenges', 'kingdom-profile',
  'kingdom-professional', 'kingdom-sleep', 'kingdom-mail-expenses',
]
const ALL_KEYS = [...STORE_KEYS, ...LATE_KEYS]

const META_KEY = 'kingdom-sync-meta'
const DIRTY_KEY = 'kingdom-sync-dirty'

const readJson = <T,>(key: string, empty: T): T => {
  try { return JSON.parse(localStorage.getItem(key) ?? '') ?? empty } catch { return empty }
}

const getSyncedAt = (userId: string, key: string): string | undefined => {
  const meta = readJson<Record<string, string>>(META_KEY, {})
  return meta[`${userId}:${key}`] ?? meta[key]   // the second is the format used before
}

function setSyncedAt(userId: string, key: string, ts: string) {
  localStorage.setItem(META_KEY, JSON.stringify({ ...readJson(META_KEY, {}), [`${userId}:${key}`]: ts }))
}

/** Stores changed on this device and not uploaded yet */
const getDirty = () => new Set(readJson<string[]>(DIRTY_KEY, []))
const setDirty = (keys: Set<string>) => localStorage.setItem(DIRTY_KEY, JSON.stringify([...keys]))

/** User whose cloud data this page has already read. Uploading before that could replace it with an empty device's defaults. */
let pulledFor: string | null = null

/** Upload the stores that changed here, plus any that was never uploaded. */
export async function pushToCloud(userId: string): Promise<boolean> {
  if (pulledFor !== userId) return false
  const dirty = getDirty()
  const entries = ALL_KEYS
    .filter(k => dirty.has(`${userId}:${k}`) || !getSyncedAt(userId, k))
    .map(k => ({ key: k, value: localStorage.getItem(`${userId}:${k}`) ?? '' }))
    .filter(e => e.value !== '')
  if (!entries.length) return true

  try {
    const res = await fetch('/api/sync/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, entries }),
    })
    if (!res.ok) return false
    // The server's clock, the same one a pull compares against
    const { updatedAt } = await res.json() as { updatedAt?: string }
    const left = getDirty()
    for (const e of entries) {
      setSyncedAt(userId, e.key, updatedAt ?? new Date().toISOString())
      // Edited again while uploading: it still has to go
      if (localStorage.getItem(`${userId}:${e.key}`) === e.value) left.delete(`${userId}:${e.key}`)
    }
    setDirty(left)
    return true
  } catch {
    return false
  }
}

/** Pull stores from Supabase and write newer ones to localStorage.
 *  Returns true if any store was updated (caller should rehydrate). */
export async function pullFromCloud(userId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/sync/pull?userId=${encodeURIComponent(userId)}`)
    if (!res.ok) return false

    const { entries } = await res.json() as {
      entries: { key: string; value: string; updatedAt: string }[]
    }

    const dirty = getDirty()
    let hasNew = false

    for (const { key, value, updatedAt } of entries) {
      if (!value || !ALL_KEYS.includes(key)) continue
      const id = `${userId}:${key}`
      const local = localStorage.getItem(id)
      const syncedAt = getSyncedAt(userId, key)
      if (local && syncedAt && new Date(updatedAt) <= new Date(syncedAt)) continue

      let next = value
      if (local && syncedAt && dirty.has(id)) next = mergeStoreValues(value, local)   // both changed: keep both, local wins
      // First sync of this device: keep what was written here, but the cloud wins over defaults
      else if (local && !syncedAt && (dirty.has(id) || LATE_KEYS.includes(key))) next = mergeStoreValues(local, value)
      localStorage.setItem(id, next)
      if (next !== value) setDirty(getDirty().add(id))
      setSyncedAt(userId, key, updatedAt)
      hasNew = true
    }

    pulledFor = userId
    return hasNew
  } catch {
    return false
  }
}

// ── Auto-push ─────────────────────────────────────────────────────────────────

let pushTimer: ReturnType<typeof setTimeout> | null = null
let onPushed: ((ok: boolean) => void) | null = null

export const setPushListener = (fn: ((ok: boolean) => void) | null) => { onPushed = fn }

/** Upload soon after a change. Later changes join the same upload instead of delaying it. */
export function schedulePush(userId: string, key: string, delayMs = 4000) {
  setDirty(getDirty().add(`${userId}:${key}`))
  if (pushTimer) return
  pushTimer = setTimeout(() => {
    pushTimer = null
    pushToCloud(userId).then(ok => onPushed?.(ok))
  }, delayMs)
}
