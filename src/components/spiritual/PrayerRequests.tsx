'use client'

import { useState } from 'react'
import { Check, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useSpiritualStore, type PrayerRequest } from '@/stores/spiritual.store'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'
import { DeleteButton, box, field, longDate } from './ui'

function RequestRow({ request: r }: { request: PrayerRequest }) {
  const { togglePrayedFor, answerRequest, updateRequest, deleteRequest } = useSpiritualStore()
  const [mode, setMode] = useState<'view' | 'edit' | 'answer'>('view')
  const [draft, setDraft] = useState('')
  const today = localDate()
  const prayed = r.prayed.includes(today)

  const save = () => {
    if (mode === 'edit') {
      if (!draft.trim()) return
      updateRequest(r.id, draft.trim())
    } else answerRequest(r.id, today, draft.trim())
    setMode('view')
  }

  if (mode !== 'view') return (
    <li className="py-3 border-t border-line first:border-0 space-y-2">
      {mode === 'answer' && <p className="text-[15px] text-ink break-words">{r.text}</p>}
      <textarea autoFocus rows={2} value={draft} onChange={e => setDraft(e.target.value)} className={field}
        aria-label={mode === 'edit' ? 'Editar petición' : 'Cómo respondió Dios'}
        placeholder={mode === 'answer' ? '¿Cómo respondió Dios? (opcional)' : undefined} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setMode('view')}>Cancelar</Button>
        <Button onClick={save} disabled={mode === 'edit' && !draft.trim()}>{mode === 'edit' ? 'Guardar' : 'Marcar respondida'}</Button>
      </div>
    </li>
  )

  return (
    <li className="py-3 border-t border-line first:border-0">
      <div className="flex items-start gap-1">
        <div className="flex-1 min-w-0">
          <p className="text-[15px] text-ink break-words">{r.text}</p>
          <p className="text-xs text-muted mt-0.5">
            Desde el {longDate(r.date)}{r.prayed.length > 0 && ` · Oraste ${r.prayed.length === 1 ? '1 día' : `${r.prayed.length} días`}`}
          </p>
        </div>
        <button onClick={() => { setDraft(r.text); setMode('edit') }} aria-label={`Editar: ${r.text}`} className="p-2 text-muted hover:text-ink-2"><Pencil size={14} /></button>
        <DeleteButton label={r.text} onDelete={() => deleteRequest(r.id)} />
      </div>
      <div className="flex flex-wrap gap-2 mt-2">
        <button aria-pressed={prayed} onClick={() => togglePrayedFor(r.id, today)}
          className={cn('h-9 px-3 rounded-xl text-sm font-bold border flex items-center gap-1.5',
            prayed ? 'border-warn/30 bg-warn/15 text-warn' : 'border-line bg-card text-ink-2')}>
          {prayed && <Check size={14} />} {prayed ? 'Oré hoy' : 'Orar hoy'}
        </button>
        <Button variant="ghost" onClick={() => { setDraft(''); setMode('answer') }}>Fue respondida</Button>
      </div>
    </li>
  )
}

export function PrayerRequests() {
  const { requests, addRequest, reopenRequest } = useSpiritualStore()
  const [text, setText] = useState('')
  const open = requests.filter(r => !r.answeredAt)
  const answered = requests.filter(r => r.answeredAt).reverse()

  const add = () => {
    if (!text.trim()) return
    addRequest(localDate(), text.trim())
    setText('')
  }

  return (
    <>
      <section className={box}>
        <h2 className="text-sm font-bold text-ink">Peticiones de oración</h2>
        <form className="flex gap-2 mt-3" onSubmit={e => { e.preventDefault(); add() }}>
          <input value={text} onChange={e => setText(e.target.value)} aria-label="Nueva petición" placeholder="¿Por qué quieres orar?" className={cn(field, 'min-w-0')} />
          <Button type="submit" disabled={!text.trim()} className="h-auto shrink-0">Agregar</Button>
        </form>
        {open.length === 0
          ? <p className="text-sm text-muted mt-3">Anota una petición y marca los días que ores por ella.</p>
          : <ul className="mt-2">{open.map(r => <RequestRow key={r.id} request={r} />)}</ul>}
      </section>

      {answered.length > 0 && (
        <details className={box}>
          <summary className="text-sm font-bold text-ink cursor-pointer">Respondidas ({answered.length})</summary>
          <ul className="mt-2">
            {answered.map(r => (
              <li key={r.id} className="py-3 border-t border-line first:border-0">
                <p className="text-[15px] text-ink break-words">{r.text}</p>
                {r.answer && <p className="text-sm text-ink-2 mt-1 break-words">{r.answer}</p>}
                <p className="text-xs text-muted mt-1">
                  {longDate(r.answeredAt!)} · <button onClick={() => reopenRequest(r.id)} className="underline py-1">Volver a orar por esto</button>
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}
