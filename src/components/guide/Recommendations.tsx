'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { usePhysicalStore } from '@/stores/physical.store'
import { useSpiritualStore } from '@/stores/spiritual.store'
import { useProgressInput } from '@/lib/hooks/useProgressInput'
import { recommend } from '@/lib/utils/recommendations'
import { localDate } from '@/lib/utils/localDate'

/** The few things most worth attending today, according to what has been recorded. */
export function Recommendations({ limit = 3 }: { limit?: number }) {
  const input = useProgressInput()
  const { waterLogs, waterConfig } = usePhysicalStore()
  const { verses, requests } = useSpiritualStore()
  const today = localDate()
  const items = useMemo(() => recommend({
    ...input, verses, requests, waterLogs, waterGoalLiters: waterConfig.goalLiters, containerMl: waterConfig.containerMl,
  }, today).slice(0, limit), [input, verses, requests, waterLogs, waterConfig, today, limit])

  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="font-bold text-ink">Recomendado para ti</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted mt-2">Vas al día. Sigue con tu plan de hoy.</p>
      ) : (
        <ul className="mt-1">
          {items.map(r => (
            <li key={r.id} className="border-t border-line first:border-0">
              <Link href={r.href} className="flex items-start gap-3 py-3 group">
                <span className="text-lg leading-6" aria-hidden>{r.icon}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-bold text-ink">{r.title}</span>
                  <span className="block text-sm text-muted mt-0.5">{r.detail}</span>
                </span>
                <ChevronRight size={16} className="mt-1 text-muted group-hover:text-ink shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
