import { createJSONStorage } from 'zustand/middleware'
import { schedulePush } from './cloudSync'

/** Module-level user ID. Set explicitly at login/logout so storage writes are always deterministic. */
let currentUserId: string | null = null

// Seed from localStorage on first module load so page refreshes work without explicit login.
if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem('kingdom-app')
    currentUserId = JSON.parse(raw ?? '{}')?.state?.user?.id ?? null
  } catch {}
}

export const setCurrentUserId = (id: string | null): void => {
  currentUserId = id
}

export const userData = {
  getItem: (name: string): string | null => {
    if (!currentUserId) return null
    return localStorage.getItem(`${currentUserId}:${name}`)
  },
  setItem: (name: string, value: string): void => {
    if (!currentUserId) return
    const key = `${currentUserId}:${name}`
    // Stores also write when they load or on timer ticks: only a real change is uploaded
    if (localStorage.getItem(key) === value) return
    localStorage.setItem(key, value)
    schedulePush(currentUserId, name)
  },
  removeItem: (name: string): void => {
    if (!currentUserId) return
    localStorage.removeItem(`${currentUserId}:${name}`)
  },
}

export const userStorage = createJSONStorage(() => userData)

/** Same per-user storage, but the data never leaves this browser. */
export const deviceStorage = createJSONStorage(() => ({
  ...userData,
  setItem: (name: string, value: string): void => {
    if (currentUserId) localStorage.setItem(`${currentUserId}:${name}`, value)
  },
}))

export const emailToId = (email: string): string => {
  let hash = 0
  for (let i = 0; i < email.length; i++) {
    hash = ((hash << 5) - hash) + email.charCodeAt(i)
    hash = hash & hash
  }
  return `u${Math.abs(hash).toString(36)}`
}
