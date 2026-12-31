'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { MoreHorizontal, X } from 'lucide-react'
import { BOTTOM_TABS, NAV_GROUPS, isActive } from '@/config/navigation'
import { cn } from '@/lib/utils/cn'

const tabClass = (active: boolean) =>
  cn('flex-1 flex flex-col items-center gap-1 pt-2 pb-1.5 text-xs', active ? 'text-brand font-semibold' : 'text-muted')

export function BottomNav() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)
  const close = () => setMoreOpen(false)

  useEffect(() => {
    if (!moreOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMoreOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moreOpen])

  return (
    <>
      <nav aria-label="Principal" className="fixed bottom-0 inset-x-0 z-30 md:hidden flex bg-card border-t border-line pb-[env(safe-area-inset-bottom)]">
        {BOTTOM_TABS.map(({ id, href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link key={id} href={href} aria-current={active ? 'page' : undefined} className={tabClass(active)}>
              <Icon size={21} strokeWidth={active ? 2.4 : 1.8} /> {label}
            </Link>
          )
        })}
        <button onClick={() => setMoreOpen(true)} aria-expanded={moreOpen} className={tabClass(moreOpen)}>
          <MoreHorizontal size={21} strokeWidth={1.8} /> Más
        </button>
      </nav>

      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 m-0 z-40 bg-black/50 md:hidden" onClick={close} />
            <motion.div role="dialog" aria-label="Todos los módulos" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.22, ease: 'easeOut' }}
              className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-card border-t border-line rounded-t-2xl max-h-[85dvh] overflow-y-auto overscroll-contain pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <div className="sticky top-0 bg-card flex items-center justify-between pl-5 pr-3 h-14">
                <p className="font-bold text-ink">Módulos</p>
                <button onClick={close} aria-label="Cerrar" className="p-2.5 text-muted"><X size={18} /></button>
              </div>
              {NAV_GROUPS.map(group => (
                <section key={group.label} className="px-3 mb-3">
                  <h2 className="px-2 mb-1 text-xs font-semibold text-muted">{group.label}</h2>
                  <div className="grid grid-cols-2">
                    {group.items.map(({ id, href, label, icon: Icon }) => (
                      <Link key={id} href={href} onClick={close}
                        className={cn('flex items-center gap-3 h-11 px-2 rounded-lg text-[15px]', isActive(pathname, href) ? 'bg-brand/12 text-brand font-semibold' : 'text-ink-2')}>
                        <Icon size={18} className="shrink-0" /> <span className="truncate">{label}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
