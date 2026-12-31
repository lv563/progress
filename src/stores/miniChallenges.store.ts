import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'

export interface ChallengeCompletion {
  id: string            // `${period}|${challengeId}`
  challengeId: string
  date: string          // yyyy-MM-dd
  note?: string
  /** It created the record in the linked module, so undoing it removes that record */
  linked?: boolean
}

interface MiniChallengesStore {
  picks: Record<string, string[]>
  /** Challenges the user swapped away in each period */
  skipped: Record<string, string[]>
  completions: ChallengeCompletion[]
  setPicks: (period: string, ids: string[]) => void
  swapPick: (period: string, oldId: string, newId: string, skipped: string[]) => void
  addCompletion: (c: ChallengeCompletion) => void
  removeCompletion: (id: string) => void
  setNote: (id: string, note: string) => void
  _reset: () => void
}

export const useMiniChallengesStore = create<MiniChallengesStore>()(
  persist(
    (set) => ({
      picks: {},
      skipped: {},
      completions: [],
      setPicks: (period, ids) => set(s => ({ picks: { ...s.picks, [period]: ids } })),
      swapPick: (period, oldId, newId, skipped) => set(s => ({
        picks: { ...s.picks, [period]: s.picks[period].map(id => id === oldId ? newId : id) },
        skipped: { ...s.skipped, [period]: skipped },
      })),
      addCompletion: (c) => set(s => s.completions.some(x => x.id === c.id) ? {} : { completions: [...s.completions, c] }),
      removeCompletion: (id) => set(s => ({ completions: s.completions.filter(c => c.id !== id) })),
      setNote: (id, note) => set(s => ({ completions: s.completions.map(c => c.id === id ? { ...c, note } : c) })),
      _reset: () => set({ picks: {}, skipped: {}, completions: [] }),
    }),
    { name: 'kingdom-mini-challenges', storage: userStorage }
  )
)
