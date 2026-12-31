'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Tabs } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { MonthBars } from '@/components/ui/MonthBars'
import { box, field } from '@/components/spiritual/ui'
import { useFinanceStore } from '@/stores/finance.store'
import { money } from '@/lib/utils/budget'
import { localDate } from '@/lib/utils/localDate'
import { splitByPayday, type CashMonth, type CashResult, type PlanItem, type PlanLine } from '@/lib/utils/cashPlan'
import { PlanItemForm } from './PlanItemForm'
import { monthLabel, num, row, Tick } from './shared'

const METRICS = [['debt', 'Debes'], ['savings', 'Ahorro'], ['free', 'Te queda']] as const
type Metric = typeof METRICS[number][0]
const SHOWN = 13

function AmountForm({ line, month, onDone }: { line: PlanLine; month: string; onDone: () => void }) {
  const { changePlanAmount, planItems, cashPlan } = useFinanceStore()
  const usd = line.type === 'item' && !!planItems.find(i => i.id === line.id)?.usd
  const [value, setValue] = useState(String(Math.round(line.amount / (usd ? cashPlan.usdRate : 1) * 100) / 100))
  const save = (onward: boolean) => {
    changePlanAmount(line.type as 'item' | 'fixed', line.id, { month, amount: num(value), onward })
    onDone()
  }
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); save(false) }}>
      <Field label={`${usd ? 'Monto en dólares' : 'Monto'} en ${monthLabel(month)}`}>
        <input required type="number" inputMode="decimal" min={0} step="any" className={field} value={value} onChange={e => setValue(e.target.value)} />
      </Field>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button type="submit" size="lg">Solo este mes</Button>
        <Button type="button" size="lg" variant="secondary" disabled={value === ''} onClick={() => save(true)}>De este mes en adelante</Button>
      </div>
    </form>
  )
}

function SaveForm({ amount, onDone }: { amount: number; onDone: () => void }) {
  const { savingsGoals, addSavingsTransaction } = useFinanceStore()
  const [f, setF] = useState({ goal: savingsGoals[0]?.id ?? '', amount: amount ? String(Math.round(amount * 100) / 100) : '' })
  if (!savingsGoals.length) return (
    <div className="space-y-4">
      <p className="text-[15px] text-ink-2">Crea primero una meta en Finanzas, en la pestaña Ahorros. Después puedes guardar aquí lo de cada mes.</p>
      <Link href="/dashboard/finance" className="flex items-center justify-center h-11 rounded-xl bg-accent hover:bg-accent-strong text-white font-semibold">Ir a Finanzas</Link>
    </div>
  )
  return (
    <form className="space-y-4" onSubmit={e => {
      e.preventDefault()
      if (!num(f.amount)) return
      addSavingsTransaction({ goalId: f.goal, type: 'deposit', amount: num(f.amount), description: 'Ahorro del plan', date: localDate() })
      onDone()
    }}>
      <Field label="Meta"><select className={field} value={f.goal} onChange={e => setF({ ...f, goal: e.target.value })}>{savingsGoals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
      <Field label="Monto"><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
      <Button type="submit" size="lg" className="w-full">Guardar ahorro</Button>
    </form>
  )
}

export function MonthTab({ result, now, onPay }: { result: CashResult; now: string; onPay: (id: string, amount: number) => void }) {
  const { savingsTransactions, togglePlanItem, payFixedCharge, unpayFixedCharge } = useFinanceStore()
  const months = result.months.slice(0, SHOWN)
  const [picked, setPicked] = useState('')
  const [metric, setMetric] = useState<Metric>('debt')
  const [adding, setAdding] = useState<PlanItem['kind'] | null>(null)
  const [amount, setAmount] = useState<PlanLine | null>(null)
  const [saving, setSaving] = useState(false)

  const index = Math.max(0, months.findIndex(m => m.month === picked))
  const m = months[index]
  const live = m.month === now
  const { before, paydays } = splitByPayday(m)
  const savedNow = savingsTransactions.filter(t => t.date.startsWith(now)).reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0)
  const toSave = Math.max(0, m.saved - Math.max(0, savedNow))
  const go = (n: number) => setPicked(months[Math.min(months.length - 1, Math.max(0, n))].month)
  const value = (x: CashMonth) => x[metric]

  const toggle = (l: PlanLine) => {
    if (l.type === 'item') togglePlanItem(l.id)
    else if (l.type === 'fixed') { if (l.done) unpayFixedCharge(l.id); else payFixedCharge(l.id) }
    else if (l.type === 'debt') onPay(l.id, l.pending)
  }
  const Line = (l: PlanLine) => {
    const partial = l.type === 'debt' && !l.done && l.pending < l.amount - 0.01
    const detail = [l.note, l.day && l.type !== 'limits' ? `día ${l.day}` : '', partial ? `faltan ${money(l.pending)}` : ''].filter(Boolean).join(', ')
    const text = (
      <span className="min-w-0 break-words">
        <span className={`block ${l.done ? 'text-muted' : 'text-ink'}`}>{l.name}</span>
        {detail && <span className="block text-sm text-muted first-letter:uppercase">{detail}</span>}
      </span>
    )
    // A recorded debt payment is undone from Finanzas, where each payment can be seen
    const canTick = live && l.type !== 'limits' && !(l.type === 'debt' && l.done)
    return (
      <li key={l.type + l.id} className={row}>
        {live && l.type !== 'limits'
          ? <button role="checkbox" aria-checked={l.done} aria-disabled={!canTick} aria-label={`Pagado: ${l.name}`} onClick={() => canTick && toggle(l)} className="flex-1 min-w-0 flex items-center gap-3 text-left"><Tick on={l.done} />{text}</button>
          : <span className="flex-1 min-w-0">{text}</span>}
        <span className="font-semibold text-ink tabular-nums">{money(l.amount)}</span>
        {(l.type === 'item' || l.type === 'fixed') && !l.done
          ? <button aria-label={`Cambiar monto: ${l.name}`} onClick={() => setAmount(l)} className="p-2 -mr-2 text-muted hover:text-ink"><Pencil size={14} /></button>
          : <span className="w-[22px]" />}
      </li>
    )
  }

  return (
    <div className="space-y-4">
      <section className={box}>
        <div className="flex items-center justify-between gap-2 -mx-2">
          <Button variant="ghost" size="icon" aria-label="Mes anterior" disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft size={18} /></Button>
          <h2 className="font-bold text-ink first-letter:uppercase">{monthLabel(m.month)}</h2>
          <Button variant="ghost" size="icon" aria-label="Mes siguiente" disabled={index === months.length - 1} onClick={() => go(index + 1)}><ChevronRight size={18} /></Button>
        </div>
        <p className="text-sm text-muted mt-3">{m.free < 0 ? 'Te falta para cubrir el mes' : 'Te queda después de pagar todo'}</p>
        <p className={`text-4xl font-bold tabular-nums ${m.free < 0 ? 'text-danger' : 'text-ink'}`}>{money(Math.abs(m.free))}</p>
        <p className="text-sm text-muted mt-1">Entran {money(m.incomeTotal)} y salen {money(m.outTotal)}.</p>

        {m.free < 0 && (
          <p role="status" className="mt-3 text-[15px] text-ink-2">
            {m.fromSavings > 0 && `Tu ahorro cubre ${money(m.fromSavings)}. `}
            {m.uncovered > 0 && `Quedan ${money(m.uncovered)} sin cubrir, que pasan al mes siguiente. `}
            Baja un gasto o mueve un pago.
          </p>
        )}
        {(m.saved > 0.5 || m.extra.length > 0) && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-muted pb-1">Qué haces con eso</h3>
            <ul>
              {m.saved > 0.5 && (
                <li className={row}>
                  <span className="flex-1 min-w-0 text-ink">Ahorrar{live && savedNow > 0 && <span className="block text-sm text-muted">Llevas {money(savedNow)}</span>}</span>
                  <span className="font-semibold text-ink tabular-nums">{money(m.saved)}</span>
                  {live && toSave > 0.5 && <Button size="sm" className="h-9" onClick={() => setSaving(true)}>Guardar</Button>}
                </li>
              )}
              {m.extra.map(x => (
                <li key={x.id} className={row}>
                  <span className="flex-1 min-w-0 break-words text-ink">Abonar a {x.name}
                    {live && x.pending <= 0.5 ? <span className="block text-sm text-muted">Abono hecho</span>
                      : live && x.pending < x.amount - 0.5 ? <span className="block text-sm text-muted">Te faltan {money(x.pending)}</span>
                      : x.clears && <span className="block text-sm text-muted">Con esto la terminas</span>}
                  </span>
                  <span className="font-semibold text-ink tabular-nums">{money(x.amount)}</span>
                  {live && x.pending > 0.5 && <Button size="sm" className="h-9" onClick={() => onPay(x.id, x.pending)}>Abonar</Button>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Qué pagas con cada cobro</h2>
        <p className="text-sm text-muted mt-0.5">{live ? 'Marca lo que ya cobraste o pagaste. Se guarda en tus movimientos.' : 'Podrás marcar los pagos cuando llegue el mes.'}</p>
        {before.length > 0 && (
          <div className="mt-4">
            <h3 className="text-[15px] font-semibold text-warn">Antes de cobrar</h3>
            <p className="text-sm text-muted pb-1.5">Vence antes de tu cobro. Guárdalo desde el mes anterior.</p>
            <ul>{before.map(Line)}</ul>
          </div>
        )}
        {paydays.map(p => (
          <div key={p.day} className="mt-4 rounded-xl bg-fill px-4 pt-1 pb-2">
            <ul>{m.income.filter(l => (l.day ?? 31) === p.day).map(l => (
              <li key={l.id} className="flex items-center gap-3 py-2.5 text-[15px] font-semibold">
                {live
                  ? <button role="checkbox" aria-checked={l.done} aria-label={`Cobrado: ${l.name}`} onClick={() => toggle(l)} className="flex-1 min-w-0 flex items-center gap-3 text-left text-ink"><Tick on={l.done} /><span className="min-w-0 break-words">{l.day ? `Día ${l.day}` : 'Fin de mes'}: {l.name}</span></button>
                  : <span className="flex-1 min-w-0 break-words text-ink">{l.day ? `Día ${l.day}` : 'Fin de mes'}: {l.name}</span>}
                <span className="text-brand tabular-nums">+{money(l.amount)}</span>
                {!l.done ? <button aria-label={`Cambiar monto: ${l.name}`} onClick={() => setAmount(l)} className="p-2 -mr-2 text-muted hover:text-ink"><Pencil size={14} /></button> : <span className="w-[22px]" />}
              </li>
            ))}</ul>
            <ul>{p.lines.map(Line)}</ul>
          </div>
        ))}
        {!paydays.length && <p className="mt-4 text-[15px] text-ink-2">Este mes no tiene ingresos. Agrega tu sueldo o lo que esperas cobrar.</p>}
        <div className="grid grid-cols-2 gap-2 mt-4">
          <Button variant="secondary" onClick={() => setAdding('in')}><Plus size={14} /> Ingreso</Button>
          <Button variant="secondary" onClick={() => setAdding('out')}><Plus size={14} /> Gasto</Button>
        </div>
      </section>

      <section className={`${box} space-y-3`}>
        <h2 className="font-bold text-ink">Tus próximos meses</h2>
        <Tabs tabs={METRICS} value={metric} onChange={setMetric} />
        <MonthBars label={METRICS.find(x => x[0] === metric)![1]} max={Math.max(1, ...months.map(value))} selected={m.month} onSelect={setPicked}
          bars={months.map(x => ({ key: x.month, label: monthLabel(x.month, 'MMM'), value: value(x), detail: `${monthLabel(x.month)}: ${metric === 'debt' ? 'debes' : metric === 'savings' ? 'ahorro de' : 'te quedan'} ${money(value(x))}` }))} />
        <details>
          <summary className="text-sm text-muted cursor-pointer hover:text-ink py-1">Ver tabla mes a mes</summary>
          <div className="overflow-x-auto">
            <table className="w-full text-sm mt-2 tabular-nums">
              <thead><tr className="text-xs text-muted">
                <th className="py-2 pr-3 font-medium text-left">Mes</th><th className="pr-3 font-medium text-right">Te queda</th>
                <th className="pr-3 font-medium text-right">Ahorro</th><th className="font-medium text-right">Debes</th>
              </tr></thead>
              <tbody>{months.map(x => (
                <tr key={x.month} className="border-t border-line text-ink-2">
                  <td className="py-2 pr-3 whitespace-nowrap">{monthLabel(x.month, 'MMM yyyy')}</td>
                  <td className={`pr-3 text-right ${x.free < 0 ? 'text-danger' : ''}`}>{money(x.free)}</td>
                  <td className="pr-3 text-right">{money(x.savings)}</td>
                  <td className="text-right">{money(x.debt)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </details>
        <p className="text-xs text-muted">Es un estimado con lo que anotaste. Confirma con tu banco el saldo y los cargos por pagar antes.</p>
      </section>

      <Modal open={!!adding} onClose={() => setAdding(null)} title={adding === 'in' ? 'Nuevo ingreso' : 'Nuevo gasto'}>
        {adding && <PlanItemForm kind={adding} month={m.month} onDone={() => setAdding(null)} />}
      </Modal>
      <Modal open={!!amount} onClose={() => setAmount(null)} title={amount?.name}>
        {amount && <AmountForm line={amount} month={m.month} onDone={() => setAmount(null)} />}
      </Modal>
      <Modal open={saving} onClose={() => setSaving(false)} title="Guardar ahorro">
        {saving && <SaveForm amount={toSave} onDone={() => setSaving(false)} />}
      </Modal>
    </div>
  )
}
