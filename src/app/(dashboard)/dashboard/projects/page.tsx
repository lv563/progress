'use client'

import { useState } from 'react'
import { Check, ChevronDown, FolderKanban, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar, Tabs } from '@/components/ui/Field'
import { DeleteButton, box, field, longDate } from '@/components/spiritual/ui'
import { ProjectForm } from '@/components/projects/ProjectForm'
import { completeProject } from '@/lib/services/activity'
import { useTasksStore } from '@/stores/tasks.store'
import { PROJECT_PRIORITY, PROJECT_STATUS, byPriority, deadlineText, projectStats } from '@/lib/utils/projectStats'
import { dayOf, localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'
import type { Project } from '@/types'

const TABS = [['active', 'Activos'], ['paused', 'En pausa'], ['completed', 'Terminados'], ['archived', 'Archivados']] as const

function ProjectCard({ project, onEdit }: { project: Project; onEdit: () => void }) {
  const { tasks, addTask, moveTask, deleteTask, deleteProject } = useTasksStore()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const { tasks: own, done, total, pct, daysLeft } = projectStats(project, tasks, localDate())
  const priority = PROJECT_PRIORITY[project.priority ?? 'p2']
  const next = own.find(t => t.status !== 'done')
  const live = project.status === 'active' || project.status === 'paused'

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    addTask({ title: text.trim(), status: 'todo', priority: project.priority ?? 'p2', projectId: project.id, tags: [] })
    setText('')
  }

  return (
    <li className={box}>
      <div className="flex items-start gap-3">
        <span className="text-2xl leading-8" aria-hidden>{project.icon}</span>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-ink">{project.name}</h2>
          {(project.objective || project.description) && <p className="text-sm text-muted">{project.objective || project.description}</p>}
          <p className="text-sm mt-1 flex flex-wrap gap-x-3">
            <span className={priority.color}>Prioridad {priority.label.toLowerCase()}</span>
            {daysLeft !== null && <span className={daysLeft < 0 ? 'text-danger' : 'text-muted'}>{deadlineText(daysLeft)}</span>}
            {project.completedAt && <span className="text-brand">Terminado el {longDate(project.completedAt)}</span>}
          </p>
        </div>
        <button onClick={onEdit} aria-label={`Editar ${project.name}`} className="p-2 text-muted hover:text-ink"><Pencil size={15} /></button>
      </div>

      <div className="mt-3">
        <p className="flex justify-between text-sm text-muted mb-1.5">
          <span>{total ? `${done} de ${total} tareas` : 'Agrega la primera tarea'}</span>{pct !== null && <span className="font-semibold text-ink tabular-nums">{pct}%</span>}
        </p>
        <Bar pct={pct ?? 0} label={`Progreso de ${project.name}`} />
      </div>

      {!open && next && <p className="text-sm text-ink-2 mt-3">Sigue: {next.title}</p>}
      {live && pct === 100 && (
        <Button size="sm" className="mt-3 h-9" onClick={() => completeProject(project.id)}>Marcar proyecto como terminado</Button>
      )}

      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="mt-2 -ml-1 px-1 h-9 flex items-center gap-1 text-sm font-semibold text-brand">
        {open ? 'Ocultar tareas' : 'Ver tareas'} <ChevronDown size={15} className={cn('transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div>
          <ul>
            {[...own].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done')).map(t => {
              const isDone = t.status === 'done'
              return (
                <li key={t.id} className="flex items-center gap-1 border-t border-line">
                  <button role="checkbox" aria-checked={isDone} onClick={() => moveTask(t.id, isDone ? 'todo' : 'done')} className="flex-1 min-w-0 flex items-center gap-3 py-2.5 text-left">
                    <span className={cn('w-5 h-5 shrink-0 rounded border-2 flex items-center justify-center', isDone ? 'bg-accent border-accent' : 'border-line-2')}>{isDone && <Check size={12} className="text-white" strokeWidth={3} />}</span>
                    <span className={cn('text-[15px]', isDone ? 'text-muted line-through' : 'text-ink')}>{t.title}</span>
                  </button>
                  <DeleteButton label={t.title} onDelete={() => deleteTask(t.id)} />
                </li>
              )
            })}
          </ul>
          <form onSubmit={add} className="flex gap-2 mt-2">
            <input className={field} aria-label="Nueva tarea" placeholder="Nueva tarea" value={text} onChange={e => setText(e.target.value)} />
            <Button type="submit" className="h-auto shrink-0" disabled={!text.trim()}>Agregar</Button>
          </form>
          <div className="flex items-center justify-between mt-3 text-sm text-muted">
            <span>Creado el {longDate(dayOf(project.createdAt))}</span>
            <DeleteButton label={`${project.name}${total ? ` y sus ${total} tareas` : ''}`} onDelete={() => deleteProject(project.id)} />
          </div>
        </div>
      )}
    </li>
  )
}

export default function ProjectsPage() {
  const projects = useTasksStore(s => s.projects)
  const [tab, setTab] = useState<Project['status']>('active')
  const [editing, setEditing] = useState<Project | 'new' | null>(null)
  const shown = projects.filter(p => p.status === tab).sort(byPriority)
  const count = (s: Project['status']) => projects.filter(p => p.status === s).length

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2"><FolderKanban size={22} className="text-brand" /> Proyectos</h1>
        <Button onClick={() => setEditing('new')}><Plus size={15} /> Nuevo</Button>
      </div>
      <Tabs tabs={TABS.map(([id, label]) => [id, count(id) ? `${label} ${count(id)}` : label] as const)} value={tab} onChange={setTab} />

      {shown.length === 0
        ? <p className={cn(box, 'text-muted text-sm')}>{tab === 'active' ? 'No tienes proyectos activos. Crea uno y agrégale su primera tarea.' : `Aquí verás tus proyectos con estado “${PROJECT_STATUS[tab].toLowerCase()}”.`}</p>
        : <ul className="space-y-3">{shown.map(p => <ProjectCard key={p.id} project={p} onEdit={() => setEditing(p)} />)}</ul>}

      {editing && <ProjectForm project={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
