import type { Habit, HabitLog } from '@/types'
import { habitDueOn } from './yearProgress'
import { localDate } from './localDate'

/** Streak in due days (today only counts once done) and completion over the last 30 days. */
export function habitStats(habit: Habit, logs: HabitLog[], today: string): { streak: number; rate: number | null } {
  const done = new Set(logs.filter(l => l.habitId === habit.id && l.completed).map(l => l.date))
  const d = new Date(`${today}T12:00:00`)
  let streak = 0
  let alive = true
  let due = 0
  let met = 0
  for (let i = 0; i < 730 && (alive || i < 30); i++) {
    const day = localDate(d)
    const isDone = done.has(day)
    // A day logged before the habit was created still counts
    if (isDone || habitDueOn(habit, day)) {
      if (i < 30 && (isDone || i > 0)) { due++; if (isDone) met++ }
      if (isDone) { if (alive) streak++ } else if (i > 0) alive = false
    } else if (day < habit.createdAt.slice(0, 10)) alive = false
    d.setDate(d.getDate() - 1)
  }
  return { streak, rate: due ? met / due : null }
}
