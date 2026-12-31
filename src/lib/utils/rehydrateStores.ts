import { useHabitsStore } from '@/stores/habits.store'
import { useTasksStore } from '@/stores/tasks.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { useVaultStore } from '@/stores/vault.store'
import { useRoutineStore } from '@/stores/routine.store'
import { useFinanceStore } from '@/stores/finance.store'
import { useMinistryStore } from '@/stores/ministry.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { useDetoxStore } from '@/stores/detox.store'
import { useNotesStore } from '@/stores/notes.store'
import { useDailyLogStore } from '@/stores/dailyLog.store'
import { useGoalsStore } from '@/stores/goals.store'
import { usePlannerStore } from '@/stores/planner.store'
import { useDailyCommandStore } from '@/stores/dailyCommand.store'
import { useSpiritualStore } from '@/stores/spiritual.store'
import { useStudyStore } from '@/stores/study.store'
import { useWinterArcStore } from '@/stores/winterArc.store'
import { useSeasonStore } from '@/stores/season.store'
import { useVisionStore } from '@/stores/vision.store'
import { useMentalStore } from '@/stores/mental.store'
import { useBiblicalStore } from '@/stores/biblical.store'
import { useLearning15Store } from '@/stores/learning15.store'
import { useReto40Store } from '@/stores/reto40.store'
import { useYearPlanStore } from '@/stores/yearPlan.store'
import { useMiniChallengesStore } from '@/stores/miniChallenges.store'
import { useProfessionalStore } from '@/stores/professional.store'
import { useSleepStore } from '@/stores/sleep.store'
import { useMailExpensesStore } from '@/stores/mailExpenses.store'
import { useControlStore } from '@/stores/control.store'

const userStores = [
  useHabitsStore,
  useTasksStore,
  usePomodoroStore,
  useVaultStore,
  useRoutineStore,
  useFinanceStore,
  useMinistryStore,
  usePhysicalStore,
  useDetoxStore,
  useNotesStore,
  useDailyLogStore,
  useGoalsStore,
  usePlannerStore,
  useDailyCommandStore,
  useSpiritualStore,
  useStudyStore,
  useWinterArcStore,
  useSeasonStore,
  useVisionStore,
  useMentalStore,
  useBiblicalStore,
  useLearning15Store,
  useReto40Store,
  useYearPlanStore,
  useMiniChallengesStore,
  useProfessionalStore,
  useSleepStore,
  useMailExpensesStore,
  useControlStore,
] as const

export const resetAllStores = () => {
  userStores.forEach(store => (store.getState() as { _reset: () => void })._reset())
}

export const rehydrateAllStores = () => {
  userStores.forEach(store => store.persist.rehydrate())
}
