'use client'

import { useMemo, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { box, field, longDate } from '@/components/spiritual/ui'
import { usePhysicalStore } from '@/stores/physical.store'
import { history } from '@/lib/utils/strength'

export function StrengthChart() {
  const sessions = usePhysicalStore(s => s.workoutSessions)
  const names = useMemo(() => new Map(sessions.flatMap(w => w.exercises.filter(e => e.sets.length).map(e => [e.exerciseId, e.exercise.name] as const))), [sessions])
  const [picked, setPicked] = useState('')
  const id = names.has(picked) ? picked : [...names.keys()][0]
  const points = useMemo(() => id ? history(sessions, id) : [], [sessions, id])
  const weighted = points.some(p => p.best.weight > 0)
  const data = points.map(p => ({ date: `${Number(p.date.slice(8))}/${Number(p.date.slice(5, 7))}`, value: weighted ? p.estimate : p.best.reps, day: longDate(p.date), best: p.best }))
  const change = data.length > 1 ? Math.round((data.at(-1)!.value - data[0].value) * 10) / 10 : 0

  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Fuerza</h2>
      {!id ? <p className="text-sm text-muted mt-1">Anota tus series en la pestaña Hoy y aquí verás cómo sube tu fuerza.</p> : (
        <>
          <select aria-label="Ejercicio" className={`${field} mt-2`} value={id} onChange={e => setPicked(e.target.value)}>
            {[...names].map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <p className="text-sm text-ink-2 my-3">
            Última vez: {points.at(-1)!.best.weight ? `${points.at(-1)!.best.weight} kg × ` : ''}{points.at(-1)!.best.reps} {points.at(-1)!.best.weight ? '' : 'por serie'}
            {change !== 0 && <span className={change > 0 ? 'text-brand' : 'text-muted'}>{` (${change > 0 ? '+' : ''}${change} ${weighted ? 'kg' : ''} desde que empezaste)`}</span>}
          </p>
          {data.length > 1 ? (
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={data} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10, fontSize: 12, color: 'var(--ink)' }}
                  labelFormatter={(_, p) => p?.[0]?.payload.day ?? ''} formatter={v => [weighted ? `${v} kg` : `${v}`, weighted ? 'Máximo estimado' : 'Mejor serie']} />
                <Line type="monotone" dataKey="value" stroke="var(--brand)" strokeWidth={2} dot={{ fill: 'var(--brand)', r: 4 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-muted">Con dos registros del mismo ejercicio verás la gráfica.</p>}
          {weighted && <p className="text-xs text-muted mt-2">El máximo estimado es lo que podrías levantar una vez, calculado con tu mejor serie. No hace falta que lo intentes.</p>}
        </>
      )}
    </section>
  )
}
