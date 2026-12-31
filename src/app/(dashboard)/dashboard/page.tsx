'use client'

import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { motion, AnimatePresence } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { Flame, Target, Timer, Dumbbell, Church, CheckSquare, Star, TrendingUp, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import { GlassCard } from '@/components/ui/GlassCard'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { HeatmapGrid } from '@/components/ui/HeatmapGrid'
import { useAppStore } from '@/stores/app.store'
import { useHabitsStore } from '@/stores/habits.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { useTasksStore } from '@/stores/tasks.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { useMinistryStore } from '@/stores/ministry.store'
import { useDailyLogStore, type DailyLog } from '@/stores/dailyLog.store'
import { useWinterArcStore } from '@/stores/winterArc.store'
import { formatXP, getLevelTitle, levelProgress } from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import { Recommendations } from '@/components/guide/Recommendations'
import { MiniChallenges } from '@/components/guide/MiniChallenges'
import { useState, useMemo } from 'react'
import Link from 'next/link'
import { dayOf, localDate } from '@/lib/utils/localDate'
import { useStreak } from '@/lib/hooks/useStreak'
import { habitStats } from '@/lib/utils/habitStats'
import { habitDueOn } from '@/lib/utils/yearProgress'

const FOLLOW_UP: Record<string, string> = { call: 'Llamar', visit: 'Visitar', whatsapp: 'Escribir por WhatsApp', pray: 'Orar', email: 'Enviar correo' }

function YesterdayCard({ log }: { log: DailyLog }) {
  const [expanded, setExpanded] = useState(false)
  const scoreColor = log.score >= 80 ? 'var(--brand)' : log.score >= 60 ? 'var(--warn)' : 'var(--danger)'
  const scoreLabel = log.score >= 80 ? '¡Excelente día!' : log.score >= 60 ? 'Buen día' : 'Día para mejorar'

  const waterGoal = log.waterGoal ?? 8

  const tips: string[] = []
  if (log.habitTotal > 0 && log.habitsCompleted / log.habitTotal < 0.7)
    tips.push(`Solo completaste ${log.habitsCompleted}/${log.habitTotal} hábitos — intenta llegar al 70%`)
  if (log.waterGlasses < waterGoal * 0.75)
    tips.push(`Tomaste solo ${log.waterGlasses} vasos de agua — apunta a ${waterGoal}`)
  if (log.pomodoroSessions < 2)
    tips.push('Menos de 2 pomodoros — agrega más bloques de foco')
  if (log.mealsTarget > 0 && log.mealsEaten < log.mealsTarget)
    tips.push(`Solo ${log.mealsEaten}/${log.mealsTarget} comidas registradas`)

  const metrics = [
    { label: 'Hábitos', val: `${log.habitsCompleted}/${log.habitTotal}`, pct: log.habitTotal > 0 ? log.habitsCompleted / log.habitTotal : 0, color: 'var(--brand)' },
    { label: 'Pomodoros', val: `${log.pomodoroSessions}`, pct: Math.min(log.pomodoroSessions / 6, 1), color: 'var(--brand)' },
    { label: 'Agua', val: `${log.waterGlasses}/${waterGoal}`, pct: Math.min(log.waterGlasses / waterGoal, 1), color: 'var(--muted)' },
    { label: 'Comidas', val: `${log.mealsEaten}/${log.mealsTarget}`, pct: log.mealsTarget > 0 ? Math.min(log.mealsEaten / log.mealsTarget, 1) : 0, color: 'var(--brand)' },
  ]

  return (
    <GlassCard className="p-4" animate={false}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp size={15} className="text-muted" />
          <span className="text-sm font-bold text-ink">Resumen de ayer</span>
          <span className="text-xs text-muted">
            {format(new Date(log.date + 'T00:00:00'), "d 'de' MMM", { locale: es })}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-bold" style={{ color: scoreColor }}>{log.score}</span>
            <div>
              <p className="text-xs text-muted leading-none">/100</p>
              <p className="text-xs font-bold leading-none" style={{ color: scoreColor }}>{scoreLabel}</p>
            </div>
          </div>
          <button aria-label={expanded ? 'Ocultar consejos' : 'Ver consejos'} aria-expanded={expanded} onClick={() => setExpanded(e => !e)} className="text-muted hover:text-muted transition-colors">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 mt-3">
        {metrics.map(m => (
          <div key={m.label}>
            <div className="h-1 rounded-full bg-fill overflow-hidden mb-1">
              <div className="h-full rounded-full transition-all" style={{ width: `${m.pct * 100}%`, background: m.color }} />
            </div>
            <p className="text-xs font-bold text-ink text-center">{m.val}</p>
            <p className="text-xs text-muted text-center">{m.label}</p>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {expanded && tips.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 border-t border-line space-y-1.5">
              <p className="text-xs text-muted font-bold mb-2">Para mejorar hoy</p>
              {tips.map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-muted">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent shrink-0 mt-1" />
                  {tip}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  )
}

export default function DashboardPage() {
  const { user } = useAppStore()
  const { habits, logs: habitLogs, getTodayLogs, getStreakDates } = useHabitsStore()
  const streak = useStreak()
  const todayKey = localDate()
  const { getTodaySessions, getWeekMinutes, sessions: pomodoroSessions } = usePomodoroStore()
  const { getTodayTasks } = useTasksStore()
  const { waterLogs, waterConfig, getWeekSessions, getLatestMeasurement } = usePhysicalStore()
  const waterToday = waterLogs[localDate()] ?? 0
  const { getPendingFollowUps } = useMinistryStore()
  const { getYesterdayLog } = useDailyLogStore()
  const winterArc = useWinterArcStore()
  const winterActive = winterArc.isActive

  const today = format(new Date(), "EEEE, d 'de' MMMM", { locale: es })
  const todayLogs = getTodayLogs()
  const todayPomodoros = getTodaySessions()
  const todayTasks = getTodayTasks()
  const weekGymSessions = getWeekSessions()
  const pendingFollowUps = getPendingFollowUps()
  const latestWeight = getLatestMeasurement()
  const xpPct = user ? levelProgress(user.xp, user.level) : 0
  const yesterdayLog = getYesterdayLog()

  const weekFocusHours = useMemo(() => {
    const now = new Date()
    const dow = now.getDay() // 0=Sun
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(d.getDate() - ((dow === 0 ? 6 : dow - 1) - i))
      const ds = localDate(d)
      return pomodoroSessions
        .filter(s => s.completed && dayOf(s.startedAt) === ds)
        .reduce((acc, s) => acc + s.duration, 0) / 60
    })
  }, [pomodoroSessions])

  const dueHabits = habits.filter(h => habitDueOn(h, todayKey))
  const completedHabits = dueHabits.filter(h => todayLogs[h.id]?.completed).length
  const totalHabits = dueHabits.length
  const habitPct = totalHabits > 0 ? (completedHabits / totalHabits) * 100 : 0

  const heatmapData = habits.reduce((acc, h) => {
    getStreakDates(h.id).forEach(date => { acc[date] = (acc[date] ?? 0) + 1 })
    return acc
  }, {} as Record<string, number>)

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Buenos días'
    if (h < 18) return 'Buenas tardes'
    return 'Buenas noches'
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5">
      <motion.div variants={fadeUp}>
        <p className="text-muted text-sm first-letter:uppercase md:hidden">{today}</p>
        <h1 className="text-2xl md:text-3xl font-bold text-ink">{greeting()}, {user?.name?.split(' ')[0] ?? 'Kingdom'}</h1>
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 rounded-2xl border border-line bg-card overflow-hidden">
        {[
          { label: 'Hábitos de hoy', value: `${completedHabits}/${totalHabits}`, note: `${Math.round(habitPct)}% cumplido`, href: '/dashboard/habits' },
          { label: 'Foco de hoy', value: `${Math.round(todayPomodoros.reduce((a, s) => a + s.duration, 0) / 6) / 10}h`, note: `${todayPomodoros.length} ${todayPomodoros.length === 1 ? 'pomodoro' : 'pomodoros'}`, href: '/dashboard/pomodoro' },
          { label: 'Agua', value: `${(waterToday * waterConfig.containerMl / 1000).toFixed(1)}L`, note: `Meta ${waterConfig.goalLiters}L`, href: '/dashboard/physical' },
          { label: 'Racha', value: `${streak} ${streak === 1 ? 'día' : 'días'}`, note: 'Días cumplidos seguidos', href: '/dashboard/progress' },
        ].map((m, i) => (
          <Link key={m.label} href={m.href} className={cn('p-4 hover:bg-fill transition-colors border-line', i % 2 === 1 && 'border-l', i > 1 && 'border-t md:border-t-0', i === 2 && 'md:border-l')}>
            <p className="text-sm text-muted">{m.label}</p>
            <p className="text-2xl font-bold text-ink tabular-nums mt-0.5">{m.value}</p>
            <p className="text-sm text-muted">{m.note}</p>
          </Link>
        ))}
      </motion.div>

      <motion.div variants={fadeUp} className="grid lg:grid-cols-2 gap-3 items-start">
        <Recommendations />
        <MiniChallenges cadence="daily" />
      </motion.div>

      {/* Winter Arc banner */}
      {winterActive && winterArc.config && (
        <motion.div variants={fadeUp}>
          <Link href="/dashboard/winter-arc"
            className="block bg-card rounded-2xl p-4 border border-line hover:border-brand/30 transition-all group overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-brand/8 to-transparent pointer-events-none" />
            <div className="relative z-10 flex items-center gap-4">
              <div className="shrink-0">
                <p className="text-xs text-brand font-bold">❄ Winter arc</p>
                <p className="text-2xl font-bold text-ink leading-none">
                  Día <span className="text-brand">{winterArc.getCurrentDay()}</span>
                  <span className="text-sm font-normal text-muted"> / {winterArc.config.duration}</span>
                </p>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">{winterArc.getColdStreak()}<span className="text-brand">❄</span></p>
                  <p className="text-xs text-muted">Cold streak</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">{winterArc.getTotalXP()}</p>
                  <p className="text-xs text-muted">XP</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">{winterArc.getAverageScore()}%</p>
                  <p className="text-xs text-muted">AVG score</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-brand shrink-0 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </motion.div>
      )}

      {/* Yesterday summary */}
      {yesterdayLog && (
        <motion.div variants={fadeUp}>
          <YesterdayCard log={yesterdayLog} />
        </motion.div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Habit list */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5 h-full" animate={false}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <Target size={16} className="text-brand" /> Hábitos de Hoy
              </h3>
              <span className="text-xs text-muted">{completedHabits}/{totalHabits}</span>
            </div>
            <div className="space-y-3">
              {dueHabits.slice(0, 5).map(habit => {
                const log = todayLogs[habit.id]
                const val = log?.value ?? 0
                const pct = Math.min((val / habit.target) * 100, 100)
                const done = log?.completed ?? false
                return (
                  <div key={habit.id} className="flex items-center gap-3">
                    <ProgressRing value={pct} size={36} strokeWidth={4} color="var(--brand)" animate={false}>
                      <span className="text-sm">{habit.icon}</span>
                    </ProgressRing>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-ink truncate">{habit.name}</p>
                        {done && <span className="text-xs text-ink">✓</span>}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Flame size={10} className="text-brand" />
                        <span className="text-xs text-muted">{habitStats(habit, habitLogs, todayKey).streak}d racha</span>
                      </div>
                    </div>
                  </div>
                )
              })}
              {dueHabits.length === 0 && <p className="text-sm text-muted text-center py-4">Hoy no te toca ningún hábito</p>}
            </div>
          </GlassCard>
        </motion.div>

        {/* Today tasks */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5 h-full" animate={false}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <CheckSquare size={16} className="text-brand" /> Tareas de Hoy
              </h3>
              <span className="text-xs text-muted">{todayTasks.length} pendientes</span>
            </div>
            {todayTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-24 text-muted">
                <CheckSquare size={24} className="mb-2 opacity-40" />
                <p className="text-sm">Sin tareas pendientes</p>
              </div>
            ) : (
              <div className="space-y-2">
                {todayTasks.slice(0, 5).map(task => (
                  <div key={task.id} className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-fill transition-colors">
                    <div className={cn('mt-0.5 w-4 h-4 rounded-md border-2 shrink-0', task.priority === 'p0' ? 'border-danger' : task.priority === 'p1' ? 'border-line-2' : 'border-line-2')} />
                    <p className="text-sm text-ink-2 leading-tight">{task.title}</p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </motion.div>

        {/* XP + Level */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5 h-full" variant="glow" animate={false}>
            <div className="flex items-center gap-4 mb-4">
              <ProgressRing value={xpPct} size={64} strokeWidth={6} color="var(--brand)" animate={false}>
                <span className="text-lg font-bold text-ink">{user?.level}</span>
              </ProgressRing>
              <div>
                <p className="text-xs text-muted font-bold">Nivel actual</p>
                <p className="text-lg font-bold text-ink">{getLevelTitle(user?.level ?? 1)}</p>
                <p className="text-xs text-brand font-bold">{formatXP(user?.xp ?? 0)} XP</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">Progreso al siguiente nivel</span>
                <span className="text-brand font-bold">{Math.round(xpPct)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-fill overflow-hidden">
                <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${xpPct}%` }} transition={{ duration: 1.2, ease: [0.0, 0.0, 0.2, 1] }} />
              </div>
            </div>
          </GlassCard>
        </motion.div>

        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <h3 className="font-bold text-ink flex items-center gap-2 mb-2"><Dumbbell size={16} className="text-brand" /> Gym</h3>
            <p className="text-2xl font-bold text-ink">{weekGymSessions.length}</p>
            <p className="text-sm text-muted">{weekGymSessions.length === 1 ? 'entreno' : 'entrenos'} en los últimos 7 días</p>
            {latestWeight && <p className="text-sm text-ink-2 mt-1">Último peso: {latestWeight.weight} kg</p>}
          </GlassCard>
        </motion.div>

        {/* Ministry */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <div className="flex items-center gap-2 mb-4">
              <Church size={16} className="text-brand" />
              <h3 className="text-sm font-bold text-ink">Seguimientos Pendientes</h3>
              {pendingFollowUps.length > 0 && (
                <span className="ml-auto bg-brand/15 text-brand text-xs px-1.5 py-0.5 rounded-full font-bold">{pendingFollowUps.length}</span>
              )}
            </div>
            {pendingFollowUps.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">Sin seguimientos pendientes</p>
            ) : (
              <div className="space-y-2">
                {pendingFollowUps.slice(0, 3).map(p => (
                  <div key={p.id} className="flex items-center gap-2 p-2 rounded-lg bg-fill">
                    <div className="w-7 h-7 rounded-full bg-brand/20 flex items-center justify-center text-xs font-bold text-brand">{p.name[0]}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{p.name}</p>
                      <p className="text-xs text-muted">{p.followUpType ? FOLLOW_UP[p.followUpType] ?? p.followUpType : ''}</p>
                    </div>
                    <span className="text-xs text-brand">Hoy</span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </motion.div>

        {/* Focus semanal */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <div className="flex items-center gap-2 mb-4">
              <Timer size={16} className="text-brand" />
              <h3 className="text-sm font-bold text-ink">Foco Semanal</h3>
            </div>
            <div className="flex items-end gap-1 h-16">
              {weekFocusHours.map((h, i) => {
                const maxH = Math.max(...weekFocusHours, 1)
                const pct = Math.max((h / maxH) * 100, h > 0 ? 8 : 0)
                return (
                  <div key={i} className="flex-1 flex flex-col justify-end">
                    <motion.div className="rounded-t bg-brand/25 hover:bg-brand/40 transition-colors" style={{ height: `${pct}%` }} initial={{ height: 0 }} animate={{ height: `${pct}%` }} transition={{ delay: i * 0.05, duration: 0.5 }} />
                  </div>
                )
              })}
            </div>
            <div className="flex justify-between mt-1">
              {['L','M','X','J','V','S','D'].map(d => <span key={d} className="flex-1 text-center text-xs text-muted">{d}</span>)}
            </div>
            <p className="text-xs text-muted mt-2">{Math.round(getWeekMinutes() / 60 * 10) / 10}h esta semana</p>
          </GlassCard>
        </motion.div>
      </div>

      {/* Heatmap */}
      <motion.div variants={fadeUp}>
        <GlassCard className="p-5" animate={false}>
          <h3 className="font-bold text-ink mb-4 flex items-center gap-2">
            <Star size={16} className="text-brand" /> Actividad — Últimos 6 meses
          </h3>
          <HeatmapGrid data={heatmapData} weeks={26} maxValue={habits.length} />
          <div className="flex items-center gap-2 mt-3 text-xs text-muted">
            <span>Menos</span>
            {[0,1,2,3,4].map(i => <div key={i} className={`w-3 h-3 rounded-sm heatmap-${i}`} />)}
            <span>Más</span>
          </div>
        </GlassCard>
      </motion.div>
    </motion.div>
  )
}
