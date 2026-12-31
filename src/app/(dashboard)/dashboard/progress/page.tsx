'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { differenceInCalendarDays, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Check, ChevronRight, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react'
import { useFinanceStore } from '@/stores/finance.store'
import { useYearPlanStore } from '@/stores/yearPlan.store'
import { PLAN_YEAR } from '@/data/plan2027'
import { loadStarterPlan } from '@/lib/services/activity'
import { AREAS, areaScores, disciplineStreak, monthRange, overall, type AreaId } from '@/lib/utils/yearProgress'
import { useProgressInput } from '@/lib/hooks/useProgressInput'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'
import { Button } from '@/components/ui/Button'
import { MonthBars } from '@/components/ui/MonthBars'
import { ProgressRing } from '@/components/ui/ProgressRing'

const card = 'rounded-2xl border border-line bg-card p-5'
const field = 'h-10 rounded-lg bg-card border border-line px-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand/50'
const monthName = (m: number, pattern = 'MMMM') => format(new Date(PLAN_YEAR, m - 1, 1), pattern, { locale: es })
const money = (n: number) => '$' + Math.round(n).toLocaleString('es-MX')
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

function AreaSelect({ value, onChange }: { value: AreaId; onChange: (a: AreaId) => void }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value as AreaId)} aria-label="Área" className={cn(field, 'px-2')}>
      {AREAS.map(a => <option key={a.id} value={a.id}>{a.icon} {a.label}</option>)}
    </select>
  )
}

export default function ProgressPage() {
  const today = localDate()
  const input = useProgressInput()
  const plan = useYearPlanStore()
  const savingsGoals = useFinanceStore(s => s.savingsGoals)

  const started = today >= `${PLAN_YEAR}-01-01`
  const currentMonth = !started ? 1 : today > `${PLAN_YEAR}-12-31` ? 12 : Number(today.slice(5, 7))
  const [month, setMonth] = useState(currentMonth)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [area, setArea] = useState<AreaId>('routine')

  const months = useMemo(() => MONTHS.map(m => {
    const scores = areaScores(input, ...monthRange(PLAN_YEAR, m), today)
    return { month: m, scores, total: overall(scores) }
  }), [input, today])
  const streak = useMemo(() => disciplineStreak(input, today), [input, today])

  const selected = months[month - 1]
  const measured = months.map(m => m.total).filter(t => t !== null)
  const yearPct = measured.length ? Math.round(measured.reduce((a, b) => a + b, 0) / measured.length) : 0

  const objectives = plan.objectives.filter(o => o.month === month)
  const reached = objectives.filter(o => o.done).length
  const yearReached = plan.objectives.filter(o => o.done).length
  const saved = savingsGoals.reduce((a, g) => a + g.current, 0)
  const pending = input.tasks.filter(t => t.status !== 'done').length

  const addObjective = (e: React.FormEvent) => {
    e.preventDefault()
    plan.addObjective(month, text, area)
    setText('')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <TrendingUp size={22} className="text-brand" /> Mi progreso {PLAN_YEAR}
        </h1>
        {!started && (
          <p className="text-sm text-muted mt-1">
            {(() => { const d = differenceInCalendarDays(new Date(PLAN_YEAR, 0, 1), new Date()); return d === 1 ? 'Empieza mañana.' : `Empieza en ${d} días.` })()} Hoy puedes dejar listo tu plan.
          </p>
        )}
      </div>

      {!plan.starterLoaded && (
        <section className="rounded-2xl border border-brand/30 bg-brand/5 p-5 space-y-3">
          <h2 className="font-bold text-ink">Carga tus rutinas y proyectos</h2>
          <p className="text-sm text-ink-2">
            Agrega tus rutinas de mañana y noche, y los pendientes de Entre Panas, la barbería, el negocio de tus padres, tu marca, Casa de Paz, tu habitación y la universidad. Lo que ya tienes se queda.
          </p>
          <Button onClick={loadStarterPlan}>Cargar mi plan</Button>
        </section>
      )}

      <section className={cn(card, 'flex flex-wrap items-center gap-6')}>
        <ProgressRing value={yearPct} size={104} strokeWidth={9} color="var(--brand)">
          <span className="text-2xl font-bold text-ink">{measured.length ? `${yearPct}%` : '–'}</span>
        </ProgressRing>
        <dl className="flex-1 min-w-[220px] grid grid-cols-2 gap-x-4 gap-y-3">
          {[
            ['Racha de disciplina', `${streak} ${streak === 1 ? 'día' : 'días'}`],
            ['Objetivos del año', `${yearReached} de ${plan.objectives.length}`],
            ['Tareas pendientes', String(pending)],
            ['Deuda por pagar', money(input.debtRemaining)],
            ['Ahorrado', money(saved)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-lg font-bold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="w-full text-xs text-muted">
          El anillo es el promedio de tus meses. La racha cuenta los días con al menos la mitad de tus rutinas y hábitos hechos.
        </p>
      </section>

      <section className={card}>
        <h2 className="font-bold text-ink mb-2">Mes a mes</h2>
        <MonthBars label="Progreso de cada mes" max={100} selected={String(month)} onSelect={k => { setMonth(Number(k)); setEditing(false) }}
          bars={months.map(m => ({
            key: String(m.month), label: monthName(m.month, 'MMM'), value: m.total,
            detail: `${monthName(m.month)}: ${m.total === null ? 'sin datos todavía' : `${m.total}%`}`,
          }))} />
      </section>

      <section className={cn(card, 'space-y-3')}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-muted first-letter:uppercase">{monthName(month)}</p>
            {editing
              ? <input key={month} defaultValue={plan.themes[month]} onBlur={e => plan.setTheme(month, e.target.value)} aria-label="Tema del mes" className={cn(field, 'w-full mt-1')} />
              : <h2 className="text-lg font-bold text-ink">{plan.themes[month]}</h2>}
          </div>
          <Button variant="secondary" size="sm" className="h-9" onClick={() => setEditing(v => !v)}>
            {editing ? 'Listo' : <><Pencil size={12} /> Editar</>}
          </Button>
        </div>

        <p className="text-xs text-muted">{reached} de {objectives.length} objetivos cumplidos</p>

        <ul>
          {objectives.map(o => (
            <li key={o.id} className="border-t border-line first:border-0">
              {editing ? (
                <div className="flex flex-wrap gap-2 py-2">
                  <input value={o.text} onChange={e => plan.updateObjective(o.id, { text: e.target.value })} aria-label="Objetivo" className={cn(field, 'flex-1 min-w-[200px]')} />
                  <AreaSelect value={o.area} onChange={a => plan.updateObjective(o.id, { area: a })} />
                  <button onClick={() => plan.removeObjective(o.id)} aria-label={`Eliminar ${o.text}`} className="p-2 text-muted hover:text-danger"><Trash2 size={15} /></button>
                </div>
              ) : (
                <button role="checkbox" aria-checked={o.done} onClick={() => plan.toggleObjective(o.id)} className="w-full flex items-center gap-3 py-2.5 text-left">
                  <span className={cn('shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center', o.done ? 'bg-accent border-brand' : 'border-line-2')}>
                    {o.done && <Check size={11} className="text-white" strokeWidth={3} />}
                  </span>
                  <span className={cn('flex-1 text-[15px]', o.done ? 'text-muted line-through' : 'text-ink')}>{o.text}</span>
                  <span className="text-xs text-muted shrink-0">{AREAS.find(a => a.id === o.area)?.label}</span>
                </button>
              )}
            </li>
          ))}
        </ul>

        {editing && (
          <form onSubmit={addObjective} className="flex flex-wrap gap-2 pt-2 border-t border-line">
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Nuevo objetivo" aria-label="Nuevo objetivo" className={cn(field, 'flex-1 min-w-[200px]')} />
            <AreaSelect value={area} onChange={setArea} />
            <Button type="submit" size="icon" className="h-10 w-10" aria-label="Agregar objetivo" disabled={!text.trim()}><Plus size={16} /></Button>
          </form>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-ink">Progreso por área en {monthName(month)}</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {AREAS.map(a => {
            const s = selected.scores[a.id]
            const isMoney = a.id === 'finance'
            return (
              <Link key={a.id} href={a.href} className={cn(card, 'p-4 block hover:border-line-2 transition-colors')}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-ink">{a.icon} {a.label}</p>
                  <p className="flex items-center gap-1 font-bold text-ink">{s ? `${s.pct}%` : <span className="text-sm font-normal text-muted">Sin datos</span>}<ChevronRight size={14} className="text-muted" /></p>
                </div>
                <div className="h-1.5 rounded-full bg-fill overflow-hidden my-2.5">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${s?.pct ?? 0}%` }} />
                </div>
                <p className="text-xs text-muted">
                  {a.measure}{s && `: ${isMoney ? money(s.done) : s.done} de ${isMoney ? money(s.total) : s.total}`}
                </p>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
