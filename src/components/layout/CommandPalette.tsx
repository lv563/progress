'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Search, ArrowRight } from 'lucide-react'
import { NAV_ITEMS } from '@/config/navigation'
import { cn } from '@/lib/utils/cn'

interface CommandItem {
  id: string
  label: string
  icon: React.ElementType
  action: () => void
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

export function CommandPalette({ open, onClose: close }: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const onClose = useCallback(() => { close(); setQuery(''); setSelected(0) }, [close])

  const commands: CommandItem[] = NAV_ITEMS.map(n => ({
    id: n.id, label: n.label, icon: n.icon, action: () => router.push(n.href),
  }))

  const filtered = query
    ? commands.filter(c => plain(c.label).includes(plain(query)))
    : commands

  const execute = useCallback((cmd: CommandItem) => {
    cmd.action()
    onClose()
  }, [onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!open) return
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, filtered.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)) }
      if (e.key === 'Enter' && filtered[selected]) execute(filtered[selected])
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, selected, filtered, execute, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 m-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 z-50 w-full max-w-xl bg-card border border-line rounded-2xl overflow-hidden"
            style={{ boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }}
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-line">
              <Search size={18} className="text-muted shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={e => { setQuery(e.target.value); setSelected(0) }}
                placeholder="Ir a un módulo"
                className="flex-1 bg-transparent text-ink placeholder-muted outline-none text-sm"
              />
              <kbd className="text-xs px-1.5 py-0.5 rounded bg-fill text-muted">ESC</kbd>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto py-2">
              {filtered.length === 0 && (
                <p className="text-center text-muted text-sm py-8">Sin resultados para «{query}»</p>
              )}
                    {filtered.map((cmd, idx) => {
                      const Icon = cmd.icon
                      return (
                        <button
                          key={cmd.id}
                          onClick={() => execute(cmd)}
                          onMouseEnter={() => setSelected(idx)}
                          className={cn(
                            'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                            idx === selected ? 'bg-brand/10 text-ink' : 'text-muted hover:bg-fill'
                          )}
                        >
                          <div className={cn(
                            'w-7 h-7 rounded-lg flex items-center justify-center transition-colors',
                            idx === selected ? 'bg-brand/20' : 'bg-fill'
                          )}>
                            <Icon size={14} className={idx === selected ? 'text-brand' : ''} />
                          </div>
                          <span className="flex-1 text-sm">{cmd.label}</span>
                          {idx === selected && <ArrowRight size={14} className="text-brand" />}
                        </button>
                      )
                    })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
