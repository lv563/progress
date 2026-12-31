'use client'

import { useState } from 'react'
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useTasksStore } from '@/stores/tasks.store'
import { useDailyCommandStore } from '@/stores/dailyCommand.store'
import { useAppStore } from '@/stores/app.store'
import { localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

const PREVIEW = 3
const NO_BLOCK = 'none'
const field = 'bg-card text-sm text-ink border border-line rounded-lg px-2 h-10 focus:outline-none focus:border-brand/50'

interface Row { id: string; title: string; done: boolean; toggle: () => void; remove: () => void }

/**
 * One-off tasks. They stay on every day until they are completed, then remain only
 * on the day they were closed. Blocks are the projects of the Tasks module.
 */
export function PendingSection({ date }: { date: string }) {
  const { tasks, projects, addTask, moveTask, deleteTask, addProject } = useTasksStore()
  const { todos, toggleTodo, deleteTodo } = useDailyCommandStore()
  const addXP = useAppStore(s => s.addXP)
  const today = localDate()

  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [title, setTitle] = useState('')
  const [block, setBlock] = useState(NO_BLOCK)
  const [newBlock, setNewBlock] = useState<string | null>(null)

  const closedOn = (iso?: string) => !!iso && localDate(new Date(iso)) === date
  const visible = tasks.filter(t => t.status === 'done' ? closedOn(t.completedAt) : date >= today)

  const rowsFor = (projectId: string | null): Row[] => visible
    .filter(t => projectId ? t.projectId === projectId : !projects.some(p => p.id === t.projectId))
    .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || a.priority.localeCompare(b.priority))
    .map(t => ({
      id: t.id, title: t.title, done: t.status === 'done',
      toggle: () => {
        moveTask(t.id, t.status === 'done' ? 'todo' : 'done')
        if (t.status !== 'done') addXP(5, 'Tarea completada')
      },
      remove: () => deleteTask(t.id),
    }))

  // To-dos written on an earlier day and never finished
  const overdue: Row[] = date !== today ? [] : todos
    .filter(t => t.date < today && (!t.completed || closedOn(t.completedAt)))
    .map(t => ({ id: t.id, title: t.text, done: t.completed, toggle: () => toggleTodo(t.id), remove: () => deleteTodo(t.id) }))

  const groups = [
    { id: 'overdue', name: 'De días anteriores', icon: '⏳', rows: overdue },
    ...projects.map(p => ({ id: p.id, name: p.name, icon: p.icon, rows: rowsFor(p.id) })),
    { id: NO_BLOCK, name: 'Sin bloque', icon: '📌', rows: rowsFor(null) },
  ].filter(g => g.rows.length > 0)

  const open = groups.flatMap(g => g.rows).filter(r => !r.done).length

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask({ title: title.trim(), status: 'todo', priority: 'p1', tags: [], projectId: block === NO_BLOCK ? undefined : block })
    setTitle('')
  }

  const createBlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBlock?.trim()) return
    addProject({ name: newBlock.trim(), color: 'var(--brand)', icon: '📁', status: 'active' })
    setBlock(useTasksStore.getState().projects.at(-1)!.id)
    setNewBlock(null)
  }

  return (
    <section aria-label="Pendientes">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-muted font-bold">Pendientes</p>
        <span className="text-xs text-muted">{date < today ? 'cerradas este día' : `${open} abiertas`}</span>
      </div>
      <p className="text-xs text-muted mb-3">
        {date < today ? 'Lo que cerraste en esta fecha.' : 'Siguen aquí cada día hasta que las completes.'}
      </p>

      {groups.length === 0 && <p className="text-sm text-muted py-2">{date < today ? 'No cerraste pendientes este día.' : 'No tienes pendientes.'}</p>}

      <div className="space-y-4">
        {groups.map(g => {
          const all = expanded[g.id]
          const rows = all ? g.rows : g.rows.slice(0, PREVIEW)
          const hidden = g.rows.length - PREVIEW
          return (
            <div key={g.id}>
              <p className="text-xs font-bold text-muted mb-0.5">{g.icon} {g.name}</p>
              {rows.map(r => (
                <div key={r.id} className="flex items-center gap-1">
                  <button role="checkbox" aria-checked={r.done} onClick={r.toggle}
                    className="flex-1 min-w-0 flex items-center gap-3 py-2 text-left">
                    <span className={cn('shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center',
                      r.done ? 'bg-accent border-brand' : 'border-line-2')}>
                      {r.done && <Check size={11} className="text-white" strokeWidth={3} />}
                    </span>
                    <span className={cn('text-[15px] leading-snug', r.done ? 'text-muted line-through' : 'text-ink')}>{r.title}</span>
                  </button>
                  <button onClick={() => { if (window.confirm(`¿Eliminar "${r.title}"?`)) r.remove() }} aria-label={`Eliminar ${r.title}`} className="p-2 text-muted hover:text-danger">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              {hidden > 0 && (
                <button onClick={() => setExpanded(e => ({ ...e, [g.id]: !all }))}
                  className="flex items-center gap-1 py-1 text-xs text-muted hover:text-ink">
                  <ChevronDown size={12} className={cn('transition-transform', all && 'rotate-180')} />
                  {all ? 'Ver menos' : `Ver ${hidden} más`}
                </button>
              )}
            </div>
          )
        })}
      </div>

      {date >= today && (newBlock === null ? (
        <form onSubmit={submit} className="flex flex-wrap gap-2 mt-4">
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Nuevo pendiente"
            aria-label="Nuevo pendiente" className={cn(field, 'flex-1 min-w-[180px]')} />
          <select value={block} aria-label="Bloque"
            onChange={e => e.target.value === 'new' ? setNewBlock('') : setBlock(e.target.value)} className={cn(field, 'max-w-[170px]')}>
            <option value={NO_BLOCK}>Sin bloque</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.icon} {p.name}</option>)}
            <option value="new">+ Crear bloque</option>
          </select>
          <button type="submit" disabled={!title.trim()} aria-label="Agregar pendiente"
            className="h-10 w-10 rounded-lg bg-accent text-white flex items-center justify-center disabled:opacity-40">
            <Plus size={16} />
          </button>
        </form>
      ) : (
        <form onSubmit={createBlock} className="flex gap-2 mt-4">
          <input autoFocus value={newBlock} onChange={e => setNewBlock(e.target.value)} placeholder="Nombre del bloque"
            aria-label="Nombre del bloque" className={cn(field, 'flex-1 min-w-0')} />
          <button type="submit" disabled={!newBlock.trim()} className="h-10 px-3 rounded-lg bg-accent text-white text-xs font-bold disabled:opacity-40">Crear bloque</button>
          <button type="button" onClick={() => setNewBlock(null)} className="h-10 px-2 text-xs text-muted hover:text-ink">Cancelar</button>
        </form>
      ))}
    </section>
  )
}
