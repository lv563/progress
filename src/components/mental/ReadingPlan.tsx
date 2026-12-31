'use client'

import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Button } from '@/components/ui/Button'
import { READING_NOTE, READING_PLAN, type PlannedBook } from '@/data/readingPlan'
import { useMentalStore, type Book } from '@/stores/mental.store'
import { localDate } from '@/lib/utils/localDate'

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
/** Same book even if they typed it with a subtitle or without accents. */
const matches = (b: Book, p: PlannedBook) => plain(b.title).startsWith(plain(p.title))

export function ReadingPlan() {
  const { books, addBook, startBook, finishBook } = useMentalStore()
  const now = localDate()
  // The plan is for 2027: before it starts, January is the current book
  const month = now < '2027' ? 1 : now >= '2028' ? 13 : Number(now.slice(5, 7))
  const missing = READING_PLAN.filter(p => !books.some(b => matches(b, p)))
  const add = (p: PlannedBook, status: Book['status']) =>
    addBook({ title: p.title, author: p.author, emoji: p.emoji, status, startDate: status === 'active' ? now : undefined })

  return (
    <div className="space-y-3">
      <div className="p-5 rounded-2xl border border-line bg-card">
        <h2 className="font-bold text-ink">Un libro por mes en 2027</h2>
        <p className="text-sm text-ink-2 mt-1">Elegidos para cambiar cómo piensas. Con 20 minutos cada noche, en papel, también cumples tu rutina.</p>
        {missing.length > 0 && <Button variant="secondary" className="mt-3" onClick={() => missing.forEach(p => add(p, 'upcoming'))}>
          {missing.length === READING_PLAN.length ? 'Agregar los 12 a mis libros' : `Agregar los ${missing.length} que faltan`}</Button>}
      </div>
      <ol className="space-y-3">
        {READING_PLAN.map(p => {
          const book = books.find(b => matches(b, p))
          const current = p.month === month
          return (
            <li key={p.month} className={`p-4 rounded-2xl border ${current ? 'border-brand/40 bg-brand/10' : 'border-line bg-card'}`}>
              <p className="text-sm text-muted"><span className="first-letter:uppercase inline-block">{format(new Date(2027, p.month - 1, 1), 'MMMM', { locale: es })}</span>{current && ' · tu libro de este mes'}</p>
              <p className="font-bold text-ink mt-0.5">{p.emoji} {p.title}</p>
              <p className="text-sm text-muted">{p.author}</p>
              <p className="text-sm text-ink-2 mt-2">{p.why}</p>
              {p.note && <p className="text-sm text-warn mt-2">{p.note}</p>}
              <div className="mt-3">
                {!book ? <Button size="sm" className="h-9" variant={current ? 'primary' : 'secondary'} onClick={() => add(p, current ? 'active' : 'upcoming')}>{current ? 'Estoy leyéndolo' : 'Agregar a mis libros'}</Button>
                  : book.status === 'completed' ? <p className="text-sm font-semibold text-brand">Terminado</p>
                  : book.status === 'active' ? <Button size="sm" className="h-9" onClick={() => finishBook(book.id)}>Ya lo terminé</Button>
                  : <Button size="sm" className="h-9" variant="secondary" onClick={() => startBook(book.id)}>Empezar a leer</Button>}
              </div>
            </li>
          )
        })}
      </ol>
      <p className="text-sm text-muted px-1">{READING_NOTE}</p>
    </div>
  )
}
