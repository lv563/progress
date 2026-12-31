'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { field } from '@/components/spiritual/ui'
import { useFinanceStore } from '@/stores/finance.store'
import type { PlanItem } from '@/lib/utils/cashPlan'
import { MonthSelect, num } from './shared'

/** Money that comes in on a date, or an expense that ends: a course, a trip, a repair. */
export function PlanItemForm({ kind, item, month, onDone }: { kind: PlanItem['kind']; item?: PlanItem; month: string; onDone: () => void }) {
  const { addPlanItem, updatePlanItem, cashPlan, updateCashPlan } = useFinanceStore()
  const [f, setF] = useState({
    name: item?.name ?? '', amount: item ? String(item.amount) : '', day: item?.day ? String(item.day) : '',
    from: item?.from ?? month, to: item?.to ?? (item ? '' : month), always: item ? !item.to : false,
    usd: !!item?.usd, rate: cashPlan.usdRate > 1 ? String(cashPlan.usdRate) : '',
  })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))

  return (
    <form className="space-y-4" onSubmit={e => {
      e.preventDefault()
      const day = Math.round(num(f.day))
      if (!f.name.trim() || !num(f.amount) || !f.from || (f.usd && !num(f.rate))) return
      const data = {
        kind, name: f.name.trim(), amount: num(f.amount), day: day >= 1 && day <= 31 ? day : undefined, from: f.from,
        to: f.always ? undefined : f.to, usd: f.usd || undefined,
      }
      if (f.usd) updateCashPlan({ usdRate: num(f.rate) })
      // A new base amount replaces the monthly adjustments made on the old one
      if (item) updatePlanItem(item.id, { ...data, ...(data.amount !== item.amount && { changes: undefined }) })
      else addPlanItem(data)
      onDone()
    }}>
      <Field label="Nombre"><input required className={field} placeholder={kind === 'in' ? 'Sueldo, trabajo extra' : 'Curso, viaje, reparación'} value={f.name} onChange={e => set({ name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={f.usd ? 'Monto en dólares' : 'Monto al mes'}><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={f.amount} onChange={e => set({ amount: e.target.value })} /></Field>
        <Field label={kind === 'in' ? 'Día de cobro' : 'Día de pago'}><input type="number" inputMode="numeric" min={1} max={31} required={kind === 'in'} placeholder={kind === 'in' ? '' : 'Opcional'} className={field} value={f.day} onChange={e => set({ day: e.target.value })} /></Field>
      </div>
      <label className="flex items-center gap-3 text-[15px] text-ink py-1">
        <input type="checkbox" className="w-5 h-5 accent-brand" checked={f.always} onChange={e => set({ always: e.target.checked, to: f.to || f.from })} /> Se repite todos los meses
      </label>
      <div className="grid grid-cols-2 gap-3">
        <Field label={f.always ? 'Empieza en' : 'Desde'}><MonthSelect first={month} value={f.from} onChange={from => set({ from, ...((f.to < from || (!item && f.to === f.from)) && { to: from }) })} /></Field>
        {!f.always && <Field label="Hasta"><MonthSelect first={f.from} value={f.to} onChange={to => set({ to })} /></Field>}
      </div>
      {kind === 'out' && <>
        <label className="flex items-center gap-3 text-[15px] text-ink py-1">
          <input type="checkbox" className="w-5 h-5 accent-brand" checked={f.usd} onChange={e => set({ usd: e.target.checked })} /> Se paga en dólares
        </label>
        {f.usd && <Field label="¿A cuánto está el dólar?"><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={f.rate} onChange={e => set({ rate: e.target.value })} /></Field>}
      </>}
      {item && num(f.amount) !== item.amount && !!item.changes?.length && <p className="text-sm text-muted">El monto nuevo se usa en todos los meses y reemplaza los cambios que hiciste mes por mes.</p>}
      <Button type="submit" size="lg" className="w-full">{item ? 'Guardar cambios' : kind === 'in' ? 'Agregar ingreso' : 'Agregar gasto'}</Button>
    </form>
  )
}
