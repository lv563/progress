'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { field } from '@/components/spiritual/ui'
import { useFinanceStore } from '@/stores/finance.store'
import { money } from '@/lib/utils/budget'
import { readPlanFile, type PlanFile } from '@/lib/utils/cashPlan'
import { monthLabel } from './shared'

/** Loads a plan file from the device. Nothing is sent anywhere. */
export function ImportPlan({ onDone }: { onDone: () => void }) {
  const { importPlan, debts, fixedCharges, planItems } = useFinanceStore()
  const [text, setText] = useState('')
  const [plan, setPlan] = useState<PlanFile | null>(null)
  const [error, setError] = useState('')

  const read = (value: string) => {
    try { setPlan(readPlanFile(value)); setError('') } catch (e) { setPlan(null); setError((e as Error).message) }
  }
  const has = (list: { name: string }[], name: string) => list.some(x => x.name.trim().toLowerCase() === name.trim().toLowerCase())

  if (plan) {
    const repeated = [
      ...plan.debts.filter(d => has(debts, d.name)), ...plan.fixed.filter(f => has(fixedCharges, f.name)),
      ...plan.items.filter(i => has(planItems.filter(p => p.kind === i.kind), i.name)),
    ].map(x => x.name)
    const open = plan.debts.filter(d => d.balance > 0 && !d.skip)
    return (
      <div className="space-y-4">
        <ul className="text-[15px] text-ink-2 space-y-1.5">
          <li><strong className="text-ink">{open.length} deudas</strong> que suman {money(open.reduce((a, d) => a + d.balance, 0))}</li>
          <li><strong className="text-ink">{plan.fixed.length} gastos fijos</strong> por {money(plan.fixed.reduce((a, f) => a + f.amount, 0))} al mes</li>
          <li><strong className="text-ink">{plan.items.length} ingresos y gastos con fecha</strong></li>
          <li>Empieza en {monthLabel(plan.start)}</li>
        </ul>
        {repeated.length > 0 && <p role="alert" className="text-sm text-warn">Ya tienes {repeated.join(', ')}. Se reemplazan con los datos del archivo.</p>}
        <div className="flex gap-2">
          <Button size="lg" variant="ghost" onClick={() => setPlan(null)}>Atrás</Button>
          <Button size="lg" className="flex-1" onClick={() => { importPlan(plan); onDone() }}>Cargar plan</Button>
        </div>
      </div>
    )
  }
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); read(text) }}>
      <Field label="Archivo del plan">
        <input type="file" accept=".json,application/json" className="block w-full text-sm text-ink-2 file:mr-3 file:h-10 file:px-4 file:rounded-xl file:border-0 file:bg-fill-2 file:text-ink file:font-semibold"
          onChange={async e => { const file = e.target.files?.[0]; if (file) read(await file.text()) }} />
      </Field>
      <Field label="O pega aquí el texto"><textarea rows={4} className={field} value={text} onChange={e => setText(e.target.value)} /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={!text.trim()}>Revisar</Button>
    </form>
  )
}
