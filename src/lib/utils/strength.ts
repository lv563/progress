import type { ExerciseSet, WorkoutSession } from '@/types'
import { isLower, parseSets } from '@/data/workouts'
import { dayOf } from './localDate'

/** Epley estimate of the most weight they could lift once. Unreliable above 12 reps, so those count as 12. */
export const oneRepMax = (s: Pick<ExerciseSet, 'reps' | 'weight'>) => s.reps <= 1 ? s.weight * s.reps : s.weight * (1 + Math.min(s.reps, 12) / 30)

export interface StrengthPoint { date: string; sets: ExerciseSet[]; best: ExerciseSet; estimate: number }

/** Every day an exercise was logged, oldest first. */
export function history(sessions: WorkoutSession[], exerciseId: string): StrengthPoint[] {
  return sessions.flatMap(w => w.exercises.filter(e => e.exerciseId === exerciseId && e.sets.length).map(e => {
    const best = e.sets.reduce((a, b) => oneRepMax(b) > oneRepMax(a) || (oneRepMax(b) === oneRepMax(a) && b.reps > a.reps) ? b : a)
    return { date: dayOf(w.date), sets: e.sets, best, estimate: Math.round(oneRepMax(best) * 10) / 10 }
  })).sort((a, b) => a.date.localeCompare(b.date))
}

export interface NextStep { weight: number; reps: number; text: string }

/** Double progression: first more reps with the same weight, then more weight. */
export function nextStep(last: StrengthPoint | undefined, name: string, plan: string, daysAway: number): NextStep | null {
  if (!last) return null
  const { sets, min, max } = parseSets(plan)
  const weight = Math.max(...last.sets.map(s => s.weight))
  const working = last.sets.filter(s => s.weight === weight)
  const lowest = Math.min(...working.map(s => s.reps))
  if (weight === 0) return { weight: 0, reps: Math.min(max, lowest + 1), text: lowest >= max ? 'Llegaste al máximo. Agrega peso o hazlo más lento.' : 'Intenta una repetición más por serie.' }
  if (daysAway >= 14) { const w = Math.round(weight * 0.85 / 2.5) * 2.5; return { weight: w, reps: min, text: `Vuelves después de ${daysAway} días. Empieza con ${w} kg.` } }
  if (lowest >= max && working.length >= sets) { const up = weight + (isLower(name) ? 5 : 2.5); return { weight: up, reps: min, text: `Completaste todas las series. Sube a ${up} kg.` } }
  if (lowest < min) return { weight, reps: min, text: `Repite ${weight} kg hasta hacer ${min} en todas las series.` }
  return { weight, reps: Math.min(max, lowest + 1), text: `Mantén ${weight} kg y busca una repetición más.` }
}
