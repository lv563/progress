'use client'

import { useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Check, RefreshCw } from 'lucide-react'
import { useAppStore } from '@/stores/app.store'
import { useMiniChallengesStore } from '@/stores/miniChallenges.store'
import { CHALLENGE_LINKS, MINI_CHALLENGES, challengeById, type Cadence, type MiniChallenge } from '@/data/miniChallenges'
import { toggleChallenge } from '@/lib/services/activity'
import { useProgressInput } from '@/lib/hooks/useProgressInput'
import { AREAS, areaScores } from '@/lib/utils/yearProgress'
import { CADENCES, choose, periodKey } from '@/lib/utils/miniChallenges'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

const XP: Record<Cadence, number> = { daily: 10, weekly: 40, monthly: 120 }

export function MiniChallenges({ cadence, full }: { cadence: Cadence; full?: boolean }) {
  const { picks, skipped, completions, setPicks, swapPick, setNote } = useMiniChallengesStore()
  const addXP = useAppStore(s => s.addXP)
  const input = useProgressInput()
  const today = localDate()
  const key = periodKey(cadence, today)
  const { label, count } = CADENCES.find(c => c.id === cadence)!

  const scores = useMemo(() => {
    const from = new Date(`${today}T12:00:00`)
    from.setDate(from.getDate() - 13)
    return areaScores(input, localDate(from), today, today)
  }, [input, today])

  const isRest = input.gymSchedule.find(g => g.weekday === new Date(`${today}T12:00:00`).getDay())?.isRest ?? false
  const restDay = useMemo(() => isRest ? MINI_CHALLENGES.filter(c => c.action === 'workout').map(c => c.id) : [], [isRest])

  // Picks are saved so they stay the same all day even when progress changes
  const missing = !picks[key]
  useEffect(() => {
    if (missing) setPicks(key, choose(cadence, key, count, { scores, completions, picks }, restDay))
  }, [missing, key, cadence, count, scores, completions, picks, restDay, setPicks])

  const current = (picks[key] ?? []).flatMap(id => challengeById.get(id) ?? [])

  const swap = (old: MiniChallenge) => {
    const taken = current.filter(c => c.id !== old.id).map(c => c.area)
    const sameArea = MINI_CHALLENGES.filter(c => taken.includes(c.area)).map(c => c.id)
    const pick = (seen: string[]) => choose(cadence, key, 1, { scores, completions, picks }, [...restDay, ...sameArea, ...seen])[0]
    const seen = [...(skipped[key] ?? []), old.id]
    const next = pick(seen)
    if (next) return swapPick(key, old.id, next, seen)
    // Every option was seen: start over
    const again = pick([old.id])
    if (again) swapPick(key, old.id, again, [old.id])
  }

  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-ink">{full ? label : 'Mini retos de hoy'}</h2>
        {!full && <Link href="/dashboard/challenges" className="text-sm text-muted hover:text-ink">Ver todos</Link>}
      </div>
      <ul className="mt-1">
        {current.map(c => {
          const done = completions.find(x => x.id === `${key}|${c.id}`)
          return (
            <li key={c.id} className="border-t border-line first:border-0 py-1">
              <div className="flex items-center gap-1">
                <button role="checkbox" aria-checked={!!done} className="flex-1 min-w-0 flex items-center gap-3 py-2 text-left"
                  onClick={() => { if (toggleChallenge(key, c)) addXP(XP[cadence], 'Mini reto completado') }}>
                  <span className={cn('shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center', done ? 'bg-accent border-brand' : 'border-line-2')}>
                    {done && <Check size={11} className="text-white" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className={cn('block text-[15px]', done ? 'text-muted line-through' : 'text-ink')}>{c.text}</span>
                    <span className="block text-xs text-muted">{AREAS.find(a => a.id === c.area)?.label} · Nivel {c.level}</span>
                  </span>
                </button>
                {!done && CHALLENGE_LINKS[c.id] && (
                  <Link href={CHALLENGE_LINKS[c.id]} aria-label={`Ir a: ${c.text}`} className="p-2 text-sm text-muted hover:text-ink">Ir</Link>
                )}
                {!done && (
                  <button onClick={() => swap(c)} aria-label={`Cambiar reto: ${c.text}`} title="Cambiar reto" className="p-2.5 text-muted hover:text-ink">
                    <RefreshCw size={14} />
                  </button>
                )}
              </div>
              {full && done && (
                <input value={done.note ?? ''} onChange={e => setNote(done.id, e.target.value)} aria-label="Qué aprendiste" placeholder="¿Qué aprendiste? (opcional)"
                  className="w-full h-10 mb-2 rounded-lg bg-fill border border-line px-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand/50" />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
