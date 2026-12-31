'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { field } from '@/components/spiritual/ui'
import { useTasksStore } from '@/stores/tasks.store'
import { PROJECT_PRIORITY, PROJECT_STATUS } from '@/lib/utils/projectStats'
import { localDate } from '@/lib/utils/localDate'
import type { Project, TaskPriority } from '@/types'

/** Mounted only while open, so it always starts from the project being edited. */
export function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { addProject, updateProject } = useTasksStore()
  const [f, setF] = useState({
    name: project?.name ?? '', icon: project?.icon ?? '📁', description: project?.description ?? '', objective: project?.objective ?? '',
    priority: project?.priority ?? 'p2' as TaskPriority, status: project?.status ?? 'active' as Project['status'],
    kind: project?.kind ?? 'business' as NonNullable<Project['kind']>, targetDate: project?.targetDate ?? '',
  })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.name.trim()) return
    const data = {
      ...f, name: f.name.trim(), icon: f.icon.trim() || '📁', description: f.description.trim(), objective: f.objective.trim(),
      targetDate: f.targetDate || undefined,
      completedAt: f.status === 'completed' ? project?.completedAt ?? localDate() : undefined,
    }
    if (project) updateProject(project.id, data)
    else addProject({ ...data, color: 'var(--brand)' })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={project ? 'Editar proyecto' : 'Nuevo proyecto'}>
      <form onSubmit={save} className="space-y-3">
        <div className="grid grid-cols-[4.5rem_1fr] gap-3">
          <Field label="Ícono"><input className={`${field} text-center`} maxLength={4} value={f.icon} onChange={e => set({ icon: e.target.value })} /></Field>
          <Field label="Nombre"><input className={field} required value={f.name} onChange={e => set({ name: e.target.value })} /></Field>
        </div>
        <Field label="Objetivo"><input className={field} placeholder="¿Cómo sabrás que lo lograste?" value={f.objective} onChange={e => set({ objective: e.target.value })} /></Field>
        <Field label="Descripción"><textarea className={field} rows={2} value={f.description} onChange={e => set({ description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prioridad">
            <select className={field} value={f.priority} onChange={e => set({ priority: e.target.value as TaskPriority })}>
              {Object.entries(PROJECT_PRIORITY).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </Field>
          <Field label="Estado">
            <select className={field} value={f.status} onChange={e => set({ status: e.target.value as Project['status'] })}>
              {Object.entries(PROJECT_STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </Field>
          <Field label="Tipo">
            <select className={field} value={f.kind} onChange={e => set({ kind: e.target.value as typeof f.kind })}>
              <option value="business">Negocio</option><option value="personal">Personal</option>
            </select>
          </Field>
          <Field label="Fecha objetivo (opcional)"><input type="date" className={field} value={f.targetDate} onChange={e => set({ targetDate: e.target.value })} /></Field>
        </div>
        <Button type="submit" className="w-full">Guardar</Button>
      </form>
    </Modal>
  )
}
