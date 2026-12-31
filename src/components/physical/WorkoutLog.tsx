'use client'

import { useState } from 'react'
import { ChevronDown, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { box, field, longDate } from '@/components/spiritual/ui'
import { exerciseId, parseSets, type DayRoutine } from '@/data/workouts'
import { history, nextStep, oneRepMax } from '@/lib/utils/strength'
import { saveSets } from '@/lib/services/activity'
import { usePhysicalStore } from '@/stores/physical.store'
import { daysBetween } from '@/lib/utils/yearProgress'
import { cn } from '@/lib/utils/cn'
import type { ExerciseSet } from '@/types'

type Row = { weight: string; reps: string }
const setsText = (sets: ExerciseSet[]) => sets.map(s => s.weight ? `${s.weight} kg × ${s.reps}` : `${s.reps}`).join(', ')

function ExerciseRow({ date, routine, name, plan }: { date: string; routine: DayRoutine; name: string; plan: string }) {
  const sessions = usePhysicalStore(s => s.workoutSessions)
  const all = history(sessions, exerciseId(name))
  const today = all.find(p => p.date === date)
  const past = all.filter(p => p.date < date)
  const last = past.at(-1)
  const next = nextStep(last, name, plan, last ? daysBetween(last.date, date).length - 1 : 0)
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<Row[]>([])

  const toggle = () => {
    if (!open) setRows(today
      ? today.sets.map(s => ({ weight: String(s.weight), reps: String(s.reps) }))
      : Array.from({ length: parseSets(plan).sets }, () => ({ weight: next ? String(next.weight) : '', reps: '' })))
    setOpen(!open)
  }
  const edit = (i: number, u: Partial<Row>) => setRows(r => r.map((x, j) => j === i ? { ...x, ...u } : x))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const record = Math.max(0, ...past.map(p => oneRepMax(p.best)))
    const sets = rows.filter(r => Number(r.reps) > 0).map(r => {
      const s = { reps: Math.round(Number(r.reps)), weight: Math.max(0, Number(r.weight) || 0) }
      return { ...s, isWarmup: false, isPR: record > 0 && oneRepMax(s) > record }
    })
    saveSets(date, routine, name, sets)
    setOpen(false)
  }

  return (
    <li className="border-t border-line first:border-0">
      <button onClick={toggle} aria-expanded={open} className="w-full flex items-center gap-3 py-3 text-left">
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-semibold text-ink">{name}</span>
          <span className={cn('block text-sm', today ? 'text-brand' : 'text-muted')}>
            {today ? `${setsText(today.sets)}${today.sets.some(s => s.isPR) ? '. Nuevo récord' : ''}` : next ? next.text : plan}
          </span>
        </span>
        <ChevronDown size={16} className={cn('text-muted shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <form onSubmit={save} className="pb-4 space-y-2">
          <p className="text-sm text-muted">Plan: {plan}.{last && ` El ${longDate(last.date)}: ${setsText(last.sets)}.`}</p>
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-5 text-sm text-muted tabular-nums">{i + 1}</span>
              <input className={field} type="number" inputMode="decimal" min={0} max={600} step="any" placeholder="kg" aria-label={`Peso en kg, serie ${i + 1} de ${name}`} value={r.weight} onChange={e => edit(i, { weight: e.target.value })} />
              <input className={field} type="number" inputMode="numeric" min={0} max={600} placeholder={next ? String(next.reps) : 'reps'} aria-label={`Repeticiones, serie ${i + 1} de ${name}`} value={r.reps} onChange={e => edit(i, { reps: e.target.value })} />
              <button type="button" aria-label={`Quitar serie ${i + 1}`} onClick={() => setRows(x => x.filter((_, j) => j !== i))} className="p-2 text-muted hover:text-danger"><X size={14} /></button>
            </div>
          ))}
          <div className="flex gap-2">
            <Button type="submit">Guardar series</Button>
            <Button type="button" variant="ghost" onClick={() => setRows(r => [...r, { weight: r.at(-1)?.weight ?? '', reps: '' }])}><Plus size={14} /> Serie</Button>
          </div>
        </form>
      )}
    </li>
  )
}

export function WorkoutLog({ date, routine }: { date: string; routine: DayRoutine }) {
  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Anota tus series</h2>
      <p className="text-sm text-muted">Deja el peso vacío si usas tu propio cuerpo.</p>
      <ul className="mt-1">
        {routine.exerciseGroups.flatMap(g => g.items).map(ex => <ExerciseRow key={ex.name} date={date} routine={routine} name={ex.name} plan={ex.sets} />)}
      </ul>
    </section>
  )
}
