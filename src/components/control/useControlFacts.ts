import { useMemo } from 'react'
import { useControlStore } from '@/stores/control.store'
import { usePlannerStore } from '@/stores/planner.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { dayOf } from '@/lib/utils/localDate'
import { metDates, type DayFacts } from '@/lib/utils/control'

const FOCUS_MINUTES = 25

/** The program's days combined with what the other modules recorded. */
export function useControlFacts() {
  const days = useControlStore(s => s.days)
  const stage = useControlStore(s => s.stage)
  const checks = usePlannerStore(s => s.dailyChecks)
  const sessions = usePomodoroStore(s => s.sessions)
  const workouts = usePhysicalStore(s => s.workoutSessions)

  return useMemo(() => {
    const focused = new Map<string, number>()
    sessions.filter(s => s.completed && (s.mode === 'focus' || s.mode === 'deep-work')).forEach(s => {
      const day = dayOf(s.completedAt ?? s.startedAt)
      focused.set(day, (focused.get(day) ?? 0) + s.duration)
    })
    const facts: DayFacts = {
      checks: new Set(checks.filter(c => c.done).map(c => `${c.date}|${c.itemId}`)),
      focus: new Set([...focused].filter(([, m]) => m >= FOCUS_MINUTES).map(([d]) => d)),
      workouts: new Set(workouts.filter(w => w.completed).map(w => dayOf(w.date))),
    }
    const met = metDates(days, facts)
    return { facts, met, metInStage: met.filter(d => days[d].stage === stage).length }
  }, [days, stage, checks, sessions, workouts])
}
