'use client'

import { useState } from 'react'
import Link from 'next/link'
import { BedDouble } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar } from '@/components/ui/Field'
import { box } from '@/components/spiritual/ui'
import { RoomPicture } from '@/components/room/RoomPicture'
import { DAILY_RESET, RESET_HABIT, ROOM_IDEAS, type RoomIdea } from '@/data/roomIdeas'
import { startRoomProject } from '@/lib/services/activity'
import { useTasksStore } from '@/stores/tasks.store'
import { useHabitsStore } from '@/stores/habits.store'
import { projectStats } from '@/lib/utils/projectStats'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

function Idea({ idea }: { idea: RoomIdea }) {
  const { projects, tasks } = useTasksStore()
  const project = projects.find(p => p.id === `room-${idea.id}`)
  const stats = project && projectStats(project, tasks, localDate())

  return (
    <li className={box}>
      <RoomPicture name={idea.picture} />
      <h2 className="text-lg font-bold text-ink mt-3">{idea.title}</h2>
      <p className="text-sm text-muted">{idea.cost}, {idea.time}</p>
      <p className="text-[15px] text-ink-2 mt-1">{idea.why}</p>
      <details className="mt-2">
        <summary className="text-sm font-semibold text-brand py-1">Ver pasos</summary>
        <ol className="list-decimal pl-5 mt-1 space-y-1 text-sm text-ink-2">{idea.steps.map(s => <li key={s}>{s}</li>)}</ol>
        {idea.supplies && <p className="text-sm text-ink-2 mt-2"><b className="text-ink">Usa:</b> {idea.supplies}</p>}
      </details>
      {stats ? (
        <div className="mt-3">
          <p className="flex justify-between text-sm text-muted mb-1.5"><span>{project.status === 'completed' ? 'Terminado' : `${stats.done} de ${stats.total} pasos`}</span><Link href="/dashboard/projects" className="font-semibold text-brand">Abrir en Proyectos</Link></p>
          <Bar pct={stats.pct ?? 0} label={`Avance de ${idea.title}`} />
        </div>
      ) : <Button className="mt-3" onClick={() => startRoomProject(idea)}>Hacerlo</Button>}
    </li>
  )
}

export default function RoomPage() {
  const { habits, addHabit } = useHabitsStore()
  const [freeOnly, setFreeOnly] = useState(false)
  const hasHabit = habits.some(h => h.name === RESET_HABIT)
  const ideas = ROOM_IDEAS.filter(i => !freeOnly || i.cost === 'Gratis')

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2"><BedDouble size={22} className="text-brand" /> Mi habitación</h1>
        <p className="text-sm text-muted mt-1">Elige una idea y se convierte en un proyecto pequeño con sus pasos. Haz una a la vez.</p>
      </div>

      <section className={box}>
        <h2 className="font-bold text-ink">10 minutos al día</h2>
        <p className="text-sm text-ink-2 mt-1">{DAILY_RESET.map((s, i) => i ? s.charAt(0).toLowerCase() + s.slice(1) : s).join(', ')}. Hazlo a la misma hora, antes de tu rutina de noche.</p>
        {hasHabit
          ? <p className="text-sm mt-3 text-muted">Ya está en tus <Link href="/dashboard/habits" className="font-semibold text-brand">hábitos</Link>.</p>
          : <Button className="mt-3" onClick={() => addHabit({ name: RESET_HABIT, icon: '🧹', color: '#10B981', category: 'health', type: 'boolean', target: 1, frequency: 'daily', activeDays: [], order: habits.length })}>Agregar a mis hábitos</Button>}
      </section>

      <button aria-pressed={freeOnly} onClick={() => setFreeOnly(f => !f)} className={cn('h-9 px-4 rounded-full border text-sm font-semibold', freeOnly ? 'bg-accent border-accent text-white' : 'border-line text-ink-2')}>Solo gratis</button>
      <ul className="grid sm:grid-cols-2 gap-3 items-start">{ideas.map(i => <Idea key={i.id} idea={i} />)}</ul>
    </div>
  )
}
