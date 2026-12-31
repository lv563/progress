'use client'

import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { box, DeleteButton, longDate } from '@/components/spiritual/ui'
import { STAGES, TRIGGERS } from '@/data/controlProgram'
import { useControlStore } from '@/stores/control.store'
import { hm, topTriggers } from '@/lib/utils/control'
import { localDate } from '@/lib/utils/localDate'
import { useControlFacts } from './useControlFacts'

const WINDOW = 28

export function ControlProgress() {
  const { days, lapses, urges, baseline, startedAt, removeLapse, stage, finishedAt } = useControlStore()
  const { met } = useControlFacts()
  const metSet = new Set(met)
  const closed = Object.keys(days).filter(d => days[d].minutes !== undefined).sort()
  const recent = closed.slice(-7)
  const average = recent.length ? Math.round(recent.reduce((a, d) => a + days[d].minutes!, 0) / recent.length) : null
  const answered = Object.values(days).filter(d => d.free !== undefined)
  const top = topTriggers(lapses).map(id => TRIGGERS.find(t => t.id === id)!)
  const cells = Array.from({ length: WINDOW }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (WINDOW - 1 - i))
    return localDate(d)
  })
  const stats = [
    ['Días cumplidos', String(met.length)],
    ['Días sin contenido adulto', answered.length ? `${answered.filter(d => d.free).length} de ${answered.length}` : '0'],
    ['Veces que resististe', String(urges.length)],
    ['Celular al día', average === null ? '–' : hm(average)],
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="p-4 rounded-2xl border border-line bg-card">
            <p className="text-xl font-bold text-ink tabular-nums">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </div>
        ))}
      </div>
      {average !== null && (
        <p className="text-sm text-ink-2 px-1">
          {average < baseline ? `${recent.length === 1 ? 'En tu último registro' : `En tus últimos ${recent.length} registros`} usaste ${hm(baseline - average)} menos al día que al empezar.` : 'Todavía usas el celular igual o más que al empezar. Revisa tus barreras en la pestaña Plan.'}
        </p>
      )}

      <section className={box}>
        <h2 className="font-bold text-ink">Últimas 4 semanas</h2>
        <ul className="grid grid-cols-7 gap-1.5 mt-3">
          {cells.map(d => {
            const state = metSet.has(d) ? 'cumplido' : days[d]?.minutes !== undefined ? 'registrado' : 'sin registro'
            return (
              <li key={d} aria-label={`${longDate(d)}: ${state}`} title={`${format(new Date(`${d}T12:00:00`), 'd MMM', { locale: es })}: ${state}`}
                className={`h-9 rounded-lg flex items-center justify-center text-xs font-semibold tabular-nums ${state === 'cumplido' ? 'bg-accent text-white' : state === 'registrado' ? 'bg-fill-2 text-ink' : startedAt && d < startedAt ? 'text-muted' : 'border border-line text-muted'}`}>
                {Number(d.slice(8))}
              </li>
            )
          })}
        </ul>
        <p className="text-sm text-muted mt-3">Verde: día cumplido. Gris: registrado. Con borde: sin registro.</p>
      </section>

      {top.length > 0 && (
        <section className={box}>
          <h2 className="font-bold text-ink">Tus momentos de más riesgo</h2>
          <ul className="mt-1">
            {top.map(t => <li key={t.id} className="border-t border-line first:border-0 py-3 text-sm text-ink-2"><span className="block text-[15px] font-semibold text-ink">{t.label}</span>{t.change}</li>)}
          </ul>
        </section>
      )}

      <section className={box}>
        <h2 className="font-bold text-ink">Las 4 etapas</h2>
        <ol className="mt-1">
          {STAGES.map((s, i) => {
            const state = finishedAt || i < stage ? 'Completada' : i === stage ? 'En curso' : `${s.days} días`
            return (
              <li key={s.name} className="flex items-center gap-3 border-t border-line first:border-0 py-3">
                <p className="flex-1 text-[15px] font-semibold text-ink">{i + 1}. {s.name}</p>
                <span className={`text-sm ${state === 'En curso' ? 'text-brand font-semibold' : 'text-muted'}`}>{state}</span>
              </li>
            )
          })}
        </ol>
      </section>

      {lapses.length > 0 && (
        <section className={box}>
          <h2 className="font-bold text-ink">Tropiezos y lo que aprendiste</h2>
          <ul className="mt-1">
            {[...lapses].sort((a, b) => b.date.localeCompare(a.date)).map(l => (
              <li key={l.id} className="flex items-start gap-2 border-t border-line first:border-0 py-3">
                <p className="flex-1 min-w-0 text-sm text-ink-2 break-words"><span className="block text-[15px] font-semibold text-ink">{longDate(l.date)}</span>
                  {l.triggers.map(id => TRIGGERS.find(t => t.id === id)?.label).filter(Boolean).join(', ') || 'Sin detalle'}{l.note && `. ${l.note}`}</p>
                <DeleteButton label={longDate(l.date)} onDelete={() => removeLapse(l.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
