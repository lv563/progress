/** Label tied to the control inside it. */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-muted">{label}<span className="block mt-1 font-normal">{children}</span></label>
}

export function Bar({ pct, label }: { pct: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-fill-2 overflow-hidden">
      <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly (readonly [T, string])[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 p-1 rounded-xl bg-fill border border-line overflow-x-auto scrollbar-none">
      {tabs.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id} onClick={() => onChange(id)}
          className={`px-3 h-9 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 ${value === id ? 'bg-card text-brand shadow-sm' : 'text-muted hover:text-ink-2'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}
