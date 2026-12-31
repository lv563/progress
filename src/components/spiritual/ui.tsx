'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Trash2 } from 'lucide-react'

export const box = 'p-5 rounded-2xl border border-line bg-card'
export const field = 'w-full rounded-xl bg-card border border-line text-base sm:text-sm text-ink placeholder-muted px-3 py-2.5 focus:outline-none focus:border-brand/30'
export const longDate = (day: string) => format(new Date(`${day}T12:00:00`), "d 'de' MMMM yyyy", { locale: es })

/** Asks once more before deleting something the user wrote. */
export function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return (
    <button onClick={() => setAsking(true)} aria-label={`Eliminar: ${label}`} className="p-2 text-muted hover:text-danger">
      <Trash2 size={14} />
    </button>
  )
  return (
    <span className="flex items-center gap-1 text-xs font-bold">
      <button autoFocus onClick={onDelete} className="p-2 text-danger">Eliminar</button>
      <button onClick={() => setAsking(false)} className="p-2 text-muted">Cancelar</button>
    </span>
  )
}
