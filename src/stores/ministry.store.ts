import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import type { SpiritualPerson, ChurchEvent, Devotional, FollowUpRecord, MessageTemplate } from '@/types'
import { parseDay } from '@/lib/utils/localDate'

const genId = () => Math.random().toString(36).slice(2, 9)

const DEFAULT_TEMPLATES: MessageTemplate[] = [
  { id: 'bienvenida', icon: '👋', name: 'Bienvenida', body: '¡Hola {{nombre}}!\n\nDios te bendiga.\n\nNos alegra mucho que hayas tomado la decisión de seguir a Cristo.\n\nQueremos acompañarte en este nuevo comienzo y saber cómo podemos ayudarte.\n\nQue Dios continúe obrando en tu vida.' },
  { id: 'como-estas', icon: '❤️', name: '¿Cómo estás?', body: '¡Hola {{nombre}}!\n\nDios te bendiga.\n\nSolo quería saber cómo te encuentras.\n\n¿Hay algo por lo que podamos orar o ayudarte?\n\nEstamos para servirte.' },
  { id: 'ya-respondo', icon: '🙏', name: 'Ya te respondo', body: 'Hola {{nombre}}.\n\nRecibí tu mensaje.\n\nEn unos minutos te responderé con más detalle.\n\n¡Dios te bendiga!' },
  { id: 'discipulado', icon: '📖', name: 'Invitación al discipulado', body: 'Hola {{nombre}}.\n\nQuería recordarte nuestro discipulado.\n\nNos encantaría verte.\n\nSerá un tiempo de crecimiento y comunión.\n\n¡Te esperamos!' },
  { id: 'servicio', icon: '⛪', name: 'Invitación al servicio', body: 'Hola {{nombre}}.\n\nEste domingo tendremos nuestro servicio.\n\nSerá una bendición contar contigo.\n\n¡Nos vemos!' },
]

interface MinistryStore {
  people: SpiritualPerson[]
  events: ChurchEvent[]
  devotionals: Devotional[]
  followUpRecords: FollowUpRecord[]
  templates: MessageTemplate[]

  addPerson: (person: Omit<SpiritualPerson, 'id' | 'notes' | 'createdAt'>) => string
  updatePerson: (id: string, updates: Partial<SpiritualPerson>) => void
  deletePerson: (id: string) => void
  addNote: (personId: string, content: string) => void
  setDiscipleshipStage: (personId: string, stage: number) => void

  addEvent: (event: Omit<ChurchEvent, 'id'>) => void
  deleteEvent: (id: string) => void
  addDevotional: (dev: Omit<Devotional, 'id'>) => void

  addFollowUpRecord: (r: Omit<FollowUpRecord, 'id'>) => void

  updateTemplate: (id: string, updates: Partial<Pick<MessageTemplate, 'name' | 'body' | 'icon'>>) => void
  addTemplate: () => void
  deleteTemplate: (id: string) => void
  resetTemplates: () => void

  getPendingFollowUps: () => SpiritualPerson[]
  getTodayEvents: () => ChurchEvent[]
  getPersonFollowUps: (personId: string) => FollowUpRecord[]
  getTodayFollowUpsDone: () => FollowUpRecord[]
  getNoContactPeople: (days: number) => SpiritualPerson[]

  _reset: () => void
}

export const useMinistryStore = create<MinistryStore>()(
  persist(
    (set, get) => ({
      people: [],
      events: [],
      devotionals: [],
      followUpRecords: [],
      templates: DEFAULT_TEMPLATES,

      _reset: () => set({ people: [], events: [], devotionals: [], followUpRecords: [], templates: DEFAULT_TEMPLATES }),

      addPerson: (person) => {
        const id = genId()
        set(s => ({ people: [...s.people, { ...person, id, notes: [], createdAt: new Date().toISOString() }] }))
        return id
      },

      updatePerson: (id, updates) => set(s => ({
        people: s.people.map(p => p.id === id ? { ...p, ...updates } : p)
      })),

      deletePerson: (id) => set(s => ({ people: s.people.filter(p => p.id !== id) })),

      addNote: (personId, content) => set(s => ({
        people: s.people.map(p => p.id === personId
          ? { ...p, notes: [...p.notes, { id: genId(), content, createdAt: new Date().toISOString() }] }
          : p
        )
      })),

      setDiscipleshipStage: (personId, stage) => {
        const clampedStage = Math.max(0, Math.min(7, stage))
        set(s => ({
          people: s.people.map(p => p.id === personId
            ? { ...p, discipleshipStage: clampedStage, discipleshipProgress: Math.round((clampedStage / 7) * 100) }
            : p
          )
        }))
      },

      addEvent: (event) => set(s => ({
        events: [...s.events, { ...event, id: genId() }]
      })),

      deleteEvent: (id) => set(s => ({ events: s.events.filter(e => e.id !== id) })),

      addDevotional: (dev) => set(s => ({
        devotionals: [...s.devotionals, { ...dev, id: genId() }]
      })),

      addFollowUpRecord: (r) => set(s => ({
        followUpRecords: [{ ...r, id: genId() }, ...s.followUpRecords]
      })),

      updateTemplate: (id, updates) => set(s => ({
        templates: s.templates.map(t => t.id === id ? { ...t, ...updates } : t)
      })),

      addTemplate: () => set(s => ({
        templates: [...s.templates, { id: genId(), icon: '💬', name: 'Nueva plantilla', body: 'Hola {{nombre}}.' }]
      })),

      deleteTemplate: (id) => set(s => ({
        templates: s.templates.filter(t => t.id !== id)
      })),

      resetTemplates: () => set({ templates: DEFAULT_TEMPLATES }),

      getPendingFollowUps: () => {
        const now = new Date()
        return get().people.filter(p => p.nextFollowUp && new Date(p.nextFollowUp) <= now)
      },

      getTodayEvents: () => {
        const today = new Date().toDateString()
        return get().events.filter(e => parseDay(e.date).toDateString() === today)
      },

      getPersonFollowUps: (personId) =>
        get().followUpRecords.filter(r => r.personId === personId),

      getTodayFollowUpsDone: () => {
        const today = new Date().toDateString()
        return get().followUpRecords.filter(r => parseDay(r.date).toDateString() === today)
      },

      getNoContactPeople: (days) => {
        const cutoff = Date.now() - days * 86400000
        return get().people.filter(p =>
          !p.lastContact || new Date(p.lastContact).getTime() < cutoff
        )
      },
    }),
    { name: 'kingdom-ministry', storage: userStorage }
  )
)
