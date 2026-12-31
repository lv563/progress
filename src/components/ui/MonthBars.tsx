'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils/cn'

export interface MonthBar { key: string; label: string; value: number | null; detail: string }

/** Single-series column chart. The detail of the hovered, focused or selected column is written above it. */
export function MonthBars({ bars, max, selected, onSelect, label }: {
  bars: MonthBar[]; max: number; selected?: string; onSelect?: (key: string) => void; label: string
}) {
  const [active, setActive] = useState<string | null>(null)
  const shown = bars.find(b => b.key === (active ?? selected)) ?? bars[0]
  const step = Math.ceil(bars.length / 12)

  return (
    <div role="group" aria-label={label}>
      <p className="text-xs text-muted h-5 first-letter:uppercase" aria-live="polite">{shown?.detail}</p>
      <div className="flex items-end gap-0.5 h-32 border-b border-line-2" onMouseLeave={() => setActive(null)}>
        {bars.map(b => (
          <button key={b.key} type="button" aria-label={b.detail} aria-pressed={onSelect ? b.key === selected : undefined}
            onMouseEnter={() => setActive(b.key)} onFocus={() => setActive(b.key)} onBlur={() => setActive(null)}
            onClick={() => { setActive(b.key); onSelect?.(b.key) }}
            className="flex-1 min-w-0 h-full flex items-end justify-center rounded-t focus-visible:outline-2 focus-visible:outline-line-2">
            <span className={cn('block w-full max-w-6 rounded-t transition-colors',
              b.value === null ? 'bg-fill-2' : b.value < 0 ? 'bg-danger' : b.key === shown?.key ? 'bg-accent' : 'bg-accent/50')}
              style={{ height: b.value === null || b.value <= 0 ? 2 : `${Math.max(2, Math.min(1, b.value / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="flex gap-0.5 mt-1" aria-hidden>
        {bars.map((b, i) => (
          <span key={b.key} className={cn('flex-1 min-w-0 text-center text-xs whitespace-nowrap', b.key === selected ? 'text-ink font-bold' : 'text-muted')}>
            {i % step === 0 ? b.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
