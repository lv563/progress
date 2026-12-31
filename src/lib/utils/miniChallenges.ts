import { MINI_CHALLENGES, challengeById, type Cadence, type MiniChallenge } from '@/data/miniChallenges'
import type { AreaId, Score } from './yearProgress'
import { localDate } from './localDate'

export const CADENCES: { id: Cadence; label: string; count: number; memory: number }[] = [
  { id: 'daily',   label: 'Hoy',         count: 2, memory: 7 },
  { id: 'weekly',  label: 'Esta semana', count: 1, memory: 5 },
  { id: 'monthly', label: 'Este mes',    count: 1, memory: 4 },
]

/** daily:2027-01-04 · weekly:<its Monday> · monthly:2027-01 */
export function periodKey(cadence: Cadence, day: string): string {
  if (cadence === 'daily') return `daily:${day}`
  if (cadence === 'monthly') return `monthly:${day.slice(0, 7)}`
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() - (d.getDay() + 6) % 7)
  return `weekly:${localDate(d)}`
}

/** Harder challenges unlock with 5 and 12 completed in the same area. */
export function areaLevel(area: AreaId, completions: { challengeId: string }[]): 1 | 2 | 3 {
  const n = completions.filter(c => challengeById.get(c.challengeId)?.area === area).length
  return n >= 12 ? 3 : n >= 5 ? 2 : 1
}

export interface PickContext {
  scores: Record<AreaId, Score>          // recent progress, to attend the weakest areas first
  completions: { challengeId: string }[]
  picks: Record<string, string[]>        // period key → challenge ids
}

/** Challenges to offer in a period, one per area: weakest area first, hardest level already unlocked, no recent repeats. */
export function choose(cadence: Cadence, key: string, count: number, ctx: PickContext, exclude: string[] = []): string[] {
  const { memory } = CADENCES.find(c => c.id === cadence)!
  const recentKeys = Object.keys(ctx.picks).filter(k => k.startsWith(`${cadence}:`) && k < key).sort().slice(-memory)
  const recent = recentKeys.flatMap(k => ctx.picks[k])
  const lastSeen = (area: AreaId) => recent.map(id => challengeById.get(id)?.area).lastIndexOf(area)

  const available = MINI_CHALLENGES.filter(c =>
    c.cadence === cadence && !exclude.includes(c.id) && c.level <= areaLevel(c.area, ctx.completions))
  const fresh = available.filter(c => !recent.includes(c.id))
  const chosen: MiniChallenge[] = []

  const rank = (c: MiniChallenge) => {
    // Areas offered recently lose priority, so the weakest one does not take every day
    const seen = lastSeen(c.area)
    return (ctx.scores[c.area]?.pct ?? 50) + (seen < 0 ? 0 : 100 * (seen + 1) / recent.length)
  }
  for (const pool of [fresh, available]) {
    for (const c of [...pool].sort((a, b) => rank(a) - rank(b) || b.level - a.level || a.id.localeCompare(b.id))) {
      if (chosen.length === count) break
      if (!chosen.some(x => x.area === c.area)) chosen.push(c)
    }
  }
  return chosen.map(c => c.id)
}
