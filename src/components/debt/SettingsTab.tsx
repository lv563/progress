'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Pencil, Plus, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { box, DeleteButton, field } from '@/components/spiritual/ui'
import { useFinanceStore } from '@/stores/finance.store'
import { money } from '@/lib/utils/budget'
import type { CashResult, PlanItem } from '@/lib/utils/cashPlan'
import type { DebtStrategy, PlanDebt } from '@/lib/utils/debtPlan'
import { PlanItemForm } from './PlanItemForm'
import { monthLabel, num, row } from './shared'

const ORDERS: { id: DebtStrategy; name: string; how: string }[] = [
  { id: 'custom', name: 'Mi orden', how: 'Tú decides cuál va primero.' },
  { id: 'snowball', name: 'Bola de nieve', how: 'Primero la más pequeña.' },
  { id: 'avalanche', name: 'Avalancha', how: 'Primero la de mayor interés.' },
]
const end = (r: CashResult) => r.finish ? `Terminas en ${monthLabel(r.finish)}` : 'No terminas en 10 años'

export function SettingsTab({ result, debts, month, run, onImport }: {
  result: CashResult; debts: PlanDebt[]; month: string; run: (u: { savingsPct?: number; strategy?: DebtStrategy }) => CashResult; onImport: () => void
}) {
  const { cashPlan, updateCashPlan, debtPlan, updateDebtPlan, planItems, removePlanItem } = useFinanceStore()
  const [form, setForm] = useState<{ kind: PlanItem['kind']; item?: PlanItem } | null>(null)
  const [rate, setRate] = useState(String(cashPlan.usdRate))

  const splits = [...new Set([0, 20, 50, cashPlan.savingsPct])].sort((a, b) => a - b)
  const ordered = result.order.map(id => debts.find(d => d.id === id && d.balance > 0)).filter(d => !!d)
  const move = (i: number, by: number) => {
    const ids = ordered.map(d => d.id)
    ;[ids[i], ids[i + by]] = [ids[i + by], ids[i]]
    updateDebtPlan({ strategy: 'custom', order: ids })
  }
  // Starting your own order from the one on screen, so nothing jumps
  const choose = (id: DebtStrategy) => updateDebtPlan({ strategy: id, ...(id === 'custom' && !debtPlan.order?.length && { order: result.order }) })
  const option = (on: boolean) => `text-left rounded-xl border p-4 transition-colors ${on ? 'border-brand bg-brand/8' : 'border-line hover:border-line-2'}`

  return (
    <div className="space-y-4">
      <section className={`${box} space-y-3`}>
        <label className="block">
          <span className="flex items-center justify-between gap-3 font-bold text-ink">De lo que te queda, ahorras <span className="tabular-nums">{cashPlan.savingsPct}%</span></span>
          <input type="range" min={0} max={100} step={5} value={cashPlan.savingsPct} onChange={e => updateCashPlan({ savingsPct: Number(e.target.value) })} className="w-full accent-brand mt-3" />
        </label>
        <p className="text-sm text-muted">El resto paga deudas. Cuando no debas nada, todo va al ahorro.</p>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Comparar repartos">
          {splits.map(pct => {
            const r = pct === cashPlan.savingsPct ? result : run({ savingsPct: pct })
            const last = r.months[Math.min(11, r.months.length - 1)]
            return (
              <button key={pct} role="radio" aria-checked={pct === cashPlan.savingsPct} onClick={() => updateCashPlan({ savingsPct: pct })} className={option(pct === cashPlan.savingsPct)}>
                <span className="block font-bold text-ink">Ahorrar {pct}%</span>
                <span className="block text-sm text-ink-2 mt-1">{end(r)}</span>
                <span className="block text-sm text-muted">{money(last.savings)} ahorrados y {money(last.debt)} por pagar en {monthLabel(last.month)}</span>
              </button>
            )
          })}
        </div>
      </section>

      {ordered.length > 0 && (
        <section className={`${box} space-y-3`}>
          <h2 className="font-bold text-ink">Qué deuda va primero</h2>
          <p className="text-sm text-muted">Las cuotas se pagan siempre. Lo que sobra va a la primera de la lista.</p>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Orden de pago">
            {ORDERS.map(o => (
              <button key={o.id} role="radio" aria-checked={debtPlan.strategy === o.id} onClick={() => choose(o.id)} className={option(debtPlan.strategy === o.id)}>
                <span className="block font-bold text-ink">{o.name}</span>
                <span className="block text-sm text-muted mt-0.5">{o.how}</span>
              </button>
            ))}
          </div>
          <ol>
            {ordered.map((d, i) => (
              <li key={d.id} className={row}>
                <span className="w-5 text-muted tabular-nums">{i + 1}</span>
                <span className="flex-1 min-w-0 break-words text-ink">{d.name}{d.payBy && <span className="block text-sm text-muted">Completa en {monthLabel(d.payBy)}</span>}</span>
                <span className="font-semibold text-ink tabular-nums">{money(d.balance)}</span>
                {debtPlan.strategy === 'custom' && <span className="flex">
                  <button aria-label={`Subir ${d.name}`} disabled={i === 0} onClick={() => move(i, -1)} className="p-2 text-muted hover:text-ink disabled:opacity-30"><ChevronUp size={16} /></button>
                  <button aria-label={`Bajar ${d.name}`} disabled={i === ordered.length - 1} onClick={() => move(i, 1)} className="p-2 -mr-2 text-muted hover:text-ink disabled:opacity-30"><ChevronDown size={16} /></button>
                </span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {(['in', 'out'] as const).map(kind => (
        <section key={kind} className={box}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-ink">{kind === 'in' ? 'Ingresos' : 'Gastos con fecha'}</h2>
            <Button variant="secondary" onClick={() => setForm({ kind })}><Plus size={14} /> Agregar</Button>
          </div>
          <p className="text-sm text-muted mt-0.5 pb-1">{kind === 'in' ? 'Cada cobro con su día y sus meses.' : 'Los que terminan, como un curso. Los de todos los meses están en Finanzas, Presupuesto.'}</p>
          <ul>
            {planItems.filter(x => x.kind === kind).map(x => (
              <li key={x.id} className={row}>
                <span className="flex-1 min-w-0 break-words text-ink">{x.name}
                  <span className="block text-sm text-muted">{x.day ? `Día ${x.day}, ` : ''}{!x.to ? `desde ${monthLabel(x.from, 'MMM yyyy')}` : x.to === x.from ? monthLabel(x.from, 'MMM yyyy') : `${monthLabel(x.from, 'MMM yyyy')} a ${monthLabel(x.to, 'MMM yyyy')}`}{x.changes?.length ? ', con cambios' : ''}</span>
                </span>
                <span className="font-semibold text-ink tabular-nums">{x.usd ? 'US' : ''}{money(x.amount)}</span>
                <span className="flex items-center -mr-2">
                  <button aria-label={`Editar: ${x.name}`} onClick={() => setForm({ kind, item: x })} className="p-2 text-muted hover:text-ink"><Pencil size={14} /></button>
                  <DeleteButton label={x.name} onDelete={() => removePlanItem(x.id)} />
                </span>
              </li>
            ))}
          </ul>
          {kind === 'out' && planItems.some(x => x.usd) && (
            <div className="mt-3 max-w-[12rem]"><Field label="Precio del dólar">
              <input type="number" inputMode="decimal" min={0.01} step="any" className={field} value={rate} onChange={e => { setRate(e.target.value); if (num(e.target.value)) updateCashPlan({ usdRate: num(e.target.value) }) }} />
            </Field></div>
          )}
        </section>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onImport}><Upload size={14} /> Cargar un plan</Button>
        <Button variant="ghost" onClick={() => updateCashPlan({ on: false })}>Usar un pago fijo al mes</Button>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.item ? 'Editar' : form?.kind === 'in' ? 'Nuevo ingreso' : 'Nuevo gasto'}>
        {form && <PlanItemForm kind={form.kind} item={form.item} month={month} onDone={() => setForm(null)} />}
      </Modal>
    </div>
  )
}
