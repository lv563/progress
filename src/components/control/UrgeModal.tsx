'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { URGE_STEPS } from '@/data/controlProgram'
import { useControlStore } from '@/stores/control.store'

const ROUND = 10 * 60

function Timer({ onPassed, onLapse }: { onPassed: () => void; onLapse: () => void }) {
  const { reason, plans } = useControlStore()
  const [round, setRound] = useState(0)
  const [left, setLeft] = useState(ROUND)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const end = Date.now() + ROUND * 1000
    const t = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 500)
    return () => clearInterval(t)
  }, [round])

  const last = step === URGE_STEPS.length - 1
  return (
    <div className="space-y-4">
      <p role="timer" className="text-center text-5xl font-bold text-ink tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <p className="text-center text-sm text-muted">{left ? 'No tienes que decidir nada. Solo espera 10 minutos.' : 'Pasaron 10 minutos. ¿Bajaron las ganas?'}</p>
      <div className="p-4 rounded-2xl bg-fill">
        <p className="text-sm text-muted">Paso {step + 1} de {URGE_STEPS.length}</p>
        <p aria-live="polite" className="text-lg font-semibold text-ink mt-1">{URGE_STEPS[step]}</p>
        <div className="flex gap-2 mt-3">
          {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Anterior</Button>}
          {!last && <Button variant="secondary" onClick={() => setStep(step + 1)}>Siguiente</Button>}
        </div>
      </div>
      {reason && <p className="text-[15px] text-ink"><span className="block text-sm text-muted">Por qué lo haces</span>{reason}</p>}
      {plans.length > 0 && (
        <div>
          <p className="text-sm text-muted">Tus planes</p>
          <ul className="mt-1 space-y-1">{plans.map(p => <li key={p.id} className="text-[15px] text-ink">Si {p.when}, entonces {p.then}.</li>)}</ul>
        </div>
      )}
      <Button size="lg" className="w-full" onClick={onPassed}>Ya pasó</Button>
      <div className="flex gap-2">
        {left === 0 && <Button variant="secondary" className="flex-1" onClick={() => { setLeft(ROUND); setRound(r => r + 1) }}>Otros 10 minutos</Button>}
        <Button variant="ghost" className="flex-1" onClick={onLapse}>Tuve un tropiezo</Button>
      </div>
    </div>
  )
}

export function UrgeModal({ open, onClose, onPassed, onLapse }: { open: boolean; onClose: () => void; onPassed: () => void; onLapse: () => void }) {
  return <Modal open={open} onClose={onClose} title="Esto va a pasar"><Timer onPassed={onPassed} onLapse={onLapse} /></Modal>
}
