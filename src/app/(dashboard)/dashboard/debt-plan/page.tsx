'use client'

import { useEffect, useState } from 'react'
import { addMonths, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Check, Pencil, Plus, TrendingDown, Upload } from 'lucide-react'
import { useFinanceStore } from '@/stores/finance.store'
import { useCashPlan } from '@/lib/hooks/useCashPlan'
import { Button } from '@/components/ui/Button'
import { Field, Tabs } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { MonthBars } from '@/components/ui/MonthBars'
import { box, field } from '@/components/spiritual/ui'
import { DebtForm } from '@/components/debt/DebtForm'
import { ImportPlan } from '@/components/debt/ImportPlan'
import { MonthTab } from '@/components/debt/MonthTab'
import { SettingsTab } from '@/components/debt/SettingsTab'
import { monthLabel, num } from '@/components/debt/shared'
import { cn } from '@/lib/utils/cn'
import { money } from '@/lib/utils/budget'
import { loanCharges, type CashResult } from '@/lib/utils/cashPlan'
import { localDate } from '@/lib/utils/localDate'
import { simulatePlan, type DebtStrategy, type PlanDebt } from '@/lib/utils/debtPlan'

const monthName = (index: number, pattern = 'MMMM yyyy') =>
  format(addMonths(new Date(new Date().getFullYear(), new Date().getMonth(), 1), index), pattern, { locale: es })

const STRATEGIES: { id: DebtStrategy; name: string; how: string }[] = [
  { id: 'snowball', name: 'Bola de nieve', how: 'Primero la deuda más pequeña. Ves resultados antes.' },
  { id: 'avalanche', name: 'Avalancha', how: 'Primero la de mayor interés. Pagas menos intereses.' },
]
const TABS = [['month', 'Mes a mes'], ['debts', 'Deudas'], ['settings', 'Ajustes']] as const
type Actions = { onEdit: (d: PlanDebt) => void; onPay: (id: string, amount: number) => void }

function PayForm({ debt, suggested, onDone }: { debt: PlanDebt; suggested: number; onDone: () => void }) {
  const { payDebt, payCard } = useFinanceStore()
  const { facts } = useCashPlan()
  const today = localDate()
  const [f, setF] = useState({ amount: suggested ? String(Math.round(suggested * 100) / 100) : '', date: today })
  const paid = f.date.startsWith(facts.month) ? facts.debts[debt.id] : undefined
  const charges = debt.loan ? loanCharges(debt, paid) : 0
  const max = Math.ceil((debt.balance + charges) * 100) / 100
  const amount = num(f.amount)
  return (
    <form className="space-y-4" onSubmit={e => {
      e.preventDefault()
      if (!amount) return
      if (debt.kind === 'debt') payDebt(debt.id, amount, undefined, f.date)
      else payCard(debt.id, amount, f.date)
      onDone()
    }}>
      <Field label="Monto"><input required type="number" inputMode="decimal" min={0.01} max={max} step="any" className={field} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
      <Field label="Fecha"><input required type="date" max={today} className={field} value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></Field>
      <p className="text-sm text-muted">
        {debt.loan && amount > 0 && charges > 0.5
          ? `De ese pago, ${money(Math.min(amount, charges))} son interés y cargos. El saldo baja ${money(Math.max(0, amount - charges))}. `
          : 'Baja el saldo de la deuda. '}
        Queda como gasto en Finanzas y no mueve dinero real.
      </p>
      <Button type="submit" size="lg" className="w-full">Guardar abono</Button>
    </form>
  )
}

/** Balance, monthly payment and payoff month of every debt in the month-by-month plan. */
function DebtsTab({ all, result, onEdit, onPay }: { all: PlanDebt[]; result: CashResult } & Actions) {
  const debts = useFinanceStore(s => s.debts)
  const first = result.months[0]
  const ordered = result.order.map(id => all.find(d => d.id === id && d.balance > 0)).filter(d => !!d)
  const out = all.filter(d => d.skip && d.balance > 0)
  return (
    <div className="space-y-2">
      {ordered.map(d => {
        const original = debts.find(x => x.id === d.id)?.totalOriginal ?? 0
        const pct = original > 0 ? Math.max(0, Math.floor((1 - d.balance / original) * 100)) : 0
        const end = result.payoff[d.id]
        const due = first.out.find(l => l.type === 'debt' && l.id === d.id)?.pending ?? 0
        const facts = [
          d.apr ? `${d.apr}% anual` : '', d.payBy ? `la pagas completa en ${monthLabel(d.payBy)}` : d.minPayment ? `${d.loan ? 'cuota' : 'pago'} de ${money(d.minPayment)}` : '',
          !d.payBy && d.start && d.start > first.month ? `desde ${monthLabel(d.start)}` : '', d.dueDay ? `día ${d.dueDay}` : '',
        ].filter(Boolean).join(', ')
        return (
          <section key={d.id} className={cn(box, 'p-4 space-y-2')}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-bold text-ink min-w-0 break-words">{d.name}</h2>
              <p className="text-lg font-bold text-ink shrink-0 tabular-nums">{money(d.balance)}</p>
            </div>
            {pct > 0 && <div className="h-1.5 rounded-full bg-fill-2 overflow-hidden" role="progressbar" aria-label={`Pagado de ${d.name}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>}
            {facts && <p className="text-sm text-muted first-letter:uppercase">{facts}</p>}
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-ink-2">{end ? `Terminas en ${monthLabel(end)}` : 'No termina en 10 años'}</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="icon" aria-label={`Editar ${d.name}`} onClick={() => onEdit(d)}><Pencil size={14} /></Button>
                <Button onClick={() => onPay(d.id, due)}>Abonar</Button>
              </div>
            </div>
          </section>
        )
      })}
      {out.length > 0 && (
        <section className={cn(box, 'p-4')}>
          <h2 className="font-bold text-ink">Fuera del plan por ahora</h2>
          <ul className="mt-1">{out.map(d => (
            <li key={d.id} className="flex items-center gap-3 border-t border-line first:border-0 py-2 text-[15px]">
              <span className="flex-1 min-w-0 break-words text-ink">{d.name}</span>
              <span className="font-semibold text-ink tabular-nums">{money(d.balance)}</span>
              <button aria-label={`Editar ${d.name}`} onClick={() => onEdit(d)} className="p-2 -mr-2 text-muted hover:text-ink"><Pencil size={14} /></button>
            </li>
          ))}</ul>
        </section>
      )}
    </div>
  )
}

/** The simple plan: one fixed amount per month for every debt. */
function FixedBudget({ all, paidThisMonth, onEdit, onPay }: { all: PlanDebt[]; paidThisMonth: Record<string, number> } & Actions) {
  const { debtPlan, updateDebtPlan } = useFinanceStore()
  const plans = Object.fromEntries(STRATEGIES.map(s => [s.id, simulatePlan(all, debtPlan.monthlyBudget, s.id, paidThisMonth)]))
  const strategy = debtPlan.strategy === 'custom' ? 'snowball' : debtPlan.strategy
  const plan = plans[strategy]
  const active = all.filter(d => d.balance > 0)
  const ordered = plan.order.map(id => active.find(d => d.id === id)!)
  const owed = active.reduce((a, d) => a + d.balance, 0)
  const minimums = active.reduce((a, d) => a + Math.min(d.minPayment, d.balance), 0)
  const paidMonth = Object.values(paidThisMonth).reduce((a, n) => a + n, 0)

  return <>
    <section className={cn(box, 'space-y-4')}>
      <h2 className="font-bold text-ink">Tu plan</h2>
      {plan.status === 'ok' && <p className="text-[15px] text-ink-2 !mt-1">Terminas en <strong className="text-ink">{monthName(plan.months.length - 1)}</strong>.</p>}
      <Input label="¿Cuánto puedes pagar al mes entre todas?" type="number" min="0" step="any" inputMode="decimal"
        value={debtPlan.monthlyBudget || ''} placeholder="0"
        onChange={e => updateDebtPlan({ monthlyBudget: num(e.target.value) })} />
      <p className="text-xs text-muted -mt-2">
        Tus pagos mínimos suman {money(minimums)}. Este mes llevas {money(paidMonth)} pagados.
      </p>

      {plan.status === 'below-minimum' && (
        <p role="alert" className="text-sm text-danger">Ese monto no cubre los mínimos. Te faltan {money(minimums - debtPlan.monthlyBudget)} al mes.</p>
      )}
      {plan.status === 'never' && (
        <p role="alert" className="text-sm text-danger">Con ese monto los intereses crecen más rápido que tus pagos. Prueba con una cantidad mayor.</p>
      )}

      <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Método de pago">
        {STRATEGIES.map(s => {
          const p = plans[s.id]
          const on = strategy === s.id
          return (
            <button key={s.id} role="radio" aria-checked={on} onClick={() => updateDebtPlan({ strategy: s.id })}
              className={cn('text-left rounded-xl border p-4 transition-colors', on ? 'border-brand bg-brand/8' : 'border-line hover:border-line-2')}>
              <span className="flex items-center justify-between font-bold text-ink">{s.name} {on && <Check size={15} className="text-brand" />}</span>
              <span className="block text-xs text-muted mt-1">{s.how}</span>
              {p.status === 'ok' && (
                <span className="block text-xs text-ink-2 mt-2">{monthName(p.months.length - 1, 'MMM yyyy')}, {money(p.totalInterest)} en intereses</span>
              )}
            </button>
          )
        })}
      </div>
      {active.some(d => d.apr === 0) && (
        <p className="text-xs text-muted">Hay deudas sin interés anotado. Las calculo al 0%, así que la fecha real puede ser más tarde.</p>
      )}
    </section>

    {ordered.length > 0 && (
      <section className="space-y-2">
        <h2 className="font-bold text-ink">Orden de pago</h2>
        {ordered.map((d, i) => {
          const now = plan.months[0]?.payments[d.id] ?? 0
          const end = plan.payoffMonth[d.id]
          return (
            <div key={d.id} className={cn(box, 'p-4', i === 0 && 'border-brand/40')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-ink truncate">{i + 1}. {d.name}</p>
                  <p className="text-xs text-muted mt-0.5">
                    {d.apr ? `${d.apr}% anual` : 'Sin interés anotado'} · mínimo {money(d.minPayment)}
                    {end !== undefined && ` · termina en ${monthName(end, 'MMM yyyy')}`}
                  </p>
                </div>
                <p className="text-lg font-bold text-ink shrink-0">{money(d.balance)}</p>
              </div>
              <div className="flex items-center justify-between gap-2 mt-3">
                <p className="text-sm text-ink-2">
                  {plan.status === 'ok' && (now > 0 ? <>Paga <strong className="text-ink">{money(now)}</strong> este mes</> : 'Nada más por pagar este mes')}
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" size="icon" aria-label={`Editar ${d.name}`} onClick={() => onEdit(d)}><Pencil size={14} /></Button>
                  <Button onClick={() => onPay(d.id, now)}>Abonar</Button>
                </div>
              </div>
            </div>
          )
        })}
      </section>
    )}

    {plan.status === 'ok' && (
      <section className={cn(box, 'space-y-3')}>
        <h2 className="font-bold text-ink">Cómo baja tu deuda</h2>
        <MonthBars label="Saldo de la deuda al cierre de cada mes" max={Math.max(owed, ...plan.months.map(m => m.balance))}
          bars={plan.months.map(m => ({
            key: String(m.index), label: monthName(m.index, plan.months.length > 12 ? 'MMM yy' : 'MMM'), value: m.balance,
            detail: `${monthName(m.index)}: quedan ${money(m.balance)}`,
          }))} />
        <details>
          <summary className="text-sm text-muted cursor-pointer hover:text-ink py-1">Ver tabla mes a mes</summary>
          <div className="overflow-x-auto">
            <table className="w-full text-sm mt-2 tabular-nums">
              <thead><tr className="text-left text-xs text-muted">
                <th className="py-2 pr-3 font-medium">Mes</th><th className="pr-3 font-medium text-right">Pagas</th>
                <th className="pr-3 font-medium text-right">Interés</th><th className="font-medium text-right">Queda</th>
              </tr></thead>
              <tbody>
                {plan.months.map(m => (
                  <tr key={m.index} className="border-t border-line text-ink-2">
                    <td className="py-2 pr-3 whitespace-nowrap">{monthName(m.index, 'MMM yyyy')}</td>
                    <td className="pr-3 text-right">{money(Object.values(m.payments).reduce((a, n) => a + n, 0))}</td>
                    <td className="pr-3 text-right">{money(m.interest)}</td>
                    <td className="text-right">{money(m.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <p className="text-xs text-muted">Es una proyección con los datos que anotaste. Si tu banco suma intereses o cargos, edita la deuda y corrige el saldo.</p>
      </section>
    )}
  </>
}

export default function DebtPlanPage() {
  const { debts, creditCards, cashPlan, updateCashPlan } = useFinanceStore()
  const { all, result, run, month, facts, current, debtGoal } = useCashPlan()
  const [tab, setTab] = useState<typeof TABS[number][0]>('month')
  const [editing, setEditing] = useState<PlanDebt | 'new' | null>(null)
  const [paying, setPaying] = useState<{ debt: PlanDebt; amount: number } | null>(null)
  const [importing, setImporting] = useState(false)

  // Keep what this month asked for, so the progress of past months has something to compare with
  const goal = current ? Math.round(debtGoal) : 0
  useEffect(() => {
    if (goal > 0 && cashPlan.goals?.[month] !== goal) updateCashPlan({ goals: { ...cashPlan.goals, [month]: goal } })
  }, [goal, month, cashPlan.goals, updateCashPlan])

  const inPlan = all.filter(d => !d.skip)
  const owed = inPlan.reduce((a, d) => a + d.balance, 0)
  const own = debts.filter(d => !d.skip)
  const original = own.reduce((a, d) => a + Math.max(d.totalOriginal, d.remaining), 0)
  const paidPct = original > 0 ? Math.floor((1 - own.reduce((a, d) => a + d.remaining, 0) / original) * 100) : 0
  const cleared = debts.filter(d => d.remaining <= 0)
  const actions: Actions = {
    onEdit: setEditing,
    onPay: (id, amount) => { const debt = all.find(d => d.id === id); if (debt) setPaying({ debt, amount }) },
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <TrendingDown size={22} className="text-brand" /> Salir de deudas
        </h1>
        <Button size="sm" className="h-9 shrink-0" aria-label="Agregar deuda" onClick={() => setEditing('new')}><Plus size={13} /> Agregar</Button>
      </div>

      {all.length === 0 && !cashPlan.on ? (
        <div className={cn(box, 'text-center py-12 space-y-3')}>
          <p className="text-ink font-bold">Empieza anotando lo que debes</p>
          <p className="text-sm text-muted max-w-sm mx-auto">Pon el saldo, el pago mínimo y el interés de cada deuda. Con eso calculo el orden de pago y la fecha en que terminas.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-2">
            <Button onClick={() => setEditing('new')}>Agregar mi primera deuda</Button>
            <Button variant="secondary" onClick={() => setImporting(true)}><Upload size={14} /> Cargar un plan</Button>
          </div>
        </div>
      ) : (
        <>
          <section className={cn(box, 'space-y-4')}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Debes en total</p>
                <p className="text-4xl font-bold text-ink tabular-nums">{money(owed)}</p>
              </div>
              {(owed === 0 || result) && (
                <div className="sm:text-right">
                  <p className="text-sm text-muted">{owed === 0 ? 'Estado' : 'Terminas en'}</p>
                  <p className="text-xl font-bold text-ink">{owed === 0 ? 'Sin deudas 🎉' : result?.finish ? monthLabel(result.finish) : 'Más de 10 años'}</p>
                </div>
              )}
            </div>
            {original > 0 && (
              <div>
                <div className="h-2 rounded-full bg-fill overflow-hidden" role="progressbar" aria-valuenow={paidPct} aria-valuemin={0} aria-valuemax={100} aria-label="Deuda pagada">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${paidPct}%` }} />
                </div>
                <p className="text-xs text-muted mt-1.5">{paidPct}% de tus deudas originales ya está pagado{creditCards.length > 0 && ' (sin contar tarjetas)'}</p>
              </div>
            )}
          </section>

          {result ? <>
            <Tabs tabs={TABS} value={tab} onChange={setTab} />
            {tab === 'month' && <MonthTab result={result} now={month} onPay={actions.onPay} />}
            {tab === 'debts' && <DebtsTab all={all} result={result} {...actions} />}
            {tab === 'settings' && <SettingsTab result={result} debts={all} month={month} run={run} onImport={() => setImporting(true)} />}
          </> : owed > 0 && <>
            <section className={cn(box, 'space-y-3')}>
              <h2 className="font-bold text-ink">¿Tus ingresos cambian de un mes a otro?</h2>
              <p className="text-sm text-muted">Arma un plan con la fecha de cada cobro. Te dice qué pagar con cada uno y reparte lo que sobra entre ahorro y deudas.</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => { updateCashPlan({ on: true, start: cashPlan.start || month }); setTab('month') }}>Planear mes a mes</Button>
                <Button variant="secondary" onClick={() => setImporting(true)}><Upload size={14} /> Cargar un plan</Button>
              </div>
            </section>
            <FixedBudget all={inPlan} paidThisMonth={Object.fromEntries(Object.entries(facts.debts).map(([id, p]) => [id, p.amount]))} {...actions} />
          </>}

          {cleared.length > 0 && (!result || tab === 'debts') && (
            <section className="space-y-2">
              <h2 className="font-bold text-ink">Ya pagadas</h2>
              {cleared.map(d => (
                <p key={d.id} className="flex items-center gap-2 text-sm text-ink-2"><Check size={15} className="text-brand" /> {d.name}, {money(d.totalOriginal)}</p>
              ))}
            </section>
          )}
        </>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Agregar deuda' : 'Editar deuda'}>
        {editing && <DebtForm debt={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
      <Modal open={paying !== null} onClose={() => setPaying(null)} title={`Abonar a ${paying?.debt.name ?? ''}`}>
        {paying && <PayForm debt={paying.debt} suggested={paying.amount} onDone={() => setPaying(null)} />}
      </Modal>
      <Modal open={importing} onClose={() => setImporting(false)} title="Cargar un plan">
        {importing && <ImportPlan onDone={() => { setImporting(false); setTab('month') }} />}
      </Modal>
    </div>
  )
}
