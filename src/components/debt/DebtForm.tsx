'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { field } from '@/components/spiritual/ui'
import { useFinanceStore } from '@/stores/finance.store'
import { localDate } from '@/lib/utils/localDate'
import type { PlanDebt } from '@/lib/utils/debtPlan'
import { MonthSelect, num } from './shared'

const text = (n?: number) => n ? String(n) : ''

export function DebtForm({ debt, onDone }: { debt?: PlanDebt; onDone: () => void }) {
  const store = useFinanceStore()
  const source = store.debts.find(d => d.id === debt?.id)
  const card = debt?.kind === 'card'
  const month = localDate().slice(0, 7)
  const [f, setF] = useState({
    name: debt?.name ?? '', original: text(source?.totalOriginal), balance: debt ? String(Math.round(debt.balance * 100) / 100) : '', apr: text(debt?.apr),
    minPayment: text(debt?.minPayment), dueDay: text(debt?.dueDay), loan: !!debt?.loan, fee: text(debt?.fee),
    start: debt?.start ?? '', payBy: debt?.payBy ?? '', skip: !!debt?.skip,
  })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))
  const input = (key: 'original' | 'balance' | 'apr' | 'minPayment' | 'dueDay' | 'fee', extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input type="number" inputMode="decimal" min={0} step="any" className={field} value={f[key]} onChange={e => set({ [key]: e.target.value })} {...extra} />
  )
  const monthly = (num(f.balance) * num(f.apr)) / 1200 + (f.loan ? num(f.fee) : 0)
  const stuck = f.loan && num(f.minPayment) > 0 && num(f.balance) > 0 && num(f.minPayment) <= monthly

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const name = f.name.trim(), balance = num(f.balance), day = Math.round(num(f.dueDay))
    if (!name || (!debt && !balance)) return
    const base = { name, apr: num(f.apr) || undefined, minPayment: num(f.minPayment) }
    if (debt && card) store.updateCreditCard(debt.id, { ...base, balance })
    else {
      const data = {
        ...base, totalOriginal: Math.max(num(f.original), balance), remaining: balance, dueDay: day >= 1 && day <= 31 ? day : undefined,
        loan: f.loan || undefined, fee: f.loan ? num(f.fee) || undefined : undefined,
        start: f.start || undefined, payBy: f.payBy || undefined, skip: f.skip || undefined,
      }
      if (debt) store.updateDebt(debt.id, data)
      else store.addDebt({ icon: '💳', color: 'var(--brand)', ...data })
    }
    onDone()
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Nombre"><input required className={field} placeholder="Préstamo, tarjeta, familiar" value={f.name} onChange={e => set({ name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Saldo actual">{input('balance', { required: true })}</Field>
        {!card && <Field label="Monto original">{input('original')}</Field>}
        <Field label={f.loan ? 'Cuota al mes' : 'Pago al mes'}>{input('minPayment', { required: f.loan })}</Field>
        <Field label="Interés anual %">{input('apr')}</Field>
        {!card && <Field label="Día de pago">{input('dueDay', { min: 1, max: 31, step: 1, placeholder: 'Opcional' })}</Field>}
      </div>
      {!card && <>
        <label className="flex items-start gap-3 text-[15px] text-ink py-1">
          <input type="checkbox" className="w-5 h-5 mt-0.5 accent-brand" checked={f.loan} onChange={e => set({ loan: e.target.checked })} />
          <span>Es un préstamo con cuota fija<span className="block text-sm text-muted">Parte de cada cuota paga el interés y el resto baja el saldo.</span></span>
        </label>
        {f.loan && <Field label="Seguro y cargos dentro de la cuota">{input('fee', { placeholder: 'Opcional' })}</Field>}
        {stuck && <p role="alert" className="text-sm text-danger">Con esa cuota la deuda no baja: solo el interés y los cargos suman {Math.round(monthly).toLocaleString('es-MX')} al mes.</p>}
        {store.cashPlan.on && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Empezar a pagar en"><MonthSelect none="Desde ya" first={month} value={f.start} onChange={start => set({ start })} /></Field>
            <Field label="Pagarla completa en"><MonthSelect none="Sin fecha" first={month} value={f.payBy} onChange={payBy => set({ payBy })} /></Field>
          </div>
        )}
        <label className="flex items-center gap-3 text-[15px] text-ink py-1">
          <input type="checkbox" className="w-5 h-5 accent-brand" checked={f.skip} onChange={e => set({ skip: e.target.checked })} /> Dejarla fuera del plan por ahora
        </label>
      </>}
      <div className="flex gap-2">
        {source && <Button type="button" size="lg" variant="ghost" onClick={() => {
          if (!window.confirm(`¿Eliminar "${source.name}"? Los abonos quedan en tus movimientos.`)) return
          store.removeDebt(source.id)
          onDone()
        }}>Eliminar</Button>}
        <Button type="submit" size="lg" className="flex-1">Guardar</Button>
      </div>
    </form>
  )
}
