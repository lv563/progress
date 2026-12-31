import { STAGES } from '@/data/controlProgram'

export interface ControlDay {
  stage: number
  done: string[]          // tasks checked here; the rest come from other modules
  minutes?: number        // screen time of the day
  limit?: number          // the limit that applied when it was closed
  free?: boolean          // no adult content
}
export interface Lapse { id: string; date: string; triggers: string[]; note?: string }

/** Screen time allowed in a stage, rounded to 15 minutes. */
export const phoneLimit = (baseline: number, stage: number) =>
  Math.max(60, Math.round(baseline * STAGES[stage].phone / 15) * 15)

/** What other modules already recorded, so nothing is marked twice. */
export interface DayFacts {
  checks: Set<string>     // `${date}|${routine step}`
  focus: Set<string>      // dates with 25 focused minutes or more
  workouts: Set<string>   // dates with a finished workout
}

export const doneIds = (stage: number, date: string, day: ControlDay | undefined, facts: DayFacts) =>
  new Set(STAGES[stage].tasks.filter(t =>
    t.check ? facts.checks.has(`${date}|${t.check}`)
      : !!day?.done.includes(t.id) || (t.auto === 'focus' && facts.focus.has(date)) || (t.auto === 'workout' && facts.workouts.has(date))
  ).map(t => t.id))

/** A day counts when its tasks are done, it stayed under the limit and free of adult content. */
export const isMet = (date: string, day: ControlDay | undefined, facts: DayFacts) =>
  !!day && day.free === true && day.minutes !== undefined && day.minutes <= (day.limit ?? 0)
  && doneIds(day.stage, date, day, facts).size === STAGES[day.stage].tasks.length

export const metDates = (days: Record<string, ControlDay>, facts: DayFacts) =>
  Object.keys(days).filter(d => isMet(d, days[d], facts)).sort()

export const hm = (min: number) => {
  const h = Math.floor(min / 60), m = Math.round(min % 60)
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`
}

export const DAYS_PER_WEEK_REWARD = 5
/** Weekly rewards earned and not used. Every 5 met days give one, in a row or not. */
export const weekCredits = (met: number, claimed: number) => Math.max(0, Math.floor(met / DAYS_PER_WEEK_REWARD) - claimed)

export function topTriggers(lapses: Lapse[], count = 2): string[] {
  const by = new Map<string, number>()
  lapses.forEach(l => l.triggers.forEach(t => by.set(t, (by.get(t) ?? 0) + 1)))
  return [...by].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, count).map(([t]) => t)
}
