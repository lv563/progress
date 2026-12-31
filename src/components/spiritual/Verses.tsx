'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useSpiritualStore, type Verse } from '@/stores/spiritual.store'
import { REVIEW_DAYS, dueVerses } from '@/lib/utils/spiritualJournal'
import { localDate } from '@/lib/utils/localDate'
import { DeleteButton, box, field, longDate } from './ui'

function VerseForm({ verse, onDone }: { verse?: Verse; onDone?: () => void }) {
  const { addVerse, updateVerse } = useSpiritualStore()
  const [reference, setReference] = useState(verse?.reference ?? '')
  const [text, setText] = useState(verse?.text ?? '')
  const ready = reference.trim() && text.trim()

  const save = () => {
    if (!ready) return
    if (verse) updateVerse(verse.id, reference.trim(), text.trim())
    else { addVerse(localDate(), reference.trim(), text.trim()); setReference(''); setText('') }
    onDone?.()
  }

  return (
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); save() }}>
      <input value={reference} onChange={e => setReference(e.target.value)} aria-label="Cita" placeholder="Cita, por ejemplo Josué 1:9" className={field} />
      <textarea rows={3} value={text} onChange={e => setText(e.target.value)} aria-label="Texto del versículo" placeholder="Escribe el versículo en tu versión preferida" className={field} />
      <div className="flex justify-end gap-2">
        {verse && <Button type="button" variant="ghost" onClick={onDone}>Cancelar</Button>}
        <Button type="submit" disabled={!ready}>{verse ? 'Guardar' : 'Agregar versículo'}</Button>
      </div>
    </form>
  )
}

function Practice({ verse }: { verse: Verse }) {
  const review = useSpiritualStore(s => s.reviewVerse)
  const [shown, setShown] = useState(false)
  return (
    <div>
      <p className="text-lg font-bold text-ink">{verse.reference}</p>
      {shown ? (
        <>
          <p className="text-[15px] text-ink-2 mt-2 whitespace-pre-wrap break-words">{verse.text}</p>
          <div className="flex gap-2 mt-4">
            <Button variant="secondary" className="flex-1 h-11" onClick={() => review(verse.id, false, localDate())}>Todavía no</Button>
            <Button className="flex-1 h-11" onClick={() => review(verse.id, true, localDate())}>Lo recordé</Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted mt-1">Dilo de memoria y luego compruébalo.</p>
          <Button className="w-full h-11 mt-4" onClick={() => setShown(true)}>Ver versículo</Button>
        </>
      )}
    </div>
  )
}

export function Verses() {
  const { verses, deleteVerse } = useSpiritualStore()
  const [editing, setEditing] = useState<string | null>(null)
  const today = localDate()
  const due = dueVerses(verses, today)

  const status = (v: Verse) => {
    if (v.memorizedAt) return `Memorizado el ${longDate(v.memorizedAt)}`
    const when = v.nextReview! <= today ? 'Toca repasarlo hoy' : `Próximo repaso: ${longDate(v.nextReview!)}`
    return `${when} · ${v.step} de ${REVIEW_DAYS.length + 1} repasos`
  }

  return (
    <>
      {due.length > 0 && (
        <section className={box}>
          <h2 className="text-sm font-bold text-ink mb-3">Repaso de hoy ({due.length})</h2>
          <Practice key={due[0].id} verse={due[0]} />
        </section>
      )}

      <section className={box}>
        <h2 className="text-sm font-bold text-ink">Agregar un versículo</h2>
        <p className="text-sm text-muted mt-1 mb-3">Te lo recordaré hoy y luego a los {REVIEW_DAYS.slice(0, -1).join(', ')} y {REVIEW_DAYS.at(-1)} días.</p>
        <VerseForm />
      </section>

      {verses.length > 0 && (
        <section className={box}>
          <h2 className="text-sm font-bold text-ink">Mis versículos ({verses.length})</h2>
          <ul className="mt-2">
            {[...verses].reverse().map(v => (
              <li key={v.id} className="py-3 border-t border-line first:border-0">
                {editing === v.id ? <VerseForm verse={v} onDone={() => setEditing(null)} /> : (
                  <div className="flex items-start gap-1">
                    <details className="flex-1 min-w-0">
                      <summary className="cursor-pointer text-[15px] font-bold text-ink">{v.reference}</summary>
                      <p className="text-[15px] text-ink-2 mt-1 whitespace-pre-wrap break-words">{v.text}</p>
                    </details>
                    <button onClick={() => setEditing(v.id)} aria-label={`Editar: ${v.reference}`} className="p-2 text-muted hover:text-ink-2"><Pencil size={14} /></button>
                    <DeleteButton label={v.reference} onDelete={() => deleteVerse(v.id)} />
                  </div>
                )}
                {editing !== v.id && <p className="text-xs text-muted">{status(v)}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
