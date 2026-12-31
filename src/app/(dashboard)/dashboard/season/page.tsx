'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { Crown, Sword, BookOpen, Flame, Zap, Target, Check, X, Calendar, ChevronLeft, Snowflake, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useSeasonStore, MODE_DEFAULTS, type SeasonMode } from '@/stores/season.store'
import { useWinterArcStore } from '@/stores/winterArc.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { useTasksStore } from '@/stores/tasks.store'
import { format, eachDayOfInterval, subDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils/cn'
import { dayOf, localDate, parseDay } from '@/lib/utils/localDate'

const MODE_ICONS: Record<SeasonMode, React.ReactNode> = {
  guerra: <Sword size={20} />,
  monje: <BookOpen size={20} />,
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 20
  const circ = 2 * Math.PI * r
  return (
    <svg width="52" height="52" viewBox="0 0 52 52">
      <circle cx="26" cy="26" r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
      <circle
        cx="26" cy="26" r={r} fill="none"
        stroke={color} strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - score / 100)}
        transform="rotate(-90 26 26)"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      <text x="26" y="30" textAnchor="middle" fontSize="11" fontWeight="bold" fill="var(--ink)">{score}</text>
    </svg>
  )
}

export default function SeasonPage() {
  const { activeSeason, startSeason, endSeason, logDay, getSeasonProgress, getDayLog, getStreakCount } = useSeasonStore()
  const { isActive: winterArcActive, getCurrentDay, config: winterConfig } = useWinterArcStore()
  const { getTodaySessions } = usePomodoroStore()
  const { getTodayWorkout, mealCountLogs } = usePhysicalStore()
  const { tasks } = useTasksStore()
  const router = useRouter()

  const [selectedMode, setSelectedMode] = useState<SeasonMode>('guerra')
  const [months, setMonths] = useState(3)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [logSpiritual, setLogSpiritual] = useState(false)

  const today = localDate()
  const progress = getSeasonProgress()
  const streak = getStreakCount()
  const todayLog = getDayLog(today)

  // Live data from other stores
  const todayPomodoros = getTodaySessions().length
  const todayWorkout = !!getTodayWorkout()
  const todayMeals = mealCountLogs[today] ?? 0
  const todayTasks = useMemo(
    () => tasks.filter(t => t.status === 'done' && !!t.completedAt && dayOf(t.completedAt) === today).length,
    [tasks, today]
  )

  const handleLogDay = () => {
    logDay(today, {
      pomodoros: todayPomodoros,
      tasksCompleted: todayTasks,
      workedOut: todayWorkout,
      meals: todayMeals,
      spiritual: logSpiritual,
    })
    setLogOpen(false)
  }

  // Last 14 days for calendar strip
  const last14 = useMemo(
    () => eachDayOfInterval({ start: subDays(new Date(), 13), end: new Date() }),
    []
  )

  if (!activeSeason) {
    return (
      <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6 max-w-2xl mx-auto">
        <motion.div variants={fadeUp}>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <Crown size={24} className="text-warn" /> Temporada
          </h1>
          <p className="text-muted text-sm mt-1">Elige un modo y lanza tu temporada de transformación</p>
        </motion.div>

        {/* ── Winter Arc card ── */}
        <motion.div variants={fadeUp}>
          <button
            onClick={() => router.push('/dashboard/winter-arc')}
            className="w-full text-left p-5 rounded-2xl border border-line-2 bg-card text-ink overflow-hidden relative group hover:border-danger/50 transition-all"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-info/15 border border-info/30 flex items-center justify-center">
                    <Snowflake size={20} className="text-info" />
                  </div>
                  <div>
                    <p className="text-xs text-info font-bold">Temporada especial</p>
                    <p className="text-lg font-bold leading-tight">Winter arc</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-danger group-hover:translate-x-1 transition-transform" />
              </div>
              {winterArcActive && winterConfig ? (
                <div className="flex items-center gap-3">
                  <div className="bg-info/15 border border-info/30 rounded-lg px-3 py-1">
                    <p className="text-xs font-bold text-danger">Día {getCurrentDay()} de {winterConfig.duration}</p>
                  </div>
                  <p className="text-xs text-muted">❄ Activo · Toca para continuar</p>
                </div>
              ) : (
                <p className="text-xs text-muted leading-relaxed">
                  Temporada de 30, 60 o 90 días de transformación radical. Puntaje diario, racha, XP y línea de tiempo de beneficios.
                </p>
              )}
              {/* decorative circles */}
              <div className="flex gap-1 mt-3 opacity-30">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div key={i} className="w-2 h-2 rounded-full border border-line-2" />
                ))}
              </div>
            </div>
          </button>
        </motion.div>

        <motion.div variants={fadeUp}>
          <p className="text-xs text-muted font-bold mb-3">Temporadas clásicas</p>
        </motion.div>

        {/* Mode cards */}
        <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(['guerra', 'monje'] as SeasonMode[]).map(mode => {
            const meta = MODE_DEFAULTS[mode]
            const selected = selectedMode === mode
            return (
              <button
                key={mode}
                onClick={() => setSelectedMode(mode)}
                className={cn(
                  'text-left p-5 rounded-2xl border transition-all',
                  selected ? 'border-transparent' : 'border-line bg-fill hover:border-line-2'
                )}
                style={selected ? { background: meta.bg, borderColor: `color-mix(in srgb, ${meta.color} 25%, transparent)` } : undefined}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: meta.accent, color: meta.color }}>
                    {MODE_ICONS[mode]}
                  </div>
                  <div>
                    <p className="font-bold text-ink text-base">{meta.label}</p>
                    {selected && <p className="text-xs font-medium mt-0.5" style={{ color: meta.color }}>Seleccionado</p>}
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed mb-3">{meta.desc}</p>
                <div className="space-y-1">
                  {meta.pillars.map(p => (
                    <div key={p} className="flex items-center gap-1.5 text-xs text-muted">
                      <div className="w-1 h-1 rounded-full shrink-0" style={{ background: meta.color }} />
                      {p}
                    </div>
                  ))}
                </div>
              </button>
            )
          })}
        </motion.div>

        {/* Duration + launch */}
        <motion.div variants={fadeUp} className="p-5 rounded-2xl border border-line bg-card space-y-4">
          <div>
            <p className="text-sm font-semibold text-ink mb-3 flex items-center gap-2">
              <Calendar size={14} className="text-muted" /> Duración
            </p>
            <div className="flex gap-2 flex-wrap">
              {[1, 2, 3, 6, 9, 12].map(m => (
                <button
                  key={m}
                  onClick={() => setMonths(m)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-medium transition-all border',
                    months === m ? 'text-ink' : 'border-line text-muted hover:text-ink-2'
                  )}
                  style={months === m ? {
                    background: `color-mix(in srgb, ${MODE_DEFAULTS[selectedMode].color} 13%, transparent)`,
                    borderColor: `color-mix(in srgb, ${MODE_DEFAULTS[selectedMode].color} 31%, transparent)`,
                    color: MODE_DEFAULTS[selectedMode].color,
                  } : undefined}
                >
                  {m === 1 ? '1 mes' : `${m} meses`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-fill border border-line">
            <div>
              <p className="text-xs text-muted">Inicio</p>
              <p className="text-sm font-bold text-ink">{format(new Date(), "d 'de' MMMM yyyy", { locale: es })}</p>
            </div>
            <div className="text-muted">→</div>
            <div className="text-right">
              <p className="text-xs text-muted">Fin</p>
              <p className="text-sm font-bold text-ink">
                {(() => { const d = new Date(); d.setMonth(d.getMonth() + months); return format(d, "d 'de' MMMM yyyy", { locale: es }) })()}
              </p>
            </div>
          </div>

          <Button
            variant="glow"
            className="w-full"
            onClick={() => startSeason(selectedMode, months)}
          >
            {MODE_ICONS[selectedMode]}
            <span>Lanzar {MODE_DEFAULTS[selectedMode].label}</span>
          </Button>
        </motion.div>
      </motion.div>
    )
  }

  const meta = MODE_DEFAULTS[activeSeason.mode]
  const goals = activeSeason.goals

  const checkItems = [
    {
      key: 'pomodoros',
      label: 'Pomodoros',
      current: todayPomodoros,
      target: goals.pomodorosPerDay,
      done: todayPomodoros >= goals.pomodorosPerDay,
      icon: <Zap size={14} />,
    },
    {
      key: 'workout',
      label: 'Entrenamiento',
      current: todayWorkout ? 1 : 0,
      target: 1,
      done: todayWorkout,
      icon: <Flame size={14} />,
    },
    {
      key: 'meals',
      label: 'Comidas',
      current: todayMeals,
      target: goals.mealsPerDay,
      done: todayMeals >= goals.mealsPerDay,
      icon: <span className="text-xs">🍽</span>,
    },
    {
      key: 'tasks',
      label: 'Tareas',
      current: todayTasks,
      target: goals.tasksPerDay,
      done: todayTasks >= goals.tasksPerDay,
      icon: <Target size={14} />,
    },
    {
      key: 'spiritual',
      label: 'Espiritual',
      current: (todayLog?.spiritual || logSpiritual) ? 1 : 0,
      target: 1,
      done: todayLog?.spiritual || logSpiritual,
      icon: <span className="text-xs">🙏</span>,
    },
  ]

  const liveScore = Math.round(
    (Math.min(1, todayPomodoros / goals.pomodorosPerDay) * 30) +
    (todayWorkout ? 25 : 0) +
    (Math.min(1, todayMeals / goals.mealsPerDay) * 20) +
    (Math.min(1, todayTasks / goals.tasksPerDay) * 15) +
    ((todayLog?.spiritual || logSpiritual) ? 10 : 0)
  )

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5 max-w-2xl mx-auto">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: meta.accent, color: meta.color }}>
            {MODE_ICONS[activeSeason.mode]}
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink">{activeSeason.name}</h1>
            <p className="text-xs text-muted">
              {progress ? `Día ${progress.daysPassed} de ${progress.daysTotal}` : ''}
              {streak > 0 && <span className="text-warn font-semibold ml-2">🔥 {streak} días seguidos</span>}
            </p>
          </div>
        </div>
        <button onClick={() => setConfirmEnd(true)} className="text-xs text-muted hover:text-muted transition-colors flex items-center gap-1">
          <ChevronLeft size={12} /> Terminar
        </button>
      </motion.div>

      {/* Progress bar */}
      {progress && (
        <motion.div variants={fadeUp}>
          <div className="p-4 rounded-2xl border border-line bg-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted">Progreso de la temporada</span>
              <span className="text-xs font-bold" style={{ color: meta.color }}>{progress.pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-fill-2 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: meta.color }}
                initial={{ width: 0 }}
                animate={{ width: `${progress.pct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs text-muted">{format(parseDay(activeSeason.startDate), "d MMM", { locale: es })}</span>
              <span className="text-xs text-muted">{format(parseDay(activeSeason.endDate), "d MMM yyyy", { locale: es })}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Today checklist */}
      <motion.div variants={fadeUp}>
        <div className="p-5 rounded-2xl border bg-card" style={{ borderColor: `color-mix(in srgb, ${meta.color} 19%, transparent)` }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ink">Hoy — {format(new Date(), "EEEE d", { locale: es })}</h3>
            <div className="flex items-center gap-3">
              <ScoreRing score={liveScore} color={meta.color} />
              <Button size="sm" variant="glow" onClick={() => setLogOpen(true)}>
                Guardar día
              </Button>
            </div>
          </div>
          <div className="space-y-2.5">
            {checkItems.map(item => (
              <div key={item.key} className="flex items-center gap-3">
                <div className={cn(
                  'w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all',
                  item.done ? 'bg-brand/15' : 'bg-fill'
                )}>
                  {item.done
                    ? <Check size={13} className="text-brand" />
                    : <span className="opacity-40" style={{ color: meta.color }}>{item.icon}</span>
                  }
                </div>
                <span className={cn('text-sm flex-1', item.done ? 'text-ink' : 'text-muted')}>
                  {item.label}
                </span>
                <span className="text-xs font-mono" style={{ color: item.done ? 'var(--brand)' : 'var(--muted)' }}>
                  {item.current}/{item.target}
                </span>
                {/* Mini progress */}
                <div className="w-16 h-1.5 rounded-full bg-fill-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, (item.current / item.target) * 100)}%`,
                      background: item.done ? 'var(--brand)' : meta.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 14-day calendar strip */}
      <motion.div variants={fadeUp}>
        <div className="p-4 rounded-2xl border border-line bg-card">
          <p className="text-xs text-muted font-medium mb-3">Últimos 14 días</p>
          <div className="grid grid-cols-7 gap-1.5">
            {last14.map(day => {
              const key = localDate(day)
              const log = activeSeason.dayLogs.find(d => d.date === key)
              const isToday = key === today
              const isFuture = day > new Date()
              return (
                <div
                  key={key}
                  className={cn(
                    'flex flex-col items-center gap-0.5 p-1.5 rounded-xl border transition-all',
                    isToday ? 'border-line' : 'border-line',
                  )}
                  style={isToday ? { borderColor: `color-mix(in srgb, ${meta.color} 31%, transparent)` } : undefined}
                >
                  <span className="text-xs text-muted">{format(day, 'EEE', { locale: es }).slice(0, 2)}</span>
                  <span className="text-xs font-bold text-muted">{format(day, 'd')}</span>
                  {!isFuture && log ? (
                    <div
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold"
                      style={{
                        background: log.score >= 80 ? `color-mix(in srgb, ${meta.color} 19%, transparent)` : log.score >= 50 ? 'rgba(245,158,11,0.2)' : 'rgba(239,68,68,0.15)',
                        color: log.score >= 80 ? meta.color : log.score >= 50 ? 'var(--warn)' : 'var(--brand)',
                      }}
                    >
                      {log.score}
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-lg bg-fill flex items-center justify-center">
                      <span className="text-muted text-xs">{isFuture ? '' : '—'}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div className="flex gap-3 mt-3 text-xs text-muted">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: `color-mix(in srgb, ${meta.color} 25%, transparent)` }} />≥80 excelente</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block bg-warn/30" />≥50 bien</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block bg-danger/25" />&lt;50 mejorar</span>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={fadeUp} className="grid grid-cols-3 gap-3">
        {[
          { label: 'Días registrados', value: activeSeason.dayLogs.length, color: meta.color },
          { label: 'Promedio score', value: activeSeason.dayLogs.length > 0 ? Math.round(activeSeason.dayLogs.reduce((a, d) => a + d.score, 0) / activeSeason.dayLogs.length) : '—', color: 'var(--brand)' },
          { label: 'Días perfectos', value: activeSeason.dayLogs.filter(d => d.score >= 80).length, color: 'var(--warn)' },
        ].map(s => (
          <div key={s.label} className="p-4 rounded-2xl border border-line bg-card text-center">
            <p className="text-2xl font-bold tabular-nums" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs text-muted mt-1">{s.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Log spiritual modal */}
      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Guardar día">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-fill border border-line space-y-2.5">
            {checkItems.map(item => (
              <div key={item.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <span style={{ color: item.done ? 'var(--brand)' : 'var(--muted)' }}>{item.icon}</span>
                  {item.label}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">{item.current}/{item.target}</span>
                  {item.done
                    ? <Check size={14} className="text-brand" />
                    : <X size={14} className="text-muted" />
                  }
                </div>
              </div>
            ))}
          </div>
          <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl bg-fill border border-line">
            <div
              onClick={() => setLogSpiritual(v => !v)}
              className={cn(
                'w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all',
                logSpiritual ? 'bg-brand/15 border-brand' : 'border-line'
              )}
            >
              {logSpiritual && <Check size={11} className="text-brand" />}
            </div>
            <span className="text-sm text-ink-2">🙏 Práctica espiritual completada</span>
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setLogOpen(false)}>Cancelar</Button>
            <Button variant="glow" onClick={handleLogDay}>
              <Check size={14} /> Guardar día
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm end modal */}
      <Modal open={confirmEnd} onClose={() => setConfirmEnd(false)} title="¿Terminar temporada?">
        <div className="space-y-4">
          <p className="text-sm text-muted">Esta acción marcará la temporada como finalizada. El historial se conserva.</p>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setConfirmEnd(false)}>Cancelar</Button>
            <Button variant="glow" onClick={() => { endSeason(); setConfirmEnd(false) }}>
              Terminar temporada
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
