'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronDown, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Bar, Field } from '@/components/ui/Field'
import { box, DeleteButton, field, longDate } from '@/components/spiritual/ui'
import { useFinanceStore, type SavingsGoal, type SavingsTxType } from '@/stores/finance.store'
import { goalPlan, goalShare, money, type GoalPlan } from '@/lib/utils/budget'
import { localDate } from '@/lib/utils/localDate'

const IDEAS = ['Fondo de emergencia', 'Viaje', 'Computadora', 'Vehículo']
const monthName = (m: string) => format(new Date(`${m}-01T12:00:00`), "MMMM 'de' yyyy", { locale: es })

function PlanText({ goal, plan }: { goal: SavingsGoal; plan: GoalPlan }) {
  if (!plan.remaining) return <p className="text-sm font-semibold text-brand">Meta alcanzada</p>
  if (plan.overdue && !goal.monthly) return <p className="text-sm text-warn">La fecha ya pasó. Edita la meta y pon una nueva.</p>
  if (!plan.perMonth) return <p className="text-sm text-muted">Ponle una fecha o un aporte mensual para saber cuándo llegas.</p>
  const short = plan.needed !== null && plan.perMonth < plan.needed
  return (
    <div className="text-sm text-ink-2 space-y-1">
      <p><span className="font-semibold text-ink">{money(plan.perMonth)} al mes</span>, unos {money(Math.ceil(plan.perMonth / 4.35))} por semana. {plan.finish && `Llegas en ${monthName(plan.finish)}.`}</p>
      {short && <p className="text-warn">Para tu fecha necesitas {money(plan.needed!)} al mes.</p>}
      <p>{plan.leftThisMonth > 0 ? `Este mes te faltan ${money(plan.leftThisMonth)}.` : 'Ya cumpliste el aporte de este mes.'}</p>
    </div>
  )
}

function GoalForm({ goal, onDone }: { goal?: SavingsGoal; onDone: () => void }) {
  const { addSavingsGoal, updateSavingsGoal } = useFinanceStore()
  const [f, setF] = useState({
    name: goal?.name ?? '', target: goal ? String(goal.target) : '', current: '', deadline: goal?.deadline ?? '', monthly: goal?.monthly ? String(goal.monthly) : '',
  })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))
  const today = localDate()
  const target = Number(f.target)
  const draft: SavingsGoal = {
    id: goal?.id ?? 'draft', name: f.name.trim(), target, current: goal?.current ?? (Number(f.current) || 0),
    icon: goal?.icon ?? '🎯', color: goal?.color ?? 'var(--brand)', deadline: f.deadline || undefined, monthly: Number(f.monthly) || undefined,
  }
  const txs = useFinanceStore(s => s.savingsTransactions)

  const save = () => {
    if (!draft.name || !(target > 0)) return
    const { id, ...data } = draft
    if (goal) updateSavingsGoal(id, { name: data.name, target, deadline: data.deadline, monthly: data.monthly })
    else addSavingsGoal(data)
    onDone()
  }
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); save() }}>
      <Field label="¿Para qué ahorras?"><input required className={field} value={f.name} onChange={e => set({ name: e.target.value })} /></Field>
      {!goal && !f.name && (
        <div className="flex flex-wrap gap-2 !mt-2">{IDEAS.map(i => <Button key={i} type="button" size="sm" className="h-8" variant="secondary" onClick={() => set({ name: i })}>{i}</Button>)}</div>
      )}
      <div className={goal ? '' : 'grid grid-cols-2 gap-3'}>
        <Field label="Monto de la meta"><input required type="number" inputMode="decimal" min={1} step="any" className={field} value={f.target} onChange={e => set({ target: e.target.value })} /></Field>
        {!goal && <Field label="Ya tengo"><input type="number" inputMode="decimal" min={0} step="any" placeholder="0" className={field} value={f.current} onChange={e => set({ current: e.target.value })} /></Field>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha (opcional)"><input type="date" min={goal?.deadline && goal.deadline < today ? undefined : today} className={field} value={f.deadline} onChange={e => set({ deadline: e.target.value })} /></Field>
        <Field label="Al mes (opcional)"><input type="number" inputMode="decimal" min={0} step="any" className={field} value={f.monthly} onChange={e => set({ monthly: e.target.value })} /></Field>
      </div>
      {target > 0 && <div className="p-4 rounded-2xl bg-fill"><PlanText goal={draft} plan={goalPlan(draft, txs, today)} /></div>}
      <Button type="submit" size="lg" className="w-full">{goal ? 'Guardar cambios' : 'Crear meta'}</Button>
    </form>
  )
}

function MoveForm({ goal, type, suggested, onDone }: { goal: SavingsGoal; type: SavingsTxType; suggested: number; onDone: () => void }) {
  const add = useFinanceStore(s => s.addSavingsTransaction)
  const deposit = type === 'deposit'
  const [f, setF] = useState({ amount: deposit && suggested ? String(suggested) : '', date: localDate(), note: '' })
  const amount = Number(f.amount)
  const tooMuch = !deposit && amount > goal.current
  return (
    <form className="space-y-4" onSubmit={e => {
      e.preventDefault()
      if (!(amount > 0) || tooMuch) return
      add({ goalId: goal.id, type, amount, description: f.note.trim() || (deposit ? 'Depósito' : 'Retiro'), date: f.date })
      onDone()
    }}>
      <Field label="Monto"><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={f.amount} onChange={e => setF(s => ({ ...s, amount: e.target.value }))} /></Field>
      {tooMuch && <p role="alert" className="text-sm text-danger">Solo tienes {money(goal.current)} en esta meta.</p>}
      <Field label="Fecha"><input required type="date" max={localDate()} className={field} value={f.date} onChange={e => setF(s => ({ ...s, date: e.target.value }))} /></Field>
      <Field label="Nota (opcional)"><input className={field} value={f.note} onChange={e => setF(s => ({ ...s, note: e.target.value }))} /></Field>
      <Button type="submit" size="lg" className="w-full" disabled={!(amount > 0) || tooMuch}>{deposit ? 'Agregar ahorro' : 'Retirar'}</Button>
    </form>
  )
}

function GoalCard({ goal, plan, onEdit, onMove }: { goal: SavingsGoal; plan: GoalPlan; onEdit: () => void; onMove: (t: SavingsTxType) => void }) {
  const { removeSavingsGoal, removeSavingsTransaction } = useFinanceStore()
  const txs = useFinanceStore(s => s.savingsTransactions)
  const [open, setOpen] = useState(false)
  const history = txs.filter(t => t.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date))
  const pct = goal.target > 0 ? Math.min(100, Math.floor(goal.current / goal.target * 100)) : 0
  return (
    <li className={`${box} space-y-3`}>
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-ink break-words">{goal.name}</h3>
          {goal.deadline && <p className="text-sm text-muted">Para el {longDate(goal.deadline)}</p>}
        </div>
        <button aria-label={`Editar: ${goal.name}`} onClick={onEdit} className="p-2 text-muted hover:text-ink"><Pencil size={14} /></button>
        <DeleteButton label={goal.name} onDelete={() => removeSavingsGoal(goal.id)} />
      </div>
      <p className="text-ink"><span className="text-2xl font-bold tabular-nums">{money(goal.current)}</span> <span className="text-sm text-muted">de {money(goal.target)} · {pct}%</span></p>
      <Bar pct={pct} label={`Avance de ${goal.name}`} />
      <PlanText goal={goal} plan={plan} />
      <div className="flex gap-2">
        {plan.remaining > 0 && <Button className="flex-1" onClick={() => onMove('deposit')}><Plus size={14} /> Ahorrar</Button>}
        {goal.current > 0 && <Button variant="secondary" className="flex-1" onClick={() => onMove('withdrawal')}>Retirar</Button>}
      </div>
      {history.length > 0 && (
        <div className="border-t border-line pt-1">
          <button aria-expanded={open} onClick={() => setOpen(!open)} className="w-full flex items-center justify-between py-2 text-sm font-semibold text-ink-2">
            Historial ({history.length}) <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
          </button>
          {open && <ul>{history.map(t => (
            <li key={t.id} className="flex items-center gap-2 border-t border-line py-1">
              <p className="flex-1 min-w-0 text-sm text-ink break-words">{t.description}<span className="block text-muted">{longDate(t.date)}</span></p>
              <p className="text-sm font-semibold text-ink tabular-nums">{t.type === 'deposit' ? '+' : '-'}{money(t.amount)}</p>
              <DeleteButton label={`${t.description} ${money(t.amount)}`} onDelete={() => removeSavingsTransaction(t.id)} />
            </li>
          ))}</ul>}
        </div>
      )}
    </li>
  )
}

export function SavingsTab() {
  const { savingsGoals, savingsTransactions } = useFinanceStore()
  const [form, setForm] = useState<SavingsGoal | 'new' | null>(null)
  const [move, setMove] = useState<{ goal: SavingsGoal; type: SavingsTxType; suggested: number } | null>(null)
  const today = localDate()
  const goals = savingsGoals.map(goal => ({ goal, plan: goalPlan(goal, savingsTransactions, today) }))
  const planned = goals.reduce((a, g) => a + goalShare(g.plan), 0)
  const saved = goals.reduce((a, g) => a + g.plan.saved, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-ink">Metas de ahorro</h2>
          {savingsGoals.length > 0 && <p className="text-sm text-muted">Llevas {money(savingsGoals.reduce((a, g) => a + g.current, 0))}. {planned > 0 && `Este mes: ${money(saved)} de ${money(planned)}.`}</p>}
        </div>
        {savingsGoals.length > 0 && <Button onClick={() => setForm('new')}><Plus size={14} /> Nueva</Button>}
      </div>

      {savingsGoals.length === 0 ? (
        <div className={`${box} text-center py-10`}>
          <p className="font-semibold text-ink">¿Para qué quieres ahorrar?</p>
          <p className="text-sm text-muted mt-1">Pon un monto y una fecha, y te digo cuánto apartar cada mes.</p>
          <Button className="mt-4" onClick={() => setForm('new')}>Crear mi primera meta</Button>
        </div>
      ) : (
        <ul className="space-y-3">{goals.map(({ goal, plan }) => (
          <GoalCard key={goal.id} goal={goal} plan={plan} onEdit={() => setForm(goal)} onMove={type => setMove({ goal, type, suggested: plan.leftThisMonth })} />
        ))}</ul>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form === 'new' ? 'Nueva meta de ahorro' : 'Editar meta'}>
        {form && <GoalForm goal={form === 'new' ? undefined : form} onDone={() => setForm(null)} />}
      </Modal>
      <Modal open={!!move} onClose={() => setMove(null)} title={move ? `${move.type === 'deposit' ? 'Ahorrar para' : 'Retirar de'} ${move.goal.name}` : ''}>
        {move && <MoveForm {...move} onDone={() => setMove(null)} />}
      </Modal>
    </div>
  )
}
