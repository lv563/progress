'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { field } from '@/components/spiritual/ui'
import { TRACK_LABEL, codingStep } from '@/data/codingPath'
import { useProfessionalStore, type StudyEntry } from '@/stores/professional.store'
import { useAppStore } from '@/stores/app.store'
import { localDate } from '@/lib/utils/localDate'

/** Logs a study session. With `stepId` it also completes that step of the path. */
export function EntryForm({ entry, stepId, onClose }: { entry?: StudyEntry; stepId?: string; onClose: () => void }) {
  const { addEntry, updateEntry } = useProfessionalStore()
  const addXP = useAppStore(s => s.addXP)
  const step = stepId ? codingStep.get(stepId) : undefined
  const [f, setF] = useState({
    date: entry?.date ?? localDate(), topic: entry?.topic ?? step?.track.id ?? 'js', what: entry?.what ?? step?.title ?? '',
    minutes: String(entry?.minutes ?? step?.minutes ?? 30), learned: entry?.learned ?? '', improve: entry?.improve ?? '',
  })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const minutes = Number(f.minutes)
    if (!f.what.trim() || !(minutes > 0)) return
    const data = { ...f, what: f.what.trim(), minutes, learned: f.learned.trim() || undefined, improve: f.improve.trim() || undefined, stepId: entry?.stepId ?? stepId }
    if (entry) updateEntry(entry.id, data)
    else {
      addEntry(data)
      addXP(step ? 25 : 10, step ? `Reto: ${step.title}` : `Estudio: ${data.what}`)
    }
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={entry ? 'Editar estudio' : step ? 'Completar reto' : 'Registrar estudio'}>
      <form onSubmit={save} className="space-y-3">
        {step && <p className="text-sm text-ink-2 p-3 rounded-xl bg-fill">Está listo si: {step.done.charAt(0).toLowerCase() + step.done.slice(1)}.</p>}
        <Field label="¿Qué estudiaste?"><input className={field} required value={f.what} onChange={e => set({ what: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minutos"><input type="number" min={1} max={960} required className={field} value={f.minutes} onChange={e => set({ minutes: e.target.value })} /></Field>
          <Field label="Fecha"><input type="date" required max={localDate()} className={field} value={f.date} onChange={e => set({ date: e.target.value })} /></Field>
        </div>
        {!step && <Field label="Tema"><select className={field} value={f.topic} onChange={e => set({ topic: e.target.value })}>
          {[...TRACK_LABEL].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></Field>}
        <Field label="¿Qué aprendiste?"><textarea rows={2} className={field} value={f.learned} onChange={e => set({ learned: e.target.value })} /></Field>
        <Field label="¿Qué debes mejorar?"><textarea rows={2} className={field} value={f.improve} onChange={e => set({ improve: e.target.value })} /></Field>
        <Button type="submit" className="w-full">Guardar</Button>
      </form>
    </Modal>
  )
}
