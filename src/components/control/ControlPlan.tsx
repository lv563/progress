'use client'

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { box, DeleteButton, field } from '@/components/spiritual/ui'
import { STAGES } from '@/data/controlProgram'
import { useControlStore, type RewardKind } from '@/stores/control.store'
import { hm, phoneLimit } from '@/lib/utils/control'
import { TimeField } from './TimeField'

const REWARD_LABELS: [RewardKind, string, string][] = [
  ['day', 'Cada día', 'Al completar tus tareas'],
  ['week', 'Por constancia', 'Cada 5 días cumplidos'],
  ['stage', 'Por etapa', 'Al terminar cada etapa'],
]

export function ControlPlan() {
  const s = useControlStore()
  const [when, setWhen] = useState('')
  const [then, setThen] = useState('')
  const [erasing, setErasing] = useState(false)
  // Earlier steps they skipped stay visible until they are done
  const setup = STAGES.slice(0, s.stage + 1).flatMap((x, i) => x.setup.filter(p => i === s.stage || !s.setup.includes(p.id)))

  const addPlan = () => {
    if (!when.trim() || !then.trim()) return
    s.addPlan({ when: when.trim(), then: then.trim() })
    if (s.plans.length + 1 >= 3 && !s.setup.includes('s1-plans')) s.toggleSetup('s1-plans')
    setWhen(''); setThen('')
  }

  return (
    <div className="space-y-4">
      <section className={box}>
        <h2 className="font-bold text-ink">Preparativos</h2>
        <p className="text-sm text-muted mt-0.5">Se hacen una sola vez.</p>
        <ul className="mt-1">
          {setup.map(p => {
            const on = s.setup.includes(p.id)
            return (
              <li key={p.id} className="border-t border-line first:border-0">
                <button role="checkbox" aria-checked={on} aria-label={p.text} onClick={() => s.toggleSetup(p.id)} className="w-full flex items-start gap-3 py-3 text-left">
                  <span className={`w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center ${on ? 'bg-accent border-brand' : 'border-line-2'}`}>{on && <Check size={14} className="text-white" strokeWidth={3} />}</span>
                  <span className="min-w-0"><span className={`block text-[15px] font-semibold ${on ? 'text-muted' : 'text-ink'}`}>{p.text}</span>
                    {p.how && !on && <span className="block text-sm text-ink-2 mt-0.5 break-words">{p.how}</span>}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Mis planes</h2>
        <p className="text-sm text-muted mt-0.5">Decide ahora qué harás en el momento difícil. Aparecen cuando tocas “Tengo ganas ahora”.</p>
        <ul className="mt-1">
          {s.plans.map(p => (
            <li key={p.id} className="flex items-start gap-2 border-t border-line first:border-0 py-3">
              <p className="flex-1 min-w-0 text-[15px] text-ink break-words">Si {p.when}, entonces {p.then}.</p>
              <DeleteButton label={`Si ${p.when}`} onDelete={() => s.removePlan(p.id)} />
            </li>
          ))}
        </ul>
        <div className="grid gap-3 sm:grid-cols-2 mt-3">
          <Field label="Si…"><input className={field} value={when} onChange={e => setWhen(e.target.value)} placeholder="estoy solo y aburrido de noche" /></Field>
          <Field label="Entonces…"><input className={field} value={then} onChange={e => setThen(e.target.value)} placeholder="dejo el celular en la sala y salgo a caminar" /></Field>
        </div>
        <Button className="mt-3" disabled={!when.trim() || !then.trim()} onClick={addPlan}>Agregar plan</Button>
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Mis recompensas</h2>
        <p className="text-sm text-muted mt-0.5">Elige cosas gratis o baratas que de verdad te gusten. Nunca uses contenido adulto como premio.</p>
        <div className="mt-3 space-y-5">{REWARD_LABELS.map(([kind, title, sub]) => <Rewards key={kind} kind={kind} title={title} sub={sub} />)}</div>
      </section>

      <section className={`${box} space-y-4`}>
        <h2 className="font-bold text-ink">Ajustes</h2>
        <div>
          <TimeField label="Celular al día cuando empecé" value={s.baseline} onChange={m => m && s.update({ baseline: m })} />
          <p className="text-sm text-muted mt-1.5">Límite de esta etapa: {hm(phoneLimit(s.baseline, s.stage))}.</p>
        </div>
        <Field label="Por qué lo hago"><textarea className={field} rows={2} value={s.reason} onChange={e => s.update({ reason: e.target.value })} /></Field>
        <div className="pt-3 border-t border-line">
          {erasing ? (
            <div>
              <p className="text-sm text-ink">Se borran tus días, tropiezos, planes y recompensas. No se puede deshacer.</p>
              <div className="flex gap-2 mt-3">
                <Button variant="danger" onClick={s.erase}>Borrar todo</Button>
                <Button variant="secondary" onClick={() => setErasing(false)}>Cancelar</Button>
              </div>
            </div>
          ) : <Button variant="ghost" className="-ml-4" onClick={() => setErasing(true)}>Borrar el programa y sus datos</Button>}
        </div>
      </section>
    </div>
  )
}

function Rewards({ kind, title, sub }: { kind: RewardKind; title: string; sub: string }) {
  const { rewards, update } = useControlStore()
  const [text, setText] = useState('')
  const list = rewards[kind]
  const save = (next: string[]) => update({ rewards: { ...rewards, [kind]: next } })
  const add = () => {
    const clean = text.trim()
    if (clean && !list.includes(clean)) save([...list, clean])
    setText('')
  }
  return (
    <div>
      <p className="text-[15px] font-semibold text-ink">{title} <span className="text-sm font-normal text-muted">{sub}</span></p>
      <ul className="mt-1">
        {list.map(r => (
          <li key={r} className="flex items-center gap-2 text-[15px] text-ink-2">
            <span className="flex-1 min-w-0 break-words">{r}</span>
            <button aria-label={`Quitar: ${r}`} onClick={() => save(list.filter(x => x !== r))} className="p-2 text-muted hover:text-ink"><X size={15} /></button>
          </li>
        ))}
      </ul>
      <form className="flex gap-2 mt-1" onSubmit={e => { e.preventDefault(); add() }}>
        <input aria-label={`Nueva recompensa: ${title}`} className={field} value={text} onChange={e => setText(e.target.value)} placeholder="Agregar otra" />
        <Button type="submit" variant="secondary" className="!h-auto shrink-0" disabled={!text.trim()}>Agregar</Button>
      </form>
    </div>
  )
}
