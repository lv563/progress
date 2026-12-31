'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Crown, LogOut } from 'lucide-react'
import { NAV_GROUPS, isActive } from '@/config/navigation'
import { cn } from '@/lib/utils/cn'
import { useAppStore } from '@/stores/app.store'
import { resetAllStores } from '@/lib/utils/rehydrateStores'
import { setCurrentUserId } from '@/lib/utils/userStorage'
import { useStreak } from '@/lib/hooks/useStreak'

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { sidebarOpen: open, user, logout } = useAppStore()
  const streak = useStreak()

  const handleLogout = () => {
    setCurrentUserId(null)
    resetAllStores()
    logout()
    router.replace('/login')
  }

  return (
    <aside className={cn('hidden md:flex flex-col fixed inset-y-0 left-0 z-30 border-r border-line bg-card transition-[width] duration-200', open ? 'w-58' : 'w-16')}>
      <Link href="/dashboard" className="flex items-center gap-3 h-16 px-4 shrink-0" aria-label="Kingdom OS, inicio">
        <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0"><Crown size={16} className="text-white" /></span>
        {open && <span className="font-bold text-ink">Kingdom OS</span>}
      </Link>

      <nav aria-label="Módulos" className="flex-1 overflow-y-auto overflow-x-hidden px-2 pb-3">
        {NAV_GROUPS.map((group, i) => (
          <div key={group.label} className={cn(i > 0 && (open ? 'mt-4' : 'mt-2 pt-2 border-t border-line'))}>
            {open && <p className="px-3 mb-1 text-xs font-semibold text-muted">{group.label}</p>}
            {group.items.map(({ id, href, label, icon: Icon }) => {
              const active = isActive(pathname, href)
              return (
                <Link key={id} href={href} aria-current={active ? 'page' : undefined} title={open ? undefined : label} aria-label={label}
                  className={cn('flex items-center gap-3 h-9 rounded-lg text-sm transition-colors', open ? 'px-3' : 'justify-center',
                    active ? 'bg-brand/12 text-brand font-semibold' : 'text-ink-2 hover:bg-fill')}>
                  <Icon size={17} className="shrink-0" />
                  {open && <span className="truncate">{label}</span>}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className={cn('flex items-center gap-3 p-3 border-t border-line shrink-0', !open && 'flex-col')}>
        <span className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0 text-sm font-bold text-white">{user?.name?.[0] ?? 'U'}</span>
        {open && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-ink truncate">{user?.name ?? 'Usuario'}</p>
            <p className="text-xs text-muted">Nivel {user?.level ?? 1} · racha {streak}d</p>
          </div>
        )}
        <button onClick={handleLogout} aria-label="Cerrar sesión" title="Cerrar sesión" className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger/10"><LogOut size={16} /></button>
      </div>
    </aside>
  )
}
