import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'

export interface StudyEntry {
  id: string
  date: string        // yyyy-MM-dd
  topic: string       // a coding track id, 'project' or 'other'
  what: string
  minutes: number
  learned?: string
  improve?: string
  /** Set when it came from completing a step of the coding path */
  stepId?: string
}

export interface BuiltProject { id: string; name: string; what: string; url?: string; date: string }

interface ProfessionalStore {
  entries: StudyEntry[]
  built: BuiltProject[]
  addEntry: (e: Omit<StudyEntry, 'id'>) => void
  updateEntry: (id: string, e: Partial<Omit<StudyEntry, 'id'>>) => void
  removeEntry: (id: string) => void
  addBuilt: (p: Omit<BuiltProject, 'id'>) => void
  removeBuilt: (id: string) => void
  _reset: () => void
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36).slice(-4)

export const useProfessionalStore = create<ProfessionalStore>()(
  persist(
    (set) => ({
      entries: [], built: [],
      addEntry: (e) => set(s => ({ entries: [...s.entries, { ...e, id: uid() }] })),
      updateEntry: (id, e) => set(s => ({ entries: s.entries.map(x => x.id === id ? { ...x, ...e } : x) })),
      removeEntry: (id) => set(s => ({ entries: s.entries.filter(x => x.id !== id) })),
      addBuilt: (p) => set(s => ({ built: [...s.built, { ...p, id: uid() }] })),
      removeBuilt: (id) => set(s => ({ built: s.built.filter(x => x.id !== id) })),
      _reset: () => set({ entries: [], built: [] }),
    }),
    { name: 'kingdom-professional', storage: userStorage }
  )
)
