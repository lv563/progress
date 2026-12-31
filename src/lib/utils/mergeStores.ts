type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

const identity = (item: unknown): string => {
  if (!isObject(item)) return JSON.stringify(item)
  if (item.id !== undefined) return `id:${item.id}`
  if (item.date !== undefined) return `date:${item.date}:${item.itemId ?? ''}`
  if (item.weekday !== undefined) return `weekday:${item.weekday}`
  return JSON.stringify(item)
}

/** Union of two persisted zustand payloads. On conflict the cloud value wins; nothing local-only is dropped. */
export function mergeStoreValues(local: string, cloud: string): string {
  try {
    const l = JSON.parse(local)
    const c = JSON.parse(cloud)
    if (!isObject(l.state) || !isObject(c.state)) return cloud
    const state: Json = { ...l.state, ...c.state }
    for (const key of Object.keys(l.state)) {
      const a = l.state[key]
      const b = c.state[key]
      if (Array.isArray(a) && Array.isArray(b)) {
        const seen = new Set(b.map(identity))
        state[key] = [...b, ...a.filter(i => !seen.has(identity(i)))]
      } else if (isObject(a) && isObject(b)) {
        state[key] = { ...a, ...b }
      }
    }
    return JSON.stringify({ ...c, state })
  } catch {
    return cloud
  }
}
