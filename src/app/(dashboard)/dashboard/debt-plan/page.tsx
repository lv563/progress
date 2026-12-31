'use client'

import { useMemo, useState } from 'react'
import { addMonths, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Check, Pencil, Plus, TrendingDown } from 'lucide-react'
import { useFinanceStore } from '@/stores/finance.store'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { MonthBars } from '@/components/ui/MonthBars'
import { cn } from '@/lib/utils/cn'
import { localDate } from '@/lib/utils/localDate'
import { debtPayments } from '@/lib/utils/yearProgress'
import { simulatePlan, type DebtStrategy, type PlanDebt, type PlanResult } from '@/lib/utils/debtPlan'

const money = (n: number) => '$' + Math.round(n).toLocaleString('es-MX')
const monthName = (index: number, pattern = 'MMMM yyyy') =>
  format(addMonths(new Date(new Date().getFullYear(), new Date().getMonth(), 1), index), pattern, { locale: es })
const num = (s: string) => Math.max(0, parseFloat(s) || 0)

const STRATEGIES: { id: DebtStrategy; name: string; how: string }[] = [
  { id: 'snowball', name: 'Bola de nieve', how: 'Primero la deuda más pequeña. Ves resultados antes.' },
  { id: 'avalanche', name: 'Avalancha', how: 'Primero la de mayor interés. Pagas menos intereses.' },
]

const EMPTY = { name: '', original: '', balance: '', apr: '', minPayment: '' }
const card = 'rounded-2xl border border-line bg-card p-5'

export default function DebtPlanPage() {
  const store = useFinanceStore()
  const { debts, creditCards, transactions, debtPlan, updateDebtPlan } = store
  const today = localDate()

  const [editing, setEditing] = useState<PlanDebt | 'new' | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [paying, setPaying] = useState<PlanDebt | null>(null)
  const [payment, setPayment] = useState({ amount: '', date: today })

  const all: PlanDebt[] = useMemo(() => [
    ...debts.map(d => ({ id: d.id, kind: 'debt' as const, name: d.name, balance: d.remaining, apr: d.apr ?? 0, minPayment: d.minPayment })),
    ...creditCards.map(c => ({ id: c.id, kind: 'card' as const, name: c.name, balance: c.balance, apr: c.apr ?? 0, minPayment: c.minPayment ?? 0 })),
  ], [debts, creditCards])

  const paidThisMonth = useMemo(() => {
    const paid: Record<string, number> = {}
    debtPayments(transactions).filter(t => t.date.startsWith(today.slice(0, 7)))
      .forEach(t => { const k = t.debtId ?? 'other'; paid[k] = (paid[k] ?? 0) + t.amount })
    return paid
  }, [transactions, today])

  const plans = useMemo(() => Object.fromEntries(
    STRATEGIES.map(s => [s.id, simulatePlan(all, debtPlan.monthlyBudget, s.id, paidThisMonth)])
  ) as Record<DebtStrategy, PlanResult>, [all, debtPlan.monthlyBudget, paidThisMonth])

  const plan = plans[debtPlan.strategy]
  const active = all.filter(d => d.balance > 0)
  const ordered = plan.order.map(id => active.find(d => d.id === id)!).filter(Boolean)
  const cleared = debts.filter(d => d.remaining <= 0)
  const owed = active.reduce((a, d) => a + d.balance, 0)
  const minimums = active.reduce((a, d) => a + Math.min(d.minPayment, d.balance), 0)
  const paidMonth = Object.values(paidThisMonth).reduce((a, n) => a + n, 0)
  const original = debts.reduce((a, d) => a + Math.max(d.totalOriginal, d.remaining), 0)
  const paidPct = original > 0 ? Math.round((1 - debts.reduce((a, d) => a + d.remaining, 0) / original) * 100) : 0
  const freeIndex = plan.months.length - 1
  const missingRate = active.some(d => d.apr === 0)

  const openEdit = (d: PlanDebt | 'new') => {
    const source = d === 'new' ? null : debts.find(x => x.id === d.id)
    setForm(d === 'new' ? EMPTY : {
      name: d.name, original: source ? String(source.totalOriginal) : '', balance: String(d.balance),
      apr: d.apr ? String(d.apr) : '', minPayment: d.minPayment ? String(d.minPayment) : '',
    })
    setEditing(d)
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    const balance = num(form.balance)
    const apr = num(form.apr) || undefined
    const minPayment = num(form.minPayment)
    if (!name || !editing) return
    if (editing === 'new') {
      if (!balance) return
      store.addDebt({ name, icon: '💳', color: 'var(--brand)', totalOriginal: Math.max(num(form.original), balance), remaining: balance, apr, minPayment })
    } else if (editing.kind === 'debt') {
      store.updateDebt(editing.id, { name, totalOriginal: Math.max(num(form.original), balance), remaining: balance, apr, minPayment })
    } else {
      store.updateCreditCard(editing.id, { name, balance, apr, minPayment })
    }
    setEditing(null)
  }

  const remove = () => {
    if (!editing || editing === 'new' || editing.kind !== 'debt') return
    if (!window.confirm(`¿Eliminar "${editing.name}"? Los abonos quedan en tus movimientos.`)) return
    store.removeDebt(editing.id)
    setEditing(null)
  }

  const openPay = (d: PlanDebt) => {
    const planned = plan.months[0]?.payments[d.id]
    setPayment({ amount: planned ? String(Math.round(planned * 100) / 100) : '', date: today })
    setPaying(d)
  }

  const pay = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = num(payment.amount)
    if (!paying || !amount) return
    if (paying.kind === 'debt') store.payDebt(paying.id, amount, undefined, payment.date)
    else store.payCard(paying.id, amount, payment.date)
    setPaying(null)
  }

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value }))

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <TrendingDown size={22} className="text-brand" /> Salir de deudas
        </h1>
        <Button size="sm" className="h-9 shrink-0" aria-label="Agregar deuda" onClick={() => openEdit('new')}><Plus size={13} /> Agregar</Button>
      </div>

      {all.length === 0 ? (
        <div className={cn(card, 'text-center py-12 space-y-3')}>
          <p className="text-ink font-bold">Empieza anotando lo que debes</p>
          <p className="text-sm text-muted max-w-sm mx-auto">Pon el saldo, el pago mínimo y el interés de cada deuda. Con eso calculo el orden de pago y la fecha en que terminas.</p>
          <Button onClick={() => openEdit('new')}>Agregar mi primera deuda</Button>
        </div>
      ) : (
        <>
          <section className={cn(card, 'space-y-4')}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Debes en total</p>
                <p className="text-4xl font-bold text-ink">{money(owed)}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-sm text-muted">{owed === 0 ? 'Estado' : 'Terminas en'}</p>
                <p className="text-xl font-bold text-ink">
                  {owed === 0 ? 'Sin deudas 🎉' : plan.status === 'ok' ? monthName(freeIndex) : 'Falta tu pago mensual'}
                </p>
              </div>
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

          {owed > 0 && (
            <section className={cn(card, 'space-y-4')}>
              <h2 className="font-bold text-ink">Tu plan</h2>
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
                  const on = debtPlan.strategy === s.id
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
              {missingRate && (
                <p className="text-xs text-muted">Hay deudas sin interés anotado. Las calculo al 0%, así que la fecha real puede ser más tarde.</p>
              )}
            </section>
          )}

          {ordered.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold text-ink">Orden de pago</h2>
              {ordered.map((d, i) => {
                const now = plan.months[0]?.payments[d.id] ?? 0
                const end = plan.payoffMonth[d.id]
                return (
                  <div key={d.id} className={cn(card, 'p-4', i === 0 && 'border-brand/40')}>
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
                        <Button variant="secondary" size="icon" aria-label={`Editar ${d.name}`} onClick={() => openEdit(d)}><Pencil size={14} /></Button>
                        <Button onClick={() => openPay(d)}>Abonar</Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {plan.status === 'ok' && (
            <section className={cn(card, 'space-y-3')}>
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

          {cleared.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold text-ink">Ya pagadas</h2>
              {cleared.map(d => (
                <p key={d.id} className="flex items-center gap-2 text-sm text-ink-2"><Check size={15} className="text-brand" /> {d.name}, {money(d.totalOriginal)}</p>
              ))}
            </section>
          )}
        </>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Agregar deuda' : 'Editar deuda'} className="max-w-[calc(100vw-2rem)] sm:max-w-md">
        <form onSubmit={save} className="space-y-3">
          <Input label="Nombre" required value={form.name} onChange={set('name')} placeholder="Préstamo, tarjeta, familiar" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Saldo actual" required type="number" min="0" step="any" inputMode="decimal" value={form.balance} onChange={set('balance')} />
            <Input label="Pago mínimo" type="number" min="0" step="any" inputMode="decimal" value={form.minPayment} onChange={set('minPayment')} />
            <Input label="Interés anual %" type="number" min="0" step="any" inputMode="decimal" value={form.apr} onChange={set('apr')} />
            {(editing === 'new' || (editing && editing.kind === 'debt')) && (
              <Input label="Monto original" type="number" min="0" step="any" inputMode="decimal" value={form.original} onChange={set('original')} />
            )}
          </div>
          <div className="flex gap-2 pt-1">
            {editing && editing !== 'new' && editing.kind === 'debt' && <Button type="button" variant="ghost" onClick={remove}>Eliminar</Button>}
            <Button type="submit" className="flex-1">Guardar</Button>
          </div>
        </form>
      </Modal>

      <Modal open={paying !== null} onClose={() => setPaying(null)} title={`Abonar a ${paying?.name ?? ''}`} className="max-w-[calc(100vw-2rem)] sm:max-w-md">
        <form onSubmit={pay} className="space-y-3">
          <Input label="Monto" required type="number" min="0" step="any" inputMode="decimal" max={paying?.balance}
            value={payment.amount} onChange={e => setPayment(p => ({ ...p, amount: e.target.value }))} />
          <Input label="Fecha" required type="date" max={today} value={payment.date} onChange={e => setPayment(p => ({ ...p, date: e.target.value }))} />
          <p className="text-xs text-muted">Baja el saldo de la deuda y queda como gasto en Finanzas. No mueve dinero real.</p>
          <Button type="submit" className="w-full">Guardar abono</Button>
        </form>
      </Modal>
    </div>
  )
}
