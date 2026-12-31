import type { Task } from '@/types'
import { daysBetween, debtPayments, type AreaId, type ProgressInput } from './yearProgress'
import { dayOf, localDate } from './localDate'
import { dueVerses } from './spiritualJournal'
import type { PrayerRequest, Verse } from '@/stores/spiritual.store'

export interface Recommendation {
  id: string
  area: AreaId
  icon: string
  title: string
  detail: string
  href: string
  priority: number     // higher goes first
}

export interface RecommendationInput extends ProgressInput {
  waterLogs: Record<string, number>
  waterGoalLiters: number
  containerMl: number
  verses: Verse[]
  requests: PrayerRequest[]
}

const PHONE_STEP = 'pm4'
const SLEEP_STEP = 'y27-pm-dormir'
const PRIORITY_RANK = { p0: 0, p1: 1, p2: 2, p3: 3 }

const shift = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return localDate(d)
}
const daysSince = (dates: string[], today: string): number | null => {
  const last = dates.filter(d => d <= today).sort().at(-1)
  return last ? daysBetween(last, today).length - 1 : null
}

/** Overdue first, then priority, then the oldest. */
export function topTasks(tasks: Task[], today: string, count = 3): Task[] {
  const overdue = (t: Task) => Number(!!t.dueDate && dayOf(t.dueDate) <= today)
  return tasks.filter(t => t.status !== 'done').sort((a, b) =>
    overdue(b) - overdue(a) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.createdAt.localeCompare(b.createdAt)
  ).slice(0, count)
}

/** Suggestions drawn only from what was recorded. A module never used gives at most an invitation to start. */
export function recommend(x: RecommendationInput, today: string): Recommendation[] {
  const out: Recommendation[] = []

  // Gym
  const gym = daysSince([...x.workoutSessions.filter(w => w.completed).map(w => dayOf(w.date)), ...x.completedDates], today)
  if (gym === null) out.push({
    id: 'gym-start', area: 'physical', icon: '💪', href: '/dashboard/routine', priority: 35,
    title: 'Registra tu primer entreno',
    detail: 'Empieza con 20 a 30 minutos y pesos cómodos. Termina con ganas de volver.',
  })
  else if (gym >= 4) out.push({
    id: 'gym-back', area: 'physical', icon: '💪', href: '/dashboard/routine', priority: 60 + Math.min(gym, 20),
    title: `Llevas ${gym} días sin entrenar`,
    detail: gym >= 14
      ? 'Vuelve con una sesión corta y menos peso del que usabas. Sube poco a poco durante dos semanas.'
      : 'Haz hoy una sesión sencilla: 3 ejercicios, 2 o 3 series cada uno.',
  })

  // Water: average of the logged days among the last 3 finished ones
  const water = [1, 2, 3].map(n => x.waterLogs[shift(today, -n)]).filter(v => v !== undefined)
  if (water.length >= 2 && x.waterGoalLiters > 0) {
    const liters = water.reduce((a, b) => a + b, 0) / water.length * x.containerMl / 1000
    if (liters < x.waterGoalLiters * 0.7) out.push({
      id: 'water', area: 'physical', icon: '💧', href: '/dashboard/physical', priority: 50,
      title: `Estás tomando ${liters.toFixed(1)} L de agua al día`,
      detail: `Tu meta es ${x.waterGoalLiters} L. Suma un vaso al despertar y otro con cada comida.`,
    })
  }

  // Night routine: only judged once it has been used in the last 5 nights
  const nights = [1, 2, 3, 4, 5].map(n => shift(today, -n))
  const nightIds = new Set(x.nightItems.map(i => i.id))
  const usedNights = nights.filter(d => x.dailyChecks.some(c => c.done && c.date === d && nightIds.has(c.itemId)))
  const missed = (id: string) => nightIds.has(id)
    ? usedNights.filter(d => !x.dailyChecks.some(c => c.done && c.date === d && c.itemId === id)).length : 0
  if (missed(SLEEP_STEP) >= 3) out.push({
    id: 'sleep', area: 'habits', icon: '🌙', href: '/dashboard/sleep', priority: 65,
    title: `No marcaste tu hora de dormir en ${missed(SLEEP_STEP)} de tus últimas ${usedNights.length} noches`,
    detail: 'Adelanta la hora 15 minutos cada tres días y levántate siempre a la misma hora, también el fin de semana.',
  })
  if (missed(PHONE_STEP) >= 3) out.push({
    id: 'phone', area: 'habits', icon: '📵', href: '/dashboard/sleep', priority: 58,
    title: 'El celular te está ganando por la noche',
    detail: 'Cárgalo lejos de la cama y deja un libro o tu Biblia en su lugar.',
  })

  // Study
  const study = daysSince([
    ...x.studySessions.filter(s => s.hours > 0).map(s => s.date),
    ...x.pomodoros.filter(p => p.completed && (p.mode === 'focus' || p.mode === 'deep-work')).map(p => dayOf(p.startedAt)),
    ...x.challengeDays.filter(c => c.area === 'professional').map(c => c.date),
  ], today)
  if (study === null || study >= 3) out.push({
    id: 'study', area: 'professional', icon: '💻', href: '/dashboard/professional',
    priority: study === null ? 30 : 52 + Math.min(study, 15),
    title: study === null ? 'Haz tu primer bloque de estudio' : `Llevas ${study} días sin estudiar`,
    detail: 'Pon un pomodoro de 25 minutos y resuelve un solo ejercicio de programación.',
  })

  // Spiritual
  const devotion = daysSince([
    ...x.devotionals.filter(d => d.completed).map(d => d.date),
    ...x.prayerLogs.filter(p => p.count > 0).map(p => p.date),
  ], today)
  if (devotion !== null && devotion >= 2) out.push({
    id: 'devotion', area: 'spiritual', icon: '🙏', href: '/dashboard/spiritual', priority: 62 + Math.min(devotion, 15),
    title: `Llevas ${devotion} días sin registrar oración ni lectura`,
    detail: 'Retoma hoy con cinco minutos de oración y un pasaje corto.',
  })

  const verses = dueVerses(x.verses, today)
  if (verses.length) out.push({
    id: 'verses', area: 'spiritual', icon: '⭐', href: '/dashboard/spiritual?tab=versiculos', priority: 56,
    title: verses.length === 1 ? `Repasa ${verses[0].reference}` : `Tienes ${verses.length} versículos por repasar`,
    detail: 'Dilo de memoria antes de ver el texto. Toma un minuto.',
  })

  // The open request that has waited longest without prayer
  const waiting = x.requests.filter(r => !r.answeredAt)
    .map(r => ({ r, days: daysSince([r.date, ...r.prayed], today) ?? 0 }))
    .sort((a, b) => b.days - a.days)[0]
  if (waiting && waiting.days >= 7) out.push({
    id: 'request', area: 'spiritual', icon: '🤲', href: '/dashboard/spiritual?tab=oracion', priority: 53,
    title: 'Vuelve a orar por una petición',
    detail: `Llevas ${waiting.days} días sin marcarla: ${waiting.r.text}`,
  })

  // Too many open tasks
  const open = x.tasks.filter(t => t.status !== 'done')
  if (open.length > 10) out.push({
    id: 'tasks', area: 'tasks', icon: '✅', href: '/dashboard/routine', priority: 55,
    title: `Tienes ${open.length} pendientes. Hoy enfócate en tres`,
    detail: topTasks(x.tasks, today).map(t => t.title).join(' · '),
  })

  // Stalled projects: nothing closed in the last 7 days and nothing brand new
  const weekAgo = shift(today, -7)
  const stalled = x.projects.filter(p => p.status === 'active').flatMap(p => {
    const tasks = x.tasks.filter(t => t.projectId === p.id)
    const done = tasks.filter(t => t.status === 'done')
    const pending = topTasks(tasks, today, 1)
    const recent = done.some(t => t.completedAt && dayOf(t.completedAt) > weekAgo)
    if (!pending.length || recent || tasks.every(t => dayOf(t.createdAt) > weekAgo)) return []
    return [{ project: p, next: pending[0], left: tasks.length - done.length, pct: done.length / tasks.length }]
  }).sort((a, b) => b.pct - a.pct || a.left - b.left)
  if (stalled.length) {
    const { project, next, left } = stalled[0]
    out.push({
      id: 'project', area: 'business', icon: '🚀', href: '/dashboard/projects', priority: 54,
      title: `${stalled.length === 1 ? 'Retoma' : `Tienes ${stalled.length} proyectos detenidos. Empieza por`} ${project.name}`,
      detail: `Es el más cercano a terminar: ${left === 1 ? 'queda 1 tarea' : `quedan ${left} tareas`}. Siguiente paso: ${next.title}.`,
    })
  }

  // Debts
  if (x.debtRemaining > 0) {
    const paid = debtPayments(x.transactions).filter(t => t.date.startsWith(today.slice(0, 7))).reduce((a, t) => a + t.amount, 0)
    if (!x.debtBudget && !x.debtPlanned) out.push({
      id: 'debt-plan', area: 'finance', icon: '💵', href: '/dashboard/debt-plan', priority: 70,
      title: 'Ponle fecha al final de tus deudas',
      detail: 'Define cuánto puedes pagar al mes y verás cuándo terminas.',
    })
    else if (Number(today.slice(8)) >= 20 && x.debtBudget - paid >= 1) out.push({
      id: 'debt-month', area: 'finance', icon: '💵', href: '/dashboard/debt-plan', priority: 68,
      title: `Te faltan $${Math.round(x.debtBudget - paid).toLocaleString('es-MX')} del pago de deudas de este mes`,
      detail: 'Abre tu plan para ver a qué deuda abonar primero.',
    })
  }

  return out.sort((a, b) => b.priority - a.priority)
}
