'use client'

import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Zap } from 'lucide-react'
import { MiniChallenges } from '@/components/guide/MiniChallenges'
import { Recommendations } from '@/components/guide/Recommendations'
import { useMiniChallengesStore } from '@/stores/miniChallenges.store'
import { challengeById } from '@/data/miniChallenges'
import { CADENCES } from '@/lib/utils/miniChallenges'
import { AREAS } from '@/lib/utils/yearProgress'

const RECENT = 30

export default function ChallengesPage() {
  const completions = useMiniChallengesStore(s => s.completions)
  const history = [...completions].reverse().slice(0, RECENT)

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <Zap size={22} className="text-brand" /> Mini retos
        </h1>
        <p className="text-sm text-muted mt-1">Salen de las áreas donde menos has avanzado. Suben de nivel a los 5 y a los 12 retos cumplidos en un área.</p>
      </div>

      {CADENCES.map(c => <MiniChallenges key={c.id} cadence={c.id} full />)}
      <Recommendations limit={10} />

      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="font-bold text-ink">Cumplidos ({completions.length})</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted mt-2">Aquí verás los retos que completes y lo que aprendiste.</p>
        ) : (
          <ul className="mt-1">
            {history.map(h => {
              const c = challengeById.get(h.challengeId)
              return c && (
                <li key={h.id} className="border-t border-line first:border-0 py-2.5">
                  <p className="text-[15px] text-ink">{c.text}</p>
                  <p className="text-xs text-muted">{format(new Date(`${h.date}T12:00:00`), "d 'de' MMMM", { locale: es })} · {AREAS.find(a => a.id === c.area)?.label}</p>
                  {h.note && <p className="text-sm text-muted mt-1 break-words">{h.note}</p>}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
