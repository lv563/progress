import type { Habit, HabitLog, PomodoroSession, Project, Task, WorkoutSession } from '@/types'
import type { DailyCheck, DailyCheckItem, GymDayConfig } from '@/stores/planner.store'
import type { Transaction } from '@/stores/finance.store'
import { dayOf, localDate } from './localDate'

export type AreaId =
  | 'routine' | 'habits' | 'tasks' | 'physical' | 'spiritual' | 'professional' | 'finance' | 'business'

export const AREAS: { id: AreaId; label: string; icon: string; href: string; measure: string }[] = [
  { id: 'routine',      label: 'Rutinas',     icon: '☀️', href: '/dashboard/routine',   measure: 'Pasos de mañana y noche cumplidos' },
  { id: 'habits',       label: 'Hábitos',     icon: '🎯', href: '/dashboard/habits',    measure: 'Hábitos cumplidos de los que tocaban' },
  { id: 'tasks',        label: 'Tareas',      icon: '✅', href: '/dashboard/tasks',     measure: 'Tareas cerradas de las abiertas' },
  { id: 'physical',     label: 'Físico',      icon: '💪', href: '/dashboard/physical',  measure: 'Entrenos hechos de los programados' },
  { id: 'spiritual',    label: 'Espiritual',  icon: '🙏', href: '/dashboard/spiritual', measure: 'Días con oración y con devocional' },
  { id: 'professional', label: 'Profesional', icon: '💻', href: '/dashboard/professional', measure: 'Días de estudio o foco (meta: 5 por semana)' },
  { id: 'finance',      label: 'Finanzas',    icon: '💵', href: '/dashboard/debt-plan', measure: 'Pagado del plan mensual de deudas' },
  { id: 'business',     label: 'Negocios',    icon: '🚀', href: '/dashboard/projects',  measure: 'Tareas cerradas de tus negocios' },
]

/** Raw data owned by each module. Nothing here is stored again. */
export interface ProgressInput {
  morningItems: DailyCheckItem[]
  nightItems: DailyCheckItem[]
  dailyChecks: DailyCheck[]
  gymSchedule: GymDayConfig[]
  habits: Habit[]
  habitLogs: HabitLog[]
  tasks: Task[]
  projects: Project[]
  workoutSessions: WorkoutSession[]
  completedDates: string[]
  devotionals: { date: string; completed: boolean }[]
  prayerLogs: { date: string; count: number }[]
  studySessions: { date: string; hours: number }[]
  pomodoros: PomodoroSession[]
  transactions: Transaction[]
  debtBudget: number
  debtPlanned?: boolean
  debtGoals?: Record<string, number>   // yyyy-MM → what the month-by-month plan asked to pay
  debtRemaining: number
  /** Mini challenges completed, by the area they belong to */
  challengeDays: { date: string; area: AreaId }[]
}

/** null = there is nothing to measure, which is not the same as 0% */
export type Score = { pct: number; done: number; total: number } | null

const score = (done: number, total: number): Score =>
  total > 0 ? { pct: Math.round(Math.min(1, done / total) * 100), done, total } : null

const weekdayOf = (day: string) => new Date(`${day}T12:00:00`).getDay()

export function daysBetween(from: string, to: string): string[] {
  const days: string[] = []
  const d = new Date(`${from}T12:00:00`)
  for (let day = localDate(d); day <= to; day = localDate(d)) {
    days.push(day)
    d.setDate(d.getDate() + 1)
  }
  return days
}

export function habitDueOn(habit: Habit, day: string): boolean {
  if (dayOf(habit.createdAt) > day) return false
  const w = weekdayOf(day)
  if (habit.frequency === 'weekdays') return w >= 1 && w <= 5
  if (habit.frequency === 'weekends') return w === 0 || w === 6
  if (habit.frequency === 'custom') return habit.activeDays?.includes(w) ?? false
  return true
}

const isBusiness = (project: Project | undefined) =>
  !!project && (project.kind ? project.kind === 'business' : project.id !== 'p3')

/** Tasks closed in the period, over those closed plus the ones still open when it ended. */
function taskScore(tasks: Task[], from: string, to: string): Score {
  let done = 0, open = 0
  for (const t of tasks) {
    if (dayOf(t.createdAt) > to) continue
    const closed = t.status === 'done' ? dayOf(t.completedAt ?? t.createdAt) : null
    if (closed && closed < from) continue
    if (closed && closed <= to) done++
    else open++
  }
  return score(done, done + open)
}

/** Progress of every area between two dates (yyyy-MM-dd). Days after `today` are not counted. */
export function areaScores(x: ProgressInput, from: string, until: string, today: string): Record<AreaId, Score> {
  const to = until < today ? until : today
  const none: Record<AreaId, Score> = {
    routine: null, habits: null, tasks: null, physical: null,
    spiritual: null, professional: null, finance: null, business: null,
  }
  if (from > to) return none

  const days = daysBetween(from, to)
  const within = (day: string) => day >= from && day <= to

  const items = new Set([...x.morningItems, ...x.nightItems].map(i => i.id))
  const checks = new Set(
    x.dailyChecks.filter(c => c.done && within(c.date) && items.has(c.itemId)).map(c => `${c.date}|${c.itemId}`)
  )

  const habitDone = new Set(x.habitLogs.filter(l => l.completed).map(l => `${l.date}|${l.habitId}`))
  let due = 0, met = 0
  for (const h of x.habits) for (const day of days) {
    if (!habitDueOn(h, day)) continue
    due++
    if (habitDone.has(`${day}|${h.id}`)) met++
  }

  const gymDays = new Set([
    ...x.workoutSessions.filter(w => w.completed).map(w => dayOf(w.date)),
    ...x.completedDates,
  ].filter(within))
  const trainingWeekdays = new Set(x.gymSchedule.filter(g => !g.isRest).map(g => g.weekday))
  const scheduled = days.filter(d => trainingWeekdays.has(weekdayOf(d))).length

  const devotion = new Set(x.devotionals.filter(d => d.completed && within(d.date)).map(d => d.date))
  const prayer = new Set(x.prayerLogs.filter(p => p.count > 0 && within(p.date)).map(p => p.date))

  const focus = x.pomodoros.filter(p => p.completed && (p.mode === 'focus' || p.mode === 'deep-work'))
  const practice = x.challengeDays.filter(c => c.area === 'professional')
  const studyDays = new Set([
    ...x.studySessions.filter(s => s.hours > 0).map(s => s.date),
    ...focus.map(p => dayOf(p.startedAt)),
    ...practice.map(c => c.date),
  ].filter(within))
  const studies = x.studySessions.length > 0 || focus.length > 0 || practice.length > 0

  // With the month-by-month plan each month has its own goal; months without one are not measured
  const months = [...new Set(days.map(d => d.slice(0, 7)))].filter(m => !x.debtGoals || x.debtGoals[m] > 0)
  const paid = debtPayments(x.transactions).filter(t => within(t.date) && months.includes(t.date.slice(0, 7))).reduce((a, t) => a + t.amount, 0)
  const planned = x.debtGoals ? months.reduce((a, m) => a + x.debtGoals![m], 0) : x.debtBudget * months.length
  const planActive = planned > 0 && (x.debtRemaining > 0 || paid > 0)

  const projects = new Map(x.projects.map(p => [p.id, p]))

  return {
    routine: score(checks.size, items.size * days.length),
    habits: score(met, due),
    tasks: taskScore(x.tasks, from, to),
    physical: score(gymDays.size, scheduled),
    spiritual: score(devotion.size + prayer.size, days.length * 2),
    professional: studies ? score(studyDays.size, Math.max(1, Math.round(days.length * 5 / 7))) : null,
    finance: planActive ? score(paid, planned) : null,
    business: taskScore(x.tasks.filter(t => t.projectId && isBusiness(projects.get(t.projectId))), from, to),
  }
}

export const debtPayments = (transactions: Transaction[]) =>
  transactions.filter(t => t.type === 'expense' && (t.debtId || t.category === 'Deuda'))

/** Average of the areas that have something to measure. */
export function overall(scores: Record<AreaId, Score>): number | null {
  const values = Object.values(scores).filter(s => s !== null).map(s => s.pct)
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null
}

/** Consecutive days with at least half of the routine steps and due habits done. Today only adds, never breaks it. */
export function disciplineStreak(x: ProgressInput, today: string): number {
  const items = new Set([...x.morningItems, ...x.nightItems].map(i => i.id))
  const doneByDay = new Map<string, Set<string>>()
  const mark = (day: string, id: string) => {
    if (!doneByDay.has(day)) doneByDay.set(day, new Set())
    doneByDay.get(day)!.add(id)
  }
  x.dailyChecks.forEach(c => { if (c.done && items.has(c.itemId)) mark(c.date, `i:${c.itemId}`) })
  x.habitLogs.forEach(l => { if (l.completed) mark(l.date, `h:${l.habitId}`) })

  const disciplined = (day: string) => {
    const habits = x.habits.filter(h => habitDueOn(h, day))
    const total = items.size + habits.length
    const done = doneByDay.get(day)
    if (!total || !done) return false
    const met = habits.filter(h => done.has(`h:${h.id}`)).length + [...items].filter(i => done.has(`i:${i}`)).length
    return met / total >= 0.5
  }

  const d = new Date(`${today}T12:00:00`)
  let streak = disciplined(today) ? 1 : 0
  for (;;) {
    d.setDate(d.getDate() - 1)
    if (!disciplined(localDate(d))) return streak
    streak++
  }
}

export const monthRange = (year: number, month: number): [string, string] => [
  localDate(new Date(year, month - 1, 1)),
  localDate(new Date(year, month, 0)),
]
