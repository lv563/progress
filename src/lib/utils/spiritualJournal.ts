import type { DevotionalLog, Gratitude, PrayerRequest, Reflection, Verse } from '@/stores/spiritual.store'
import { localDate } from './localDate'

/** Days until the next review after each success. Past the last one the verse is memorised. */
export const REVIEW_DAYS = [1, 3, 7, 14, 30]

export const addDaysTo = (day: string, n: number): string => {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return localDate(d)
}

/** Remembered → longer wait. Forgotten → starts again tomorrow. */
export function reviewVerse(v: Verse, remembered: boolean, today: string): Verse {
  if (!remembered) return { ...v, step: 0, nextReview: addDaysTo(today, 1), memorizedAt: undefined }
  const step = v.step + 1
  if (step > REVIEW_DAYS.length) return { ...v, step, nextReview: undefined, memorizedAt: today }
  return { ...v, step, nextReview: addDaysTo(today, REVIEW_DAYS[step - 1]) }
}

export const dueVerses = (verses: Verse[], today: string) =>
  verses.filter(v => v.nextReview !== undefined && v.nextReview <= today)

export type EntryKind = 'gratitude' | 'reflection' | 'devotional' | 'study' | 'answered' | 'verse'

export const ENTRY_KINDS: { id: EntryKind; label: string; icon: string }[] = [
  { id: 'gratitude',  label: 'Agradecimientos',       icon: '🙌' },
  { id: 'reflection', label: 'Reflexiones',           icon: '✍️' },
  { id: 'devotional', label: 'Devocionales',          icon: '📖' },
  { id: 'study',      label: 'Personajes',            icon: '👤' },
  { id: 'answered',   label: 'Oraciones respondidas', icon: '🤲' },
  { id: 'verse',      label: 'Versículos memorizados', icon: '⭐' },
]

export interface JournalEntry {
  key: string
  id: string
  kind: EntryKind
  date: string
  title?: string
  text: string
}

export interface JournalSources {
  gratitudes: Gratitude[]
  reflections: Reflection[]
  devotionals: DevotionalLog[]
  requests: PrayerRequest[]
  verses: Verse[]
  studies: { id: string; date: string; title: string; text: string }[]
}

/** One history out of the records each part keeps. Newest first. */
export function buildHistory(x: JournalSources): JournalEntry[] {
  const entry = (kind: EntryKind, id: string, date: string, text: string, title?: string): JournalEntry =>
    ({ key: `${kind}:${id}`, kind, id, date, text, title })
  return [
    ...x.gratitudes.map(g => entry('gratitude', g.id, g.date, g.text)),
    ...x.reflections.map(r => entry('reflection', r.id, r.date, r.text, [r.title, r.passage].filter(Boolean).join(' · ') || undefined)),
    ...x.devotionals.filter(d => d.completed && d.notes).map(d => entry('devotional', d.date, d.date, d.notes!)),
    ...x.studies.map(s => entry('study', s.id, s.date, s.text, s.title)),
    ...x.requests.filter(r => r.answeredAt).map(r => entry('answered', r.id, r.answeredAt!, r.answer ?? '', r.text)),
    ...x.verses.filter(v => v.memorizedAt).map(v => entry('verse', v.id, v.memorizedAt!, v.text, v.reference)),
  ].map((e, i) => ({ e, i })).sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i).map(x => x.e)
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Accent-insensitive search in title and text. */
export const searchHistory = (entries: JournalEntry[], kind: EntryKind | 'all', query: string) => {
  const q = plain(query.trim())
  return entries.filter(e => (kind === 'all' || e.kind === kind) && (!q || plain(`${e.title ?? ''} ${e.text}`).includes(q)))
}
