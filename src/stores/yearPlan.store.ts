import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import { DEFAULT_OBJECTIVES, DEFAULT_THEMES, type MonthObjective } from '@/data/plan2027'
import type { AreaId } from '@/lib/utils/yearProgress'

interface YearPlanStore {
  objectives: MonthObjective[]
  themes: Record<number, string>
  /** The starter routines and projects were added (they are never added twice) */
  starterLoaded: boolean

  addObjective: (month: number, text: string, area: AreaId) => void
  updateObjective: (id: string, updates: Partial<Pick<MonthObjective, 'text' | 'area'>>) => void
  toggleObjective: (id: string) => void
  removeObjective: (id: string) => void
  setTheme: (month: number, title: string) => void
  setStarterLoaded: () => void
  _reset: () => void
}

const initial = { objectives: DEFAULT_OBJECTIVES, themes: DEFAULT_THEMES, starterLoaded: false }

export const useYearPlanStore = create<YearPlanStore>()(
  persist(
    (set) => ({
      ...initial,
      addObjective: (month, text, area) => set(s => text.trim() ? {
        objectives: [...s.objectives, { id: Math.random().toString(36).slice(2), month, text: text.trim(), area, done: false }],
      } : {}),
      updateObjective: (id, updates) => set(s => ({
        objectives: s.objectives.map(o => o.id === id ? { ...o, ...updates } : o),
      })),
      toggleObjective: (id) => set(s => ({
        objectives: s.objectives.map(o => o.id === id
          ? { ...o, done: !o.done, doneAt: o.done ? undefined : new Date().toISOString() } : o),
      })),
      removeObjective: (id) => set(s => ({ objectives: s.objectives.filter(o => o.id !== id) })),
      setTheme: (month, title) => set(s => title.trim() ? { themes: { ...s.themes, [month]: title.trim() } } : {}),
      setStarterLoaded: () => set({ starterLoaded: true }),
      _reset: () => set(initial),
    }),
    { name: 'kingdom-year-plan', storage: userStorage }
  )
)
