'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useWinterArcStore, DEFAULT_TRANSFORMATION_GOALS, DEFAULT_RULES, type WinterRule, type WinterTransformationGoal } from '@/stores/winterArc.store'
import { usePomodoroStore } from '@/stores/pomodoro.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { Plus, X, Check, ChevronRight, ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { localDate, parseDay } from '@/lib/utils/localDate'

const todayStr = () => localDate()
const addDays = (date: string, n: number) => {
  const d = parseDay(date); d.setDate(d.getDate() + n)
  return localDate(d)
}
const fmtMins = (mins: number) => {
  const h = Math.floor(mins / 60); const m = mins % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

// ─── Shared dark card wrapper ─────────────────────────────────────────────────
function DarkCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('bg-card border border-line rounded-2xl', className)}>
      {children}
    </div>
  )
}

// ─── Setup Wizard ─────────────────────────────────────────────────────────────
type SetupStep = 1 | 2 | 3 | 4

function SetupWizard({ onActivate }: { onActivate: () => void }) {
  const { activate } = useWinterArcStore()
  const [step, setStep] = useState<SetupStep>(1)
  const [duration, setDuration] = useState<30 | 60 | 90>(90)
  const [mainGoal, setMainGoal] = useState('')
  const [secondaryGoals, setSecondaryGoals] = useState<string[]>([])
  const [goalInput, setGoalInput] = useState('')
  const [rules, setRules] = useState<WinterRule[]>(DEFAULT_RULES)
  const [ruleInput, setRuleInput] = useState('')
  const [identityStatement, setIdentityStatement] = useState('No estoy intentando cambiar mi vida en un solo día. Estoy usando estos días para construir evidencia de que puedo convertirme en la persona que quiero ser.')
  const [transformationGoals, setTransformationGoals] = useState<WinterTransformationGoal[]>(DEFAULT_TRANSFORMATION_GOALS)
  const [socialBaseline, setSocialBaseline] = useState('180')
  const [socialTarget, setSocialTarget] = useState('20')

  const startDate = localDate()
  const endDate = addDays(startDate, duration)

  const addGoal = () => {
    if (goalInput.trim()) { setSecondaryGoals(g => [...g, goalInput.trim()]); setGoalInput('') }
  }
  const addRule = () => {
    if (ruleInput.trim()) {
      setRules(r => [...r, { id: Math.random().toString(36).slice(2), text: ruleInput.trim(), active: true }])
      setRuleInput('')
    }
  }
  const toggleTransGoal = (area: string) =>
    setTransformationGoals(g => g.map(t => t.area === area ? { ...t, enabled: !t.enabled } : t))

  const handleActivate = () => {
    activate({
      duration,
      startDate,
      endDate,
      mainGoal,
      secondaryGoals,
      habitsToBuilt: [],
      habitsToEliminate: [],
      rules,
      identityStatement,
      coldDayThreshold: 80,
      socialMediaBaselineMinutes: Number(socialBaseline) || 180,
      socialMediaTargetMinutes: Number(socialTarget) || 20,
      scoreWeights: { fitness: 25, spiritual: 20, mental: 15, career: 20, digital: 10, finance: 10 },
      transformationGoals,
      snapshot: {},
    })
    onActivate()
  }

  const steps = [
    { num: 1, label: 'Duración' },
    { num: 2, label: 'Objetivos' },
    { num: 3, label: 'Reglas' },
    { num: 4, label: 'Identidad' },
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Header */}
      <DarkCard className="p-6">
        <p className="text-xs text-brand font-bold mb-2">❄ Winter Arc</p>
        <h1 className="text-2xl font-bold text-ink ">Activar temporada</h1>
        <p className="text-muted text-sm mt-1">TIME IS PASSING. WHAT WILL YOU DO?</p>

        {/* Step indicators */}
        <div className="flex items-center gap-1 mt-5">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center gap-1 flex-1">
              <div className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all flex-1 justify-center',
                step === s.num ? 'bg-accent text-white' :
                step > s.num ? 'bg-fill-2 text-ink' :
                'bg-fill text-muted'
              )}>
                <span>{step > s.num ? '✓' : s.num}</span>
                <span className="hidden sm:inline ">{s.label}</span>
              </div>
              {i < steps.length - 1 && <div className={cn('h-px w-3 shrink-0', step > s.num ? 'bg-fill-2' : 'bg-fill-2')} />}
            </div>
          ))}
        </div>
      </DarkCard>

      {/* Step content */}
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <DarkCard className="p-6">
              <h2 className="text-lg font-bold text-ink mb-1">¿CUÁNTOS DÍAS?</h2>
              <p className="text-muted text-sm mb-5">Elige la duración de tu Winter Arc</p>
              <div className="grid grid-cols-3 gap-3">
                {([30, 60, 90] as const).map(d => (
                  <button key={d} onClick={() => setDuration(d)}
                    className={cn(
                      'py-6 rounded-xl border-2 flex flex-col items-center gap-1 transition-all',
                      duration === d ? 'border-brand bg-brand/10' : 'border-line bg-fill hover:border-line-2'
                    )}>
                    <span className="text-3xl font-bold text-ink">{d}</span>
                    <span className="text-xs text-muted">DAYS</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 bg-fill rounded-xl p-3 border border-line">
                <p className="text-xs text-brand font-bold mb-1">Período</p>
                <p className="text-sm text-ink-2">{startDate} → {endDate}</p>
                <p className="text-xs text-muted mt-0.5">{duration} blank pages to design the life you want.</p>
              </div>
            </DarkCard>
            <DarkCard className="p-6">
              <label className="text-xs text-muted font-bold block mb-3">Objetivo principal</label>
              <textarea value={mainGoal} onChange={e => setMainGoal(e.target.value)}
                placeholder="Ej: Convertirme en una persona más disciplinada, fuerte y espiritualmente fundada."
                className="w-full bg-fill border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand/40 resize-none h-24" />
            </DarkCard>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <DarkCard className="p-6">
              <h2 className="text-lg font-bold text-ink mb-1">Áreas de transformación</h2>
              <p className="text-muted text-sm mb-4">Selecciona en qué áreas quieres crecer</p>
              <div className="space-y-2">
                {transformationGoals.map(g => (
                  <button key={g.area} onClick={() => toggleTransGoal(g.area)}
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left',
                      g.enabled ? 'border-brand/30 bg-brand/5' : 'border-line bg-fill'
                    )}>
                    <span className="text-lg w-7 text-center">{g.icon}</span>
                    <p className={cn('flex-1 text-sm font-bold', g.enabled ? 'text-ink' : 'text-muted')}>{g.area}</p>
                    <div className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0', g.enabled ? 'border-brand bg-accent' : 'border-line-2')}>
                      {g.enabled && <Check size={10} className="text-white" strokeWidth={3} />}
                    </div>
                  </button>
                ))}
              </div>
            </DarkCard>
            <DarkCard className="p-6">
              <label className="text-xs text-muted font-bold block mb-3">Metas adicionales</label>
              <div className="flex gap-2 mb-3">
                <input value={goalInput} onChange={e => setGoalInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addGoal()}
                  placeholder="Agregar meta..." className="flex-1 bg-fill border border-line rounded-xl px-4 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand/40" />
                <button aria-label="Agregar" onClick={addGoal} className="w-10 h-10 rounded-xl bg-brand/20 flex items-center justify-center text-brand hover:bg-brand/30"><Plus size={16} /></button>
              </div>
              {secondaryGoals.map((g, i) => (
                <div key={i} className="flex items-center gap-2 py-2 border-b border-line">
                  <div className="w-1 h-1 rounded-full bg-accent" />
                  <span className="flex-1 text-sm text-ink-2">{g}</span>
                  <button aria-label="Eliminar" onClick={() => setSecondaryGoals(gs => gs.filter((_, j) => j !== i))} className="text-muted hover:text-danger"><X size={14} /></button>
                </div>
              ))}
            </DarkCard>
            <DarkCard className="p-6">
              <p className="text-xs text-brand font-bold mb-3">Redes sociales</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted block mb-1">Uso actual (min/día)</label>
                  <input type="number" value={socialBaseline} onChange={e => setSocialBaseline(e.target.value)}
                    className="w-full bg-fill-2 border border-line rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-brand/40" />
                </div>
                <div>
                  <label className="text-xs text-muted block mb-1">Meta (min/día)</label>
                  <input type="number" value={socialTarget} onChange={e => setSocialTarget(e.target.value)}
                    className="w-full bg-fill-2 border border-line rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-brand/40" />
                </div>
              </div>
            </DarkCard>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <DarkCard className="p-6">
              <h2 className="text-lg font-bold text-ink mb-1">My winter rules</h2>
              <p className="text-muted text-sm mb-4">Define las reglas que regirán tu Winter Arc</p>
              <div className="space-y-0 mb-4">
                {rules.map((r, i) => (
                  <div key={r.id} className="flex items-center gap-3 py-2.5 border-b border-line">
                    <span className="text-xs font-bold text-brand w-5 text-right shrink-0">{i + 1}</span>
                    <p className="flex-1 text-sm text-ink-2">{r.text}</p>
                    <button aria-label="Eliminar" onClick={() => setRules(rs => rs.filter(x => x.id !== r.id))} className="text-ink-2 hover:text-danger shrink-0"><X size={14} /></button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={ruleInput} onChange={e => setRuleInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addRule()}
                  placeholder="Nueva regla..." className="flex-1 bg-fill border border-line rounded-xl px-4 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand/40" />
                <button aria-label="Agregar" onClick={addRule} className="w-10 h-10 rounded-xl bg-brand/20 flex items-center justify-center text-brand hover:bg-brand/30"><Plus size={16} /></button>
              </div>
            </DarkCard>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="s4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <DarkCard className="p-6">
              <h2 className="text-lg font-bold text-ink mb-1">WHO ARE YOU BECOMING?</h2>
              <p className="text-muted text-sm mb-4">Escribe tu declaración de identidad</p>
              <textarea value={identityStatement} onChange={e => setIdentityStatement(e.target.value)}
                className="w-full bg-fill border border-line rounded-xl px-4 py-3 text-sm text-ink-2 focus:outline-none focus:border-brand/40 resize-none h-32 leading-relaxed" />
            </DarkCard>
            <DarkCard className="p-6 border-brand/20">
              <p className="text-xs text-brand font-bold mb-4">Resumen</p>
              <div className="space-y-2.5">
                {[
                  { label: 'Duración', val: `${duration} días` },
                  { label: 'Inicio', val: startDate },
                  { label: 'Fin', val: endDate },
                  { label: 'Reglas', val: `${rules.length}` },
                  { label: 'Áreas activas', val: `${transformationGoals.filter(g => g.enabled).length}` },
                ].map(r => (
                  <div key={r.label} className="flex justify-between items-center text-sm border-b border-line pb-2.5">
                    <span className="text-muted">{r.label}</span>
                    <span className="text-ink font-bold">{r.val}</span>
                  </div>
                ))}
              </div>
            </DarkCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation buttons */}
      <div className="flex gap-3 pb-6">
        {step > 1 && (
          <button onClick={() => setStep(s => (s - 1) as SetupStep)}
            className="flex items-center gap-2 px-5 py-3 rounded-xl border border-line text-sm font-bold text-muted hover:border-line-2 hover:text-ink transition-all bg-fill">
            <ChevronLeft size={16} /> Atrás
          </button>
        )}
        {step < 4 ? (
          <button onClick={() => setStep(s => (s + 1) as SetupStep)}
            className="flex-1 py-3 rounded-xl bg-accent text-white font-bold text-sm hover:bg-accent-strong transition-colors flex items-center justify-center gap-2">
            Continuar <ChevronRight size={16} />
          </button>
        ) : (
          <button onClick={handleActivate}
            className="flex-1 py-3 rounded-xl bg-accent text-white font-bold text-sm hover:bg-accent-strong transition-colors flex items-center justify-center gap-2">
            ❄ Activar winter arc
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Circle Grid Calendar ─────────────────────────────────────────────────────
function CircleGrid({ config, dayLogs }: {
  config: NonNullable<ReturnType<typeof useWinterArcStore.getState>['config']>
  dayLogs: ReturnType<typeof useWinterArcStore.getState>['dayLogs']
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const t = todayStr()

  const days = useMemo(() => Array.from({ length: config.duration }, (_, i) => {
    const date = addDays(config.startDate, i)
    const log = dayLogs.find(d => d.date === date)
    const isToday = date === t
    const isPast = date < t
    return { date, dayNum: i + 1, log, isToday, isPast, isFuture: date > t }
  }), [config.startDate, config.duration, dayLogs, t])

  const threshold = config.coldDayThreshold

  const getCircleClass = (d: typeof days[0]) => {
    if (d.isToday) return 'bg-accent border-brand'
    if (d.isFuture) return 'border-line bg-transparent'
    if (!d.log) return 'border-brand/25 bg-brand/5'
    if (d.log.score >= threshold) return 'bg-card border-line-2'
    if (d.log.score >= 50) return 'bg-warn/70 border-warn'
    return 'bg-brand/30 border-brand/30'
  }

  const selectedLog = selected ? dayLogs.find(d => d.date === selected) : null
  const selectedDay = selected ? days.find(d => d.date === selected) : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {days.map(d => (
          <div key={d.date} className="relative">
            {d.isToday && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-xs text-brand font-bold">↓</div>
            )}
            <button
              onClick={() => setSelected(selected === d.date ? null : d.date)}
              title={`Día ${d.dayNum}`}
              className={cn(
                'w-6 h-6 rounded-full border-2 transition-all hover:scale-110',
                getCircleClass(d),
                selected === d.date && 'scale-125 ring-2 ring-line-2'
              )}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-muted">
        {[
          { cl: 'bg-card', label: 'Cold day' },
          { cl: 'bg-accent', label: 'Hoy' },
          { cl: 'bg-warn/70', label: 'Parcial' },
          { cl: 'border-2 border-brand/25', label: 'Sin registrar' },
          { cl: 'border-2 border-line', label: 'Próximo' },
        ].map(({ cl, label }) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className={cn('w-3 h-3 rounded-full inline-block', cl)} /> {label}
          </span>
        ))}
      </div>

      <AnimatePresence>
        {selected && selectedDay && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
            className="bg-fill border border-line rounded-xl p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-xs text-muted font-bold">Día {selectedDay.dayNum}</p>
                <p className="text-sm text-ink font-bold">{selected}</p>
              </div>
              <div className="flex items-center gap-3">
                {selectedLog && (
                  <div className="text-right">
                    <p className="text-xl font-bold text-ink">{selectedLog.score}<span className="text-sm font-normal text-muted">%</span></p>
                    <p className="text-xs text-muted">Puntaje</p>
                  </div>
                )}
                <button aria-label="Cerrar" onClick={() => setSelected(null)} className="text-muted hover:text-ink"><X size={14} /></button>
              </div>
            </div>
            {selectedLog ? (
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { key: 'fitness', label: 'Fitness', icon: '💪' },
                  { key: 'spiritual', label: 'Espiritual', icon: '✝️' },
                  { key: 'career', label: 'Carrera', icon: '📚' },
                  { key: 'mental', label: 'Mental', icon: '🧠' },
                  { key: 'digital', label: 'Digital', icon: '📵' },
                  { key: 'finance', label: 'Finanzas', icon: '💰' },
                ].map(({ key, label, icon }) => {
                  const val = selectedLog[key as keyof typeof selectedLog] as boolean
                  return (
                    <div key={key} className={cn('flex items-center gap-1 px-2 py-1 rounded-lg text-xs', val ? 'bg-fill-2 text-ink' : 'bg-fill text-muted')}>
                      <span>{icon}</span> {label} {val ? '✓' : '—'}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-muted">Sin registrar</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Daily Mission ─────────────────────────────────────────────────────────────
function DailyMission() {
  const store = useWinterArcStore()
  const { getTodaySessions } = usePomodoroStore()
  const { workoutSessions } = usePhysicalStore()

  const t = todayStr()
  const todayPomodoros = getTodaySessions().length
  const todayWorkout = workoutSessions.some(w => w.date === t && w.completed)
  const todayLog = store.getDayLog(t)

  const [local, setLocal] = useState({
    fitness: todayWorkout,
    spiritual: false,
    career: todayPomodoros >= 2,
    mental: todayPomodoros >= 1,
    digital: false,
    finance: false,
  })

  const score = store.computeDayScore(local)
  const xp = store.computeDayXP(local, score)
  const isCold = score >= (store.config?.coldDayThreshold ?? 80)

  const toggle = (key: keyof typeof local) => setLocal(s => ({ ...s, [key]: !s[key] }))

  const missions = [
    { key: 'fitness' as const, icon: '💪', label: 'Entrenamiento', desc: 'Sesión de gym completada', auto: todayWorkout },
    { key: 'spiritual' as const, icon: '✝️', label: 'Espiritual', desc: 'Oración / Biblia / devocional' },
    { key: 'career' as const, icon: '📚', label: 'Carrera', desc: `${todayPomodoros} pomodoros hoy` },
    { key: 'mental' as const, icon: '🧠', label: 'Mental', desc: 'Lectura / aprendizaje' },
    { key: 'digital' as const, icon: '📵', label: 'Disciplina digital', desc: 'Redes bajo control hoy' },
    { key: 'finance' as const, icon: '💰', label: 'Finanzas', desc: 'Sin gastos innecesarios' },
  ]

  return (
    <div className="space-y-3">
      {/* Score ring + status */}
      <div className="flex items-center gap-4 p-4 bg-fill rounded-xl border border-line">
        <div className="relative w-16 h-16 shrink-0">
          <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
            <circle cx="32" cy="32" r="26" fill="none" stroke="var(--line)" strokeWidth="5" />
            <circle cx="32" cy="32" r="26" fill="none"
              stroke={isCold ? 'var(--info)' : score >= 50 ? 'var(--brand)' : 'var(--warn)'}
              strokeWidth="5" strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 26}`}
              strokeDashoffset={`${2 * Math.PI * 26 * (1 - score / 100)}`}
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-bold text-ink leading-none">{score}</span>
            <span className="text-xs text-muted">Puntaje</span>
          </div>
        </div>
        <div>
          <p className={cn('text-base font-bold', isCold ? 'text-ink' : 'text-muted')}>
            {isCold ? '❄ Día completo' : score >= 50 ? '⚡ En progreso' : '🎯 Sigue'}
          </p>
          <p className="text-xs text-muted">+{xp} XP · {Object.values(local).filter(Boolean).length}/6</p>
          {todayLog && <p className="text-xs text-brand mt-0.5">✓ Registrado</p>}
        </div>
      </div>

      {/* Missions */}
      <div className="space-y-1.5">
        {missions.map(m => (
          <button key={m.key} onClick={() => toggle(m.key)}
            className={cn(
              'w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left',
              local[m.key] ? 'border-line bg-fill' : 'border-line bg-fill hover:border-line'
            )}>
            <span className="text-base">{m.icon}</span>
            <div className="flex-1">
              <p className={cn('text-sm font-bold', local[m.key] ? 'text-ink' : 'text-muted')}>{m.label}</p>
              <p className="text-xs text-muted">{m.desc}</p>
            </div>
            <div className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0', local[m.key] ? 'border-line-2 bg-card' : 'border-line-2')}>
              {local[m.key] && <Check size={10} className="text-black" strokeWidth={3} />}
            </div>
          </button>
        ))}
      </div>

      <button onClick={() => store.logDay({ ...local, score, xpEarned: xp })}
        className="w-full py-3 rounded-xl bg-accent text-white font-bold text-sm hover:bg-accent-strong transition-colors">
        Guardar día {todayLog ? '(ACTUALIZAR)' : ''}
      </button>
    </div>
  )
}

// ─── Benefits Timeline ─────────────────────────────────────────────────────────
const MILESTONES = [
  { day: 1, title: 'Digital reset', content: 'Puede aparecer el impulso automático de revisar el teléfono. Estás empezando a romper un patrón de uso automático.' },
  { day: 3, title: 'Awareness', content: 'Puedes empezar a notar más momentos de concentración sin interrupciones constantes.' },
  { day: 7, title: 'Primera semana', content: 'Con consistencia, es posible que notes más energía matutina y menos resistencia para comenzar tareas.' },
  { day: 14, title: 'Two weeks', content: 'Dos semanas tomando decisiones alineadas con tu objetivo. Tu entrenamiento empieza a sentirse más natural.' },
  { day: 21, title: 'Habit formation', content: 'Con 21 días, los hábitos que practicas diariamente comienzan a requerir menos fuerza de voluntad consciente.' },
  { day: 30, title: 'Un mes', content: 'Has acumulado 30 días de evidencia de que puedes mantener disciplina. Tu cuerpo y mente se están adaptando.' },
  { day: 60, title: 'Dos meses', content: 'Es posible que notes cambios visibles en tu físico, mayor claridad mental y mejor control emocional.' },
  { day: 90, title: 'Winter arc complete', content: '90 días. Has construido evidencia real de quién puedes ser. No eres la misma persona que empezó.' },
]

function BenefitsTimeline({ currentDay }: { currentDay: number }) {
  return (
    <div className="space-y-0">
      {MILESTONES.map((m, i) => {
        const reached = currentDay >= m.day
        return (
          <div key={m.day} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className={cn('w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0', reached ? 'border-line-2 bg-ink text-bg' : 'border-line bg-transparent text-muted')}>
                {reached ? '✓' : m.day}
              </div>
              {i < MILESTONES.length - 1 && <div className={cn('w-px flex-1 min-h-[28px]', reached ? 'bg-fill-2' : 'bg-fill')} />}
            </div>
            <div className="pb-5 pt-0.5 min-w-0">
              <p className={cn('text-xs font-bold mb-0.5', reached ? 'text-brand' : 'text-ink-2')}>Día {m.day}</p>
              <p className={cn('text-sm font-bold mb-0.5', reached ? 'text-ink' : 'text-muted')}>{m.title}</p>
              <p className={cn('text-xs leading-relaxed', reached ? 'text-muted' : 'text-ink-2')}>{m.content}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Stats ─────────────────────────────────────────────────────────────────────
function StatsOverview() {
  const store = useWinterArcStore()
  const timeRecovered = store.getTimeRecoveredMinutes()
  const stats = [
    { label: 'Cold days', value: store.getTotalColdDays(), icon: '❄️' },
    { label: 'Best streak', value: `${store.getBestStreak()}d`, icon: '🔥' },
    { label: 'AVG score', value: `${store.getAverageScore()}%`, icon: '📊' },
    { label: 'Week AVG', value: `${store.getWeekAverage()}%`, icon: '📈' },
    { label: 'Fitness days', value: store.getTotalFitnessDays(), icon: '💪' },
    { label: 'Spiritual', value: store.getTotalSpiritualDays(), icon: '✝️' },
    { label: 'Digital wins', value: store.getTotalDigitalDays(), icon: '📵' },
    { label: 'Time recovered', value: fmtMins(timeRecovered), icon: '⏰' },
  ]
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map(s => (
          <div key={s.label} className="bg-fill border border-line rounded-xl p-3">
            <p className="text-base mb-0.5">{s.icon}</p>
            <p className="text-lg font-bold text-ink">{s.value}</p>
            <p className="text-xs text-muted font-bold mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>
      {timeRecovered > 0 && (
        <div className="bg-fill border border-line rounded-xl p-4">
          <p className="text-xs text-brand font-bold mb-1">Time recovered</p>
          <p className="text-2xl font-bold text-ink">{fmtMins(timeRecovered)}</p>
          <p className="text-xs text-muted mt-1">recuperados de redes sociales durante este Winter Arc.</p>
        </div>
      )}
    </div>
  )
}

// ─── Achievements ─────────────────────────────────────────────────────────────
function AchievementsSection() {
  const { achievements } = useWinterArcStore()
  return (
    <div className="grid grid-cols-2 gap-2">
      {achievements.map(a => (
        <div key={a.id} className={cn('p-3 rounded-xl border', a.unlockedAt ? 'border-line-2 bg-fill' : 'border-line bg-fill')}>
          <span className="text-xl">{a.icon}</span>
          {a.unlockedAt && <div className="w-1.5 h-1.5 rounded-full bg-accent inline-block ml-1 mb-0.5" />}
          <p className={cn('text-xs font-bold leading-tight mt-1', a.unlockedAt ? 'text-ink' : 'text-muted')}>{a.label}</p>
          <p className={cn('text-xs mt-0.5', a.unlockedAt ? 'text-muted' : 'text-ink-2')}>{a.description}</p>
        </div>
      ))}
    </div>
  )
}

// ─── Identity Section ──────────────────────────────────────────────────────────
function IdentitySection({ currentDay }: { currentDay: number }) {
  const { config } = useWinterArcStore()
  if (!config) return null
  return (
    <div className="space-y-4">
      <div className="bg-fill border border-line rounded-xl p-5">
        <p className="text-xs text-brand font-bold mb-3">WHO ARE YOU BECOMING?</p>
        <p className="text-sm text-ink-2 leading-relaxed italic">"{config.identityStatement}"</p>
      </div>
      {[30, 60, 90].filter(m => currentDay >= m).map(m => (
        <div key={m} className="border-l-2 border-brand/30 pl-4">
          <p className="text-xs text-muted font-bold mb-1">Día {m}</p>
          <p className="text-xs text-muted">{m} days ago you said you wanted to become this person.</p>
          <p className="text-xs text-ink font-bold mt-0.5">You are building evidence that you can.</p>
        </div>
      ))}
      <div className="space-y-3">
        <p className="text-xs text-muted font-bold">Transformation goals</p>
        {config.transformationGoals.filter(g => g.enabled).map(g => (
          <div key={g.area} className="flex items-start gap-3">
            <span className="text-base">{g.icon}</span>
            <div>
              <p className="text-sm font-bold text-ink">{g.area}</p>
              <p className="text-xs text-muted leading-relaxed">{g.vision}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Rules Section ─────────────────────────────────────────────────────────────
function RulesSection() {
  const { config } = useWinterArcStore()
  if (!config) return null
  return (
    <div>
      <p className="text-xs text-brand font-bold mb-4">My winter rules</p>
      {config.rules.map((r, i) => (
        <div key={r.id} className="flex items-start gap-3 py-3 border-b border-line">
          <span className="text-xs font-bold text-brand w-5 text-right shrink-0">{i + 1}.</span>
          <p className="text-sm text-ink-2 leading-relaxed">{r.text}</p>
        </div>
      ))}
    </div>
  )
}

// ─── Active Dashboard ──────────────────────────────────────────────────────────
type ActiveTab = 'hoy' | 'calendario' | 'timeline' | 'stats' | 'identity' | 'reglas' | 'logros'

function ActiveDashboard() {
  const store = useWinterArcStore()
  const [tab, setTab] = useState<ActiveTab>('hoy')
  const { config, dayLogs, deactivate } = store

  if (!config) return null

  const currentDay = store.getCurrentDay()
  const daysLeft = store.getDaysLeft()
  const coldStreak = store.getColdStreak()
  const totalXP = store.getTotalXP()
  const avgScore = store.getAverageScore()

  const tabs: { id: ActiveTab; label: string }[] = [
    { id: 'hoy', label: 'HOY' },
    { id: 'calendario', label: 'GRID' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'stats', label: 'Stats' },
    { id: 'identity', label: 'Identity' },
    { id: 'logros', label: 'Logros' },
    { id: 'reglas', label: 'Reglas' },
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Hero card */}
      <DarkCard className="p-6">
        <p className="text-xs text-brand font-bold mb-4">❄ Winter Arc · Active</p>
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-[56px] font-bold text-ink leading-none">
                {String(currentDay).padStart(2, '0')}
              </span>
              <span className="text-muted text-xl font-bold">/ {config.duration}</span>
            </div>
            <p className="text-xs text-muted mt-1">YOU ARE HERE →</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted font-bold">Days left</p>
            <p className="text-3xl font-bold text-ink">{daysLeft}</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 bg-fill rounded-full overflow-hidden mb-5">
          <motion.div className="h-full bg-accent rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, (currentDay / config.duration) * 100)}%` }}
            transition={{ duration: 1, ease: 'easeOut' }} />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Cold streak', value: `${coldStreak}❄` },
            { label: 'Total XP', value: totalXP },
            { label: 'AVG score', value: `${avgScore}%` },
          ].map(s => (
            <div key={s.label} className="bg-fill rounded-xl p-3 border border-line text-center">
              <p className="text-base font-bold text-ink">{s.value}</p>
              <p className="text-xs text-muted font-bold mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-ink-2 text-center mt-4 ">
          {daysLeft} DAYS LEFT TO BUILD THE LIFE YOU WANT.
        </p>
      </DarkCard>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap',
              tab === t.id ? 'bg-accent text-white' : 'bg-fill text-muted hover:bg-fill hover:text-ink-2'
            )}>{t.label}</button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
          <DarkCard className="p-5">
            {tab === 'hoy' && <DailyMission />}
            {tab === 'calendario' && (
              <>
                <p className="text-xs text-muted font-bold mb-4">{config.duration} DAYS · {dayLogs.length} LOGGED</p>
                <CircleGrid config={config} dayLogs={dayLogs} />
              </>
            )}
            {tab === 'timeline' && (
              <>
                <p className="text-xs text-muted font-bold mb-4">What you may experience</p>
                <BenefitsTimeline currentDay={currentDay} />
              </>
            )}
            {tab === 'stats' && <StatsOverview />}
            {tab === 'identity' && <IdentitySection currentDay={currentDay} />}
            {tab === 'logros' && (
              <>
                <p className="text-xs text-muted font-bold mb-4">Benefits unlocked</p>
                <AchievementsSection />
              </>
            )}
            {tab === 'reglas' && <RulesSection />}
          </DarkCard>
        </motion.div>
      </AnimatePresence>

      {/* End button */}
      <button onClick={() => { if (confirm('¿Terminar el Winter Arc?')) deactivate() }}
        className="w-full py-2.5 rounded-xl border border-line text-xs text-muted font-bold hover:border-line-2 hover:text-muted transition-all bg-fill">
        Terminar winter arc
      </button>
    </div>
  )
}

// ─── Page root ──────────────────────────────────────────────────────────────────
export default function WinterArcPage() {
  const { isActive } = useWinterArcStore()
  const [justActivated, setJustActivated] = useState(false)

  if (isActive || justActivated) return <ActiveDashboard />
  return <SetupWizard onActivate={() => setJustActivated(true)} />
}
