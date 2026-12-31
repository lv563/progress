'use client'

import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { format, addDays, startOfWeek, isBefore } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Dumbbell, Droplets, Plus, Scale, Check, Flame, TrendingUp,
  Settings2, ChevronDown, ChevronUp, Utensils,
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { usePhysicalStore } from '@/stores/physical.store'
import { useAppStore } from '@/stores/app.store'
import { cn } from '@/lib/utils/cn'
import { parseDay } from '@/lib/utils/localDate'
import { levelOf, type DayRoutine, type ExGroup } from '@/data/workouts'
import { saveWorkoutDone } from '@/lib/services/activity'
import { Tabs } from '@/components/ui/Field'
import { WorkoutLog } from '@/components/physical/WorkoutLog'
import { StrengthChart } from '@/components/physical/StrengthChart'
import { BodyMeasures } from '@/components/physical/BodyMeasures'
import { ProgressPhotos } from '@/components/physical/ProgressPhotos'
import { FoodTab } from '@/components/physical/FoodTab'
import { LevelPicker } from '@/components/physical/LevelPicker'
import { TrainingGuide } from '@/components/physical/TrainingGuide'


const DAY_LABELS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const PROGRAM_WEEKS = 17
type Tab = 'hoy' | 'rutina' | 'comida' | 'programa' | 'progreso' | 'guia'
const TABS = [['hoy', 'Hoy'], ['rutina', 'Rutina'], ['comida', 'Comida'], ['progreso', 'Progreso'], ['programa', 'Programa'], ['guia', 'Guía']] as const

// ── Exercise list component ───────────────────────────────────────
function ExerciseList({ groups, color }: { groups: ExGroup[]; color: string }) {
  if (groups.length === 0) return null
  return (
    <div className="mt-3 space-y-2.5">
      {groups.map(g => (
        <div key={g.label}>
          <p className="text-xs font-bold mb-1" style={{ color }}>
            {g.label}
          </p>
          <div className="space-y-1">
            {g.items.map(ex => (
              <div key={ex.name} className="flex items-center justify-between gap-2 py-0.5">
                <span className="text-xs text-ink-2 flex-1">{ex.name}</span>
                <span
                  className="text-xs font-bold font-mono shrink-0 px-1.5 py-0.5 rounded-md"
                  style={{ background: `color-mix(in srgb, ${color} 7%, transparent)`, color }}
                >
                  {ex.sets}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────
export default function PhysicalPage() {
  const {
    workoutSessions, measurements,
    waterLogs, mealCountLogs, mealGoal, waterConfig,
    setWater, setMeals, setMealGoal, updateWaterConfig,
    deleteWorkout, addMeasurement,
    programStartDate, setProgramStartDate,
    getLatestMeasurement, getGymStreak, routineLevel,
  } = usePhysicalStore()
  const ROUTINE = useMemo(() => levelOf(routineLevel).routine, [routineLevel])
  const { addXP } = useAppStore()

  const [tab, setTab]             = useState<Tab>('hoy')
  const [weightModal, setWeightModal]   = useState(false)
  const [newWeight, setNewWeight]       = useState('')
  const [waterConfigModal, setWaterConfigModal] = useState(false)
  const [wcGoal, setWcGoal] = useState('')
  const [wcMl, setWcMl]     = useState('')
  const [mealGoalEdit, setMealGoalEdit] = useState(false)
  const [mealGoalVal, setMealGoalVal]   = useState('')
  const [expandedDay, setExpandedDay]   = useState<number | null>(null)

  const today        = format(new Date(), 'yyyy-MM-dd')
  const dayOfWeek    = new Date().getDay()
  const todayRoutine = ROUTINE[dayOfWeek]

  // Derived reactively from workoutSessions so the button updates instantly on complete
  const todayWorkout = useMemo(
    () => workoutSessions.find(w => w.date === today && w.completed),
    [workoutSessions, today]
  )
  const weekSessions = useMemo(() => {
    const wa = Date.now() - 7 * 86400000
    return workoutSessions.filter(w => new Date(`${w.date}T12:00:00`).getTime() > wa && w.completed)
  }, [workoutSessions])

  const latestMeas   = getLatestMeasurement()
  const gymStreak    = getGymStreak()

  const waterToday    = waterLogs[today] ?? 0
  const mealsToday    = mealCountLogs[today] ?? 0
  const numContainers = Math.max(1, Math.ceil(waterConfig.goalLiters / (waterConfig.containerMl / 1000)))
  const litersToday   = Math.round(waterToday * waterConfig.containerMl) / 1000
  const waterPct      = Math.min(100, waterConfig.goalLiters > 0 ? (litersToday / waterConfig.goalLiters) * 100 : 0)

  const programStart = useMemo(() => {
    const base = programStartDate ? parseDay(programStartDate) : new Date()
    return startOfWeek(base, { weekStartsOn: 1 })
  }, [programStartDate])

  const programWeeks = useMemo(() =>
    Array.from({ length: PROGRAM_WEEKS }, (_, wi) => ({
      weekNum: wi + 1,
      days: Array.from({ length: 7 }, (_, di) => {
        const date = addDays(programStart, wi * 7 + di)
        const dateStr = format(date, 'yyyy-MM-dd')
        const routine = ROUTINE[date.getDay()]
        const isToday = dateStr === today
        const isPast = isBefore(date, new Date()) && !isToday
        const isLogged = workoutSessions.some(s => s.date === dateStr && s.completed)
        return { date, dateStr, isToday, isPast, isLogged, routine }
      }),
    }))
  , [programStart, today, workoutSessions, ROUTINE])

  const completedDaysCount = useMemo(() =>
    programWeeks.flatMap(w => w.days).filter(d => !d.routine.isRest && (d.isPast || d.isToday) && d.isLogged).length
  , [programWeeks])

  const totalTrainingDays = useMemo(() =>
    programWeeks.flatMap(w => w.days).filter(d => !d.routine.isRest).length
  , [programWeeks])

  const currentWeekNum = useMemo(() =>
    (programWeeks.findIndex(w => w.days.some(d => d.isToday)) + 1) || 1
  , [programWeeks])

  // Remove duplicate today sessions on mount (keeps the first one)
  useEffect(() => {
    const dups = usePhysicalStore.getState().workoutSessions
      .filter(w => w.date === today && w.completed)
    if (dups.length > 1) dups.slice(1).forEach(w => deleteWorkout(w.id))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCompleteToday = () => {
    if (todayRoutine.isRest) return
    // Read directly from store (always fresh — prevents multi-click race before re-render)
    const alreadyDone = usePhysicalStore.getState().workoutSessions
      .some(w => w.date === today && w.completed)
    if (alreadyDone) return
    if (!programStartDate) setProgramStartDate(today)
    saveWorkoutDone(today, true, todayRoutine)
    addXP(30, `Entrenamiento: ${todayRoutine.name}`)
  }

  const handleTogglePastWorkout = (dateStr: string, routine: DayRoutine, isLogged: boolean) => {
    if (routine.isRest) return
    saveWorkoutDone(dateStr, !isLogged, routine)
  }

  const handleLogWeight = () => {
    const w = Number(newWeight)
    if (!w || w <= 0) return
    addMeasurement({ date: today, weight: w })
    setWeightModal(false)
    setNewWeight('')
  }

  const weightChartData = measurements
    .filter(m => m.weight).slice(0, 30).reverse()
    .map(m => ({ date: format(parseDay(m.date), 'd/MM'), weight: m.weight }))

  const routineOrdered = [...ROUTINE.slice(1), ROUTINE[0]]

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5 max-w-2xl mx-auto">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <Dumbbell size={24} className="text-brand" /> Físico
          </h1>
          <p className="text-muted text-sm mt-0.5">
            {weekSessions.length} {weekSessions.length === 1 ? 'entreno' : 'entrenos'} esta semana
            {latestMeas?.weight ? ` · ${latestMeas.weight} kg` : ''}
            {gymStreak > 0 && <span className="text-warn font-semibold"> · 🔥 {gymStreak}d racha</span>}
          </p>
        </div>
        {gymStreak >= 3 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-warn/10 border border-warn/30">
            <Flame size={14} className="text-warn" />
            <span className="text-xs font-bold text-warn">{gymStreak} días</span>
          </div>
        )}
      </motion.div>

      {/* Tabs */}
      <motion.div variants={fadeUp}><Tabs tabs={TABS} value={tab} onChange={setTab} /></motion.div>

      <AnimatePresence mode="wait">

        {/* ══ HOY ══ */}
        {tab === 'hoy' && (
          <motion.div key="hoy" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

            <div className="rounded-2xl border p-5"
              style={{ background: `color-mix(in srgb, ${todayRoutine.color} 5%, transparent)`, borderColor: `color-mix(in srgb, ${todayRoutine.color} 19%, transparent)` }}>

              {/* Day header */}
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0"
                  style={{ background: `color-mix(in srgb, ${todayRoutine.color} 13%, transparent)` }}>
                  {todayRoutine.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span className="text-xs font-bold " style={{ color: todayRoutine.color }}>
                      {DAY_LABELS_SHORT[dayOfWeek]}
                    </span>
                    {todayWorkout && (
                      <span className="flex items-center gap-1 text-xs font-bold text-brand bg-brand/10 border border-brand/30 px-2 py-0.5 rounded-full">
                        <Check size={10} /> Completado
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-ink">{todayRoutine.name}</h2>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {todayRoutine.muscles.map(m => (
                      <span key={m} className="text-xs px-2.5 py-0.5 rounded-full font-medium"
                        style={{ background: `color-mix(in srgb, ${todayRoutine.color} 9%, transparent)`, color: todayRoutine.color }}>
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {!todayRoutine.isRest ? (
                <>
                  {/* Exercise list */}
                  <div className="mt-4 pt-4 border-t" style={{ borderColor: `color-mix(in srgb, ${todayRoutine.color} 13%, transparent)` }}>
                    <ExerciseList groups={todayRoutine.exerciseGroups} color={todayRoutine.color} />
                  </div>

                  {/* Cardio + notes */}
                  {(todayRoutine.cardio || todayRoutine.notes) && (
                    <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: `color-mix(in srgb, ${todayRoutine.color} 13%, transparent)` }}>
                      {todayRoutine.cardio && (
                        <p className="text-xs text-muted">
                          <span className="font-bold text-muted mr-1">Cardio:</span>
                          {todayRoutine.cardio}
                        </p>
                      )}
                      {todayRoutine.notes && (
                        <p className="text-xs text-muted italic">{todayRoutine.notes}</p>
                      )}
                    </div>
                  )}

                  {/* Complete button */}
                  <motion.button
                    onClick={handleCompleteToday}
                    whileHover={!todayWorkout ? { scale: 1.01 } : undefined}
                    whileTap={!todayWorkout ? { scale: 0.98 } : undefined}
                    disabled={!!todayWorkout}
                    className={cn(
                      'mt-4 w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2',
                      todayWorkout
                        ? 'bg-brand/10 border border-brand/30 text-brand cursor-default'
                        : 'text-bg shadow-lg'
                    )}
                    style={!todayWorkout ? {
                      background: todayRoutine.color,
                    } : undefined}
                  >
                    <Check size={15} />
                    {todayWorkout ? '¡Sesión registrada! · +30 XP' : 'Marcar como completado · +30 XP'}
                  </motion.button>
                </>
              ) : (
                <p className="text-sm text-muted mt-3">Descansa. El cuerpo crece en reposo.</p>
              )}
            </div>

            {!todayRoutine.isRest && <WorkoutLog key={`${today}-${routineLevel}`} date={today} routine={todayRoutine} />}

            {/* Water */}
            <div className="p-4 rounded-2xl border border-info/30 bg-info/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Droplets size={16} className="text-info" />
                  <span className="text-sm font-semibold text-ink">Agua</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-info tabular-nums">
                    {litersToday.toFixed(1)}L / {waterConfig.goalLiters}L
                  </span>
                  <button aria-label="Configurar agua" onClick={() => { setWcGoal(String(waterConfig.goalLiters)); setWcMl(String(waterConfig.containerMl)); setWaterConfigModal(true) }}
                    className="text-muted hover:text-muted transition-colors p-0.5">
                    <Settings2 size={13} />
                  </button>
                </div>
              </div>
              <div className="flex gap-2 mb-3 flex-wrap">
                {Array.from({ length: numContainers }, (_, i) => (
                  <button aria-label={`Vaso ${i + 1} de agua`} key={i} onClick={() => setWater(i < waterToday ? i : i + 1)}
                    className={cn(
                      'flex-1 min-w-[32px] h-11 rounded-xl transition-all flex items-center justify-center',
                      i < waterToday ? 'bg-info-fill hover:bg-info/20' : 'bg-card hover:bg-info/10 border border-line'
                    )}>
                    <Droplets size={14} className={i < waterToday ? 'text-info' : 'text-ink-2'} />
                  </button>
                ))}
              </div>
              <div className="h-1.5 rounded-full bg-info/15 overflow-hidden">
                <motion.div className="h-full rounded-full bg-info-fill"
                  initial={{ width: 0 }} animate={{ width: `${waterPct}%` }} transition={{ duration: 0.5 }} />
              </div>
              <p className="text-xs text-muted mt-1.5">{waterConfig.containerMl}ml por pote</p>
            </div>

            {/* Meals */}
            <div className="p-4 rounded-2xl border border-warn/30 bg-warn/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Utensils size={16} className="text-warn" />
                  <span className="text-sm font-semibold text-ink">Comidas del día</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-warn tabular-nums">
                    {mealsToday} / {mealGoal} platos
                  </span>
                  <button aria-label="Configurar comidas"
                    onClick={() => { setMealGoalVal(String(mealGoal)); setMealGoalEdit(v => !v) }}
                    className="text-muted hover:text-muted transition-colors p-0.5"
                  >
                    <Settings2 size={13} />
                  </button>
                </div>
              </div>
              {mealGoalEdit && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-card border border-warn/30">
                  <span className="text-xs text-muted">Meta diaria:</span>
                  <input
                    autoFocus type="number" min={1} max={10} value={mealGoalVal}
                    onChange={e => setMealGoalVal(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { const n = Number(mealGoalVal); if (n >= 1) { setMealGoal(n); setMealGoalEdit(false) } }
                      if (e.key === 'Escape') setMealGoalEdit(false)
                    }}
                    className="w-10 text-sm font-bold text-warn focus:outline-none text-center bg-transparent"
                  />
                  <span className="text-xs text-muted flex-1">platos/día</span>
                  <button
                    onClick={() => { const n = Number(mealGoalVal); if (n >= 1) setMealGoal(n); setMealGoalEdit(false) }}
                    className="text-xs font-bold text-warn px-2 py-0.5 rounded-lg bg-warn/15 hover:bg-warn/20 transition-all"
                  >OK</button>
                </div>
              )}
              <div className="flex gap-2 mb-3 flex-wrap">
                {Array.from({ length: mealGoal }, (_, i) => (
                  <button aria-label={`Comida ${i + 1}`} key={i} onClick={() => setMeals(i < mealsToday ? i : i + 1)}
                    className={cn(
                      'flex-1 min-w-[32px] h-11 rounded-xl transition-all flex items-center justify-center',
                      i < mealsToday
                        ? 'bg-warn-fill hover:bg-warn/20'
                        : 'bg-card hover:bg-warn/10 border border-line'
                    )}>
                    <Utensils size={14} className={i < mealsToday ? 'text-warn' : 'text-ink-2'} />
                  </button>
                ))}
              </div>
              <div className="h-1.5 rounded-full bg-warn/15 overflow-hidden">
                <motion.div className="h-full rounded-full bg-warn-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, mealGoal > 0 ? (mealsToday / mealGoal) * 100 : 0)}%` }}
                  transition={{ duration: 0.5 }} />
              </div>
              <p className="text-xs text-muted mt-1.5">Meta: {mealGoal} comidas hoy</p>
            </div>

            {/* Weight */}
            <div className="p-4 rounded-2xl border border-line bg-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-ink">⚖️ Peso</span>
                <button onClick={() => setWeightModal(true)}
                  className="text-xs text-warn px-2 py-0.5 rounded-lg bg-warn/15 hover:bg-warn/20 transition-all flex items-center gap-1">
                  <Plus size={10} /> Reg.
                </button>
              </div>
              {latestMeas?.weight ? (
                <p className="text-2xl font-bold text-warn tabular-nums">
                  {latestMeas.weight}<span className="text-sm font-normal text-muted"> kg</span>
                </p>
              ) : (
                <p className="text-xs text-muted mt-2">Sin registros aún</p>
              )}
            </div>
          </motion.div>
        )}

        {/* ══ RUTINA ══ */}
        {tab === 'rutina' && (
          <motion.div key="rutina" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-3">
            <LevelPicker />

            {routineOrdered.map(r => {
              const isExpanded = expandedDay === r.day
              return (
                <div key={r.day}
                  className="rounded-2xl border overflow-hidden transition-all"
                  style={{
                    background: r.isRest ? 'var(--fill)' : `color-mix(in srgb, ${r.color} 4%, transparent)`,
                    borderColor: r.day === dayOfWeek ? r.color : r.isRest ? 'var(--line)' : `color-mix(in srgb, ${r.color} 15%, transparent)`,
                    borderWidth: r.day === dayOfWeek ? 2 : 1,
                  }}>

                  {/* Day header — clickable */}
                  <button
                    className="w-full p-4 flex items-start gap-3 text-left"
                    onClick={() => setExpandedDay(isExpanded ? null : r.day)}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                      style={{ background: r.isRest ? 'var(--line)' : `color-mix(in srgb, ${r.color} 9%, transparent)` }}>
                      {r.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-muted">
                          {DAY_LABELS_SHORT[r.day]}
                        </span>
                        <span className="text-sm font-bold text-ink">{r.name}</span>
                        {r.day === dayOfWeek && (
                          <span className="text-xs font-bold px-1.5 py-0.5 rounded-full text-bg"
                            style={{ background: r.color }}>HOY</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {r.muscles.map(m => (
                          <span key={m} className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ background: `color-mix(in srgb, ${r.color} 8%, transparent)`, color: r.color }}>
                            {m}
                          </span>
                        ))}
                        {r.isRest && <span className="text-xs text-muted">Recuperación</span>}
                      </div>
                    </div>
                    {!r.isRest && (
                      <div className="shrink-0 text-muted mt-1">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    )}
                  </button>

                  {/* Exercises — expandable */}
                  <AnimatePresence>
                    {isExpanded && !r.isRest && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 border-t" style={{ borderColor: `color-mix(in srgb, ${r.color} 13%, transparent)` }}>
                          <ExerciseList groups={r.exerciseGroups} color={r.color} />
                          {(r.cardio || r.notes) && (
                            <div className="mt-3 pt-3 border-t space-y-1" style={{ borderColor: `color-mix(in srgb, ${r.color} 8%, transparent)` }}>
                              {r.cardio && (
                                <p className="text-xs text-muted">
                                  <span className="font-bold text-muted mr-1">Cardio:</span>
                                  {r.cardio}
                                </p>
                              )}
                              {r.notes && <p className="text-xs text-muted italic">{r.notes}</p>}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </motion.div>
        )}

        {/* ══ PROGRAMA ══ */}
        {tab === 'programa' && (
          <motion.div key="programa" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

            <div className="p-5 rounded-2xl border border-brand/30 bg-brand/10">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs text-brand font-bold ">Programa 4 Meses</p>
                  <p className="text-3xl font-bold text-ink mt-1 tabular-nums">
                    Semana {currentWeekNum}
                    <span className="text-lg font-medium text-muted"> / {PROGRAM_WEEKS}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-brand tabular-nums">{completedDaysCount}</p>
                  <p className="text-xs text-muted">días completados</p>
                </div>
              </div>
              <div className="h-3 rounded-full bg-brand/15 overflow-hidden">
                <motion.div className="h-full rounded-full bg-accent"
                  initial={{ width: 0 }}
                  animate={{ width: `${(completedDaysCount / Math.max(1, totalTrainingDays)) * 100}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }} />
              </div>
              <p className="text-xs text-muted mt-2">
                {completedDaysCount} / {totalTrainingDays} días de entreno
                {' · '}{format(programStart, "d 'de' MMM yyyy", { locale: es })}
                {' → '}{format(addDays(programStart, PROGRAM_WEEKS * 7 - 1), "d 'de' MMM yyyy", { locale: es })}
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-card p-4">
              <div className="grid grid-cols-8 gap-1 mb-2">
                <div />
                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => (
                  <div key={d} className="text-xs text-muted font-medium text-center">{d}</div>
                ))}
              </div>

              <div className="space-y-1">
                {programWeeks.map(week => {
                  const isFirstOfMonth = week.weekNum === 1 || (
                    week.days[0] &&
                    format(week.days[0].date, 'M') !== format(addDays(week.days[0].date, -7), 'M')
                  )
                  return (
                    <div key={week.weekNum}>
                      {isFirstOfMonth && (
                        <p className="text-xs font-bold text-muted mt-2 mb-1 ml-7 first-letter:uppercase">
                          {format(week.days[0].date, 'MMMM', { locale: es })}
                        </p>
                      )}
                      <div className="grid grid-cols-8 gap-1">
                        <div className="text-xs text-ink flex items-center font-mono justify-end pr-1">
                          {week.weekNum}
                        </div>
                        {week.days.map(d => {
                          const r = d.routine
                          let cellBg = ''
                          let cellBorder = ''
                          let icon: React.ReactNode = null

                          if (d.isToday) {
                            cellBg = r.isRest ? 'var(--muted)' : r.color
                            cellBorder = 'transparent'
                            icon = <div className="w-2 h-2 rounded-full bg-card opacity-90" />
                          } else if (r.isRest) {
                            cellBg = 'var(--fill)'; cellBorder = 'var(--line)'
                            icon = <div className="w-1 h-1 rounded-full bg-fill-2" />
                          } else if (d.isPast && d.isLogged) {
                            cellBg = 'var(--brand)'; cellBorder = 'var(--brand)'
                            icon = <Check size={7} className="text-ink" strokeWidth={3} />
                          } else if (d.isPast && !d.isLogged) {
                            cellBg = 'color-mix(in srgb, var(--danger) 12%, transparent)'; cellBorder = 'color-mix(in srgb, var(--danger) 35%, transparent)'
                            icon = <div className="w-1.5 h-1.5 rounded-full bg-danger-fill" />
                          } else {
                            cellBg = 'var(--card)'; cellBorder = 'var(--line)'
                            icon = <div className="w-1.5 h-1.5 rounded-full" style={{ background: `color-mix(in srgb, ${r.color} 31%, transparent)` }} />
                          }

                          const isClickable = d.isPast && !r.isRest
                          return isClickable ? (
                            <button key={d.dateStr}
                              onClick={() => handleTogglePastWorkout(d.dateStr, r, d.isLogged)}
                              title={`${format(d.date, "EEEE d 'de' MMM", { locale: es })} — ${r.name}${d.isLogged ? ' (desmarcar)' : ' (marcar como completado)'}`}
                              className="aspect-square rounded-lg flex items-center justify-center border cursor-pointer transition-opacity hover:opacity-70 active:scale-90"
                              style={{ background: cellBg, borderColor: cellBorder }}>
                              {icon}
                            </button>
                          ) : (
                            <div key={d.dateStr}
                              title={`${format(d.date, "EEEE d 'de' MMM", { locale: es })} — ${r.name}`}
                              className="aspect-square rounded-lg flex items-center justify-center border cursor-default"
                              style={{ background: cellBg, borderColor: cellBorder }}>
                              {icon}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex gap-4 mt-4 pt-3 border-t border-line flex-wrap">
                {[
                  { style: { background: 'var(--brand)', border: '1px solid var(--brand)' }, label: 'Completado' },
                  { style: { background: 'color-mix(in srgb, var(--danger) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 35%, transparent)' }, label: 'Faltó' },
                  { style: { background: 'var(--card)', border: '1px solid var(--line)' }, label: 'Próximo' },
                  { style: { background: 'var(--fill)', border: '1px solid var(--line)' }, label: 'Descanso' },
                ].map(({ style, label }) => (
                  <div key={label} className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded" style={style} />
                    <span className="text-xs text-muted">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'comida' && <motion.div key="comida" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}><FoodTab /></motion.div>}
        {tab === 'guia' && <motion.div key="guia" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}><TrainingGuide /></motion.div>}

        {/* ══ PROGRESO ══ */}
        {tab === 'progreso' && (
          <motion.div key="progreso" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

            <div className={cn('p-4 rounded-2xl border flex items-center gap-4',
              gymStreak >= 3 ? 'border-warn/30 bg-warn/10' : 'border-line bg-fill')}>
              <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center shrink-0',
                gymStreak >= 3 ? 'bg-warn/15' : 'bg-fill')}>
                <Flame size={28} className={gymStreak >= 3 ? 'text-warn' : 'text-ink-2'} />
              </div>
              <div>
                <p className={cn('text-3xl font-bold tabular-nums', gymStreak >= 3 ? 'text-warn' : 'text-muted')}>
                  {gymStreak} {gymStreak === 1 ? 'día' : 'días'}
                </p>
                <p className="text-xs text-muted mt-0.5">Racha consecutiva en el gym</p>
              </div>
              {gymStreak >= 7 && <div className="ml-auto text-2xl">🏆</div>}
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { value: weekSessions.length, label: 'Esta semana', color: 'text-brand' },
                { value: completedDaysCount,  label: 'Días totales', color: 'text-brand' },
                { value: latestMeas?.weight ?? '—', label: 'Peso kg', color: 'text-warn' },
              ].map(({ value, label, color }) => (
                <div key={label} className="p-4 rounded-2xl border border-line bg-card text-center">
                  <p className={cn('text-2xl font-bold', color)}>{value}</p>
                  <p className="text-xs text-muted mt-1">{label}</p>
                </div>
              ))}
            </div>

            {weightChartData.length > 1 ? (
              <div className="p-4 rounded-2xl border border-line bg-card">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-semibold text-ink flex items-center gap-2">
                    <TrendingUp size={14} className="text-warn" /> Evolución del peso
                  </p>
                  <button onClick={() => setWeightModal(true)}
                    className="text-xs text-warn flex items-center gap-1 px-2 py-1 rounded-lg bg-warn/15 hover:bg-warn/20 transition-all">
                    <Plus size={10} /> Agregar
                  </button>
                </div>
                <ResponsiveContainer width="100%" height={140}>
                  <LineChart data={weightChartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: '10px', fontSize: '12px', color: 'var(--ink)' }}
                      formatter={(v) => [`${v} kg`, 'Peso']} />
                    <Line type="monotone" dataKey="weight" stroke="var(--warn)" strokeWidth={2.5} dot={{ fill: 'var(--warn)', r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="p-5 rounded-2xl border border-line bg-card text-center">
                <Scale size={28} className="mx-auto text-ink-2 mb-2" />
                <p className="text-muted text-sm mb-3">Registra al menos 2 pesajes para ver la gráfica</p>
                <Button variant="glow" size="sm" onClick={() => setWeightModal(true)}>
                  <Plus size={14} /> Registrar peso
                </Button>
              </div>
            )}

            {measurements.length > 0 && (
              <div>
                <p className="text-xs text-muted font-medium mb-2">Historial de peso</p>
                <div className="space-y-1.5">
                  {measurements.filter(m => m.weight).slice(0, 8).map(m => (
                    <div key={m.id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-fill border border-line">
                      <Scale size={14} className="text-warn shrink-0" />
                      <span className="text-sm font-bold text-ink tabular-nums">{m.weight} kg</span>
                      <span className="text-xs text-muted">
                        {format(parseDay(m.date), "d 'de' MMMM", { locale: es })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <StrengthChart />
            <BodyMeasures />
            <ProgressPhotos />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <Modal open={weightModal} onClose={() => setWeightModal(false)} title="Registrar Peso">
        <div className="space-y-4">
          <Input label="Peso (kg)" type="number" min={30} max={300} step={0.1} placeholder="75.5"
            value={newWeight} onChange={e => setNewWeight(e.target.value)} icon={<Scale size={14} />} />
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setWeightModal(false)}>Cancelar</Button>
            <Button variant="glow" disabled={!newWeight} onClick={handleLogWeight}>
              <Check size={14} /> Guardar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={waterConfigModal} onClose={() => setWaterConfigModal(false)} title="Configurar Agua">
        <div className="space-y-4">
          <Input label="Meta diaria (litros)" type="number" min={0.5} max={10} step={0.1} placeholder="2.5"
            value={wcGoal} onChange={e => setWcGoal(e.target.value)} icon={<Droplets size={14} />} />
          <Input label="Tamaño de mi pote (ml)" type="number" min={50} max={2000} step={50} placeholder="500"
            value={wcMl} onChange={e => setWcMl(e.target.value)} icon={<Droplets size={14} />} />
          {wcGoal && wcMl && (
            <p className="text-xs text-info">
              → {Math.ceil(Number(wcGoal) / (Number(wcMl) / 1000))} potes para alcanzar la meta
            </p>
          )}
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setWaterConfigModal(false)}>Cancelar</Button>
            <Button variant="glow" disabled={!wcGoal || !wcMl}
              onClick={() => { updateWaterConfig({ goalLiters: Number(wcGoal), containerMl: Number(wcMl) }); setWaterConfigModal(false) }}>
              <Check size={14} /> Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
