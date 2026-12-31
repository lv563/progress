'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Gift, LifeBuoy, Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar, Tabs } from '@/components/ui/Field'
import { box } from '@/components/spiritual/ui'
import { STAGES, type ControlTask } from '@/data/controlProgram'
import { useControlStore, type RewardKind } from '@/stores/control.store'
import { usePlannerStore } from '@/stores/planner.store'
import { DAYS_PER_WEEK_REWARD, doneIds, hm, isMet, phoneLimit, weekCredits } from '@/lib/utils/control'
import { localDate } from '@/lib/utils/localDate'
import { useControlFacts } from './useControlFacts'
import { UrgeModal } from './UrgeModal'
import { LapseModal } from './LapseModal'
import { TimeField } from './TimeField'

const yesterdayOf = (day: string) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() - 1); return localDate(d) }

function RewardPicker({ kind, onPick }: { kind: RewardKind; onPick: (text: string) => void }) {
  const options = useControlStore(s => s.rewards[kind])
  if (!options.length) return <p className="text-sm text-muted mt-2">Agrega recompensas en la pestaña Plan.</p>
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {options.map(o => (
        <button key={o} onClick={() => onPick(o)} className="px-3 min-h-9 py-1.5 rounded-xl border border-line-2 bg-card text-sm font-medium text-ink text-left hover:border-brand">{o}</button>
      ))}
    </div>
  )
}

export function ControlToday() {
  const s = useControlStore()
  const { facts, met, metInStage } = useControlFacts()
  const today = localDate(), yesterday = yesterdayOf(today)
  const [which, setWhich] = useState<'today' | 'yesterday'>('today')
  const [urge, setUrge] = useState(false)
  const [passed, setPassed] = useState(false)
  const [lapse, setLapse] = useState(false)

  const date = which === 'today' ? today : yesterday
  const day = s.days[date]
  const stageOfDay = day?.stage ?? s.stage
  const stage = STAGES[stageOfDay]
  const current = STAGES[s.stage]
  const done = doneIds(stageOfDay, date, day, facts)
  const allDone = done.size === stage.tasks.length
  const complete = metInStage >= current.days && !s.finishedAt
  const lastStage = s.stage === STAGES.length - 1
  const credits = weekCredits(met.length, s.claims.filter(c => c.kind === 'week').length)
  const dayClaim = s.claims.find(c => c.kind === 'day' && c.date === today)
  const missingSetup = current.setup.filter(x => !s.setup.includes(x.id)).length
  const toNext = DAYS_PER_WEEK_REWARD - met.length % DAYS_PER_WEEK_REWARD

  const toggle = (t: ControlTask) => t.check
    ? usePlannerStore.getState().toggleDailyCheck(date, t.check)
    : s.toggleTask(date, t.id)

  return (
    <div className="space-y-4">
      <section className={box}>
        <p className="text-sm text-muted">{s.finishedAt ? 'Programa terminado. Sigue cuidando lo que lograste.' : `Etapa ${s.stage + 1} de ${STAGES.length}`}</p>
        <h2 className="text-lg font-bold text-ink">{current.name}</h2>
        <p className="text-[15px] text-ink-2 mt-0.5">{current.goal}</p>
        {!s.finishedAt && (
          <div className="mt-3 space-y-1.5">
            <Bar pct={Math.min(100, Math.round(metInStage / current.days * 100))} label="Avance de la etapa" />
            <p className="text-sm text-muted">{Math.min(metInStage, current.days)} de {current.days} días cumplidos</p>
          </div>
        )}
        <Button size="lg" className="w-full mt-4" onClick={() => { setPassed(false); setUrge(true) }}><LifeBuoy size={18} /> Tengo ganas ahora</Button>
        {passed && <p role="status" className="text-sm font-semibold text-brand mt-3">Bien hecho. Sentiste las ganas y no las obedeciste.</p>}
      </section>

      {complete && (
        <section className={`${box} !border-brand/30 !bg-brand/10`}>
          <h2 className="font-bold text-ink">Completaste la etapa “{current.name}”</h2>
          <p className="text-sm text-ink-2 mt-1">Elige tu recompensa grande para {lastStage ? 'terminar el programa' : `pasar a “${STAGES[s.stage + 1].name}”`}.</p>
          <RewardPicker kind="stage" onPick={text => { s.claim('stage', text); s.nextStage(lastStage) }} />
          <Button variant="ghost" size="sm" className="mt-3 h-9" onClick={() => s.nextStage(lastStage)}>Continuar sin recompensa</Button>
        </section>
      )}

      {missingSetup > 0 && (
        <p className="text-sm text-ink-2 px-1">Te {missingSetup === 1 ? 'falta 1 preparativo' : `faltan ${missingSetup} preparativos`} de esta etapa. Están en la pestaña Plan y hacen todo más fácil.</p>
      )}

      <section className={box}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold text-ink">Tareas</h2>
          {s.startedAt !== today && <Tabs tabs={[['today', 'Hoy'], ['yesterday', 'Ayer']] as const} value={which} onChange={setWhich} />}
        </div>
        {which === 'today' && stageOfDay !== s.stage && <p className="text-sm text-muted mt-1">Las tareas de “{current.name}” empiezan mañana.</p>}
        <ul className="mt-2">
          {stage.tasks.map(t => {
            const on = done.has(t.id)
            const recorded = on && !!t.auto && !day?.done.includes(t.id)
            return (
              <li key={t.id} className="border-t border-line first:border-0">
                <button role="checkbox" aria-checked={on} disabled={recorded} onClick={() => toggle(t)} className="w-full flex items-start gap-3 py-3 text-left">
                  <span className={`w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center ${on ? 'bg-accent border-brand' : 'border-line-2'}`}>{on && <Check size={14} className="text-white" strokeWidth={3} />}</span>
                  <span className={`text-[15px] ${on ? 'text-muted' : 'text-ink'}`}>
                    {t.label}
                    {recorded && <span className="block text-sm text-muted">Ya registrado en {t.auto === 'focus' ? 'Pomodoro' : 'Físico'}</span>}
                  </span>
                </button>
                {t.auto === 'focus' && !on && <Link href="/dashboard/pomodoro" className="inline-block pb-3 pl-9 text-sm font-semibold text-brand">Abrir Pomodoro</Link>}
              </li>
            )
          })}
        </ul>

        {which === 'today' && (
          <div className={`mt-2 p-4 rounded-2xl ${allDone ? 'bg-brand/10' : 'bg-fill'}`}>
            <p className="flex items-center gap-2 font-semibold text-ink">{allDone ? <Gift size={17} className="text-brand" /> : <Lock size={16} className="text-muted" />}
              {dayClaim ? `Te ganaste: ${dayClaim.text}` : allDone ? 'Elige tu recompensa de hoy' : 'Recompensa de hoy'}</p>
            {dayClaim ? <p className="text-sm text-ink-2 mt-1">Disfrútala sin culpa. Cuenta dentro de tu límite de {hm(phoneLimit(s.baseline, stageOfDay))}.</p>
              : allDone ? <RewardPicker kind="day" onPick={text => s.claim('day', text)} />
              : <p className="text-sm text-ink-2 mt-1">Completa {stage.tasks.length - done.size === 1 ? 'la tarea que falta' : `las ${stage.tasks.length - done.size} que faltan`} y elige: {s.rewards.day.slice(0, 2).join(', ').toLowerCase() || 'tu recompensa'}…</p>}
          </div>
        )}
      </section>

      <CloseDay key={date} date={date} limit={phoneLimit(s.baseline, stageOfDay)} onLapse={() => setLapse(true)} met={isMet(date, day, facts)} missing={stage.tasks.length - done.size} />

      <section className={box}>
        <h2 className="font-bold text-ink">Recompensa por constancia</h2>
        {credits > 0 ? <>
          <p className="text-sm text-ink-2 mt-1">Juntaste {DAYS_PER_WEEK_REWARD} días cumplidos. Elige una:</p>
          <RewardPicker kind="week" onPick={text => s.claim('week', text)} />
        </> : <p className="text-sm text-ink-2 mt-1">Te {toNext === 1 ? 'falta 1 día cumplido' : `faltan ${toNext} días cumplidos`}, seguidos o no.</p>}
        {s.claims.some(c => c.kind !== 'day') && (
          <p className="text-sm text-muted mt-3">Última que ganaste: {s.claims.filter(c => c.kind !== 'day').at(-1)!.text}</p>
        )}
      </section>

      <UrgeModal open={urge} onClose={() => setUrge(false)}
        onPassed={() => { s.addUrge(); setUrge(false); setPassed(true) }}
        onLapse={() => { setUrge(false); setWhich('today'); setLapse(true) }} />
      <LapseModal date={date} open={lapse} onClose={() => setLapse(false)} />
    </div>
  )
}

function CloseDay({ date, limit, onLapse, met, missing }: { date: string; limit: number; onLapse: () => void; met: boolean; missing: number }) {
  const { days, lapses, closeDay } = useControlStore()
  const day = days[date]
  const lapsed = lapses.some(l => l.date === date)
  const [minutes, setMinutes] = useState(day?.minutes)
  const [free, setFree] = useState(day?.free === true)
  const [saved, setSaved] = useState(false)
  const over = minutes !== undefined && minutes > limit
  const closed = day?.minutes !== undefined && day.free !== undefined

  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Cierre del día</h2>
      <p className="text-sm text-muted mt-0.5">Hazlo en la noche, antes de dejar el celular fuera del cuarto.</p>
      <div className="mt-4 space-y-4">
        <div>
          <TimeField label="Tiempo de celular" value={minutes} onChange={m => { setMinutes(m); setSaved(false) }} />
          <p className={`text-sm mt-1.5 ${over ? 'text-warn' : 'text-muted'}`}>{over ? `Te pasaste ${hm(minutes - limit)} de tu límite de ${hm(limit)}.` : `Tu límite es ${hm(limit)}.`}</p>
        </div>
        {lapsed ? <p className="text-[15px] text-ink-2">Registraste un tropiezo este día. Tus días cumplidos siguen contando.</p> : (
          <div role="group" aria-label="¿Fue un día sin contenido adulto?">
            <p className="text-sm font-semibold text-muted mb-1.5">¿Fue un día sin contenido adulto?</p>
            <div className="flex gap-2">
              <Button variant={free ? 'primary' : 'secondary'} aria-pressed={free} className="flex-1" onClick={() => { setFree(true); setSaved(false) }}>Sí</Button>
              <Button variant="secondary" className="flex-1" onClick={onLapse}>No, tropecé</Button>
            </div>
          </div>
        )}
        <Button size="lg" className="w-full" disabled={minutes === undefined || (!lapsed && !free)}
          onClick={() => { closeDay(date, { minutes: minutes!, free: !lapsed && free, limit }); setSaved(true) }}>Guardar el día</Button>
        {(saved || closed) && (
          <p role="status" className={`text-sm font-semibold ${met ? 'text-brand' : 'text-ink-2'}`}>
            {met ? 'Día cumplido. Cuenta para tu etapa.' : missing > 0 ? `Guardado. Para que cuente, ${missing === 1 ? 'falta 1 tarea' : `faltan ${missing} tareas`}.` : 'Guardado. Este día no cuenta para la etapa, pero no pierdes lo que llevas.'}
          </p>
        )}
      </div>
    </section>
  )
}
