import {
  LayoutDashboard, Target, Timer, CheckSquare, Calendar,
  Dumbbell, Church, FolderLock, BarChart3, Wallet, ShieldCheck, NotebookPen, Trophy, Crown, Heart, Brain, Snowflake, BookOpen, Scroll, Flame, TrendingUp, TrendingDown, Zap, FolderKanban, Code2, Moon, BedDouble, MailSearch
} from 'lucide-react'

export const NAV_ITEMS = [
  { id: 'dashboard',   label: 'Inicio',       href: '/dashboard',              icon: LayoutDashboard },
  { id: 'progress',    label: 'Progreso 2027', href: '/dashboard/progress',    icon: TrendingUp },
  { id: 'challenges',  label: 'Mini retos',   href: '/dashboard/challenges',   icon: Zap },
  { id: 'goals',       label: 'Metas',        href: '/dashboard/goals',        icon: Trophy },
  { id: 'habits',      label: 'Hábitos',      href: '/dashboard/habits',       icon: Target },
  { id: 'pomodoro',    label: 'Pomodoro',     href: '/dashboard/pomodoro',     icon: Timer },
  { id: 'tasks',       label: 'Tareas',       href: '/dashboard/tasks',        icon: CheckSquare },
  { id: 'notes',       label: 'Notas',        href: '/dashboard/notes',        icon: NotebookPen },
  { id: 'routine',     label: 'Rutina',       href: '/dashboard/routine',      icon: Calendar },
  { id: 'physical',    label: 'Físico',       href: '/dashboard/physical',     icon: Dumbbell },
  { id: 'detox',       label: 'Autocontrol',  href: '/dashboard/detox',        icon: ShieldCheck },
  { id: 'ministry',    label: 'Ministerio',   href: '/dashboard/ministry',     icon: Church },
  { id: 'finance',     label: 'Finanzas',     href: '/dashboard/finance',      icon: Wallet },
  { id: 'debt-plan',   label: 'Salir de deudas', href: '/dashboard/debt-plan', icon: TrendingDown },
  { id: 'vault',       label: 'Bóveda',       href: '/dashboard/vault',        icon: FolderLock },
  { id: 'analytics',   label: 'Análisis',     href: '/dashboard/analytics',    icon: BarChart3 },
  { id: 'spiritual',   label: 'Espiritual',   href: '/dashboard/spiritual',    icon: Heart },
  { id: 'mental',      label: 'Mental',       href: '/dashboard/mental',       icon: Brain },
  { id: 'season',      label: 'Temporada',    href: '/dashboard/season',       icon: Crown },
  { id: 'winter-arc',  label: 'Winter Arc',   href: '/dashboard/winter-arc',   icon: Snowflake },
  { id: 'biblical',    label: 'Personajes',   href: '/dashboard/biblical',     icon: Scroll },
  { id: 'learning',    label: 'Aprendizaje',  href: '/dashboard/learning',     icon: BookOpen },
  { id: 'reto40',      label: 'Reto 40',      href: '/dashboard/reto40',       icon: Flame },
  { id: 'projects',    label: 'Proyectos',    href: '/dashboard/projects',     icon: FolderKanban },
  { id: 'professional', label: 'Profesional', href: '/dashboard/professional', icon: Code2 },
  { id: 'sleep',       label: 'Sueño',        href: '/dashboard/sleep',        icon: Moon },
  { id: 'room',        label: 'Mi habitación', href: '/dashboard/room',        icon: BedDouble },
  { id: 'expenses',    label: 'Gastos por correo', href: '/dashboard/expenses', icon: MailSearch },
] as const

export const BOTTOM_TABS = [
  { id: 'dashboard', label: 'Hoy',      href: '/dashboard',          icon: LayoutDashboard },
  { id: 'habits',    label: 'Hábitos',  href: '/dashboard/habits',   icon: Target },
  { id: 'pomodoro',  label: 'Foco',    href: '/dashboard/pomodoro', icon: Timer },
  { id: 'finance',   label: 'Finanzas', href: '/dashboard/finance',  icon: Wallet },
  { id: 'physical',  label: 'Gym',      href: '/dashboard/physical', icon: Dumbbell },
] as const

type NavId = typeof NAV_ITEMS[number]['id']

/** How the menus arrange the modules. Every module belongs to one group. */
const GROUPS: { label: string; ids: NavId[] }[] = [
  { label: 'Día a día',       ids: ['dashboard', 'routine', 'habits', 'tasks', 'pomodoro', 'room'] },
  { label: 'Plan 2027',       ids: ['progress', 'challenges', 'goals', 'season', 'winter-arc', 'reto40'] },
  { label: 'Trabajo',         ids: ['projects', 'professional', 'learning'] },
  { label: 'Dinero',          ids: ['finance', 'debt-plan', 'expenses'] },
  { label: 'Fe',              ids: ['spiritual', 'biblical', 'ministry'] },
  { label: 'Cuerpo y mente',  ids: ['physical', 'sleep', 'mental', 'detox'] },
  { label: 'Archivo',         ids: ['notes', 'vault', 'analytics'] },
]

export const NAV_GROUPS = GROUPS.map(g => ({
  label: g.label,
  items: g.ids.map(id => NAV_ITEMS.find(i => i.id === id)!),
}))

export const isActive = (pathname: string, href: string) =>
  pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`))
