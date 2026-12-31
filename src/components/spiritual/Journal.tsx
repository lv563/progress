'use client'

import { useMemo, useState } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useSpiritualStore, type Reflection } from '@/stores/spiritual.store'
import { useBiblicalStore } from '@/stores/biblical.store'
import { BIBLE_CHARACTERS } from '@/data/biblical-characters'
import { ENTRY_KINDS, buildHistory, searchHistory, type EntryKind, type JournalEntry } from '@/lib/utils/spiritualJournal'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'
import { DeleteButton, box, field, longDate } from './ui'

const PAGE = 20

function ReflectionForm({ reflection, onDone }: { reflection?: Reflection; onDone?: () => void }) {
  const { addReflection, updateReflection } = useSpiritualStore()
  const [title, setTitle] = useState(reflection?.title ?? '')
  const [passage, setPassage] = useState(reflection?.passage ?? '')
  const [text, setText] = useState(reflection?.text ?? '')

  const save = () => {
    if (!text.trim()) return
    const data = { title: title.trim(), passage: passage.trim(), text: text.trim() }
    if (reflection) updateReflection(reflection.id, data)
    else { addReflection(localDate(), data); setTitle(''); setPassage(''); setText('') }
    onDone?.()
  }

  return (
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); save() }}>
      <div className="grid grid-cols-2 gap-2">
        <input value={title} onChange={e => setTitle(e.target.value)} aria-label="Tema" placeholder="Tema (opcional)" className={field} />
        <input value={passage} onChange={e => setPassage(e.target.value)} aria-label="Pasaje" placeholder="Pasaje (opcional)" className={field} />
      </div>
      <textarea rows={4} value={text} onChange={e => setText(e.target.value)} aria-label="Reflexión" placeholder="¿Qué aprendiste y cómo lo vas a aplicar?" className={field} />
      <div className="flex justify-end gap-2">
        {reflection && <Button type="button" variant="ghost" onClick={onDone}>Cancelar</Button>}
        <Button type="submit" disabled={!text.trim()}>Guardar reflexión</Button>
      </div>
    </form>
  )
}

function GratitudeEditor({ id, text, onDone }: { id: string; text: string; onDone: () => void }) {
  const updateGratitude = useSpiritualStore(s => s.updateGratitude)
  const [draft, setDraft] = useState(text)
  return (
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (draft.trim()) { updateGratitude(id, draft.trim()); onDone() } }}>
      <input autoFocus value={draft} onChange={e => setDraft(e.target.value)} aria-label="Editar agradecimiento" className={cn(field, 'min-w-0')} />
      <Button type="submit" disabled={!draft.trim()} className="h-auto shrink-0">Guardar</Button>
    </form>
  )
}

export function Journal() {
  const { gratitudes, reflections, devotionals, requests, verses, addGratitude, deleteGratitude, deleteReflection } = useSpiritualStore()
  const sessions = useBiblicalStore(s => s.sessions)
  const [thanks, setThanks] = useState('')
  const [kind, setKind] = useState<EntryKind | 'all'>('all')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [editing, setEditing] = useState<string | null>(null)
  const today = localDate()
  const thanksToday = gratitudes.filter(g => g.date === today)

  const history = useMemo(() => buildHistory({
    gratitudes, reflections, devotionals, requests, verses,
    studies: sessions.filter(s => s.status === 'completed').map(s => ({
      id: s.id, date: s.date,
      title: BIBLE_CHARACTERS.find(c => c.id === s.characterId)?.name ?? 'Personaje bíblico',
      text: [s.reflection.learned, s.reflection.aboutGod, s.reflection.application].filter(Boolean).join('\n'),
    })),
  }), [gratitudes, reflections, devotionals, requests, verses, sessions])
  const found = searchHistory(history, kind, query)
  const kinds = ENTRY_KINDS.filter(k => history.some(e => e.kind === k.id))

  const addThanks = () => {
    if (!thanks.trim()) return
    addGratitude(today, thanks.trim())
    setThanks('')
  }

  const row = (e: JournalEntry) => {
    const info = ENTRY_KINDS.find(k => k.id === e.kind)!
    const own = e.kind === 'gratitude' || e.kind === 'reflection'
    const done = () => setEditing(null)
    return (
      <li key={e.key} className="py-3 border-t border-line first:border-0">
        <div className="flex items-center min-h-9">
          <p className="flex-1 text-xs text-muted"><span aria-hidden>{info.icon}</span> {info.label} · {longDate(e.date)}</p>
          {own && editing !== e.key && (
            <>
              <button onClick={() => setEditing(e.key)} aria-label={`Editar: ${e.title ?? e.text}`} className="p-2 text-muted hover:text-ink-2"><Pencil size={14} /></button>
              <DeleteButton label={e.title ?? e.text} onDelete={() => (e.kind === 'gratitude' ? deleteGratitude : deleteReflection)(e.id)} />
            </>
          )}
        </div>
        {editing === e.key
          ? e.kind === 'gratitude'
            ? <GratitudeEditor id={e.id} text={e.text} onDone={done} />
            : <ReflectionForm reflection={reflections.find(r => r.id === e.id)} onDone={done} />
          : (
            <>
              {e.title && <p className="text-[15px] font-bold text-ink break-words">{e.title}</p>}
              {e.text && <p className="text-[15px] text-ink-2 whitespace-pre-wrap break-words">{e.text}</p>}
            </>
          )}
      </li>
    )
  }

  return (
    <>
      <section className={box}>
        <h2 className="text-sm font-bold text-ink">Hoy agradezco por</h2>
        {thanksToday.length > 0 && (
          <ul className="mt-2 space-y-1">
            {thanksToday.map(g => <li key={g.id} className="text-[15px] text-ink-2 break-words">🙌 {g.text}</li>)}
          </ul>
        )}
        <form className="flex gap-2 mt-3" onSubmit={e => { e.preventDefault(); addThanks() }}>
          <input value={thanks} onChange={e => setThanks(e.target.value)} aria-label="Nuevo agradecimiento" placeholder="Algo bueno de hoy" className={cn(field, 'min-w-0')} />
          <Button type="submit" disabled={!thanks.trim()} className="h-auto shrink-0">Agregar</Button>
        </form>
      </section>

      <section className={box}>
        <h2 className="text-sm font-bold text-ink mb-3">Escribir una reflexión o estudio</h2>
        <ReflectionForm />
      </section>

      <section className={box}>
        <h2 className="text-sm font-bold text-ink">Historial ({history.length})</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted mt-2">Aquí se juntan tus agradecimientos, reflexiones, notas del devocional, estudios de personajes, oraciones respondidas y versículos memorizados.</p>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 gap-2 mt-3">
              <input type="search" value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE) }} aria-label="Buscar en el historial" placeholder="Buscar" className={field} />
              <select value={kind} onChange={e => { setKind(e.target.value as EntryKind | 'all'); setLimit(PAGE) }} aria-label="Tipo de entrada" className={field}>
                <option value="all">Todo</option>
                {kinds.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </div>
            {found.length === 0
              ? <p className="text-sm text-muted mt-3">No hay entradas con esa búsqueda.</p>
              : <ul className="mt-2">{found.slice(0, limit).map(row)}</ul>}
            {found.length > limit && <Button variant="ghost" className="w-full mt-2" onClick={() => setLimit(limit + PAGE)}>Ver más</Button>}
          </>
        )}
      </section>
    </>
  )
}
