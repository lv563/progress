import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import type { Task, Project, TaskStatus } from '@/types'
import { dayOf, localDate } from '@/lib/utils/localDate'

const DEFAULT_PROJECTS: Project[] = [
  { id: 'p1', name: 'Kingdom OS', description: 'Sistema OS personal', color: '#7C3AED', icon: '👑', status: 'active', tasks: [], createdAt: new Date().toISOString() },
  { id: 'p2', name: 'Negocio',    description: 'Proyectos profesionales', color: '#10B981', icon: '💼', status: 'active', tasks: [], createdAt: new Date().toISOString() },
  { id: 'p3', name: 'Personal',   description: 'Tareas personales', color: '#F59E0B', icon: '🏠', status: 'active', tasks: [], createdAt: new Date().toISOString() },
]

interface TasksStore {
  tasks: Task[]
  projects: Project[]
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'order'>) => void
  updateTask: (id: string, updates: Partial<Task>) => void
  deleteTask: (id: string) => void
  moveTask: (id: string, status: TaskStatus) => void
  addProject: (project: Omit<Project, 'id' | 'tasks' | 'createdAt'> & { id?: string }) => string
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  getTodayTasks: () => Task[]
  getProjectTasks: (projectId: string) => Task[]
  _reset: () => void
}

export const useTasksStore = create<TasksStore>()(
  persist(
    (set, get) => ({
      tasks: [],
      projects: DEFAULT_PROJECTS,
      _reset: () => set({ tasks: [], projects: DEFAULT_PROJECTS }),

      addTask: (task) => set(s => ({
        tasks: [...s.tasks, { ...task, id: Math.random().toString(36).slice(2), order: s.tasks.length, createdAt: new Date().toISOString() }]
      })),

      updateTask: (id, updates) => set(s => ({
        tasks: s.tasks.map(t => t.id === id ? { ...t, ...updates } : t)
      })),

      deleteTask: (id) => set(s => ({ tasks: s.tasks.filter(t => t.id !== id) })),

      moveTask: (id, status) => set(s => ({
        tasks: s.tasks.map(t => t.id === id
          ? { ...t, status, completedAt: status === 'done' ? new Date().toISOString() : undefined }
          : t
        )
      })),

      addProject: (project) => {
        const id = project.id ?? Math.random().toString(36).slice(2)
        set(s => ({ projects: [...s.projects, { ...project, id, tasks: [], createdAt: new Date().toISOString() }] }))
        return id
      },

      updateProject: (id, updates) => set(s => ({
        projects: s.projects.map(p => p.id === id ? { ...p, ...updates } : p)
      })),

      deleteProject: (id) => set(s => ({
        projects: s.projects.filter(p => p.id !== id),
        tasks: s.tasks.filter(t => t.projectId !== id),
      })),

      getTodayTasks: () => {
        const today = localDate()
        return get().tasks.filter(t =>
          t.status !== 'done' && (
            !t.dueDate || dayOf(t.dueDate) <= today
          )
        )
      },

      getProjectTasks: (projectId) => get().tasks.filter(t => t.projectId === projectId),
    }),
    { name: 'kingdom-tasks', storage: userStorage }
  )
)
