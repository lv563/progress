'use client'

import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { box, field } from '@/components/spiritual/ui'
import { STAGES } from '@/data/controlProgram'
import { useControlStore } from '@/stores/control.store'
import { usePlannerStore } from '@/stores/planner.store'
import { applyRoutines } from '@/lib/services/activity'
import { hm, phoneLimit } from '@/lib/utils/control'
import { TimeField } from './TimeField'

export function ControlStart() {
  const start = useControlStore(s => s.start)
  const [minutes, setMinutes] = useState<number | undefined>()
  const [reason, setReason] = useState('')
  const total = STAGES.reduce((a, s) => a + s.days, 0)

  const begin = () => {
    if (!minutes) return
    // The program uses two steps of the updated routines
    if (!usePlannerStore.getState().morningItems.some(i => i.id === 'y27-am-luz')) applyRoutines()
    start(minutes, reason.trim())
  }

  return (
    <div className="space-y-4">
      <section className={box}>
        <h2 className="text-lg font-bold text-ink">Recupera el control, paso a paso</h2>
        <p className="text-[15px] text-ink-2 mt-1">
          Un programa de 4 etapas para usar menos el celular y dejar el contenido adulto. Cada día completas unas tareas y te ganas una recompensa.
        </p>
        <ol className="mt-4 space-y-3">
          {STAGES.map((s, i) => (
            <li key={s.name} className="flex gap-3">
              <span className="w-7 h-7 shrink-0 rounded-full bg-fill-2 text-ink text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <p className="text-sm text-ink-2"><span className="block text-[15px] font-semibold text-ink">{s.name} · {s.days} días</span>{s.goal}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted mt-4">Son {total} días cumplidos, y no tienen que ser seguidos. Si tropiezas, conservas todo lo que llevas.</p>
      </section>

      <section className={`${box} space-y-4`}>
        <div>
          <TimeField label="¿Cuánto usas el celular al día?" value={minutes} onChange={setMinutes} />
          <p className="text-sm text-muted mt-1.5">Míralo en Bienestar digital (Android) o Tiempo en pantalla (iPhone).</p>
          {!!minutes && <p className="text-sm text-ink mt-1.5">Empezarás con {hm(phoneLimit(minutes, 0))} al día y terminarás con {hm(phoneLimit(minutes, STAGES.length - 1))}.</p>}
        </div>
        <Field label="¿Por qué quieres lograrlo?">
          <textarea className={field} rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="Lo verás cuando tengas ganas" />
        </Field>
        <p className="flex gap-2 text-sm text-ink-2"><Lock size={15} className="shrink-0 mt-0.5" />
          Lo que escribas aquí se queda en este dispositivo y no se sube a la nube. Si borras los datos del navegador, se pierde.
        </p>
        <Button size="lg" className="w-full" disabled={!minutes} onClick={begin}>Empezar el programa</Button>
        <p className="text-sm text-muted">También actualizo tus rutinas de mañana y noche con los pasos del programa. Tus pasos propios se quedan.</p>
      </section>
    </div>
  )
}
