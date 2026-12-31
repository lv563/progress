'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, getDaysInMonth, addMonths, subMonths, differenceInCalendarDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { Plus, Check, Trash2, X, ChevronLeft, ChevronRight, Inbox, AlertTriangle, Minus, ArrowDownRight, Settings, Info } from 'lucide-react'
import { useDailyCommandStore, type TodoPriority } from '@/stores/dailyCommand.store'
import { useHabitsStore } from '@/stores/habits.store'
import { useAppStore } from '@/stores/app.store'
import { useWinterArcStore } from '@/stores/winterArc.store'
import { usePlannerStore, type MealType } from '@/stores/planner.store'
import { useFinanceStore } from '@/stores/finance.store'
import { usePhysicalStore } from '@/stores/physical.store'
import { toggleGym, toggleRoutineItem, workoutOn, applyRoutines } from '@/lib/services/activity'
import { ROUTINE_REASONS } from '@/data/routineEvidence'
import { Button } from '@/components/ui/Button'
import { habitDueOn } from '@/lib/utils/yearProgress'
import { cn } from '@/lib/utils/cn'
import { PendingSection } from './PendingSection'
import { habitStats } from '@/lib/utils/habitStats'
import { localDate } from '@/lib/utils/localDate'

// Always use local date, never UTC
const localDateStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const todayStr = () => localDateStr()

const PRIORITY_META: Record<TodoPriority, { icon: React.ReactNode; color: string; label: string }> = {
  high:   { icon: <AlertTriangle size={10}/>, color: 'var(--danger)', label: 'Alta' },
  normal: { icon: <Minus size={10}/>,        color: 'var(--muted)', label: 'Normal' },
  low:    { icon: <ArrowDownRight size={10}/>, color: 'var(--muted)', label: 'Baja' },
}

const MEALS: { id: MealType; label: string; emoji: string }[] = [
  { id: 'desayuno',     label: 'Desayuno',       emoji: '🍳' },
  { id: 'media_manana', label: 'Media mañana',    emoji: '🥤' },
  { id: 'almuerzo',     label: 'Almuerzo',        emoji: '🍽️' },
  { id: 'merienda',     label: 'Merienda',        emoji: '🍎' },
  { id: 'cena',         label: 'Cena',            emoji: '🌙' },
]

// ─── Month Grid ────────────────────────────────────────────────────────────────

function MonthGrid({
  month, selectedDate, onSelect, onPrevMonth, onNextMonth,
}: {
  month: Date; selectedDate: string
  onSelect: (date: string) => void
  onPrevMonth: () => void; onNextMonth: () => void
}) {
  const { getDayCompletion } = useDailyCommandStore()
  const { habits, getLogForDate } = useHabitsStore()
  const { getCommitmentsForDate } = usePlannerStore()
  const winterArc = useWinterArcStore()
  const today = todayStr()
  const daysInMonth = getDaysInMonth(month)
  const monthStart = format(month, 'yyyy-MM')

  const getDayState = (dayNum: number) => {
    const ds = `${monthStart}-${String(dayNum).padStart(2, '0')}`
    const isToday = ds === today
    const isFuture = ds > today
    const isSelected = ds === selectedDate

    // Count habit completions for this date
    const habitsDone = habits.filter(h => getLogForDate(h.id, ds)?.completed).length

    const { done: todoDone, total: todoTotal } = getDayCompletion(ds)
    const totalDone = todoDone + habitsDone
    const totalItems = todoTotal + habits.length

    // Winter Arc override
    const winterLog = winterArc.isActive ? winterArc.dayLogs.find(l => l.date === ds) : null
    const winterScore = winterLog?.score ?? 0

    // Check if future date has anything planned
    const hasCommitments = getCommitmentsForDate(ds).length > 0
    const hasTodos = todoTotal > 0
    const hasPlanned = isFuture && (hasCommitments || hasTodos)

    let state: 'today' | 'completed' | 'partial' | 'pending' | 'future' | 'planned'
    if (isToday) state = 'today'
    else if (isFuture) state = hasPlanned ? 'planned' : 'future'
    else if (winterArc.isActive && winterLog) {
      state = winterScore >= (winterArc.config?.coldDayThreshold ?? 80)
        ? 'completed' : winterScore >= 40 ? 'partial' : 'pending'
    } else if (totalItems > 0) {
      const pct = Math.round((totalDone / totalItems) * 100)
      state = pct === 100 ? 'completed' : pct >= 50 ? 'partial' : 'pending'
    } else {
      state = 'pending'
    }
    return { ds, isToday, isFuture, isSelected, state, hasPlanned }
  }

  const stateClass = (state: string, isSelected: boolean) => {
    const base = 'w-7 h-7 rounded-full border-2 text-xs font-bold flex items-center justify-center transition-all cursor-pointer shrink-0 relative'
    const sel = isSelected ? 'ring-2 ring-line-2 ring-offset-1 ring-offset-[var(--bg)] scale-110' : ''
    if (state === 'today')     return cn(base, sel, 'bg-accent border-brand text-white')
    if (state === 'completed') return cn(base, sel, 'bg-card border-line-2 text-black')
    if (state === 'partial')   return cn(base, sel, 'bg-warn/60 border-warn text-ink')
    if (state === 'planned')   return cn(base, sel, 'border-brand/40 text-muted hover:border-brand/70')
    if (state === 'future')    return cn(base, sel, 'border-line text-ink-2 hover:border-line-2 hover:text-muted')
    return cn(base, sel, 'border-line-2 text-muted hover:border-line-2')
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-brand font-bold mb-0.5">Rutina</p>
          <h1 className="text-2xl font-bold text-ink first-letter:uppercase">
            {format(month, 'MMMM yyyy', { locale: es })}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => onSelect(todayStr())}
            className="text-xs font-bold text-muted hover:text-ink transition-colors px-2 py-1 rounded hover:bg-fill">
            Hoy
          </button>
          <div className="flex items-center gap-1">
            <button aria-label="Mes anterior" onClick={onPrevMonth} className="w-7 h-7 rounded-lg bg-fill flex items-center justify-center text-muted hover:bg-fill-2 hover:text-ink transition-all">
              <ChevronLeft size={14} />
            </button>
            <button aria-label="Mes siguiente" onClick={onNextMonth} className="w-7 h-7 rounded-lg bg-fill flex items-center justify-center text-muted hover:bg-fill-2 hover:text-ink transition-all">
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1
          const { ds, state, isSelected, hasPlanned } = getDayState(dayNum)
          return (
            <button key={dayNum} onClick={() => onSelect(ds)}
              className={stateClass(state, isSelected)} title={ds}>
              {dayNum}
              {hasPlanned && (
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-accent" />
              )}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {[
          { cl: 'bg-card border-line-2',          label: 'completado' },
          { cl: 'bg-accent border-brand',  label: 'hoy' },
          { cl: 'bg-warn/60 border-warn',label: 'parcial' },
          { cl: 'border-line-2',                 label: 'pendiente' },
          { cl: 'border-brand/40',             label: 'planificado' },
        ].map(({ cl, label }) => (
          <span key={label} className="flex items-center gap-1">
            <span className={cn('w-3 h-3 rounded-full border-2 inline-block', cl)} />
            {label}
          </span>
        ))}
        <span className="ml-auto">{daysInMonth} días</span>
      </div>
    </div>
  )
}

// ─── Quick Checkbox ────────────────────────────────────────────────────────────

function Checkbox({ done, onToggle, disabled, label }: { done: boolean; onToggle: () => void; disabled?: boolean; label?: string }) {
  return (
    <button onClick={onToggle} disabled={disabled} role="checkbox" aria-checked={done} aria-label={label}
      className={cn(
        'shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-all',
        done ? 'bg-accent border-brand' : 'border-line-2 hover:border-line-2 bg-transparent',
        disabled && 'opacity-40 cursor-default'
      )}>
      {done && <Check size={11} className="text-white" strokeWidth={3} />}
    </button>
  )
}

// ─── Todo Item ─────────────────────────────────────────────────────────────────

function TodoItem({ todo }: { todo: ReturnType<typeof useDailyCommandStore.getState>['todos'][0] }) {
  const { toggleTodo, deleteTodo, updateTodoPriority } = useDailyCommandStore()
  const [showPriority, setShowPriority] = useState(false)
  const p = PRIORITY_META[todo.priority]
  return (
    <motion.div layout initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
      className="flex items-center gap-3 py-2 group relative">
      <Checkbox done={todo.completed} label={todo.text} onToggle={() => toggleTodo(todo.id)} />
      <p className={cn('flex-1 text-[15px] leading-snug min-w-0 truncate',
        todo.completed ? 'text-muted line-through' : 'text-ink')}>
        {todo.text}
      </p>
      <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity shrink-0">
        <button onClick={() => setShowPriority(v => !v)} className="p-1 rounded hover:bg-fill transition-colors" style={{ color: p.color }}>
          {p.icon}
        </button>
        <button aria-label="Eliminar" onClick={() => deleteTodo(todo.id)} className="p-1 rounded text-ink-2 hover:text-danger transition-colors">
          <Trash2 size={12} />
        </button>
      </div>
      <AnimatePresence>
        {showPriority && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="absolute right-0 top-8 bg-fill border border-line rounded-xl overflow-hidden z-20 shadow-xl">
            {(['high', 'normal', 'low'] as TodoPriority[]).map(pr => (
              <button key={pr} onClick={() => { updateTodoPriority(todo.id, pr); setShowPriority(false) }}
                className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-fill w-full text-left"
                style={{ color: PRIORITY_META[pr].color }}>
                {PRIORITY_META[pr].icon} {PRIORITY_META[pr].label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Section Label ─────────────────────────────────────────────────────────────

function SectionLabel({ children, count }: { children: React.ReactNode; count?: string }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <p className="text-xs text-muted font-bold">{children}</p>
      {count !== undefined && <span className="text-xs text-muted">{count}</span>}
    </div>
  )
}

// ─── Checklist Section ─────────────────────────────────────────────────────────

/** Shown until the routines include the steps backed by studies. */
function RoutineUpdate() {
  const ready = usePlannerStore(s => s.morningItems.some(i => i.id === 'y27-am-luz') || s.nightItems.some(i => i.id === 'y27-pm-ducha'))
  if (ready) return null
  return (
    <div className="p-4 rounded-2xl border border-brand/30 bg-brand/10">
      <p className="font-bold text-ink">Tus rutinas, ahora con respaldo científico</p>
      <p className="text-sm text-ink-2 mt-1">Cambia el orden y agrega luz natural, movimiento, ducha tibia y lectura en papel. Tus propios pasos y tu historial se quedan.</p>
      <Button size="sm" className="mt-3 h-9" onClick={applyRoutines}>Usar estas rutinas</Button>
    </div>
  )
}

function ChecklistSection({ date, type }: { date: string; type: 'morning' | 'night' }) {
  const { getDailyChecks, addCheckItem, updateCheckItem, removeCheckItem } = usePlannerStore()
  const [editing, setEditing] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [openWhy, setOpenWhy] = useState<string | null>(null)
  const checks = getDailyChecks(date, type)
  const done = checks.filter(c => c.done).length
  const label = type === 'morning' ? 'Rutina de la mañana' : 'Rutina de la noche'
  const icon = type === 'morning' ? '☀️' : '🌙'

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLabel.trim()) return
    addCheckItem({ label: newLabel.trim(), emoji: '✔️', type, order: checks.length })
    setNewLabel('')
  }

  return (
    <div>
      <SectionLabel count={`${done}/${checks.length}`}>
        {icon} {label}
        <button onClick={() => setEditing(v => !v)} className="ml-3 text-xs tracking-normal font-bold text-muted hover:text-ink">
          {editing ? 'Listo' : 'Editar'}
        </button>
      </SectionLabel>
      {editing && (
        <div className="space-y-1 mb-2">
          {checks.map(({ item }) => (
            <div key={item.id} className="flex items-center gap-2">
              <span className="text-base shrink-0">{item.emoji}</span>
              <input value={item.label} onChange={e => updateCheckItem(item.id, { label: e.target.value })} aria-label="Nombre del paso"
                className="flex-1 min-w-0 h-10 bg-transparent text-[15px] text-ink border-b border-line focus:outline-none focus:border-brand/50" />
              <button onClick={() => { if (window.confirm(`¿Eliminar "${item.label}"? También se borra su historial.`)) removeCheckItem(item.id) }}
                aria-label={`Eliminar ${item.label}`} className="p-2 text-muted hover:text-danger">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <form onSubmit={handleAdd} className="flex items-center gap-2 pt-1">
            <input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Agregar paso" aria-label="Agregar paso"
              className="flex-1 min-w-0 h-10 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none" />
            <button type="submit" disabled={!newLabel.trim()} className="text-xs font-bold text-brand disabled:opacity-40 p-2">Agregar</button>
          </form>
        </div>
      )}
      <div className={cn('space-y-0', editing && 'hidden')}>
        {checks.map(({ item, done: itemDone }) => {
          const reason = ROUTINE_REASONS[item.id]
          return (
            <div key={item.id} className="py-2">
              <div className="flex items-center gap-3">
                <Checkbox done={itemDone} label={item.label} onToggle={() => toggleRoutineItem(date, item)} />
                <span className="text-base shrink-0">{item.emoji}</span>
                <p className={cn('flex-1 text-[15px]', itemDone ? 'text-muted line-through' : 'text-ink')}>
                  {item.label}{reason?.core && <span className="text-brand" title="Esencial"> ★</span>}
                </p>
                {reason && (
                  <button onClick={() => setOpenWhy(o => o === item.id ? null : item.id)} aria-expanded={openWhy === item.id}
                    aria-label={`Por qué: ${item.label}`} className="p-2 -my-2 text-muted hover:text-ink">
                    <Info size={15} />
                  </button>
                )}
              </div>
              {reason && openWhy === item.id && (
                <p className="mt-1 ml-8 text-sm text-ink-2">
                  {reason.why} {reason.source && <a href={reason.source.url} target="_blank" rel="noopener noreferrer" className="text-brand font-semibold whitespace-nowrap">{reason.source.label}</a>}
                </p>
              )}
            </div>
          )
        })}
        {checks.some(c => ROUTINE_REASONS[c.item.id]?.core) && (
          <p className="text-sm text-muted pt-1">En un día difícil, haz solo los pasos con ★.</p>
        )}
      </div>
    </div>
  )
}

// ─── Meals Section ─────────────────────────────────────────────────────────────

function MealsSection({ date }: { date: string }) {
  const { getMealsForDate, toggleMeal, getMealCount } = usePlannerStore()
  const meals = getMealsForDate(date)
  const { done, total } = getMealCount(date)

  return (
    <div>
      <SectionLabel count={`${done}/${total}`}>🍽️ COMIDAS — BULK</SectionLabel>
      <div className="space-y-0">
        {MEALS.map(m => {
          const isDone = meals[m.id] ?? false
          return (
            <div key={m.id} className="flex items-center gap-3 py-2">
              <Checkbox done={isDone} label={m.label} onToggle={() => toggleMeal(date, m.id)} />
              <span className="text-base shrink-0">{m.emoji}</span>
              <p className={cn('flex-1 text-[15px]', isDone ? 'text-muted line-through' : 'text-ink')}>
                {m.label}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Gym Section ──────────────────────────────────────────────────────────────

function GymSection({ date }: { date: string }) {
  const { getGymForDate, toggleCardio, getCardioForDate, getWeeklyCardioCount } = usePlannerStore()
  const gym = getGymForDate(date)
  const cardioDone = getCardioForDate(date)
  const gymDone = !!workoutOn(usePhysicalStore(s => s.workoutSessions), date)
  const addXP = useAppStore(s => s.addXP)
  const { done: weekCardio, target: weekTarget } = getWeeklyCardioCount(date)

  if (gym.isRest) {
    return (
      <div>
        <SectionLabel>💪 Entreno</SectionLabel>
        <p className="text-sm text-muted py-2">Día de descanso · Recuperación activa</p>
      </div>
    )
  }

  return (
    <div>
      <SectionLabel>💪 Entreno</SectionLabel>
      <div className="space-y-2">
        <div className="flex items-center gap-3 py-2">
          <Checkbox done={gymDone} label={`Entreno: ${gym.name}`} disabled={date > todayStr()}
            onToggle={() => { if (toggleGym(date)) addXP(30, `Entrenamiento: ${gym.name}`) }} />
          <div>
            <p className={cn('text-[15px] font-bold', gymDone ? 'text-muted line-through' : 'text-ink')}>{gym.name}</p>
            {gym.muscles && <p className="text-xs text-muted mt-0.5">{gym.muscles}</p>}
          </div>
        </div>

        {gym.hasCardio && (
          <div className="flex items-center gap-3 py-2">
            <Checkbox done={cardioDone} label="Cardio" onToggle={() => toggleCardio(date)} />
            <span className="text-base shrink-0">🏃</span>
            <div className="flex-1">
              <p className={cn('text-[15px]', cardioDone ? 'text-muted line-through' : 'text-ink')}>
                Cardio — Caminadora
              </p>
              <p className="text-xs text-muted">Inclinación máx · Velocidad 3.5</p>
            </div>
            <span className="text-xs text-muted shrink-0">
              {weekCardio}/{weekTarget} sem
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Commitments Section ───────────────────────────────────────────────────────

function CommitmentsSection({ date }: { date: string }) {
  const { getCommitmentsForDate, addCommitment, deleteCommitment, toggleCommitment } = usePlannerStore()
  const items = getCommitmentsForDate(date)
  const [addOpen, setAddOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')

  const handleAdd = () => {
    if (!title.trim()) return
    addCommitment({ title: title.trim(), date, time: time || undefined })
    setTitle('')
    setTime('')
    setAddOpen(false)
  }

  return (
    <div>
      <SectionLabel count={`${items.length}`}>📅 Compromisos</SectionLabel>
      <div className="space-y-0">
        {items.map(c => (
          <div key={c.id} className="flex items-center gap-3 py-2 group">
            <Checkbox done={c.done} label={c.title} onToggle={() => toggleCommitment(c.id)} />
            <div className="flex-1 min-w-0">
              <p className={cn('text-[15px] truncate', c.done ? 'text-muted line-through' : 'text-ink')}>
                {c.title}
              </p>
              {c.time && <p className="text-xs text-muted">{c.time}</p>}
            </div>
            <button aria-label="Eliminar" onClick={() => deleteCommitment(c.id)}
              className="md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 text-ink-2 hover:text-danger p-1 transition-all">
              <Trash2 size={12} />
            </button>
          </div>
        ))}
        {items.length === 0 && !addOpen && (
          <p className="text-sm text-ink-2 py-2">Sin compromisos para este día</p>
        )}
      </div>

      <AnimatePresence>
        {addOpen && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="flex items-center gap-2 py-2 border-t border-line mt-1">
            <input value={time} onChange={e => setTime(e.target.value)} type="time"
              className="w-20 bg-transparent text-sm text-muted border border-line rounded-lg px-2 py-1 focus:outline-none focus:border-brand/40" />
            <input autoFocus value={title} onChange={e => setTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAddOpen(false) }}
              placeholder="Título del compromiso..."
              className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none" />
            <button aria-label="Cerrar" onClick={() => setAddOpen(false)} className="text-muted hover:text-muted">
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button onClick={() => setAddOpen(true)}
        className="flex items-center gap-2 pt-2 text-sm text-muted hover:text-muted transition-colors group">
        <Plus size={14} className="group-hover:text-brand transition-colors" />
        Agregar compromiso
      </button>
    </div>
  )
}

// ─── Quick Expense ─────────────────────────────────────────────────────────────

function QuickExpense({ date }: { date: string }) {
  const { addTransaction } = useFinanceStore()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Comida')

  const handleAdd = () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0 || !description.trim()) return
    addTransaction({
      type: 'expense',
      category,
      amount: amt,
      description: description.trim(),
      date,
      icon: '💸',
    })
    setAmount('')
    setDescription('')
    setOpen(false)
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-xs text-ink-2 hover:text-muted transition-colors font-bold py-2">
        <Plus size={12} /> Gasto rápido
      </button>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
      className="space-y-2 border border-line rounded-xl p-3 bg-fill">
      <p className="text-xs text-muted font-bold">GASTO RÁPIDO → FINANZAS</p>
      <div className="flex gap-2">
        <input value={amount} onChange={e => setAmount(e.target.value)} type="number" placeholder="0.00"
          className="w-24 bg-transparent text-sm text-ink border border-line rounded-lg px-2 py-1.5 focus:outline-none focus:border-brand/40" />
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="bg-card text-sm text-ink-2 border border-line rounded-lg px-2 py-1.5 focus:outline-none">
          {['Comida', 'Transporte', 'Salud', 'Ocio', 'Ropa', 'Educación', 'Servicios', 'Otros'].map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <input value={description} onChange={e => setDescription(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setOpen(false) }}
        placeholder="Descripción..."
        className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none border-b border-line pb-1" />
      <div className="flex gap-2 pt-1">
        <button onClick={handleAdd} disabled={!amount || !description}
          className="px-3 py-1.5 bg-accent text-white text-xs font-bold rounded-lg disabled:opacity-40 transition-opacity">
          Guardar
        </button>
        <button onClick={() => setOpen(false)} className="px-3 py-1.5 text-muted text-xs hover:text-muted transition-colors">
          Cancelar
        </button>
      </div>
    </motion.div>
  )
}

// ─── Gym Config ────────────────────────────────────────────────────────────────

const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function GymConfigPanel({ onClose }: { onClose: () => void }) {
  const { gymSchedule, updateGymDay } = usePlannerStore()

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="border border-line rounded-2xl bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted font-bold">Configurar rutina de gym</p>
        <button aria-label="Cerrar" onClick={onClose} className="text-muted hover:text-muted transition-colors">
          <X size={14} />
        </button>
      </div>
      {gymSchedule.sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7)).map(day => (
        <div key={day.weekday} className="grid grid-cols-[40px_1fr_auto] items-center gap-2">
          <span className="text-xs font-bold text-muted ">{WEEKDAY_LABELS[day.weekday]}</span>
          <input
            value={day.name}
            onChange={e => updateGymDay(day.weekday, { name: e.target.value })}
            disabled={day.isRest}
            placeholder="Nombre del día..."
            className="bg-transparent text-sm text-ink border-b border-line focus:outline-none focus:border-brand/40 disabled:text-muted py-1"
          />
          <div className="flex items-center gap-2">
            <button onClick={() => updateGymDay(day.weekday, { isRest: !day.isRest })}
              className={cn('text-xs px-2 py-0.5 rounded-full border font-bold transition-all',
                day.isRest ? 'border-line-2 text-muted' : 'border-brand/40 text-brand')}>
              {day.isRest ? 'DESC' : 'GYM'}
            </button>
            {!day.isRest && (
              <button aria-label={day.hasCardio ? "Quitar cardio" : "Agregar cardio"} onClick={() => updateGymDay(day.weekday, { hasCardio: !day.hasCardio })}
                className={cn('text-xs px-2 py-0.5 rounded-full border font-bold transition-all',
                  day.hasCardio ? 'border-line-2 text-ink' : 'border-line text-muted')}>
                🏃
              </button>
            )}
          </div>
        </div>
      ))}
    </motion.div>
  )
}

// ─── Day View ──────────────────────────────────────────────────────────────────

function DayView({ date }: { date: string }) {
  const { getDayTodos, getDayCompletion, addTodo, getNoteText, saveNote } = useDailyCommandStore()
  const { habits, logs: allLogs, getLogForDate, logHabit } = useHabitsStore()
  const { addXP } = useAppStore()
  const winterArc = useWinterArcStore()
  const { getMealCount, getDailyChecks } = usePlannerStore()
  const { getGymForDate, getCardioForDate } = usePlannerStore()
  const trained = !!workoutOn(usePhysicalStore(s => s.workoutSessions), date)

  const today = todayStr()
  const isToday = date === today
  const isFuture = date > today
  const isPast = date < today
  const dayDate = new Date(date + 'T12:00:00')

  const [addText, setAddText] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [noteText, setNoteText] = useState(() => getNoteText(date))
  const [showGymConfig, setShowGymConfig] = useState(false)
  const noteTimer = useRef<NodeJS.Timeout | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setNoteText(getNoteText(date)) }, [date])

  const handleNoteChange = (text: string) => {
    setNoteText(text)
    if (noteTimer.current) clearTimeout(noteTimer.current)
    noteTimer.current = setTimeout(() => saveNote(date, text), 600)
  }

  const handleAddTodo = () => {
    if (!addText.trim()) return
    addTodo(date, addText)
    setAddText('')
    inputRef.current?.focus()
  }

  // Compute totals
  const todos = getDayTodos(date)
  const { done: todoDone, total: todoTotal } = getDayCompletion(date)

  const dayHabits = habits.map(h => ({
    ...h,
    done: getLogForDate(h.id, date)?.completed ?? false,
  })).filter(h => h.done || habitDueOn(h, date))
  const habitsDone = dayHabits.filter(h => h.done).length

  const { done: mealsDone, total: mealsTotal } = getMealCount(date)
  const morningChecks = getDailyChecks(date, 'morning')
  const nightChecks = getDailyChecks(date, 'night')
  const morningDone = morningChecks.filter(c => c.done).length
  const nightDone = nightChecks.filter(c => c.done).length

  const gym = getGymForDate(date)
  const cardioDone = getCardioForDate(date)
  const gymItems = gym.isRest ? 0 : (gym.hasCardio ? 2 : 1)
  const gymDone = gym.isRest ? 0 : Number(trained) + Number(gym.hasCardio && cardioDone)

  const totalDone = todoDone + habitsDone + mealsDone + morningDone + nightDone + gymDone
  const totalItems = todoTotal + dayHabits.length + mealsTotal + morningChecks.length + nightChecks.length + gymItems
  const overallPct = totalItems > 0 ? Math.round((totalDone / totalItems) * 100) : 0
  const dayComplete = totalItems > 0 && totalDone === totalItems

  const winterLog = winterArc.isActive ? winterArc.dayLogs.find(l => l.date === date) : null

  const dateLabel = isToday
    ? `Hoy, ${format(dayDate, "d 'de' MMMM", { locale: es })}`
    : format(dayDate, "EEEE, d 'de' MMMM", { locale: es })

  return (
    <div className="space-y-6">
      {/* Day header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-brand font-bold">{dateLabel}</p>
          <h2 className="text-3xl font-bold text-ink mt-0.5">
            {isToday ? 'Tu día' : isFuture ? 'Próximo día' : 'Este día'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {totalItems > 0 && (
            <motion.div animate={dayComplete ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 0.4 }}
              className={cn('text-right px-4 py-2 rounded-xl border',
                dayComplete ? 'border-line-2 bg-fill' : 'border-line bg-fill')}>
              <p className="text-xl font-bold text-ink">
                {totalDone}<span className="text-sm font-normal text-muted">/{totalItems}</span>
              </p>
              <p className="text-xs font-bold text-muted">
                {dayComplete ? 'Día completo' : `${overallPct}% hecho`}
              </p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {totalItems > 0 && (
        <div className="h-0.5 bg-fill rounded-full overflow-hidden">
          <motion.div className="h-full rounded-full bg-accent"
            initial={{ width: 0 }} animate={{ width: `${overallPct}%` }}
            transition={{ duration: 0.6 }} />
        </div>
      )}

      {/* Winter Arc */}
      {winterLog && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-fill rounded-xl border border-line">
          <span className="text-xs text-brand font-bold">❄ Winter arc</span>
          <div className="w-px h-3 bg-fill-2" />
          <span className="text-sm font-bold text-ink">{winterLog.score}%</span>
          <span className="text-xs text-muted">score del día</span>
          {winterLog.score >= (winterArc.config?.coldDayThreshold ?? 80) && (
            <span className="ml-auto text-xs text-ink font-bold">Día completo ❄</span>
          )}
        </div>
      )}

      {/* TO-DO */}
      <div>
        <SectionLabel count={`${todoDone}/${todoTotal}`}>Solo para este día</SectionLabel>
        <div className="space-y-0 relative">
          <AnimatePresence initial={false}>
            {todos.map(todo => <TodoItem key={todo.id} todo={todo} />)}
          </AnimatePresence>
          {todos.length === 0 && !addOpen && (
            <p className="text-sm text-ink-2 py-2">Sin tareas para este día</p>
          )}
        </div>
        <AnimatePresence>
          {addOpen && (
            <motion.div key="add" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="flex items-center gap-3 py-2 border-t border-line mt-1">
              <div className="w-5 h-5 rounded border-2 border-line-2 shrink-0" />
              <input ref={inputRef} autoFocus value={addText} onChange={e => setAddText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleAddTodo()
                  if (e.key === 'Escape') { setAddOpen(false); setAddText('') }
                }}
                placeholder="Escribe y presiona Enter..."
                className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none" />
              <button aria-label="Cerrar" onClick={() => { setAddOpen(false); setAddText('') }} className="text-muted hover:text-muted">
                <X size={14} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <button onClick={() => { setAddOpen(true); setTimeout(() => inputRef.current?.focus(), 50) }}
          className="flex items-center gap-2 pt-2 text-sm text-muted hover:text-muted transition-colors group">
          <Plus size={14} className="group-hover:text-brand transition-colors" /> Nueva tarea
        </button>
      </div>

      <PendingSection date={date} />

      {/* HABITS */}
      {dayHabits.length > 0 && (
        <div>
          <SectionLabel count={`${habitsDone}/${dayHabits.length}`}>Habits</SectionLabel>
          <div className="space-y-0">
            {dayHabits.map(h => (
              <div key={h.id} className="flex items-center gap-3 py-2 group">
                <Checkbox
                  done={h.done} label={h.name}
                  onToggle={() => {
                    const log = getLogForDate(h.id, date)
                    const newVal = log?.completed ? 0 : h.target
                    logHabit(h.id, newVal, date)
                    if (newVal >= h.target) addXP(10, `Hábito: ${h.name}`)
                  }}
                />
                <span className="text-base shrink-0">{h.icon}</span>
                <p className={cn('flex-1 text-[15px]', h.done ? 'text-muted line-through' : 'text-ink')}>
                  {h.name}
                </p>
                {habitStats(h, allLogs, localDate()).streak > 0 && (
                  <span className="text-xs text-warn md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">
                    🔥 {habitStats(h, allLogs, localDate()).streak}d
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Morning routine */}
      <RoutineUpdate />
      <ChecklistSection date={date} type="morning" />

      {/* Meals */}
      <MealsSection date={date} />

      {/* Gym */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-muted font-bold">Entreno</p>
          <button aria-label="Configurar gimnasio" onClick={() => setShowGymConfig(v => !v)}
            className="text-muted hover:text-muted transition-colors">
            <Settings size={13} />
          </button>
        </div>
        <AnimatePresence>
          {showGymConfig && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-4">
              <GymConfigPanel onClose={() => setShowGymConfig(false)} />
            </motion.div>
          )}
        </AnimatePresence>
        <GymSection date={date} />
      </div>

      {/* Night routine */}
      <ChecklistSection date={date} type="night" />

      {/* Commitments */}
      <CommitmentsSection date={date} />

      {/* Quick expense */}
      <div className="border-t border-line pt-4">
        <QuickExpense date={date} />
      </div>

      {/* Notes */}
      <div>
        <SectionLabel>Notas del día</SectionLabel>
        <p className="text-xs text-ink-2 mb-2">Ideas, pendientes, recordatorios o cualquier cosa que quieras sacar de tu cabeza.</p>
        <textarea value={noteText} onChange={e => handleNoteChange(e.target.value)}
          aria-label="Notas del día" placeholder="Escribe aquí..."
          className="w-full bg-transparent text-sm text-ink-2 placeholder:text-ink-2 focus:outline-none resize-none leading-relaxed min-h-[80px] border-b border-line pb-2" />
        {noteText && <p className="text-xs text-ink-2 mt-1">Guardado automáticamente</p>}
      </div>
    </div>
  )
}

// ─── Inbox ─────────────────────────────────────────────────────────────────────

function InboxSection({ selectedDate }: { selectedDate: string }) {
  const { inbox, addInboxItem, assignInboxToDate, deleteInboxItem } = useDailyCommandStore()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)

  const handleAdd = () => {
    addInboxItem(text)
    setText('')
  }

  if (inbox.length === 0 && !open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-xs text-ink-2 hover:text-muted transition-colors font-bold py-2">
        <Inbox size={12} /> Inbox
      </button>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted font-bold">Inbox</p>
        <span className="text-xs text-muted">{inbox.length} pendientes</span>
      </div>
      <p className="text-xs text-ink-2">Captura rápida sin decidir el día. Asígnalos cuando quieras.</p>
      <div className="space-y-0">
        {inbox.map(item => (
          <div key={item.id} className="flex items-center gap-3 py-2 group">
            <div className="w-1.5 h-1.5 rounded-full bg-fill-2 shrink-0" />
            <p className="flex-1 text-sm text-muted">{item.text}</p>
            <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">
              <button onClick={() => assignInboxToDate(item.id, selectedDate)}
                className="text-xs text-brand hover:text-danger font-bold px-2 py-0.5 rounded hover:bg-brand/8 transition-all">
                → {selectedDate === todayStr() ? 'Hoy' : 'Este día'}
              </button>
              <button aria-label="Eliminar" onClick={() => deleteInboxItem(item.id)} className="text-ink-2 hover:text-danger p-1">
                <X size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-line pt-2">
        <input value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Captura rápida..."
          className="flex-1 bg-transparent text-sm text-muted placeholder:text-ink-2 focus:outline-none" />
        {text && (
          <button onClick={handleAdd} className="text-brand text-xs font-bold">Guardar</button>
        )}
      </div>
    </div>
  )
}

// ─── Upcoming Commitments Banner ───────────────────────────────────────────────

function UpcomingBanner({ currentDate }: { currentDate: string }) {
  const { getUpcomingCommitments } = usePlannerStore()
  const upcoming = getUpcomingCommitments(currentDate, 14).slice(0, 3)

  if (upcoming.length === 0) return null

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted font-bold">Próximos compromisos</p>
      {upcoming.map(c => {
        const daysUntil = differenceInCalendarDays(new Date(c.date + 'T12:00:00'), new Date(currentDate + 'T12:00:00'))
        return (
          <div key={c.id} className="flex items-center gap-3 py-1.5 border-b border-line last:border-0">
            <div className="text-right shrink-0 w-12">
              <p className="text-xs font-bold text-muted">{daysUntil === 0 ? 'Hoy' : daysUntil === 1 ? 'Mañana' : `${daysUntil}d`}</p>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink-2 truncate">{c.title}</p>
              <p className="text-xs text-muted">
                {format(new Date(c.date + 'T12:00:00'), "d 'de' MMM", { locale: es })}
                {c.time && ` · ${c.time}`}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function RoutinePage() {
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const handleSelectDate = (date: string) => {
    setSelectedDate(date)
    const d = new Date(date + 'T12:00:00')
    setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1))
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12">
      <div className="border-b border-line pb-6">
        <MonthGrid
          month={currentMonth}
          selectedDate={selectedDate}
          onSelect={handleSelectDate}
          onPrevMonth={() => setCurrentMonth(m => subMonths(m, 1))}
          onNextMonth={() => setCurrentMonth(m => addMonths(m, 1))}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={selectedDate}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}>
          <DayView date={selectedDate} />
        </motion.div>
      </AnimatePresence>

      <div className="border-t border-line pt-6 space-y-6">
        <UpcomingBanner currentDate={selectedDate} />
        <InboxSection selectedDate={selectedDate} />
      </div>
    </div>
  )
}
