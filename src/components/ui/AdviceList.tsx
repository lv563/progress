import { box } from '@/components/spiritual/ui'
import type { Advice } from '@/data/sleepAdvice'

export function AdviceList({ title, items }: { title: string; items: Advice[] }) {
  return (
    <section className={box}>
      <h2 className="font-bold text-ink">{title}</h2>
      <ul className="mt-1">
        {items.map(a => (
          <li key={a.title} className="border-t border-line first:border-0 py-3">
            <p className="text-[15px] font-semibold text-ink">{a.title}</p>
            <p className="text-sm text-ink-2 mt-0.5">{a.text} {a.source && <a href={a.source.url} target="_blank" rel="noopener noreferrer" className="text-brand font-semibold whitespace-nowrap">{a.source.label}</a>}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
