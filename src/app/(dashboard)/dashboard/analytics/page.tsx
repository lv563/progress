'use client'

import { motion } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { BarChart3, TrendingUp, Target, Timer, Dumbbell, Zap, Calendar, Star } from 'lucide-react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, RadarChart, Radar, PolarGrid, PolarAngleAxis, AreaChart, Area } from 'recharts'
import { GlassCard } from '@/components/ui/GlassCard'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { useHabitsStore } from '@/stores/habits.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { useAppStore } from '@/stores/app.store'
import { useTasksStore } from '@/stores/tasks.store'
import { useDailyLogStore } from '@/stores/dailyLog.store'
import { formatXP, getLevelTitle, levelProgress } from '@/lib/utils/format'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useStreak } from '@/lib/hooks/useStreak'
import { habitStats } from '@/lib/utils/habitStats'
import { localDate } from '@/lib/utils/localDate'

const tooltipStyle = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--line-2)', borderRadius: '10px', fontSize: '12px', color: 'var(--ink)' },
}

const SCORE_COLOR = (s: number) => s >= 80 ? 'var(--brand)' : s >= 60 ? 'var(--warn)' : 'var(--danger)'

export default function AnalyticsPage() {
  const { habits, logs: habitLogs } = useHabitsStore()
  const streak = useStreak()
  const { sessions: pomodoroSessions } = usePomodoroStore()
  const { workoutSessions } = usePhysicalStore()
  const { tasks } = useTasksStore()
  const { user } = useAppStore()
  const { getWeekLogs, logs } = useDailyLogStore()

  const weekLogs = getWeekLogs()
  const xpPct = user ? levelProgress(user.xp, user.level) : 0

  // Real week data from daily logs
  const weekHabits = weekLogs.map(l => ({
    day: format(new Date(l.date + 'T12:00:00'), 'EEE', { locale: es }),
    completados: l.habitsCompleted,
    total: l.habitTotal,
    pct: l.habitTotal > 0 ? Math.round((l.habitsCompleted / l.habitTotal) * 100) : 0,
  }))

  const weekFocus = weekLogs.map(l => ({
    day: format(new Date(l.date + 'T12:00:00'), 'EEE', { locale: es }),
    horas: Math.round(l.focusMinutes / 60 * 10) / 10,
    sesiones: l.pomodoroSessions,
  }))

  const weekScores = weekLogs.map(l => ({
    day: format(new Date(l.date + 'T12:00:00'), 'EEE', { locale: es }),
    score: l.score,
    fecha: format(new Date(l.date + 'T12:00:00'), "d MMM", { locale: es }),
  }))

  // Last 14 days for daily history
  const recentLogs = [...logs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 14)

  // Radar: real habit categories
  const categoryScores = ['spiritual', 'physical', 'mental', 'work', 'social', 'health'].map(cat => {
    const catHabits = habits.filter(h => h.category === cat)
    const rates = catHabits.flatMap(h => habitStats(h, habitLogs, localDate()).rate ?? [])
    const avgCompletion = rates.length ? Math.round(rates.reduce((a, r) => a + r, 0) / rates.length * 100) : 0
    return {
      category: cat === 'spiritual' ? 'Espiritual' : cat === 'physical' ? 'Físico' : cat === 'mental' ? 'Mental' : cat === 'work' ? 'Trabajo' : cat === 'social' ? 'Social' : 'Salud',
      value: avgCompletion,
    }
  })

  const avgScore = weekLogs.length > 0
    ? Math.round(weekLogs.reduce((a, l) => a + l.score, 0) / weekLogs.length)
    : 0

  const totalFocusHours = Math.round(pomodoroSessions.filter(s => s.completed).reduce((a, s) => a + s.duration, 0) / 60 * 10) / 10

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <BarChart3 size={24} className="text-brand" /> Análisis
        </h1>
        <p className="text-muted text-sm mt-0.5">Visión completa de tu progreso</p>
      </motion.div>

      {/* Key metrics */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: <Target size={18} />, label: 'Hábitos activos', val: habits.length, sub: `Prom. semanal: ${avgScore}pts`, color: 'var(--brand)' },
          { icon: <Timer size={18} />, label: 'Horas de foco total', val: `${totalFocusHours}h`, sub: `${pomodoroSessions.filter(s => s.completed).length} sesiones`, color: 'var(--brand)' },
          { icon: <Dumbbell size={18} />, label: 'Entrenos total', val: workoutSessions.filter(w => w.completed).length, sub: 'sesiones completadas', color: 'var(--ink-2)' },
          { icon: <Zap size={18} />, label: 'XP Ganado', val: formatXP(user?.xp ?? 0), sub: `Lv.${user?.level} ${getLevelTitle(user?.level ?? 1)}`, color: 'var(--brand)' },
        ].map(m => (
          <GlassCard key={m.label} className="p-4" animate={false}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: `color-mix(in srgb, ${m.color} 13%, transparent)`, color: m.color }}>
              {m.icon}
            </div>
            <p className="text-2xl font-bold text-ink">{m.val}</p>
            <p className="text-xs text-muted mt-0.5">{m.label}</p>
            <p className="text-xs" style={{ color: m.color }}>{m.sub}</p>
          </GlassCard>
        ))}
      </motion.div>

      {/* Weekly score trend */}
      {weekScores.length > 0 && (
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
              <Star size={16} className="text-brand" /> Puntaje diario — Esta semana
            </h3>
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={weekScores}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--brand)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--brand)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => [`${v} pts`, 'Score']} />
                <Area type="monotone" dataKey="score" stroke="var(--brand)" strokeWidth={2} fill="url(#scoreGrad)" dot={{ fill: 'var(--brand)', r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Habits per day */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
              <Target size={16} className="text-brand" /> Hábitos completados — Esta semana
            </h3>
            {weekHabits.length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={weekHabits} barSize={12}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [v, n === 'completados' ? 'Completados' : 'Total']} />
                  <Bar dataKey="total" fill="var(--line)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completados" fill="var(--brand)" radius={[4, 4, 0, 0]} opacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-40 flex items-center justify-center text-muted text-sm">Sin datos esta semana</div>
            )}
          </GlassCard>
        </motion.div>

        {/* Focus hours */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
              <Timer size={16} className="text-brand" /> Horas de foco — Esta semana
            </h3>
            {weekFocus.length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={weekFocus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [`${v}h`, 'Foco']} />
                  <Line type="monotone" dataKey="horas" stroke="var(--brand)" strokeWidth={2} dot={{ fill: 'var(--brand)', r: 3, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-40 flex items-center justify-center text-muted text-sm">Sin datos esta semana</div>
            )}
          </GlassCard>
        </motion.div>

        {/* Life Radar */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-muted" /> Balance de Vida
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={categoryScores}>
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Radar dataKey="value" stroke="var(--brand)" fill="var(--brand)" fillOpacity={0.18} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>

        {/* Level progress */}
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" variant="glow" animate={false}>
            <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
              <Zap size={16} className="text-brand" /> Progreso de Nivel
            </h3>
            <div className="flex items-center gap-6">
              <ProgressRing value={xpPct} size={100} strokeWidth={10} color="var(--brand)" animate={false}>
                <div className="text-center">
                  <p className="text-2xl font-bold text-ink">{user?.level}</p>
                  <p className="text-xs text-muted">nivel</p>
                </div>
              </ProgressRing>
              <div className="flex-1 space-y-3">
                {[
                  { label: 'XP Total', val: formatXP(user?.xp ?? 0), color: 'var(--brand)' },
                  { label: 'Racha actual', val: `${streak}d`, color: 'var(--brand)' },
                  { label: 'Días registrados', val: `${logs.length}`, color: 'var(--ink-2)' },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between">
                    <span className="text-xs text-muted">{s.label}</span>
                    <span className="text-sm font-bold" style={{ color: s.color }}>{s.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>

      {/* Daily history */}
      {recentLogs.length > 0 && (
        <motion.div variants={fadeUp}>
          <GlassCard className="p-5" animate={false}>
            <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
              <Calendar size={16} className="text-muted" /> Historial Diario
            </h3>
            <div className="space-y-2">
              {recentLogs.map(log => {
                const sc = SCORE_COLOR(log.score)
                return (
                  <div key={log.date} className="flex items-center gap-4 p-3 rounded-xl bg-fill hover:bg-fill transition-colors">
                    {/* Date */}
                    <div className="w-20 shrink-0">
                      <p className="text-xs font-semibold text-ink first-letter:uppercase">
                        {format(new Date(log.date + 'T12:00:00'), "EEE d MMM", { locale: es })}
                      </p>
                    </div>

                    {/* Score badge */}
                    <div className="w-10 shrink-0 text-center">
                      <span className="text-sm font-bold" style={{ color: sc }}>{log.score}</span>
                      <p className="text-xs text-muted">pts</p>
                    </div>

                    {/* Mini bars */}
                    <div className="flex-1 grid grid-cols-4 gap-2 hidden sm:grid">
                      {[
                        { pct: log.habitTotal > 0 ? log.habitsCompleted / log.habitTotal : 0, color: 'var(--brand)', label: `${log.habitsCompleted}/${log.habitTotal} háb` },
                        { pct: Math.min(log.pomodoroSessions / 6, 1), color: 'var(--brand)', label: `${log.pomodoroSessions} pom` },
                        { pct: Math.min(log.waterGlasses / 8, 1), color: 'var(--muted)', label: `${log.waterGlasses}/8 agua` },
                        { pct: log.mealsTarget > 0 ? Math.min(log.mealsEaten / log.mealsTarget, 1) : 0, color: 'var(--brand)', label: `${log.mealsEaten}/${log.mealsTarget} com` },
                      ].map((m, i) => (
                        <div key={i}>
                          <div className="h-1 rounded-full bg-fill overflow-hidden mb-1">
                            <div className="h-full rounded-full" style={{ width: `${m.pct * 100}%`, background: m.color }} />
                          </div>
                          <p className="text-xs text-muted text-center">{m.label}</p>
                        </div>
                      ))}
                    </div>

                    {/* Score bar */}
                    <div className="w-24 shrink-0">
                      <div className="h-1.5 rounded-full bg-fill overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${log.score}%`, background: sc }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </GlassCard>
        </motion.div>
      )}

      {recentLogs.length === 0 && (
        <motion.div variants={fadeUp}>
          <GlassCard className="p-10 text-center" animate={false}>
            <Calendar size={32} className="mx-auto text-muted mb-3" />
            <p className="text-muted text-sm">El historial diario aparecerá aquí al día siguiente de usar la app.</p>
          </GlassCard>
        </motion.div>
      )}
    </motion.div>
  )
}
