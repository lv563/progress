import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Check } from 'lucide-react'
import { field } from '@/components/spiritual/ui'
import { addMonth } from '@/lib/utils/cashPlan'

export const num = (s: string) => Math.max(0, parseFloat(s) || 0)
export const monthLabel = (month: string, pattern = "MMMM 'de' yyyy") => format(new Date(`${month}-01T12:00:00`), pattern, { locale: es })
export const row = 'flex items-center gap-3 border-t border-line py-2.5 text-[15px]'

/** A list instead of type="month", which Safari and Firefox show as a plain text box on the computer. */
export function MonthSelect({ value, first, none, onChange }: { value: string; first: string; none?: string; onChange: (month: string) => void }) {
  const from = value && value < first ? value : first
  const months = Array.from({ length: 48 }, (_, i) => addMonth(from, i))
  if (value && !months.includes(value)) months.push(value)
  return (
    <select className={field} value={value} onChange={e => onChange(e.target.value)}>
      {none !== undefined && <option value="">{none}</option>}
      {months.map(m => <option key={m} value={m}>{monthLabel(m, 'MMM yyyy')}</option>)}
    </select>
  )
}

export function Tick({ on }: { on: boolean }) {
  return (
    <span className={`w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center ${on ? 'bg-accent border-brand' : 'border-line-2'}`}>
      {on && <Check size={14} className="text-white" strokeWidth={3} />}
    </span>
  )
}
