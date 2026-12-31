import { field } from '@/components/spiritual/ui'

/** Hours and minutes. Undefined while both are empty. */
export function TimeField({ label, value, onChange }: { label: string; value: number | undefined; onChange: (min: number | undefined) => void }) {
  const h = value === undefined ? '' : Math.floor(value / 60)
  const m = value === undefined ? '' : value % 60
  const set = (hours: string, mins: string) => {
    if (hours === '' && mins === '') return onChange(undefined)
    const clean = (v: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)))
    onChange(Math.min(1440, clean(hours, 24) * 60 + clean(mins, 59)))
  }
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-muted mb-1">{label}</legend>
      <div className="flex items-center gap-2 text-sm text-ink-2">
        <input type="number" inputMode="numeric" min={0} max={24} aria-label={`${label} Horas`} className={`${field} !w-20`} value={h} placeholder="0" onChange={e => set(e.target.value, String(m))} /> h
        <input type="number" inputMode="numeric" min={0} max={59} aria-label={`${label} Minutos`} className={`${field} !w-20`} value={m} placeholder="0" onChange={e => set(String(h), e.target.value)} /> min
      </div>
    </fieldset>
  )
}
