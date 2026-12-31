'use client'

import { Button } from '@/components/ui/Button'
import { box } from '@/components/spiritual/ui'
import { LEVELS, levelOf } from '@/data/workouts'
import { chooseLevel } from '@/lib/services/activity'
import { usePhysicalStore } from '@/stores/physical.store'
import { usePlannerStore } from '@/stores/planner.store'
import { dayOf, localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

export function LevelPicker() {
  const { routineLevel, workoutSessions } = usePhysicalStore()
  const gymSchedule = usePlannerStore(s => s.gymSchedule)
  const level = levelOf(routineLevel)
  const next = LEVELS[LEVELS.indexOf(level) + 1]

  const since = new Date(); since.setDate(since.getDate() - 27)
  const recent = new Set(workoutSessions.filter(w => w.completed && dayOf(w.date) >= localDate(since)).map(w => dayOf(w.date))).size
  const goal = Math.round(level.days * 4 * 0.85)
  const sameDays = level.routine.every(d => gymSchedule.find(g => g.weekday === d.day)?.isRest === d.isRest)

  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Tu etapa</h2>
      <div role="radiogroup" aria-label="Etapa de la rutina" className="mt-3 space-y-2">
        {LEVELS.map(l => (
          <button key={l.id} role="radio" aria-checked={l.id === level.id} onClick={() => chooseLevel(l.id)}
            className={cn('w-full text-left p-3 rounded-xl border', l.id === level.id ? 'border-brand bg-brand/10' : 'border-line hover:bg-fill')}>
            <span className="font-semibold text-ink">{l.label}, {l.days} días</span>
            <span className="block text-sm text-muted">{l.who}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-muted mt-3">
        Entrenaste {recent} {recent === 1 ? 'día' : 'días'} en las últimas 4 semanas.
        {next && (recent >= goal ? ` Ya puedes pasar a ${next.label}.` : ` Con ${goal} estás listo para ${next.label}.`)}
        {level.id === 'completa' && recent < goal && ' Si te cuesta cumplir 6 días, Inicio o Base te darán mejores resultados.'}
      </p>
      {!sameDays && (
        <div className="mt-3 pt-3 border-t border-line">
          <p className="text-sm text-ink-2 mb-2">Tu planner tiene otros días de entreno.</p>
          <Button size="sm" className="h-9" onClick={() => chooseLevel(level.id)}>Usar estos días en mi planner</Button>
        </div>
      )}
    </section>
  )
}
