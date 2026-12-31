'use client'

import Link from 'next/link'
import { AdviceList } from '@/components/ui/AdviceList'
import { box } from '@/components/spiritual/ui'
import { PROTEIN_SOURCE, RECOVERY_ADVICE, TRAINING_ADVICE, TRAINING_WARNING } from '@/data/trainingAdvice'
import { usePhysicalStore } from '@/stores/physical.store'

export function TrainingGuide() {
  const { measurements, userProfile } = usePhysicalStore()
  const weight = measurements.find(m => m.weight)?.weight ?? userProfile.weight
  const n = (x: number) => Math.round(x)

  return (
    <div className="space-y-4">
      <section className={box}>
        <h2 className="font-bold text-ink">Comida y agua</h2>
        {weight ? (
          <div className="text-sm text-ink-2 mt-2 space-y-2">
            <p><b className="text-ink">Proteína: {n(weight * 1.6)} a {n(weight * 2.2)} g al día</b> para tus {weight} kg. Repártela en 3 o 4 comidas de unos {n(weight * 0.4)} g. Más de eso no mostró más músculo. <a href={PROTEIN_SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-brand font-semibold">{PROTEIN_SOURCE.label}</a></p>
            <p><b className="text-ink">Agua: cerca de {(weight * 0.035).toFixed(1)} litros al día</b>, y más si sudas mucho. La orina amarillo claro es buena señal.</p>
            <p><b className="text-ink">Antes y después:</b> come algo con carbohidratos 1 a 3 horas antes y una comida con proteína en las horas siguientes.</p>
          </div>
        ) : <p className="text-sm text-muted mt-1">Registra tu peso en la pestaña Hoy y calcularé tu proteína y tu agua.</p>}
      </section>
      <AdviceList title="Entrenar" items={TRAINING_ADVICE} />
      <AdviceList title="Recuperarte" items={RECOVERY_ADVICE} />
      <p className="text-sm text-muted px-1">{TRAINING_WARNING} Dormir también es entrenar: revisa tu <Link href="/dashboard/sleep" className="font-semibold text-brand">plan de sueño</Link>.</p>
    </div>
  )
}
