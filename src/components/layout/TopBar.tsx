'use client'

import { Search, Settings, Flame, Crown, Cloud, CloudOff, Loader2, CloudCheck, PanelLeft } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Link from 'next/link'
import { useAppStore } from '@/stores/app.store'
import { useSyncStore, type SyncStatus } from '@/stores/sync.store'
import { formatXP } from '@/lib/utils/format'
import { useStreak } from '@/lib/hooks/useStreak'
import { cn } from '@/lib/utils/cn'
import { CommandPalette } from './CommandPalette'

const SYNC_UI: Record<SyncStatus, { icon: React.ElementType; color: string; title: string }> = {
  idle:    { icon: Cloud,      color: 'text-muted',  title: 'Sin sincronizar' },
  syncing: { icon: Loader2,    color: 'text-muted',  title: 'Sincronizando' },
  synced:  { icon: CloudCheck, color: 'text-brand',  title: 'Sincronizado' },
  error:   { icon: CloudOff,   color: 'text-danger', title: 'No se pudo sincronizar' },
  offline: { icon: CloudOff,   color: 'text-muted',  title: 'Sin conexión' },
}

const iconButton = 'w-10 h-10 rounded-lg flex items-center justify-center text-muted hover:bg-fill hover:text-ink transition-colors'

export function TopBar() {
  const { user, sidebarOpen, toggleSidebar, commandPaletteOpen, setCommandPaletteOpen } = useAppStore()
  const { status, lastSync } = useSyncStore()
  const streak = useStreak()
  const { icon: SyncIcon, color, title } = SYNC_UI[status]
  const syncTitle = `${title}${lastSync ? `, ${format(new Date(lastSync), 'HH:mm')}` : ''}`

  return (
    <>
      <header className={cn('fixed top-0 right-0 left-0 h-14 md:h-16 z-20 flex items-center gap-1 px-3 md:px-5 border-b border-line bg-card transition-[left] duration-200', sidebarOpen ? 'md:left-58' : 'md:left-16')}>
        <Link href="/dashboard" className="flex items-center gap-2 md:hidden">
          <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center"><Crown size={16} className="text-white" /></span>
          <span className="font-bold text-ink">Kingdom OS</span>
        </Link>
        <button onClick={toggleSidebar} aria-label={sidebarOpen ? 'Contraer menú' : 'Expandir menú'} className={cn(iconButton, 'hidden md:flex -ml-2')}><PanelLeft size={18} /></button>
        <p className="hidden md:block text-sm text-muted first-letter:uppercase">{format(new Date(), "EEEE, d 'de' MMMM", { locale: es })}</p>

        <div className="flex-1" />

        <button onClick={() => setCommandPaletteOpen(true)} aria-label="Buscar un módulo" className="hidden md:flex items-center gap-2 h-9 px-3 mr-2 rounded-lg border border-line text-sm text-muted hover:bg-fill">
          <Search size={15} /> Buscar <kbd className="ml-6 font-sans text-xs">Ctrl K</kbd>
        </button>
        <button onClick={() => setCommandPaletteOpen(true)} aria-label="Buscar un módulo" className={cn(iconButton, 'md:hidden')}><Search size={18} /></button>

        {user && (
          <Link href="/dashboard/progress" title="Días seguidos con al menos la mitad de tus rutinas y hábitos" className="flex items-center gap-1.5 h-10 px-2 text-sm font-semibold text-ink-2 tabular-nums">
            <Flame size={16} className="text-warn" /> {streak}<span className="sr-only"> días de racha</span>
            <span className="hidden lg:inline text-muted font-normal ml-2">{formatXP(user.xp)} XP</span>
          </Link>
        )}
        <span role="img" aria-label={syncTitle} title={syncTitle} className="w-8 h-10 flex items-center justify-center">
          <SyncIcon size={17} className={cn(color, status === 'syncing' && 'animate-spin')} />
        </span>
        <Link href="/dashboard/settings" aria-label="Configuración" className={iconButton}><Settings size={18} /></Link>
      </header>

      <CommandPalette open={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
    </>
  )
}
