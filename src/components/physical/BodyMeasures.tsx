'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { DeleteButton, box, field, longDate } from '@/components/spiritual/ui'
import { usePhysicalStore } from '@/stores/physical.store'
import { dayOf, localDate } from '@/lib/utils/localDate'

const PARTS = [['waist', 'Cintura'], ['chest', 'Pecho'], ['bicep', 'Brazo'], ['thigh', 'Muslo'], ['hips', 'Cadera']] as const
type Part = typeof PARTS[number][0]
const EMPTY: Record<Part, string> = { waist: '', chest: '', bicep: '', thigh: '', hips: '' }

export function BodyMeasures() {
  const { measurements, addMeasurement, removeMeasurement } = usePhysicalStore()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState(EMPTY)
  const list = measurements.filter(m => PARTS.some(([k]) => m[k]))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const values = Object.fromEntries(PARTS.filter(([k]) => Number(f[k]) > 0).map(([k]) => [k, Number(f[k])]))
    if (!Object.keys(values).length) return
    addMeasurement({ date: localDate(), ...values })
    setF(EMPTY); setOpen(false)
  }

  return (
    <section className={box}>
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-ink">Medidas en cm</h2>
        <Button size="sm" variant="ghost" onClick={() => setOpen(o => !o)}>{open ? 'Cancelar' : 'Agregar'}</Button>
      </div>
      {open && (
        <form onSubmit={save} className="mt-3 space-y-3">
          <p className="text-sm text-muted">Mídete cada 4 semanas, por la mañana y sin apretar la cinta. Llena solo las que quieras.</p>
          <div className="grid grid-cols-2 gap-3">
            {PARTS.map(([k, label]) => <Field key={k} label={label}><input className={field} type="number" inputMode="decimal" min={10} max={250} step={0.1} value={f[k]} onChange={e => setF(s => ({ ...s, [k]: e.target.value }))} /></Field>)}
          </div>
          <Button type="submit">Guardar medidas</Button>
        </form>
      )}
      {list.length === 0 ? !open && <p className="text-sm text-muted mt-1">El peso no lo cuenta todo. Las medidas muestran si ganas músculo o pierdes grasa.</p> : (
        <>
          <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {PARTS.map(([k, label]) => {
              const own = list.filter(m => m[k])
              if (!own.length) return null
              const diff = Math.round((own[0][k]! - own.at(-1)![k]!) * 10) / 10
              return <li key={k}><span className="block text-sm text-muted">{label}</span><span className="font-bold text-ink tabular-nums">{own[0][k]}</span>{own.length > 1 && <span className="text-sm text-muted"> ({diff > 0 ? '+' : ''}{diff})</span>}</li>
            })}
          </ul>
          <details className="mt-3 text-sm">
            <summary className="font-semibold text-brand">Ver registros</summary>
            {list.map(m => (
              <div key={m.id} className="flex items-center justify-between border-t border-line mt-1 text-ink-2">
                <span>{longDate(dayOf(m.date))}: {PARTS.filter(([k]) => m[k]).map(([k, l]) => `${l.toLowerCase()} ${m[k]}`).join(', ')}</span>
                <DeleteButton label={`medidas del ${longDate(dayOf(m.date))}`} onDelete={() => removeMeasurement(m.id)} />
              </div>
            ))}
          </details>
        </>
      )}
    </section>
  )
}
