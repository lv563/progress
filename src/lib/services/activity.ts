/**
 * Actions that touch more than one module. Each fact lives in one store:
 * gym → physical, prayer and Bible → spiritual, one-off tasks → tasks.
 */
import { usePlannerStore, type DailyCheckItem } from '@/stores/planner.store'
import { useSpiritualStore } from '@/stores/spiritual.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { useTasksStore } from '@/stores/tasks.store'
import { useSleepStore } from '@/stores/sleep.store'
import { toMinutes, type SleepLog } from '@/lib/utils/sleepPlan'
import { ROOM_IDEAS, type RoomIdea } from '@/data/roomIdeas'
import { useYearPlanStore } from '@/stores/yearPlan.store'
import { MORNING_ROUTINE, NIGHT_ROUTINE, PROJECT_SEEDS } from '@/data/plan2027'
import { useMiniChallengesStore } from '@/stores/miniChallenges.store'
import type { MiniChallenge } from '@/data/miniChallenges'
import { dayOf, localDate } from '@/lib/utils/localDate'
import { asExercise, levelOf, type DayRoutine, type RoutineLevel } from '@/data/workouts'
import type { ExerciseSet, WorkoutSession } from '@/types'

/** Check or uncheck a routine step and mirror prayer / Bible reading in the spiritual module. */
export function toggleRoutineItem(date: string, item: DailyCheckItem) {
  const planner = usePlannerStore.getState()
  planner.toggleDailyCheck(date, item.id)
  if (!item.link) return

  const { dailyChecks, morningItems, nightItems } = usePlannerStore.getState()
  const isDone = (id: string) => dailyChecks.some(c => c.date === date && c.itemId === id && c.done)
  const done = isDone(item.id)
  const spiritual = useSpiritualStore.getState()

  if (item.link === 'prayer') {
    const count = spiritual.prayerLogs.find(p => p.date === date)?.count ?? 0
    spiritual.setPrayerCount(date, Math.max(0, count + (done ? 1 : -1)))
  } else if (done) {
    spiritual.markDevotional(date)
  } else if (![...morningItems, ...nightItems].some(i => i.link === 'bible' && isDone(i.id))) {
    spiritual.unmarkDevotional(date)
  }
}

export const workoutOn = (sessions: WorkoutSession[], date: string) =>
  sessions.find(w => dayOf(w.date) === date && w.completed)

/** Set the day's workout as done or not, keeping any sets already written down. */
export function saveWorkoutDone(date: string, done: boolean, routine: Pick<DayRoutine, 'name' | 'type'>) {
  const physical = usePhysicalStore.getState()
  const sessions = physical.workoutSessions.filter(w => dayOf(w.date) === date)
  if (!done) return sessions.filter(w => w.completed).forEach(w =>
    w.exercises.length ? physical.updateWorkout(w.id, { completed: false }) : physical.deleteWorkout(w.id))
  if (sessions.some(w => w.completed)) return
  if (sessions[0]) physical.updateWorkout(sessions[0].id, { completed: true })
  else physical.addWorkout({ date, type: routine.type, name: routine.name, exercises: [], duration: 0, volume: 0, mood: 3, completed: true })
}

/** Write down the sets of one exercise in that day's session, creating it if needed. An empty list removes it. */
export function saveSets(date: string, routine: Pick<DayRoutine, 'name' | 'type'>, name: string, sets: ExerciseSet[]) {
  const physical = usePhysicalStore.getState()
  const session = physical.workoutSessions.find(w => dayOf(w.date) === date)
  const exercise = asExercise(name)
  const others = (session?.exercises ?? []).filter(e => e.exerciseId !== exercise.id)
  const exercises = sets.length ? [...others, { exerciseId: exercise.id, exercise, sets }] : others
  const volume = exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps * x.weight, 0), 0)
  if (session) physical.updateWorkout(session.id, { exercises, volume })
  else if (sets.length) physical.addWorkout({ date, type: routine.type, name: routine.name, exercises, duration: 0, volume, mood: 3, completed: false })
}

/** Change the routine and the training days the planner uses. */
export function chooseLevel(id: RoutineLevel) {
  usePhysicalStore.getState().setRoutineLevel(id)
  const planner = usePlannerStore.getState()
  levelOf(id).routine.forEach(d => planner.updateGymDay(d.day, { name: d.name, muscles: d.muscles.join(', '), isRest: d.isRest, hasCardio: !!d.cardio }))
}

/** Mark the day's workout. Returns true when it ended up done. */
export function toggleGym(date: string): boolean {
  const physical = usePhysicalStore.getState()
  const done = workoutOn(physical.workoutSessions, date)
  if (done) {
    // A session with logged exercises keeps its detail; only the empty check is removed
    if (done.exercises.length) physical.updateWorkout(done.id, { completed: false })
    else physical.deleteWorkout(done.id)
    return false
  }
  const pending = physical.workoutSessions.find(w => dayOf(w.date) === date)
  if (pending) physical.updateWorkout(pending.id, { completed: true })
  else physical.addWorkout({
    date, type: 'custom', name: usePlannerStore.getState().getGymForDate(date).name,
    exercises: [], duration: 0, volume: 0, mood: 3, completed: true,
  })
  return true
}

const NIGHT_PHONE = 'pm4', NIGHT_BED = 'y27-pm-dormir'

/** Save a night and check the matching steps of the previous evening's routine. Never unchecks what they marked. */
export function saveNight(log: SleepLog, targetBed: string) {
  useSleepStore.getState().saveLog(log)
  const evening = new Date(`${log.date}T12:00:00`)
  evening.setDate(evening.getDate() - 1)
  const date = localDate(evening)
  const planner = usePlannerStore.getState()
  // Minutes from noon, so 00:30 counts as later than 23:30
  const late = (t: string) => (toMinutes(t) + 720) % 1440
  const check = (id: string, ok: boolean) => {
    const known = planner.nightItems.some(i => i.id === id)
    if (ok && known && !planner.dailyChecks.some(c => c.date === date && c.itemId === id && c.done)) planner.toggleDailyCheck(date, id)
  }
  check(NIGHT_PHONE, !log.phone)
  check(NIGHT_BED, late(log.bed) <= late(targetBed) + 15)
}

/** Turn a room idea into a small project with its steps. Safe to call twice. */
export function startRoomProject(idea: RoomIdea) {
  const store = useTasksStore.getState()
  const id = `room-${idea.id}`
  if (store.projects.some(p => p.id === id)) return
  store.addProject({ id, name: idea.title, icon: '🛏️', color: 'var(--brand)', kind: 'personal', status: 'active', priority: 'p2', objective: idea.why })
  idea.steps.forEach(title => store.addTask({ title, status: 'todo', priority: 'p2', projectId: id, tags: [] }))
}

/** Close a project. A room idea also closes its task in the bigger project, so it is not marked twice. */
export function completeProject(id: string) {
  const store = useTasksStore.getState()
  store.updateProject(id, { status: 'completed', completedAt: localDate() })
  const finishes = ROOM_IDEAS.find(i => `room-${i.id}` === id)?.finishes
  const task = finishes && store.tasks.find(t => t.title === finishes && t.projectId !== id && t.status !== 'done')
  if (task) store.moveTask(task.id, 'done')
}

/** Complete or undo a mini challenge. Gym, Bible and prayer ones are recorded in their module too. */
export function toggleChallenge(period: string, challenge: MiniChallenge): boolean {
  const store = useMiniChallengesStore.getState()
  const id = `${period}|${challenge.id}`
  const previous = store.completions.find(c => c.id === id)
  const spiritual = useSpiritualStore.getState()

  if (previous) {
    if (previous.linked) {
      const { date } = previous
      if (challenge.action === 'workout' && workoutOn(usePhysicalStore.getState().workoutSessions, date)) toggleGym(date)
      if (challenge.action === 'prayer') {
        const count = spiritual.prayerLogs.find(p => p.date === date)?.count ?? 0
        spiritual.setPrayerCount(date, Math.max(0, count - 1))
      }
      if (challenge.action === 'bible') {
        const { morningItems, nightItems, dailyChecks } = usePlannerStore.getState()
        const readInRoutine = [...morningItems, ...nightItems].some(i =>
          i.link === 'bible' && dailyChecks.some(c => c.date === date && c.itemId === i.id && c.done))
        if (!readInRoutine) spiritual.unmarkDevotional(date)
      }
    }
    store.removeCompletion(id)
    return false
  }

  const date = localDate()
  let linked = false
  if (challenge.action === 'workout' && !workoutOn(usePhysicalStore.getState().workoutSessions, date)) linked = toggleGym(date)
  if (challenge.action === 'prayer') { spiritual.addPrayer(date); linked = true }
  if (challenge.action === 'bible' && !spiritual.devotionals.some(d => d.date === date && d.completed)) {
    spiritual.markDevotional(date)
    linked = true
  }
  store.addCompletion({ id, challengeId: challenge.id, date, linked })
  return true
}

/** Put the evidence-based routines in place. Steps they added themselves and past checks are kept. */
export function applyRoutines() {
  usePlannerStore.setState(s => {
    const merge = (current: DailyCheckItem[], seeds: typeof MORNING_ROUTINE, type: 'morning' | 'night') => {
      const ids = new Set(seeds.map(i => i.id))
      return [...seeds.map(i => ({ ...i, type })), ...current.filter(i => !ids.has(i.id))]
        .map((i, order) => ({ ...i, order }))
    }
    return {
      morningItems: merge(s.morningItems, MORNING_ROUTINE, 'morning'),
      nightItems: merge(s.nightItems, NIGHT_ROUTINE, 'night'),
    }
  })
}

/** Add the starter routines and projects once. Existing items, projects and tasks are kept. */
export function loadStarterPlan() {
  if (useYearPlanStore.getState().starterLoaded) return

  applyRoutines()

  useTasksStore.setState(s => {
    const now = new Date().toISOString()
    const projects = [...s.projects]
    const tasks = [...s.tasks]
    for (const { tasks: titles, ...seed } of PROJECT_SEEDS) {
      const existing = projects.find(p => p.id === seed.id || p.name.trim().toLowerCase() === seed.name.toLowerCase())
      if (!existing) projects.push({ ...seed, status: 'active', tasks: [], createdAt: now })
      const projectId = existing?.id ?? seed.id
      titles.forEach((title, i) => {
        const id = `${seed.id}-t${i + 1}`
        const known = tasks.some(t => t.id === id ||
          (t.projectId === projectId && t.title.trim().toLowerCase() === title.toLowerCase()))
        if (!known) tasks.push({
          id, title, projectId, status: 'todo', priority: 'p1', tags: [], order: tasks.length, createdAt: now,
        })
      })
    }
    return { projects, tasks }
  })

  useYearPlanStore.getState().setStarterLoaded()
}
