import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import type { SleepLog, SleepPlan } from '@/lib/utils/sleepPlan'

interface SleepStore {
  plan: SleepPlan | null
  logs: SleepLog[]
  setPlan: (p: SleepPlan) => void
  saveLog: (l: SleepLog) => void
  removeLog: (date: string) => void
  _reset: () => void
}

export const useSleepStore = create<SleepStore>()(
  persist(
    (set) => ({
      plan: null, logs: [],
      setPlan: (plan) => set({ plan }),
      saveLog: (l) => set(s => ({ logs: [...s.logs.filter(x => x.date !== l.date), l].sort((a, b) => a.date.localeCompare(b.date)) })),
      removeLog: (date) => set(s => ({ logs: s.logs.filter(l => l.date !== date) })),
      _reset: () => set({ plan: null, logs: [] }),
    }),
    { name: 'kingdom-sleep', storage: userStorage }
  )
)
