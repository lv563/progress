'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, MailSearch } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar, Field, Tabs } from '@/components/ui/Field'
import { box, field, longDate } from '@/components/spiritual/ui'
import { disconnectGmail, fetchPaymentMails, gmailClientId, loadGoogle } from '@/lib/services/gmail'
import { CURRENCIES, parseExpense, sameExpense, spendingBy, type Currency } from '@/lib/utils/mailExpense'
import { useMailExpensesStore, type MailExpense } from '@/stores/mailExpenses.store'
import { useFinanceStore } from '@/stores/finance.store'
import { dayOf, localDate } from '@/lib/utils/localDate'
import { cn } from '@/lib/utils/cn'

const CATEGORIES = ['Alimentación', 'Transporte', 'Vivienda', 'Entretenimiento', 'Educación', 'Salud', 'Compras', 'Otros']
const money = (n: number) => n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Emails already read in this visit and discarded, so a second search moves on to older ones
const read = new Set<string>()

function Review({ item }: { item: MailExpense }) {
  const { currency, items, approve, reject } = useMailExpensesStore()
  const transactions = useFinanceStore(s => s.transactions)
  const foreign = item.currency !== currency
  const [f, setF] = useState({ amount: foreign ? '' : String(item.amount), date: item.date, merchant: item.merchant, category: item.category })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))
  const now = { amount: Number(f.amount) || item.amount, date: f.date }
  const recorded = transactions.find(t => t.type === 'expense' && sameExpense(now, t))
  const twin = !recorded && items.some(i => i.id !== item.id && i.status === 'pending' && i.currency === item.currency && sameExpense(item, i))

  return (
    <li className={box}>
      <form onSubmit={e => { e.preventDefault(); if (Number(f.amount) > 0) approve(item.id, { ...f, merchant: f.merchant.trim(), amount: Number(f.amount) }) }} className="space-y-3">
        <p className="text-lg font-bold text-ink tabular-nums">{item.currency} {money(item.amount)}</p>
        {recorded && <p className="text-sm text-warn">Parece repetido: ya tienes “{recorded.description}” del {longDate(dayOf(recorded.date))} por el mismo monto.</p>}
        {twin && <p className="text-sm text-warn">Hay otro correo por el mismo monto en fechas cercanas. Puede ser la misma compra.</p>}
        <Field label="Comercio"><input required className={field} value={f.merchant} onChange={e => set({ merchant: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={foreign ? `Monto en ${currency}` : 'Monto'}><input required type="number" inputMode="decimal" min={0.01} step="any" className={field} value={f.amount} onChange={e => set({ amount: e.target.value })} /></Field>
          <Field label="Fecha"><input required type="date" max={localDate()} className={field} value={f.date} onChange={e => set({ date: e.target.value })} /></Field>
        </div>
        {foreign && <p className="text-sm text-muted">El correo está en {item.currency}. Escribe lo que te cobraron en {currency}.</p>}
        <Field label="Categoría"><select className={field} value={f.category} onChange={e => set({ category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1 h-10">Aprobar</Button>
          <Button type="button" variant="secondary" className="flex-1 h-10" onClick={() => reject(item.id)}>Rechazar</Button>
        </div>
      </form>
    </li>
  )
}

function Summary() {
  const transactions = useFinanceStore(s => s.transactions)
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const { current, previous, label } = useMemo(() => {
    const now = new Date(), day = (d: Date) => localDate(d)
    if (period === 'month') {
      const y = now.getFullYear(), m = now.getMonth()
      // Same number of days in both months, so the comparison is fair
      const lastDay = Math.min(now.getDate(), new Date(y, m, 0).getDate())
      return { current: spendingBy(transactions, day(new Date(y, m, 1)), day(now)), previous: spendingBy(transactions, day(new Date(y, m - 1, 1)), day(new Date(y, m - 1, lastDay))), label: 'a esta fecha del mes pasado' }
    }
    const monday = new Date(now); monday.setDate(now.getDate() - (now.getDay() + 6) % 7)
    const before = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() - 7); return x }
    return { current: spendingBy(transactions, day(monday), day(now)), previous: spendingBy(transactions, day(before(monday)), day(before(now))), label: 'a este día de la semana pasada' }
  }, [transactions, period])
  const diff = current.total - previous.total

  return (
    <section className={box}>
      <Tabs tabs={[['week', 'Esta semana'], ['month', 'Este mes']] as const} value={period} onChange={setPeriod} />
      <p className="text-3xl font-bold text-ink tabular-nums mt-4">${money(current.total)}</p>
      <p className="text-sm text-muted">
        {current.count} {current.count === 1 ? 'gasto' : 'gastos'}{previous.total > 0 && `. $${money(Math.abs(diff))} ${diff > 0 ? 'más' : 'menos'} que ${label}`}
      </p>
      {current.categories.length > 0 ? (
        <ul className="mt-4 space-y-3">{current.categories.map(([c, v]) => (
          <li key={c}><p className="flex justify-between text-sm mb-1"><span className="text-ink-2">{c}</span><span className="text-ink font-semibold tabular-nums">${money(v)}</span></p><Bar pct={Math.round(v / current.total * 100)} label={c} /></li>
        ))}</ul>
      ) : <p className="text-sm text-muted mt-3">Sin gastos registrados en este período.</p>}
      <p className="text-sm text-muted mt-4">Incluye todos los gastos de <Link href="/dashboard/finance" className="font-semibold text-brand">Finanzas</Link>, no solo los que vienen del correo.</p>
    </section>
  )
}

function GmailCard() {
  const { items, currency, lastScan, addFound, setLastScan } = useMailExpensesStore()
  const [days, setDays] = useState(30)
  const [status, setStatus] = useState<{ busy?: string; error?: string; done?: string }>({})
  useEffect(() => { loadGoogle().catch(() => {}) }, [])

  const scan = async () => {
    setStatus({ busy: 'Esperando a Google…' })
    try {
      const { mails, truncated } = await fetchPaymentMails(days, new Set([...items.map(i => i.id), ...read]), (n, total) => setStatus({ busy: `Leyendo ${n} de ${total} correos…` }))
      const found = mails.flatMap<MailExpense>(m => { const e = parseExpense(m, currency); return e ? [{ ...e, id: m.id, status: 'pending' }] : [] })
      mails.forEach(m => read.add(m.id))
      const n = addFound(found)
      setLastScan(new Date().toISOString())
      setStatus({ done: `Revisé ${mails.length} correos nuevos y encontré ${n} ${n === 1 ? 'gasto' : 'gastos'}.${truncated ? ' Quedan más: busca otra vez para seguir.' : ''}` })
    } catch (e) { setStatus({ error: e instanceof Error ? e.message : 'No se pudo leer Gmail.' }) }
  }

  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Buscar en Gmail</h2>
      <p className="text-sm text-muted mt-1">Solo lectura. Los correos se leen en este navegador y no se guardan; solo queda el gasto que encuentre.</p>
      <div className="flex gap-2 mt-3">
        <select aria-label="Período" className={field} value={days} onChange={e => setDays(Number(e.target.value))}>{[7, 30, 90].map(d => <option key={d} value={d}>Últimos {d} días</option>)}</select>
        <Button className="h-auto shrink-0" disabled={!!status.busy} onClick={scan}>Buscar gastos</Button>
      </div>
      <p aria-live="polite" className={cn('text-sm mt-2', status.error ? 'text-danger' : 'text-ink-2')}>{status.busy ?? status.error ?? status.done ?? (lastScan ? `Última búsqueda: ${longDate(dayOf(lastScan))}` : '')}</p>
      <Button size="sm" variant="ghost" className="-ml-3 mt-1" onClick={async () => { await disconnectGmail(); setStatus({ done: 'Permiso retirado. Google lo pedirá de nuevo la próxima vez.' }) }}>Retirar permiso</Button>
    </section>
  )
}

function SetupCard() {
  return (
    <section className={box}>
      <h2 className="font-bold text-ink">Conectar Gmail</h2>
      <p className="text-sm text-ink-2 mt-1">Falta un paso que solo tú puedes hacer: crear el identificador de la app en tu cuenta de Google. Es gratis. Mientras tanto, pega el texto de tus correos abajo.</p>
      <details className="mt-2">
        <summary className="text-sm font-semibold text-brand py-1">Ver cómo hacerlo</summary>
        <ol className="list-decimal pl-5 mt-1 space-y-2 text-sm text-ink-2">
          <li>Entra a <a className="font-semibold text-brand" href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer">Google Cloud</a> y crea un proyecto.</li>
          <li>En la biblioteca de APIs, activa <b className="text-ink">Gmail API</b>.</li>
          <li>Configura la pantalla de consentimiento como externa, en modo de prueba, y agrega tu correo como usuario de prueba.</li>
          <li>Crea una credencial de tipo <b className="text-ink">ID de cliente de OAuth, aplicación web</b>. En orígenes de JavaScript autorizados pon <code>http://localhost:3000</code> y la dirección donde publiques la app.</li>
          <li>Guarda el ID en <code>.env.local</code> como <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> y reinicia la app. No necesitas la clave secreta: no la pegues en ningún lugar.</li>
        </ol>
      </details>
    </section>
  )
}

function PasteCard() {
  const { currency, addFound, items } = useMailExpensesStore()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')

  const analyze = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = text.trim()
    const [subject = '', ...rest] = clean.split('\n')
    const found = parseExpense({ id: '', from: '', subject: rest.length ? subject : '', date: localDate(), text: rest.length ? rest.join('\n') : clean }, currency)
    if (!found) return setMessage('No encontré un pago claro. Revisa que el texto incluya el monto total y que diga que la compra se realizó.')
    let hash = 0
    for (const c of clean.replace(/\s+/g, ' ')) hash = (hash * 31 + c.codePointAt(0)!) | 0
    const id = `paste-${(hash >>> 0).toString(36)}-${clean.length}`
    if (items.some(i => i.id === id)) return setMessage('Ya habías pegado este correo.')
    addFound([{ ...found, id, status: 'pending' }])
    setText(''); setMessage('Encontré un gasto. Revísalo y apruébalo.')
  }

  return (
    <form onSubmit={analyze} className={cn(box, 'space-y-3')}>
      <Field label="Pega el texto de un correo de compra"><textarea rows={4} className={field} placeholder="Copia el correo de tu banco o de la tienda" value={text} onChange={e => { setText(e.target.value); setMessage('') }} /></Field>
      <Button type="submit" disabled={!text.trim()}>Buscar el gasto</Button>
      <p aria-live="polite" className="text-sm text-ink-2">{message}</p>
    </form>
  )
}

export default function ExpensesPage() {
  const { items, currency, setCurrency, restore } = useMailExpensesStore()
  const pending = items.filter(i => i.status === 'pending').sort((a, b) => b.date.localeCompare(a.date))
  const rejected = items.filter(i => i.status === 'rejected').reverse()

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2"><MailSearch size={22} className="text-brand" /> Gastos por correo</h1>
        <p className="text-sm text-muted mt-1">Nada entra a tus finanzas hasta que lo apruebes.</p>
      </div>

      {gmailClientId ? <GmailCard /> : <SetupCard />}

      {pending.length > 0 && (
        <section>
          <h2 className="font-bold text-ink mb-2">Por revisar ({pending.length})</h2>
          <ul className="space-y-3">{pending.map(i => <Review key={`${i.id}-${currency}`} item={i} />)}</ul>
        </section>
      )}

      <PasteCard />
      <Summary />

      <section className={cn(box, 'space-y-3')}>
        <Field label="Moneda de tus finanzas"><select className={field} value={currency} onChange={e => setCurrency(e.target.value as Currency)}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <p className="text-sm text-muted">Se usa cuando el correo solo dice “$”.</p>
        {rejected.length > 0 && (
          <details className="group">
            <summary className="text-sm font-semibold text-brand flex items-center gap-1">Rechazados ({rejected.length}) <ChevronDown size={14} className="group-open:rotate-180" /></summary>
            {rejected.map(i => (
              <div key={i.id} className="flex items-center justify-between gap-2 border-t border-line mt-1 text-sm text-ink-2"><span>{i.merchant}, {i.currency} {money(i.amount)}, {longDate(i.date)}</span><Button size="sm" variant="ghost" className="h-9" onClick={() => restore(i.id)}>Recuperar</Button></div>
            ))}
          </details>
        )}
      </section>
    </div>
  )
}
