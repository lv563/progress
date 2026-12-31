import { useDailyLogStore } from '@/stores/dailyLog.store'
import { useHabitsStore } from '@/stores/habits.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { usePlannerStore } from '@/stores/planner.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { useTasksStore } from '@/stores/tasks.store'
import { habitDueOn } from '@/lib/utils/yearProgress'
import { dayOf, localDate } from '@/lib/utils/localDate'

/** Save the summary of the last day the app was used, from that day's own records. */
export function closeFinishedDay() {
  const { lastResetDate: date, saveLog, setLastResetDate } = useDailyLogStore.getState()
  const today = localDate()
  if (date === today) return

  if (date && date < today) {
    const { habits, logs } = useHabitsStore.getState()
    const { waterLogs, waterConfig, mealLogs, mealCountLogs, mealGoal, workoutSessions, completedDates } = usePhysicalStore.getState()
    const due = habits.filter(h => habitDueOn(h, date))
    const habitsDone = due.filter(h => logs.some(l => l.habitId === h.id && l.date === date && l.completed)).length
    const sessions = usePomodoroStore.getState().sessions.filter(s => s.completed && dayOf(s.startedAt) === date)
    const tasksCompleted = useTasksStore.getState().tasks.filter(t => t.status === 'done' && t.completedAt && dayOf(t.completedAt) === date).length
    const glasses = waterLogs[date] ?? 0
    const gymDone = completedDates.includes(date) || workoutSessions.some(w => w.completed && dayOf(w.date) === date)
    const weekday = new Date(`${date}T12:00:00`).getDay()
    const gymPlanned = usePlannerStore.getState().gymSchedule.some(g => g.weekday === weekday && !g.isRest)

    // [points earned, points possible]: a rest day or a day without habits is not penalised
    const parts = [
      due.length ? [habitsDone / due.length * 30, 30] : [0, 0],
      [Math.min(sessions.length, 4) / 4 * 25, 25],
      [waterConfig.goalLiters > 0 ? Math.min(glasses * waterConfig.containerMl / 1000 / waterConfig.goalLiters, 1) * 20 : 0, 20],
      [tasksCompleted ? 10 : 0, 10],
      gymPlanned || gymDone ? [gymDone ? 15 : 0, 15] : [0, 0],
    ]
    const sum = (i: number) => parts.reduce((a, p) => a + p[i], 0)

    saveLog({
      date,
      habitsCompleted: habitsDone,
      habitTotal: due.length,
      pomodoroSessions: sessions.length,
      focusMinutes: sessions.reduce((a, s) => a + s.duration, 0),
      tasksCompleted,
      waterGlasses: glasses,
      waterGoal: Math.max(1, Math.ceil(waterConfig.goalLiters * 1000 / waterConfig.containerMl)),
      mealsEaten: mealCountLogs[date] ?? mealLogs.filter(m => m.date === date).length,
      mealsTarget: mealGoal,
      gymDone,
      score: Math.round(sum(0) / sum(1) * 100),
    })
  }
  setLastResetDate(today)
}
