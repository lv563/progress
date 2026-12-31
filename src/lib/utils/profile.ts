import { useAppStore } from '@/stores/app.store'
import { levelForXP } from './format'
import { userData } from './userStorage'
import type { User } from '@/types'

const KEY = 'kingdom-profile'

const read = (): Partial<User> => {
  try { return JSON.parse(userData.getItem(KEY) ?? '{}').state ?? {} } catch { return {} }
}

/** The profile this person already had on the device, or a new one. Call it after setCurrentUserId. */
export function openProfile(id: string, email: string, name: string): User {
  const saved = read()
  const xp = saved.xp ?? 0
  return {
    streak: 0, bestStreak: 0, badges: [], createdAt: new Date().toISOString(),
    ...saved, id, email, name: saved.name ?? name, xp, level: levelForXP(xp),
  }
}

/** After a cloud pull: take the profile if another device got further. */
export function adoptPulledProfile() {
  const { user, setUser } = useAppStore.getState()
  const saved = read()
  if (user && (saved.xp ?? 0) > user.xp) setUser({ ...user, ...saved, id: user.id, email: user.email, level: levelForXP(saved.xp!) })
}

// Name and XP used to live only in the session, so every login started again from zero
if (typeof window !== 'undefined') {
  const save = (user: User | null) => { if (user) userData.setItem(KEY, JSON.stringify({ state: user })) }
  save(useAppStore.getState().user)
  useAppStore.subscribe((s, prev) => { if (s.user !== prev.user) save(s.user) })
}
