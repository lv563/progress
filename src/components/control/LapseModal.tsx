'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Field } from '@/components/ui/Field'
import { field } from '@/components/spiritual/ui'
import { TRIGGERS } from '@/data/controlProgram'
import { useControlStore } from '@/stores/control.store'

function Form({ date, onDone }: { date: string; onDone: () => void }) {
  const addLapse = useControlStore(s => s.addLapse)
  const [triggers, setTriggers] = useState<string[]>([])
  const [note, setNote] = useState('')
  const chosen = TRIGGERS.filter(t => triggers.includes(t.id))
  return (
    <div className="space-y-4">
      <p className="text-[15px] text-ink-2">Un tropiezo no borra tu avance. Úsalo para aprender y sigue hoy mismo.</p>
      <fieldset>
        <legend className="text-sm font-semibold text-muted mb-2">¿Qué pasaba justo antes?</legend>
        <div className="flex flex-wrap gap-2">
          {TRIGGERS.map(t => {
            const on = triggers.includes(t.id)
            return (
              <button key={t.id} aria-pressed={on} onClick={() => setTriggers(l => on ? l.filter(x => x !== t.id) : [...l, t.id])}
                className={`px-3 h-9 rounded-xl border text-sm font-medium ${on ? 'bg-accent border-brand text-white' : 'bg-fill border-line text-ink-2'}`}>{t.label}</button>
            )
          })}
        </div>
      </fieldset>
      {chosen.length > 0 && (
        <div className="p-4 rounded-2xl bg-fill">
          <p className="text-sm font-semibold text-ink">La próxima vez</p>
          <ul className="mt-1 space-y-1">{chosen.map(t => <li key={t.id} className="text-sm text-ink-2">{t.change}</li>)}</ul>
        </div>
      )}
      <Field label="Nota (opcional)"><textarea className={field} rows={2} value={note} onChange={e => setNote(e.target.value)} /></Field>
      <Button size="lg" className="w-full" onClick={() => { addLapse({ date, triggers, note: note.trim() || undefined }); onDone() }}>Guardar y seguir</Button>
    </div>
  )
}

export function LapseModal({ date, open, onClose }: { date: string; open: boolean; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="¿Qué pasó?"><Form date={date} onDone={onClose} /></Modal>
}
