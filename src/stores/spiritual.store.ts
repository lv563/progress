'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import { format } from 'date-fns'
import { reviewVerse } from '@/lib/utils/spiritualJournal'

export interface DevotionalLog { date: string; completed: boolean; notes?: string }
export interface PrayerLog     { date: string; count: number }
export type FastType = 'daniel' | 'una-comida' | 'redes'

export interface Fast {
  id: string
  weekDate: string        // ISO start date
  dayOfWeek: number       // 0-6 (kept for backward compat)
  days: number            // duration in days (default 1)
  type: FastType          // kind of fast
  purpose: string
  completed: boolean
}

// Dates below are local days, yyyy-MM-dd
export interface PrayerRequest {
  id: string
  text: string
  date: string
  prayed: string[]        // days the user prayed for it
  answeredAt?: string
  answer?: string
}
export interface Gratitude  { id: string; date: string; text: string }
export interface Reflection { id: string; date: string; title?: string; passage?: string; text: string }
export interface Verse {
  id: string
  date: string
  reference: string
  text: string
  step: number            // successful reviews in a row
  nextReview?: string     // undefined once memorised
  memorizedAt?: string
}
type ReflectionData = Omit<Reflection, 'id' | 'date'>

const genId = () => Math.random().toString(36).slice(2, 9)

interface SpiritualStore {
  devotionals: DevotionalLog[]
  prayerLogs: PrayerLog[]
  fasts: Fast[]
  requests: PrayerRequest[]
  gratitudes: Gratitude[]
  reflections: Reflection[]
  verses: Verse[]

  addRequest: (date: string, text: string) => void
  updateRequest: (id: string, text: string) => void
  /** Also adds or removes one prayer in that day's count */
  togglePrayedFor: (id: string, date: string) => void
  answerRequest: (id: string, date: string, answer: string) => void
  reopenRequest: (id: string) => void
  deleteRequest: (id: string) => void
  addGratitude: (date: string, text: string) => void
  updateGratitude: (id: string, text: string) => void
  deleteGratitude: (id: string) => void
  addReflection: (date: string, data: ReflectionData) => void
  updateReflection: (id: string, data: ReflectionData) => void
  deleteReflection: (id: string) => void
  addVerse: (date: string, reference: string, text: string) => void
  updateVerse: (id: string, reference: string, text: string) => void
  reviewVerse: (id: string, remembered: boolean, date: string) => void
  deleteVerse: (id: string) => void

  markDevotional: (date: string, notes?: string) => void
  unmarkDevotional: (date: string) => void
  setPrayerCount: (date: string, count: number) => void
  addPrayer: (date: string) => void
  addFast: (weekDate: string, dayOfWeek: number, purpose: string, type?: FastType, days?: number) => void
  completeFast: (id: string) => void
  deleteFast: (id: string) => void
  updateFastPurpose: (id: string, purpose: string) => void

  getTodayDevotion: () => DevotionalLog | undefined
  getTodayPrayers: () => number
  getDevotionalStreak: () => number
  getPrayerStreak: () => number
  getThisWeekFast: () => Fast | undefined
  _reset: () => void
}

export const useSpiritualStore = create<SpiritualStore>()(
  persist(
    (set, get) => ({
      devotionals: [],
      prayerLogs: [],
      fasts: [],
      requests: [],
      gratitudes: [],
      reflections: [],
      verses: [],

      addRequest: (date, text) => set(s => ({ requests: [...s.requests, { id: genId(), date, text, prayed: [] }] })),
      updateRequest: (id, text) => set(s => ({ requests: s.requests.map(r => r.id === id ? { ...r, text } : r) })),
      togglePrayedFor: (id, date) => {
        const request = get().requests.find(r => r.id === id)
        if (!request) return
        const undo = request.prayed.includes(date)
        set(s => ({ requests: s.requests.map(r => r.id === id
          ? { ...r, prayed: undo ? r.prayed.filter(d => d !== date) : [...r.prayed, date] } : r) }))
        const count = get().prayerLogs.find(p => p.date === date)?.count ?? 0
        get().setPrayerCount(date, Math.max(0, count + (undo ? -1 : 1)))
      },
      answerRequest: (id, date, answer) => set(s => ({ requests: s.requests.map(r => r.id === id ? { ...r, answeredAt: date, answer: answer || undefined } : r) })),
      reopenRequest: (id) => set(s => ({ requests: s.requests.map(r => r.id === id ? { ...r, answeredAt: undefined } : r) })),
      deleteRequest: (id) => set(s => ({ requests: s.requests.filter(r => r.id !== id) })),

      addGratitude: (date, text) => set(s => ({ gratitudes: [...s.gratitudes, { id: genId(), date, text }] })),
      updateGratitude: (id, text) => set(s => ({ gratitudes: s.gratitudes.map(g => g.id === id ? { ...g, text } : g) })),
      deleteGratitude: (id) => set(s => ({ gratitudes: s.gratitudes.filter(g => g.id !== id) })),

      addReflection: (date, data) => set(s => ({ reflections: [...s.reflections, { id: genId(), date, ...data }] })),
      updateReflection: (id, data) => set(s => ({ reflections: s.reflections.map(r => r.id === id ? { ...r, ...data } : r) })),
      deleteReflection: (id) => set(s => ({ reflections: s.reflections.filter(r => r.id !== id) })),

      addVerse: (date, reference, text) => set(s => ({ verses: [...s.verses, { id: genId(), date, reference, text, step: 0, nextReview: date }] })),
      updateVerse: (id, reference, text) => set(s => ({ verses: s.verses.map(v => v.id === id ? { ...v, reference, text } : v) })),
      reviewVerse: (id, remembered, date) => set(s => ({ verses: s.verses.map(v => v.id === id ? reviewVerse(v, remembered, date) : v) })),
      deleteVerse: (id) => set(s => ({ verses: s.verses.filter(v => v.id !== id) })),

      markDevotional: (date, notes) => {
        const existing = get().devotionals.find(d => d.date === date)
        if (existing) {
          set(s => ({ devotionals: s.devotionals.map(d => d.date === date ? { ...d, completed: true, notes: notes ?? d.notes } : d) }))
        } else {
          set(s => ({ devotionals: [...s.devotionals, { date, completed: true, notes }] }))
        }
      },

      unmarkDevotional: (date) => {
        set(s => ({ devotionals: s.devotionals.map(d => d.date === date ? { ...d, completed: false } : d) }))
      },

      setPrayerCount: (date, count) => {
        const existing = get().prayerLogs.find(p => p.date === date)
        if (existing) {
          set(s => ({ prayerLogs: s.prayerLogs.map(p => p.date === date ? { ...p, count } : p) }))
        } else {
          set(s => ({ prayerLogs: [...s.prayerLogs, { date, count }] }))
        }
      },

      addPrayer: (date) => {
        const existing = get().prayerLogs.find(p => p.date === date)
        if (existing) {
          set(s => ({ prayerLogs: s.prayerLogs.map(p => p.date === date ? { ...p, count: p.count + 1 } : p) }))
        } else {
          set(s => ({ prayerLogs: [...s.prayerLogs, { date, count: 1 }] }))
        }
      },

      addFast: (weekDate, dayOfWeek, purpose, type = 'una-comida', days = 1) => {
        set(s => ({ fasts: [...s.fasts, { id: genId(), weekDate, dayOfWeek, purpose, type, days, completed: false }] }))
      },

      completeFast: (id) => {
        set(s => ({ fasts: s.fasts.map(f => f.id === id ? { ...f, completed: true } : f) }))
      },

      deleteFast: (id) => {
        set(s => ({ fasts: s.fasts.filter(f => f.id !== id) }))
      },

      updateFastPurpose: (id, purpose) => {
        set(s => ({ fasts: s.fasts.map(f => f.id === id ? { ...f, purpose } : f) }))
      },

      getTodayDevotion: () => {
        const today = format(new Date(), 'yyyy-MM-dd')
        return get().devotionals.find(d => d.date === today)
      },

      getTodayPrayers: () => {
        const today = format(new Date(), 'yyyy-MM-dd')
        return get().prayerLogs.find(p => p.date === today)?.count ?? 0
      },

      getDevotionalStreak: () => {
        let streak = 0
        for (let i = 0; i < 365; i++) {
          const d = new Date(); d.setDate(d.getDate() - i)
          const key = format(d, 'yyyy-MM-dd')
          const log = get().devotionals.find(dv => dv.date === key)
          if (log?.completed) streak++
          else if (i > 0) break
        }
        return streak
      },

      getPrayerStreak: () => {
        let streak = 0
        for (let i = 0; i < 365; i++) {
          const d = new Date(); d.setDate(d.getDate() - i)
          const key = format(d, 'yyyy-MM-dd')
          const log = get().prayerLogs.find(p => p.date === key)
          if (log && log.count > 0) streak++
          else if (i > 0) break
        }
        return streak
      },

      getThisWeekFast: () => {
        const today = new Date(); today.setHours(0, 0, 0, 0)
        // Return the first fast that is currently active (today within its date range)
        // or started this week
        const startOfWeek = new Date(today); startOfWeek.setDate(today.getDate() - today.getDay())
        const endOfWeek   = new Date(startOfWeek); endOfWeek.setDate(startOfWeek.getDate() + 6)
        return get().fasts.find(f => {
          const start = new Date(f.weekDate); start.setHours(0, 0, 0, 0)
          const end   = new Date(start); end.setDate(start.getDate() + (f.days ?? 1) - 1)
          // active today, or started this week
          return (start <= today && today <= end) || (start >= startOfWeek && start <= endOfWeek)
        })
      },

      _reset: () => set({ devotionals: [], prayerLogs: [], fasts: [], requests: [], gratitudes: [], reflections: [], verses: [] }),
    }),
    { name: 'kingdom-spiritual', storage: userStorage }
  )
)
