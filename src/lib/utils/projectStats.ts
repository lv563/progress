import type { Project, Task } from '@/types'
import { daysBetween } from './yearProgress'

export const PROJECT_PRIORITY = {
  p0: { label: 'Urgente', color: 'text-danger' }, p1: { label: 'Alta', color: 'text-warn' },
  p2: { label: 'Media', color: 'text-info' }, p3: { label: 'Baja', color: 'text-muted' },
} as const
export const PROJECT_STATUS = { active: 'Activo', paused: 'En pausa', completed: 'Terminado', archived: 'Archivado' } as const

/** Progress comes from the project's own tasks. Without tasks there is nothing to measure. */
export function projectStats(project: Project, tasks: Task[], today: string) {
  const own = tasks.filter(t => t.projectId === project.id)
  const done = own.filter(t => t.status === 'done').length
  const open = project.status === 'active' || project.status === 'paused'
  const daysLeft = project.targetDate && open
    ? (project.targetDate >= today ? daysBetween(today, project.targetDate).length - 1 : 1 - daysBetween(project.targetDate, today).length)
    : null
  return { tasks: own, done, total: own.length, pct: own.length ? Math.round(done / own.length * 100) : null, daysLeft }
}

export const deadlineText = (daysLeft: number) =>
  daysLeft === 0 ? 'Vence hoy' : daysLeft > 0 ? `Faltan ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`
    : `Atrasado ${-daysLeft} ${daysLeft === -1 ? 'día' : 'días'}`

const RANK = { p0: 0, p1: 1, p2: 2, p3: 3 }
export const byPriority = (a: Project, b: Project) =>
  RANK[a.priority ?? 'p2'] - RANK[b.priority ?? 'p2'] || (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999')
