'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'
import { cn } from '@/lib/utils/cn'
import { useAppStore } from '@/stores/app.store'
import { closeFinishedDay } from '@/lib/services/closeDay'
import { XPToast } from '@/domains/gamification/components/XPToast'
import { LevelUpModal } from '@/domains/gamification/components/LevelUpModal'

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const { sidebarOpen, setCommandPaletteOpen, user, theme } = useAppStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])
  const router = useRouter()

  useEffect(() => {
    // On a page reload the first render still has no user: ask the store, which already read the saved session
    if (!useAppStore.getState().user) router.replace('/login')
  }, [user, router])

  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    closeFinishedDay()
    const timer = setInterval(closeFinishedDay, 60_000)   // the app may stay open past midnight
    return () => clearInterval(timer)
  }, [userId])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setCommandPaletteOpen])

  if (!user) return null

  return (
    <div className="min-h-dvh bg-bg">
      <Sidebar />
      <TopBar />

      <main className={cn('pt-14 md:pt-16 pb-20 md:pb-0 transition-[margin] duration-200', sidebarOpen ? 'md:ml-58' : 'md:ml-16')}>
        <div className="p-4 md:p-7 max-w-7xl mx-auto">{children}</div>
      </main>

      <BottomNav />
      <XPToast />
      <LevelUpModal />
    </div>
  )
}
