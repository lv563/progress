import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { deviceStorage } from '@/lib/utils/userStorage'
import { DEFAULT_REWARDS } from '@/data/controlProgram'
import { localDate } from '@/lib/utils/localDate'
import type { ControlDay, Lapse } from '@/lib/utils/control'

export type RewardKind = keyof typeof DEFAULT_REWARDS
export interface Claim { id: string; kind: RewardKind; text: string; date: string; stage: number }
export interface IfThen { id: string; when: string; then: string }

interface ControlState {
  startedAt: string | null
  baseline: number          // minutes of screen a day when they started
  reason: string
  stage: number
  finishedAt: string | null
  setup: string[]
  days: Record<string, ControlDay>
  lapses: Lapse[]
  urges: string[]           // dates of urges they got through
  plans: IfThen[]
  rewards: Record<RewardKind, string[]>
  claims: Claim[]
}

interface ControlStore extends ControlState {
  start: (baseline: number, reason: string) => void
  update: (u: Partial<Pick<ControlState, 'baseline' | 'reason' | 'rewards'>>) => void
  toggleTask: (date: string, id: string) => void
  toggleSetup: (id: string) => void
  closeDay: (date: string, d: { minutes: number; free: boolean; limit: number }) => void
  addLapse: (l: Omit<Lapse, 'id'>) => void
  removeLapse: (id: string) => void
  addUrge: () => void
  addPlan: (p: Omit<IfThen, 'id'>) => void
  removePlan: (id: string) => void
  claim: (kind: RewardKind, text: string) => void
  /** Move to the next stage, or finish after the last one */
  nextStage: (lastStage: boolean) => void
  erase: () => void
  _reset: () => void
}

const initial: ControlState = {
  startedAt: null, baseline: 0, reason: '', stage: 0, finishedAt: null, setup: [], days: {},
  lapses: [], urges: [], plans: [], rewards: DEFAULT_REWARDS, claims: [],
}
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36).slice(-4)
const toggle = (list: string[], id: string) => list.includes(id) ? list.filter(x => x !== id) : [...list, id]

/** Sensitive: it stays in this browser and is never uploaded. */
export const useControlStore = create<ControlStore>()(
  persist(
    (set) => {
      const editDay = (date: string, edit: (d: ControlDay) => ControlDay) => set(s => ({
        days: { ...s.days, [date]: edit(s.days[date] ?? { stage: s.stage, done: [] }) },
      }))
      return {
        ...initial,
        start: (baseline, reason) => set({ baseline, reason, startedAt: localDate() }),
        update: (u) => set(u),
        toggleTask: (date, id) => editDay(date, d => ({ ...d, done: toggle(d.done, id) })),
        toggleSetup: (id) => set(s => ({ setup: toggle(s.setup, id) })),
        closeDay: (date, u) => editDay(date, d => ({ ...d, ...u })),
        addLapse: (l) => {
          set(s => ({ lapses: [...s.lapses, { ...l, id: uid() }] }))
          editDay(l.date, d => ({ ...d, free: false }))
        },
        removeLapse: (id) => set(s => ({ lapses: s.lapses.filter(l => l.id !== id) })),
        addUrge: () => set(s => ({ urges: [...s.urges, localDate()] })),
        addPlan: (p) => set(s => ({ plans: [...s.plans, { ...p, id: uid() }] })),
        removePlan: (id) => set(s => ({ plans: s.plans.filter(p => p.id !== id) })),
        claim: (kind, text) => set(s => ({ claims: [...s.claims, { id: uid(), kind, text, date: localDate(), stage: s.stage }] })),
        nextStage: (last) => set(s => last ? { finishedAt: localDate() } : { stage: s.stage + 1 }),
        erase: () => set(initial),
        _reset: () => set(initial),
      }
    },
    { name: 'kingdom-control', storage: deviceStorage }
  )
)
