'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Bar, Field } from '@/components/ui/Field'
import { box, DeleteButton, field } from '@/components/spiritual/ui'
import { useFinanceStore, type Budget } from '@/stores/finance.store'
import { amountIn, type CashMonth } from '@/lib/utils/cashPlan'
import { useCashPlan } from '@/lib/hooks/useCashPlan'
import { daysLeft, debtShare, goalPlan, goalShare, money, previousMonth } from '@/lib/utils/budget'
import { localDate } from '@/lib/utils/localDate'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
// Paid from their own rows of the plan, not from a category limit
const OWN_ROWS = ['Fijo', 'Deuda']

const planRow = 'flex items-center justify-between gap-3 border-t border-line py-2.5 text-[15px]'

/** With the month-by-month plan on, the numbers come from there and nothing is typed twice. */
function MonthFromPlan({ month, debts, onSavings }: { month: CashMonth; debts: number; onSavings: () => void }) {
  const sum = (type: string) => month.out.reduce((a, l) => a + (l.type === type ? l.amount : 0), 0)
  const rows: [string, number][] = [['Gastos fijos', sum('fixed')], ['Gastos con fecha', sum('item')], ['Límites por categoría', sum('limits')]]
  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Plan del mes</h2>
      <p className="text-sm text-muted mt-0.5">Sale de tu plan para salir de deudas.</p>
      <dl className="mt-3">
        <div className="flex items-center justify-between gap-3 pb-2.5 text-[15px]"><dt className="text-ink-2">Ingresos que esperas</dt><dd className="font-semibold text-ink tabular-nums">{money(month.incomeTotal)}</dd></div>
        <div className={planRow}><dt className="text-ink-2">Pago de deudas</dt><dd className="font-semibold text-ink tabular-nums">{money(debts)}</dd></div>
        {rows.filter(r => r[1] > 0).map(([label, value]) => <div key={label} className={planRow}><dt className="text-ink-2">{label}</dt><dd className="font-semibold text-ink tabular-nums">{money(value)}</dd></div>)}
        <div className={planRow}><dt><button onClick={onSavings} className="text-brand font-medium">Ahorro</button></dt><dd className="font-semibold text-ink tabular-nums">{money(month.saved)}</dd></div>
      </dl>
      {month.free < 0 && <p role="status" className="mt-2 p-3 rounded-xl text-[15px] font-semibold bg-danger/10 text-danger">Te faltan {money(-month.free)} para cubrir el mes.</p>}
      <Link href="/dashboard/debt-plan" className="mt-3 flex items-center justify-center h-10 rounded-xl border border-line bg-fill hover:bg-fill-2 text-sm font-bold text-ink-2">Ver o cambiar el plan</Link>
    </section>
  )
}

function MonthPlan({ onSavings }: { onSavings: () => void }) {
  const s = useFinanceStore()
  const today = localDate()
  const income = s.config.monthlyIncome
  const lastIncome = s.getMonthlyIncome(previousMonth(today))
  const fixed = s.fixedCharges.reduce((a, c) => a + amountIn(c, today.slice(0, 7)), 0)
  const debts = debtShare([
    ...s.debts.map(d => ({ balance: d.remaining, min: d.minPayment })),
    ...s.creditCards.map(c => ({ balance: c.balance, min: c.minPayment ?? 0 })),
  ], s.debtPlan.monthlyBudget, s.getSpentOnCategory('Deuda'))
  const savings = s.savingsGoals.reduce((a, g) => a + goalShare(goalPlan(g, s.savingsTransactions, today)), 0)
  const limits = s.budgets.reduce((a, b) => a + b.limit, 0)
  const left = income - fixed - debts - savings - limits

  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Plan del mes</h2>
      <p className="text-sm text-muted mt-0.5">Dale un destino a todo tu ingreso antes de gastarlo.</p>
      <div className="mt-3">
        <Field label="Ingreso que esperas este mes">
          <input type="number" inputMode="decimal" min={0} step="any" placeholder="0" className={field} value={income || ''} onChange={e => s.updateConfig({ monthlyIncome: Math.max(0, Number(e.target.value) || 0) })} />
        </Field>
        {!income && lastIncome > 0 && <Button variant="secondary" size="sm" className="h-9 mt-2" onClick={() => s.updateConfig({ monthlyIncome: lastIncome })}>Usar {money(lastIncome)}, lo del mes pasado</Button>}
      </div>
      <dl className="mt-4">
        <div className={planRow}><dt className="text-ink-2">Gastos fijos</dt><dd className="font-semibold text-ink tabular-nums">{money(fixed)}</dd></div>
        <div className={planRow}><dt><Link href="/dashboard/debt-plan" className="text-brand font-medium">Pago de deudas</Link></dt><dd className="font-semibold text-ink tabular-nums">{money(debts)}</dd></div>
        <div className={planRow}><dt><button onClick={onSavings} className="text-brand font-medium">Metas de ahorro</button></dt><dd className="font-semibold text-ink tabular-nums">{money(savings)}</dd></div>
        <div className={planRow}><dt className="text-ink-2">Límites por categoría</dt><dd className="font-semibold text-ink tabular-nums">{money(limits)}</dd></div>
      </dl>
      {income > 0 && (
        <p role="status" className={`mt-2 p-3 rounded-xl text-[15px] font-semibold ${left < 0 ? 'bg-danger/10 text-danger' : 'bg-fill text-ink'}`}>
          {left < 0 ? `Te pasas por ${money(-left)}. Baja un límite o un aporte.` : left === 0 ? 'Todo tu ingreso tiene un destino.' : `Te quedan ${money(left)} por asignar.`}
        </p>
      )}
    </section>
  )
}

function FixedCharges() {
  const { fixedCharges, addFixedCharge, removeFixedCharge, isFixedChargePaid, payFixedCharge, unpayFixedCharge } = useFinanceStore()
  const [f, setF] = useState<{ name: string; amount: string; day: string } | null>(null)
  const sorted = [...fixedCharges].sort((a, b) => (a.billingDay ?? 32) - (b.billingDay ?? 32))
  return (
    <section className={box}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-ink">Gastos fijos</h2>
        <Button variant="secondary" onClick={() => setF({ name: '', amount: '', day: '' })}><Plus size={14} /> Agregar</Button>
      </div>
      <p className="text-sm text-muted mt-0.5">Lo que pagas cada mes: alquiler, internet, teléfono. Al marcarlo se registra como gasto.</p>
      <ul className="mt-1">
        {sorted.map(c => {
          const paid = isFixedChargePaid(c.id)
          return (
            <li key={c.id} className="flex items-center gap-2 border-t border-line first:border-0">
              <button role="checkbox" aria-checked={paid} aria-label={`Pagado: ${c.name}`} onClick={() => paid ? unpayFixedCharge(c.id) : payFixedCharge(c.id)} className="flex-1 min-w-0 flex items-center gap-3 py-3 text-left">
                <span className={`w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center ${paid ? 'bg-accent border-brand' : 'border-line-2'}`}>{paid && <Check size={14} className="text-white" strokeWidth={3} />}</span>
                <span className="min-w-0 break-words"><span className={`block text-[15px] ${paid ? 'text-muted' : 'text-ink'}`}>{c.name}</span>{c.billingDay && <span className="text-sm text-muted">Día {c.billingDay}</span>}</span>
              </button>
              <span className="text-[15px] font-semibold text-ink tabular-nums">{money(amountIn(c, localDate().slice(0, 7)))}</span>
              <DeleteButton label={c.name} onDelete={() => removeFixedCharge(c.id)} />
            </li>
          )
        })}
      </ul>
      <Modal open={!!f} onClose={() => setF(null)} title="Nuevo gasto fijo">
        {f && <form className="space-y-4" onSubmit={e => {
          e.preventDefault()
          const amount = Number(f.amount), day = Number(f.day)
          if (!f.name.trim() || !(amount > 0)) return
          addFixedCharge({ name: f.name.trim(), amount, icon: '📌', paymentMethod: 'cash', billingDay: day >= 1 && day <= 31 ? day : undefined })
          setF(null)
        }}>
          <Field label="Nombre"><input required className={field} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monto al mes"><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
            <Field label="Día de pago"><input type="number" inputMode="numeric" min={1} max={31} placeholder="Opcional" className={field} value={f.day} onChange={e => setF({ ...f, day: e.target.value })} /></Field>
          </div>
          <Button type="submit" size="lg" className="w-full">Agregar gasto fijo</Button>
        </form>}
      </Modal>
    </section>
  )
}

function CategoryRow({ b, onLimit, onExpense }: { b: Budget; onLimit: () => void; onExpense: () => void }) {
  const { getSpentOnCategory, removeBudget } = useFinanceStore()
  const spent = getSpentOnCategory(b.category)
  const left = b.limit - spent
  const pct = b.limit > 0 ? Math.round(spent / b.limit * 100) : 0
  const days = daysLeft(localDate())
  return (
    <li className={`p-4 rounded-2xl border ${b.limit > 0 && left < 0 ? 'border-danger/30 bg-danger/5' : 'border-line bg-card'}`}>
      <div className="flex items-start gap-3">
        <span className="text-xl" aria-hidden>{b.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-bold text-ink break-words">{b.category}</p>
          <p className="text-sm text-muted">{money(spent)} {b.limit > 0 ? `de ${money(b.limit)}` : 'gastados, sin límite'}</p>
        </div>
        <DeleteButton label={b.category} onDelete={() => removeBudget(b.category)} />
      </div>
      {b.limit > 0 && <div className="mt-2 space-y-1.5">
        <div className="h-1.5 rounded-full bg-fill-2 overflow-hidden" role="progressbar" aria-label={`Gastado en ${b.category}`} aria-valuenow={Math.min(100, pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full ${left < 0 ? 'bg-danger' : pct >= 80 ? 'bg-warn' : 'bg-accent'}`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <p className={`text-sm ${left < 0 ? 'text-danger font-semibold' : pct >= 80 ? 'text-warn' : 'text-ink-2'}`}>
          {left < 0 ? `Te pasaste ${money(-left)}` : left === 0 ? 'Llegaste al límite' : `Quedan ${money(left)}${days > 1 ? `: ${money(Math.floor(left / days))} al día` : ''}`}
        </p>
      </div>}
      <div className="flex gap-2 mt-3">
        <Button variant="secondary" className="flex-1" onClick={onLimit}>{b.limit > 0 ? 'Cambiar límite' : 'Poner límite'}</Button>
        <Button variant="secondary" className="flex-1" onClick={onExpense}><Plus size={14} /> Gasto</Button>
      </div>
    </li>
  )
}

export function BudgetTab({ onSavings }: { onSavings: () => void }) {
  const s = useFinanceStore()
  const { current, debtGoal } = useCashPlan()
  const [expense, setExpense] = useState<{ category: string; concept: string; amount: string; date: string } | null>(null)
  const [limit, setLimit] = useState<{ category: string; value: string } | null>(null)
  const [cat, setCat] = useState<{ name: string; limit: string } | null>(null)

  const last = s.getExpensesByCategory(previousMonth(localDate()))
  const now = s.getExpensesByCategory()
  const withLimit = s.budgets.filter(b => b.limit > 0)
  const total = withLimit.reduce((a, b) => a + b.limit, 0)
  const spent = withLimit.reduce((a, b) => a + (now[b.category] ?? 0), 0)
  const suggested = s.budgets.filter(b => !b.limit && last[b.category] > 0)
  const loose = Object.entries(now).filter(([c, n]) => n > 0 && !OWN_ROWS.includes(c) && !s.budgets.some(b => same(b.category, c)))
  const repeated = !!cat && [...s.budgets.map(b => b.category), ...OWN_ROWS].some(c => same(c, cat.name))

  return (
    <div className="space-y-4">
      {current ? <MonthFromPlan month={current} debts={debtGoal} onSavings={onSavings} /> : <MonthPlan onSavings={onSavings} />}
      <FixedCharges />

      <div className="flex items-start justify-between gap-3 pt-2">
        <div>
          <h2 className="font-bold text-ink">Categorías</h2>
          {total > 0 && <p className="text-sm text-muted">{money(spent)} gastados de {money(total)} este mes.</p>}
        </div>
        <Button variant="secondary" onClick={() => setCat({ name: '', limit: '' })}><Plus size={14} /> Nueva</Button>
      </div>
      {total > 0 && <Bar pct={Math.min(100, Math.round(spent / total * 100))} label="Presupuesto usado" />}
      {suggested.length > 0 && (
        <div className="p-4 rounded-2xl bg-fill">
          <p className="text-sm text-ink-2">El mes pasado gastaste en {suggested.map(b => `${b.category} (${money(last[b.category])})`).join(', ')}.</p>
          <Button className="mt-3" onClick={() => suggested.forEach(b => s.updateBudget(b.category, Math.round(last[b.category])))}>Usar eso como límite</Button>
        </div>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {s.budgets.map(b => <CategoryRow key={b.category} b={b}
          onLimit={() => setLimit({ category: b.category, value: b.limit ? String(b.limit) : '' })}
          onExpense={() => setExpense({ category: b.category, concept: '', amount: '', date: localDate() })} />)}
      </ul>

      {loose.length > 0 && (
        <section className={box}>
          <h2 className="font-bold text-ink">Gastos sin presupuesto</h2>
          <ul className="mt-1">{loose.map(([c, n]) => (
            <li key={c} className="flex items-center justify-between gap-3 border-t border-line first:border-0 py-2.5">
              <p className="min-w-0 text-[15px] text-ink break-words">{c}<span className="block text-sm text-muted">{money(n)} este mes</span></p>
              <Button variant="secondary" onClick={() => setCat({ name: c, limit: String(Math.round(n)) })}>Darle límite</Button>
            </li>
          ))}</ul>
        </section>
      )}

      <Modal open={!!expense} onClose={() => setExpense(null)} title={`Gasto en ${expense?.category ?? ''}`}>
        {expense && <form className="space-y-4" onSubmit={e => {
          e.preventDefault()
          const amount = Number(expense.amount)
          if (!expense.concept.trim() || !(amount > 0)) return
          s.addTransaction({ type: 'expense', category: expense.category, amount, description: expense.concept.trim(), date: expense.date, icon: s.budgets.find(b => b.category === expense.category)?.icon ?? '📦' })
          setExpense(null)
        }}>
          <Field label="Concepto"><input required className={field} value={expense.concept} onChange={e => setExpense({ ...expense, concept: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monto"><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={expense.amount} onChange={e => setExpense({ ...expense, amount: e.target.value })} /></Field>
            <Field label="Fecha"><input required type="date" className={field} value={expense.date} onChange={e => setExpense({ ...expense, date: e.target.value })} /></Field>
          </div>
          <Button type="submit" size="lg" className="w-full">Registrar gasto</Button>
        </form>}
      </Modal>

      <Modal open={!!limit} onClose={() => setLimit(null)} title={`Límite de ${limit?.category ?? ''}`}>
        {limit && <form className="space-y-4" onSubmit={e => { e.preventDefault(); s.updateBudget(limit.category, Math.max(0, Number(limit.value) || 0)); setLimit(null) }}>
          <Field label="Límite al mes"><input type="number" inputMode="decimal" min={0} step="any" placeholder="0" className={field} value={limit.value} onChange={e => setLimit({ ...limit, value: e.target.value })} /></Field>
          {last[limit.category] > 0 && <p className="text-sm text-muted">El mes pasado gastaste {money(last[limit.category])}.</p>}
          <p className="text-sm text-muted">Déjalo en 0 para quitar el límite.</p>
          <Button type="submit" size="lg" className="w-full">Guardar límite</Button>
        </form>}
      </Modal>

      <Modal open={!!cat} onClose={() => setCat(null)} title="Nueva categoría">
        {cat && <form className="space-y-4" onSubmit={e => {
          e.preventDefault()
          if (!cat.name.trim() || repeated) return
          s.addBudget({ category: cat.name.trim(), limit: Math.max(0, Number(cat.limit) || 0), icon: '📦', color: 'var(--muted)' })
          setCat(null)
        }}>
          <Field label="Nombre"><input required className={field} value={cat.name} onChange={e => setCat({ ...cat, name: e.target.value })} /></Field>
          {repeated && <p role="alert" className="text-sm text-danger">Ya existe una categoría con ese nombre.</p>}
          <Field label="Límite al mes"><input type="number" inputMode="decimal" min={0} step="any" placeholder="0" className={field} value={cat.limit} onChange={e => setCat({ ...cat, limit: e.target.value })} /></Field>
          <Button type="submit" size="lg" className="w-full" disabled={!cat.name.trim() || repeated}>Agregar categoría</Button>
        </form>}
      </Modal>
    </div>
  )
}
