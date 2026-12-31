'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Code2, Lock, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar, Field, Tabs } from '@/components/ui/Field'
import { MonthBars } from '@/components/ui/MonthBars'
import { DeleteButton, box, field, longDate } from '@/components/spiritual/ui'
import { EntryForm } from '@/components/professional/EntryForm'
import { CODING_TRACKS, TRACK_LABEL } from '@/data/codingPath'
import { useProfessionalStore, type StudyEntry } from '@/stores/professional.store'
import { useProgressInput } from '@/lib/hooks/useProgressInput'
import { dayOf, localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

const TABS = [['retos', 'Retos'], ['registro', 'Registro'], ['construido', 'Construido']] as const
type Form = { stepId?: string; entry?: StudyEntry }

const shift = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return localDate(d) }
const hours = (h: number) => `${Math.round(h * 10) / 10} h`

export default function ProfessionalPage() {
  const { entries, built, removeEntry, addBuilt, removeBuilt } = useProfessionalStore()
  const { studySessions, pomodoros } = useProgressInput()
  const [tab, setTab] = useState<typeof TABS[number][0]>('retos')
  const [form, setForm] = useState<Form | null>(null)
  const [item, setItem] = useState({ name: '', what: '', url: '' })
  const [topic, setTopic] = useState('all')

  const doneSteps = new Set(entries.flatMap(e => e.stepId ? [e.stepId] : []))

  // Hours logged here and in study goals. Pomodoros count as study days, not as extra hours.
  const weeks = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const ago = 7 - i, to = shift(ago * 7), from = shift(ago * 7 + 6)
    const value = studySessions.filter(s => s.date >= from && s.date <= to).reduce((a, s) => a + s.hours, 0)
    return { key: from, label: `${Number(from.slice(8))}/${Number(from.slice(5, 7))}`, value, detail: `${ago === 0 ? 'Últimos 7 días' : `Semana del ${longDate(from)}`}: ${hours(value)}` }
  }), [studySessions])
  const studyDays = useMemo(() => new Set([
    ...studySessions.map(s => s.date),
    ...pomodoros.filter(p => p.completed && (p.mode === 'focus' || p.mode === 'deep-work')).map(p => dayOf(p.startedAt)),
  ].filter(d => d >= shift(6))).size, [studySessions, pomodoros])

  const list = [...entries].filter(e => topic === 'all' || e.topic === topic).sort((a, b) => b.date.localeCompare(a.date))
  const improve = [...entries].reverse().filter(e => e.improve).slice(0, 3)

  const saveBuilt = (e: React.FormEvent) => {
    e.preventDefault()
    if (!item.name.trim()) return
    const url = item.url.trim()
    addBuilt({ name: item.name.trim(), what: item.what.trim(), url: url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : undefined, date: localDate() })
    setItem({ name: '', what: '', url: '' })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2"><Code2 size={22} className="text-brand" /> Profesional</h1>
        <Button onClick={() => setForm({})}><Plus size={15} /> Registrar</Button>
      </div>

      <section className={box}>
        <div className="flex gap-8 mb-3">
          <p><span className="block text-2xl font-bold text-ink tabular-nums">{hours(weeks[7].value)}</span><span className="text-sm text-muted">últimos 7 días</span></p>
          <p><span className="block text-2xl font-bold text-ink tabular-nums">{studyDays}/5</span><span className="text-sm text-muted">días de estudio</span></p>
          <p><span className="block text-2xl font-bold text-ink tabular-nums">{doneSteps.size}</span><span className="text-sm text-muted">retos hechos</span></p>
        </div>
        <MonthBars bars={weeks} max={Math.max(5, ...weeks.map(w => w.value))} selected={weeks[7].key} label="Horas de estudio por semana" />
      </section>

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'retos' && (
        <div className="space-y-3">
          <p className="text-sm text-muted">Cada tema va de fácil a difícil. Completa uno para abrir el siguiente.</p>
          {CODING_TRACKS.map(t => {
            const done = t.steps.filter(s => doneSteps.has(s.id)).length
            const next = t.steps.find(s => !doneSteps.has(s.id))
            return (
              <details key={t.id} className={cn(box, 'group')}>
                <summary className="list-none">
                  <span className="flex items-center justify-between"><span className="font-bold text-ink">{t.label}</span><span className="text-sm text-muted tabular-nums">{done} de {t.steps.length}</span></span>
                  <span className="block mt-2"><Bar pct={done / t.steps.length * 100} label={`Avance en ${t.label}`} /></span>
                  <span className="block text-sm text-ink-2 mt-2">{next ? next.title : 'Completaste todos los retos de este tema.'}</span>
                </summary>
                <ol className="mt-3">
                  {t.steps.map((s, i) => {
                    const isDone = doneSteps.has(s.id), open = s.id === next?.id
                    return (
                      <li key={s.id} className="flex items-start gap-3 border-t border-line py-3">
                        <span className={cn('w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold', isDone ? 'bg-accent text-white' : 'bg-fill-2 text-muted')}>{isDone ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-[15px]', isDone || open ? 'text-ink' : 'text-muted')}>{s.title}</p>
                          <p className="text-sm text-muted">{s.minutes} min. {s.done}.</p>
                          {open && <Button size="sm" className="mt-2 h-9" onClick={() => setForm({ stepId: s.id })}>Completar</Button>}
                        </div>
                        {!isDone && !open && <Lock size={14} className="mt-1 text-muted" aria-label="Se abre al completar el anterior" />}
                      </li>
                    )
                  })}
                </ol>
              </details>
            )
          })}
        </div>
      )}

      {tab === 'registro' && (
        <div className="space-y-3">
          {improve.length > 0 && (
            <section className={box}>
              <h2 className="font-bold text-ink">Por mejorar</h2>
              <ul className="mt-1 text-sm text-ink-2 list-disc pl-5 space-y-1">{improve.map(e => <li key={e.id}>{e.improve}</li>)}</ul>
            </section>
          )}
          {entries.length > 0 && (
            <select aria-label="Filtrar por tema" className={field} value={topic} onChange={e => setTopic(e.target.value)}>
              <option value="all">Todos los temas</option>
              {[...TRACK_LABEL].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          )}
          {list.length === 0 ? <p className={cn(box, 'text-sm text-muted')}>{entries.length ? 'No hay registros de este tema.' : 'Aún no has registrado estudio. Anota qué estudiaste, qué aprendiste y qué debes mejorar.'}</p> : (
            <ul className="space-y-3">
              {list.map(e => (
                <li key={e.id} className={box}>
                  <div className="flex items-start gap-1">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-ink">{e.what}</p>
                      <p className="text-sm text-muted">{TRACK_LABEL.get(e.topic) ?? e.topic}, {e.minutes} min, {longDate(e.date)}</p>
                    </div>
                    <button aria-label={`Editar: ${e.what}`} onClick={() => setForm({ entry: e })} className="p-2 text-muted hover:text-ink"><Pencil size={14} /></button>
                    <DeleteButton label={e.what} onDelete={() => removeEntry(e.id)} />
                  </div>
                  {e.learned && <p className="text-sm text-ink-2 mt-2 whitespace-pre-line"><b className="font-semibold text-ink">Aprendí:</b> {e.learned}</p>}
                  {e.improve && <p className="text-sm text-ink-2 mt-1 whitespace-pre-line"><b className="font-semibold text-ink">Debo mejorar:</b> {e.improve}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'construido' && (
        <div className="space-y-3">
          <form onSubmit={saveBuilt} className={cn(box, 'space-y-3')}>
            <h2 className="font-bold text-ink">Agregar algo que construiste</h2>
            <Field label="Nombre"><input className={field} required value={item.name} onChange={e => setItem(s => ({ ...s, name: e.target.value }))} /></Field>
            <Field label="Qué hace y con qué lo hiciste"><textarea rows={2} className={field} value={item.what} onChange={e => setItem(s => ({ ...s, what: e.target.value }))} /></Field>
            <Field label="Enlace (opcional)"><input className={field} inputMode="url" placeholder="github.com/…" value={item.url} onChange={e => setItem(s => ({ ...s, url: e.target.value }))} /></Field>
            <Button type="submit">Guardar</Button>
          </form>
          {[...built].reverse().map(p => (
            <div key={p.id} className={cn(box, 'flex items-start gap-1')}>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-ink">{p.name}</p>
                {p.what && <p className="text-sm text-ink-2 whitespace-pre-line">{p.what}</p>}
                <p className="text-sm text-muted mt-1">{longDate(p.date)}</p>
                {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-brand mt-1">Abrir <ArrowUpRight size={13} /></a>}
              </div>
              <DeleteButton label={p.name} onDelete={() => removeBuilt(p.id)} />
            </div>
          ))}
          <p className="text-sm text-muted">Los que sigues construyendo están en <Link href="/dashboard/projects" className="font-semibold text-brand">Proyectos</Link>.</p>
        </div>
      )}

      {form && <EntryForm {...form} onClose={() => setForm(null)} />}
    </div>
  )
}
