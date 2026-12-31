import { useMemo } from 'react'
import { usePlannerStore } from '@/stores/planner.store'
import { useHabitsStore } from '@/stores/habits.store'
import { useTasksStore } from '@/stores/tasks.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { useSpiritualStore } from '@/stores/spiritual.store'
import { useStudyStore } from '@/stores/study.store'
import { useProfessionalStore } from '@/stores/professional.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { useFinanceStore } from '@/stores/finance.store'
import { useCashPlan } from '@/lib/hooks/useCashPlan'
import { useMiniChallengesStore } from '@/stores/miniChallenges.store'
import { challengeById } from '@/data/miniChallenges'
import type { ProgressInput } from '@/lib/utils/yearProgress'

/** The raw records of every module, as the progress and recommendation rules read them. */
export function useProgressInput(): ProgressInput {
  const { morningItems, nightItems, dailyChecks, gymSchedule } = usePlannerStore()
  const { habits, logs: habitLogs } = useHabitsStore()
  const { tasks, projects } = useTasksStore()
  const { workoutSessions, completedDates } = usePhysicalStore()
  const { devotionals, prayerLogs } = useSpiritualStore()
  const studyGoalSessions = useStudyStore(s => s.sessions)
  const studyEntries = useProfessionalStore(s => s.entries)
  const studySessions = useMemo(() => [...studyGoalSessions, ...studyEntries.map(e => ({ date: e.date, hours: e.minutes / 60 }))], [studyGoalSessions, studyEntries])
  const pomodoros = usePomodoroStore(s => s.sessions)
  const { transactions, debtPlan, debts, creditCards, cashPlan } = useFinanceStore()
  const { month, current, debtGoal } = useCashPlan()
  const debtRemaining = debts.reduce((a, d) => a + d.remaining, 0) + creditCards.reduce((a, c) => a + c.balance, 0)
  const completions = useMiniChallengesStore(s => s.completions)
  const challengeDays = useMemo(() => completions.flatMap(c => {
    const challenge = challengeById.get(c.challengeId)
    return challenge ? [{ date: c.date, area: challenge.area }] : []
  }), [completions])
  const debtBudget = cashPlan.on ? debtGoal : debtPlan.monthlyBudget
  const debtPlanned = cashPlan.on || debtBudget > 0
  const debtGoals = useMemo(() => cashPlan.on ? { ...cashPlan.goals, ...(current && { [month]: debtGoal }) } : undefined, [cashPlan, current, month, debtGoal])

  return useMemo(() => ({
    morningItems, nightItems, dailyChecks, gymSchedule, habits, habitLogs, tasks, projects, workoutSessions,
    completedDates, devotionals, prayerLogs, studySessions, pomodoros, transactions, debtBudget, debtPlanned, debtGoals, debtRemaining, challengeDays,
  }), [morningItems, nightItems, dailyChecks, gymSchedule, habits, habitLogs, tasks, projects, workoutSessions,
    completedDates, devotionals, prayerLogs, studySessions, pomodoros, transactions, debtBudget, debtPlanned, debtGoals, debtRemaining, challengeDays])
}
