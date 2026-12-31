'use client'

import { useState } from 'react'
import { Moon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar, Field } from '@/components/ui/Field'
import { MonthBars } from '@/components/ui/MonthBars'
import { AdviceList } from '@/components/ui/AdviceList'
import { DeleteButton, box, field, longDate } from '@/components/spiritual/ui'
import { ENERGY_ADVICE, PHONE_ADVICE, SLEEP_ADVICE, SLEEP_WARNING } from '@/data/sleepAdvice'
import { useSleepStore } from '@/stores/sleep.store'
import { saveNight } from '@/lib/services/activity'
import { clock, hoursSlept, sleepSummary, wakeTarget, type SleepLog, type SleepPlan } from '@/lib/utils/sleepPlan'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

const ENERGY = ['Muy baja', 'Baja', 'Normal', 'Buena', 'Muy buena']
const hm = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` }
const shift = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return localDate(d) }

function PlanForm({ plan, onDone }: { plan: SleepPlan | null; onDone: () => void }) {
  const setPlan = useSleepStore(s => s.setPlan)
  const [f, setF] = useState({ startWake: plan?.startWake ?? '09:00', goalWake: plan?.goalWake ?? '07:00', hours: String(plan?.hours ?? 7.5) })
  const wrong = f.goalWake > f.startWake
  return (
    <form className={cn(box, 'space-y-3')} onSubmit={e => { e.preventDefault(); if (wrong) return; setPlan({ ...f, hours: Number(f.hours), startDate: localDate() }); onDone() }}>
      <h2 className="font-bold text-ink">Tu plan para despertar antes</h2>
      <p className="text-sm text-muted">Empiezas en tu hora de siempre. Cada 3 mañanas cumplidas se adelanta 15 minutos. Si fallas 3 seguidas, retrocede un paso.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Me levanto a las"><input type="time" required className={field} value={f.startWake} onChange={e => setF(s => ({ ...s, startWake: e.target.value }))} /></Field>
        <Field label="Quiero llegar a"><input type="time" required className={field} value={f.goalWake} onChange={e => setF(s => ({ ...s, goalWake: e.target.value }))} /></Field>
      </div>
      <Field label="Horas de sueño"><select className={field} value={f.hours} onChange={e => setF(s => ({ ...s, hours: e.target.value }))}>{[7, 7.5, 8, 8.5, 9].map(h => <option key={h} value={h}>{hm(h)}</option>)}</select></Field>
      {wrong && <p role="alert" className="text-sm text-danger">La meta debe ser más temprano que tu hora actual.</p>}
      <Button type="submit" className="w-full">{plan ? 'Guardar y empezar de nuevo' : 'Empezar'}</Button>
    </form>
  )
}

function NightForm({ suggested, logs }: { suggested: { bed: string; wake: string }; logs: SleepLog[] }) {
  const today = localDate()
  const saved = logs.find(l => l.date === today)
  const [open, setOpen] = useState(!saved)
  const [date, setDate] = useState(today)
  const [f, setF] = useState<Omit<SleepLog, 'date'>>(saved ?? { bed: suggested.bed, wake: suggested.wake, energy: 3, phone: false })
  const hours = hoursSlept(f)

  if (!open) return (
    <section className={cn(box, 'flex items-center justify-between gap-3')}>
      <p className="text-ink-2">Anoche dormiste <b className="text-ink">{saved ? hm(hoursSlept(saved)) : ''}</b></p>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>Editar</Button>
    </section>
  )
  return (
    <form className={cn(box, 'space-y-4')} onSubmit={e => { e.preventDefault(); saveNight({ date, ...f }, suggested.bed); setDate(today); setOpen(false) }}>
      <h2 className="font-bold text-ink">¿Cómo dormiste?</h2>
      <Field label="Día en que despertaste"><input type="date" required max={today} className={field} value={date} onChange={e => { setDate(e.target.value); const l = logs.find(x => x.date === e.target.value); if (l) setF(l) }} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Me acosté"><input type="time" required className={field} value={f.bed} onChange={e => setF(s => ({ ...s, bed: e.target.value }))} /></Field>
        <Field label="Me levanté"><input type="time" required className={field} value={f.wake} onChange={e => setF(s => ({ ...s, wake: e.target.value }))} /></Field>
      </div>
      <p className={cn('text-sm', hours > 14 || hours < 1 ? 'text-warn' : 'text-muted')}>{hm(hours)} en la cama{hours > 14 || hours < 1 ? '. Revisa si es a. m. o p. m.' : ''}</p>
      <fieldset>
        <legend className="text-sm font-semibold text-muted mb-1">Energía al despertar</legend>
        <div className="grid grid-cols-5 gap-1">
          {ENERGY.map((label, i) => (
            <button key={label} type="button" aria-pressed={f.energy === i + 1} aria-label={label} onClick={() => setF(s => ({ ...s, energy: (i + 1) as SleepLog['energy'] }))}
              className={cn('h-11 rounded-xl border font-semibold', f.energy === i + 1 ? 'bg-accent border-accent text-white' : 'border-line text-ink-2')}>{i + 1}</button>
          ))}
        </div>
        <p className="text-sm text-muted mt-1">{ENERGY[f.energy - 1]}</p>
      </fieldset>
      <label className="flex items-center gap-3 text-[15px] text-ink"><input type="checkbox" className="w-5 h-5 accent-[var(--accent)]" checked={f.phone} onChange={e => setF(s => ({ ...s, phone: e.target.checked }))} /> Usé el celular en la cama</label>
      <Button type="submit" className="w-full">Guardar</Button>
    </form>
  )
}

export default function SleepPage() {
  const { plan, logs, removeLog } = useSleepStore()
  const [editing, setEditing] = useState(false)
  const t = plan && wakeTarget(plan, logs)
  const week = sleepSummary(logs, shift(6)), month = sleepSummary(logs, shift(29))
  const bars = Array.from({ length: 14 }, (_, i) => {
    const day = shift(13 - i), l = logs.find(x => x.date === day)
    return { key: day, label: String(Number(day.slice(8))), value: l ? hoursSlept(l) : null, detail: `${longDate(day)}: ${l ? hm(hoursSlept(l)) : 'sin registro'}` }
  })

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      <h1 className="text-2xl font-bold text-ink flex items-center gap-2"><Moon size={22} className="text-brand" /> Sueño</h1>

      {plan && t && !editing ? (
        <section className={box}>
          <div className="grid grid-cols-2 gap-4">
            <p><span className="block text-sm text-muted">Acuéstate</span><span className="text-2xl font-bold text-ink tabular-nums">{clock(t.bed)}</span></p>
            <p><span className="block text-sm text-muted">Levántate</span><span className="text-2xl font-bold text-brand tabular-nums">{clock(t.wake)}</span></p>
          </div>
          <div className="my-3"><Bar pct={t.pct} label="Avance hacia tu meta" /></div>
          <p className="text-sm text-ink-2">{t.reached ? 'Llegaste a tu meta. Ahora mantén la misma hora todos los días.' : `Tu meta son las ${clock(plan.goalWake)} ${t.needed - t.hits === 1 ? 'Falta 1 mañana cumplida' : `Faltan ${t.needed - t.hits} mañanas cumplidas`} para adelantar 15 minutos.`}</p>
          <Button size="sm" variant="ghost" className="mt-2 -ml-3" onClick={() => setEditing(true)}>Cambiar plan</Button>
        </section>
      ) : <PlanForm plan={plan} onDone={() => setEditing(false)} />}

      {t && !editing && <NightForm suggested={t} logs={logs} />}

      {logs.length > 0 && (
        <section className={box}>
          <h2 className="font-bold text-ink mb-2">Últimas 14 noches</h2>
          <MonthBars bars={bars} max={10} selected={bars[13].key} label="Horas de sueño por noche" />
          {week && <p className="text-sm text-ink-2 mt-3">Esta semana promedias {hm(week.hours)}. {week.hours < 7 ? 'Estás por debajo de las 7 horas: adelanta la hora de acostarte antes que la de levantarte.' : 'Vas bien de horas.'}{week.phoneNights > 0 && ` Usaste el celular en la cama ${week.phoneNights} de ${week.nights} ${week.nights === 1 ? 'noche' : 'noches'}.`}</p>}
          {month?.energyPhone != null && month.energyNoPhone != null && Math.abs(month.energyNoPhone - month.energyPhone) >= 0.3 && (
            <p className="text-sm text-ink-2 mt-2">En el último mes tu energía fue {month.energyNoPhone.toFixed(1)} sin celular en la cama y {month.energyPhone.toFixed(1)} con él.</p>
          )}
          <details className="mt-3 text-sm">
            <summary className="font-semibold text-brand">Ver registros</summary>
            {[...logs].reverse().slice(0, 30).map(l => (
              <div key={l.date} className="flex items-center justify-between border-t border-line mt-1 text-ink-2">
                <span>{longDate(l.date)}: {clock(l.bed)} a {clock(l.wake)}, energía {l.energy}</span><DeleteButton label={`noche del ${longDate(l.date)}`} onDelete={() => removeLog(l.date)} />
              </div>
            ))}
          </details>
        </section>
      )}

      <AdviceList title="Dormir mejor" items={SLEEP_ADVICE} />
      <AdviceList title="Menos celular" items={PHONE_ADVICE} />
      <AdviceList title="Energía durante el día" items={ENERGY_ADVICE} />
      <p className="text-sm text-muted px-1">{SLEEP_WARNING}</p>
    </div>
  )
}
