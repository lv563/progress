'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { Wallet, Plus, TrendingUp, TrendingDown, PiggyBank, LayoutGrid, Target, History, Check, Trash2, X, DollarSign, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useFinanceStore } from '@/stores/finance.store'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/utils/cn'
import { localDate } from '@/lib/utils/localDate'
import Link from 'next/link'
import { SavingsTab } from '@/components/finance/SavingsTab'
import { BudgetTab } from '@/components/finance/BudgetTab'

/* ─── Helpers ────────────────────────────────────────────────────────────────── */
const $ = (n: number) =>
  '$' + Math.abs(n).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
const todayStr = () => localDate()
const monthStr = () => localDate().slice(0, 7)

const INCOME_CATS = ['Salario', 'Freelance', 'Comisión', 'Negocio', 'Inversión', 'Renta', 'Beca', 'Otros']
const INCOME_COLOR: Record<string, string> = {
  Salario: 'var(--ink)', Freelance: 'var(--ink-2)', Comisión: 'var(--muted)',
  Negocio: 'var(--brand)', Inversión: 'var(--brand)', Renta: 'var(--ink-2)', Beca: 'var(--muted)', Otros: '#666666',
}
const TABS = ['Resumen', 'Deudas', 'Ingresos', 'Ahorros', 'Presupuesto', 'Movimientos'] as const
type Tab = typeof TABS[number]

/* ─── Progress Bar ───────────────────────────────────────────────────────────── */
function ProgressBar({ pct, color = 'var(--brand)' }: { pct: number; color?: string }) {
  const clamped = Math.min(100, Math.max(0, pct))
  return (
    <div className="h-1.5 rounded-full bg-fill overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  )
}

/* ─── Field ──────────────────────────────────────────────────────────────────── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-bold text-muted">
      {label}
      <span className="block mt-1.5 font-normal">{children}</span>
    </label>
  )
}
function Inp({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn('w-full h-10 rounded-xl bg-fill border border-line text-ink placeholder-muted px-3 text-sm focus:outline-none focus:border-brand/40 transition-colors', className)}
    />
  )
}
function Sel({ className = '', children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn('w-full h-10 rounded-xl bg-card border border-line text-ink px-3 text-sm focus:outline-none focus:border-brand/40 transition-colors', className)}
    >
      {children}
    </select>
  )
}

/* ─── Stat card ──────────────────────────────────────────────────────────────── */
function StatCard({ label, value, sub, color = 'var(--brand)', icon }: {
  label: string; value: string; sub?: string; color?: string; icon: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-muted ">{label}</p>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `color-mix(in srgb, ${color} 9%, transparent)` }}>
          <span style={{ color }}>{icon}</span>
        </div>
      </div>
      <p className="text-2xl font-bold text-ink tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════════════════
   TAB: RESUMEN
══════════════════════════════════════════════════════════════════════════════ */
function SummaryTab() {
  const store = useFinanceStore()
  const income    = store.getMonthlyIncome()
  const expenses  = store.getMonthlyExpenses()
  const savings   = store.getMonthlySavings()
  const totalDebt = store.getTotalDebt()
  const balance   = income - expenses - savings
  const month     = format(new Date(), "MMMM yyyy", { locale: es })

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-4">
      <motion.p variants={fadeUp} className="text-xs text-muted first-letter:uppercase">{month}</motion.p>

      {/* 4 stat cards */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3">
        <StatCard label="Balance disponible" value={$(balance)} color={balance >= 0 ? 'var(--ink)' : 'var(--danger)'}
          sub={balance >= 0 ? 'Positivo este mes' : 'Déficit este mes'}
          icon={<DollarSign size={14} />} />
        <StatCard label="Ingresos del mes" value={$(income)} color="var(--ink)"
          sub="Total registrado" icon={<TrendingUp size={14} />} />
        <StatCard label="Gastos del mes" value={$(expenses)} color="var(--danger)"
          sub="Gastos + deudas" icon={<TrendingDown size={14} />} />
        <StatCard label="Ahorros" value={`${savings < 0 ? '-' : ''}${$(savings)}`} color="var(--ink-2)"
          sub="Depósitos menos retiros" icon={<PiggyBank size={14} />} />
      </motion.div>

      {/* Financial summary */}
      <motion.div variants={fadeUp} className="rounded-2xl border border-line bg-card p-5 space-y-3">
        <p className="text-xs font-bold text-muted ">Resumen financiero</p>
        {[
          { label: 'Ingresos',      value: income,    color: 'var(--ink)', prefix: '+' },
          { label: 'Gastos',        value: expenses,  color: 'var(--danger)', prefix: '-' },
          { label: 'Ahorros',       value: savings,   color: 'var(--ink-2)', prefix: '' },
          { label: 'Disponible',    value: balance,   color: balance >= 0 ? 'var(--ink)' : 'var(--danger)', prefix: balance >= 0 ? '+' : '-' },
        ].map(r => (
          <div key={r.label} className="flex items-center justify-between">
            <span className="text-sm text-muted">{r.label}</span>
            <span className="font-bold tabular-nums" style={{ color: r.color }}>
              {r.prefix}{$(Math.abs(r.value))}
            </span>
          </div>
        ))}
        <div className="pt-2 border-t border-line">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">Deuda total pendiente</span>
            <span className="text-sm font-bold text-danger">{$(totalDebt)}</span>
          </div>
        </div>
      </motion.div>

      {/* Score */}
      <motion.div variants={fadeUp} className="rounded-2xl border border-line bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold text-muted ">Salud financiera</p>
          <span className="text-2xl font-bold text-ink">{store.getFinancialScore()}</span>
        </div>
        <ProgressBar pct={store.getFinancialScore()} color={store.getFinancialScore() >= 60 ? 'var(--brand)' : store.getFinancialScore() >= 40 ? 'var(--warn)' : 'var(--danger)'} />
        <p className="text-xs text-muted mt-2">
          {store.getFinancialScore() >= 80 ? 'Excelente control financiero' :
           store.getFinancialScore() >= 60 ? 'Buen manejo del dinero' :
           store.getFinancialScore() >= 40 ? 'Hay áreas de mejora' : 'Necesitas ajustar tus finanzas'}
        </p>
      </motion.div>
    </motion.div>
  )
}

/* ══════════════════════════════════════════════════════════════════════════════
   TAB: DEUDAS
══════════════════════════════════════════════════════════════════════════════ */
function DebtsTab() {
  const { debts, addDebt, removeDebt, payDebt } = useFinanceStore()
  const [newModal, setNewModal] = useState(false)
  const [payModal, setPayModal] = useState<string | null>(null)

  const [form, setForm] = useState({ name: '', totalOriginal: '', deadline: '', note: '' })
  const [payForm, setPayForm] = useState({ amount: '', note: '', date: todayStr() })

  const handleAdd = () => {
    const total = parseFloat(form.totalOriginal)
    if (!form.name.trim() || isNaN(total) || total <= 0) return
    addDebt({ name: form.name.trim(), icon: '💳', totalOriginal: total, remaining: total,
      minPayment: 0, color: 'var(--brand)', deadline: form.deadline || undefined, note: form.note || undefined })
    setForm({ name: '', totalOriginal: '', deadline: '', note: '' })
    setNewModal(false)
  }

  const handlePay = (id: string) => {
    const amount = parseFloat(payForm.amount)
    if (isNaN(amount) || amount <= 0) return
    payDebt(id, amount, payForm.note || undefined, payForm.date)
    setPayForm({ amount: '', note: '', date: todayStr() })
    setPayModal(null)
  }

  const totalDebt = debts.reduce((a, d) => a + d.remaining, 0)
  const totalPaid = debts.reduce((a, d) => a + (d.totalOriginal - d.remaining), 0)

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-4">
      {/* Header row */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-ink">Mis deudas</p>
          <p className="text-xs text-muted mt-0.5">
            {$(totalDebt)} pendiente · {$(totalPaid)} pagado
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setNewModal(true)}>
          <Plus size={13} /> Nueva deuda
        </Button>
      </motion.div>

      <motion.div variants={fadeUp}>
        <Link href="/dashboard/debt-plan"
          className="flex items-center justify-between rounded-2xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm font-bold text-ink hover:border-brand/50 transition-colors">
          Ver mi plan para salir de deudas <ArrowUpRight size={15} className="text-brand" />
        </Link>
      </motion.div>

      {/* Debt cards */}
      {debts.length === 0 ? (
        <motion.div variants={fadeUp} className="text-center py-16">
          <div className="text-4xl mb-3">💳</div>
          <p className="text-muted text-sm">Sin deudas registradas</p>
          <button onClick={() => setNewModal(true)} className="mt-3 text-xs text-brand hover:underline">Agregar deuda →</button>
        </motion.div>
      ) : (
        <AnimatePresence>
          {debts.map((debt, i) => {
            const paid = debt.totalOriginal - debt.remaining
            const pct = debt.totalOriginal > 0 ? Math.round((paid / debt.totalOriginal) * 100) : 0
            const done = debt.remaining <= 0
            return (
              <motion.div key={debt.id} variants={fadeUp} transition={{ delay: i * 0.04 }}
                className={cn('rounded-2xl border p-5 space-y-3', done ? 'border-line-2 bg-fill' : 'border-line bg-card')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-ink truncate">{debt.name}</p>
                      {done && (
                        <span className="flex items-center gap-1 text-xs font-bold text-ink bg-fill-2 px-2 py-0.5 rounded-full">
                          <Check size={10} /> Pagada
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      Original: {$(debt.totalOriginal)} · Pagado: {$(paid)}
                    </p>
                    {debt.deadline && (
                      <p className="text-xs text-muted">Vence: {debt.deadline}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xl font-bold text-ink tabular-nums">{$(debt.remaining)}</p>
                    <p className="text-xs text-muted">pendiente</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <ProgressBar pct={pct} color={'var(--brand)'} />
                  <p className="text-xs text-muted">{pct}% pagado</p>
                </div>

                <div className="flex gap-2">
                  {!done && (
                    <button
                      onClick={() => setPayModal(debt.id)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold hover:bg-accent-strong transition-colors"
                    >
                      <Plus size={12} /> Abonar
                    </button>
                  )}
                  <button aria-label="Eliminar"
                    onClick={() => removeDebt(debt.id)}
                    className="w-8 h-8 rounded-xl bg-fill border border-line flex items-center justify-center text-muted hover:text-danger hover:border-danger/30 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      )}

      {/* New debt modal */}
      <Modal open={newModal} onClose={() => setNewModal(false)} title="Nueva deuda">
        <div className="space-y-3">
          <Field label="Nombre de la deuda">
            <Inp placeholder="Tarjeta de crédito, préstamo..." value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </Field>
          <Field label="Monto total">
            <Inp type="number" placeholder="0.00" value={form.totalOriginal}
              onChange={e => setForm(f => ({ ...f, totalOriginal: e.target.value }))} />
          </Field>
          <Field label="Fecha límite (opcional)">
            <Inp type="date" value={form.deadline}
              onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
          </Field>
          <Field label="Nota (opcional)">
            <Inp placeholder="Observaciones..." value={form.note}
              onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
          </Field>
          <div className="flex gap-2 pt-1">
            <Button variant="ghost" className="flex-1" onClick={() => setNewModal(false)}>Cancelar</Button>
            <Button variant="primary" className="flex-1" onClick={handleAdd}>Agregar</Button>
          </div>
        </div>
      </Modal>

      {/* Pay debt modal */}
      <Modal open={!!payModal} onClose={() => setPayModal(null)} title="Registrar abono">
        {payModal && (() => {
          const debt = debts.find(d => d.id === payModal)
          return (
            <div className="space-y-3">
              {debt && (
                <div className="px-3 py-2 rounded-xl bg-fill border border-line text-sm">
                  <span className="text-muted">{debt.name}</span>
                  <span className="ml-2 font-bold text-ink">{$(debt.remaining)} pendiente</span>
                </div>
              )}
              <Field label="Monto del abono">
                <Inp type="number" placeholder="0.00" value={payForm.amount}
                  onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} />
              </Field>
              <Field label="Fecha">
                <Inp type="date" value={payForm.date}
                  onChange={e => setPayForm(f => ({ ...f, date: e.target.value }))} />
              </Field>
              <Field label="Nota (opcional)">
                <Inp placeholder="Referencia, banco..." value={payForm.note}
                  onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))} />
              </Field>
              <div className="flex gap-2 pt-1">
                <Button variant="ghost" className="flex-1" onClick={() => setPayModal(null)}>Cancelar</Button>
                <Button variant="primary" className="flex-1" onClick={() => handlePay(payModal!)}>Confirmar abono</Button>
              </div>
            </div>
          )
        })()}
      </Modal>
    </motion.div>
  )
}

/* ══════════════════════════════════════════════════════════════════════════════
   TAB: INGRESOS
══════════════════════════════════════════════════════════════════════════════ */
function IncomesTab() {
  const { transactions, addTransaction, removeTransaction, getMonthlyIncome } = useFinanceStore()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ concept: '', amount: '', category: 'Salario', date: todayStr(), note: '' })

  const monthlyTotal = getMonthlyIncome()
  const incomes = transactions
    .filter(t => t.type === 'income')
    .sort((a, b) => b.date.localeCompare(a.date))

  const handleAdd = () => {
    const amount = parseFloat(form.amount)
    if (!form.concept.trim() || isNaN(amount) || amount <= 0) return
    addTransaction({
      type: 'income', category: form.category, amount,
      description: form.note ? `${form.concept} — ${form.note}` : form.concept,
      date: form.date, icon: '💵',
    })
    setForm({ concept: '', amount: '', category: 'Salario', date: todayStr(), note: '' })
    setModal(false)
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-4">
      {/* Live total */}
      <motion.div variants={fadeUp} className="rounded-2xl border border-line bg-card p-5">
        <p className="text-xs font-bold text-muted ">Total ingresos del mes</p>
        <motion.p
          key={monthlyTotal}
          initial={{ scale: 0.95, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-4xl font-bold text-ink tabular-nums mt-1"
        >
          {$(monthlyTotal)}
        </motion.p>
        <p className="text-xs text-muted mt-1">{incomes.filter(t => t.date.startsWith(monthStr())).length} registro{incomes.filter(t => t.date.startsWith(monthStr())).length !== 1 ? 's' : ''} este mes</p>
      </motion.div>

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <p className="text-sm font-bold text-ink">Mis ingresos</p>
        <Button variant="primary" size="sm" onClick={() => setModal(true)}>
          <Plus size={13} /> Agregar ingreso
        </Button>
      </motion.div>

      {/* Income list */}
      {incomes.length === 0 ? (
        <motion.div variants={fadeUp} className="text-center py-12">
          <div className="text-4xl mb-3">💵</div>
          <p className="text-muted text-sm">Sin ingresos registrados</p>
        </motion.div>
      ) : (
        <motion.div variants={fadeUp} className="space-y-2">
          {incomes.map(t => {
            const color = INCOME_COLOR[t.category] ?? 'var(--muted)'
            return (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-line bg-card group">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${color} 9%, transparent)` }}>
                  <ArrowUpRight size={16} style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink truncate">{t.description}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-bold px-1.5 py-0.5 rounded-full" style={{ background: `color-mix(in srgb, ${color} 9%, transparent)`, color }}>
                      {t.category}
                    </span>
                    <span className="text-xs text-muted">{t.date}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-ink tabular-nums">+{$(t.amount)}</p>
                </div>
                <button aria-label="Eliminar" onClick={() => removeTransaction(t.id)}
                  className="ml-1 w-6 h-6 rounded-lg flex items-center justify-center text-ink-2 hover:text-danger md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-all">
                  <X size={12} />
                </button>
              </div>
            )
          })}
        </motion.div>
      )}

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Agregar ingreso">
        <div className="space-y-3">
          <Field label="Concepto">
            <Inp placeholder="Salario quincenal, pago cliente..." value={form.concept}
              onChange={e => setForm(f => ({ ...f, concept: e.target.value }))} />
          </Field>
          <Field label="Monto">
            <Inp type="number" placeholder="0.00" value={form.amount}
              onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
          </Field>
          <Field label="Categoría">
            <Sel value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {INCOME_CATS.map(c => <option key={c} value={c}>{c}</option>)}
            </Sel>
          </Field>
          <Field label="Fecha">
            <Inp type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </Field>
          <Field label="Nota (opcional)">
            <Inp placeholder="Referencia, cliente..." value={form.note}
              onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
          </Field>
          <div className="flex gap-2 pt-1">
            <Button variant="ghost" className="flex-1" onClick={() => setModal(false)}>Cancelar</Button>
            <Button variant="primary" className="flex-1" onClick={handleAdd}>Agregar ingreso</Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}

/* ══════════════════════════════════════════════════════════════════════════════
   TAB: MOVIMIENTOS
══════════════════════════════════════════════════════════════════════════════ */
function MovementsTab() {
  const { transactions, savingsTransactions, removeTransaction } = useFinanceStore()
  const [filter, setFilter] = useState<'todos' | 'ingresos' | 'gastos' | 'deudas' | 'ahorros'>('todos')

  const savingsAsTx = useMemo(() =>
    savingsTransactions.map(st => ({
      id: st.id, type: 'savings' as const, category: st.type === 'withdrawal' ? 'Retiro de ahorro' : 'Ahorro', amount: st.amount,
      description: st.description, date: st.date, icon: '🎯',
    })), [savingsTransactions])

  const all = useMemo(() => {
    const combined = [
      ...transactions.map(t => ({ ...t, _src: 'tx' as const })),
      ...savingsAsTx.map(t => ({ ...t, _src: 'sv' as const })),
    ].sort((a, b) => b.date.localeCompare(a.date))
    if (filter === 'ingresos') return combined.filter(t => t.type === 'income')
    if (filter === 'gastos')   return combined.filter(t => t.type === 'expense' && t.category !== 'Deuda')
    if (filter === 'deudas')   return combined.filter(t => t.type === 'expense' && t.category === 'Deuda')
    if (filter === 'ahorros')  return combined.filter(t => t._src === 'sv')
    return combined
  }, [transactions, savingsAsTx, filter])

  const TYPE_STYLE = {
    income:   { label: 'Ingreso',  color: 'var(--ink)', prefix: '+', Icon: ArrowUpRight },
    expense:  { label: 'Gasto',    color: 'var(--danger)', prefix: '-', Icon: ArrowDownRight },
    deuda:    { label: 'Deuda',    color: 'var(--danger)', prefix: '-', Icon: Minus },
    savings:  { label: 'Ahorro',   color: 'var(--ink-2)', prefix: '',  Icon: PiggyBank },
  }

  const getStyle = (t: typeof all[0]) => {
    if (t._src === 'sv') return TYPE_STYLE.savings
    if (t.type === 'income') return TYPE_STYLE.income
    if (t.category === 'Deuda') return TYPE_STYLE.deuda
    return TYPE_STYLE.expense
  }

  const FILTERS = [
    { key: 'todos', label: 'Todos' },
    { key: 'ingresos', label: 'Ingresos' },
    { key: 'gastos', label: 'Gastos' },
    { key: 'deudas', label: 'Deudas' },
    { key: 'ahorros', label: 'Ahorros' },
  ] as const

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-4">
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <p className="text-sm font-bold text-ink">Movimientos recientes</p>
        <span className="text-xs text-muted">{all.length} registros</span>
      </motion.div>

      {/* Filters */}
      <motion.div variants={fadeUp} className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={cn('px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all',
              filter === f.key ? 'bg-accent text-white' : 'bg-fill border border-line text-muted hover:text-ink')}>
            {f.label}
          </button>
        ))}
      </motion.div>

      {/* List */}
      {all.length === 0 ? (
        <motion.div variants={fadeUp} className="text-center py-12">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-muted text-sm">Sin movimientos</p>
        </motion.div>
      ) : (
        <motion.div variants={fadeUp} className="space-y-1.5">
          {all.map(t => {
            const s = getStyle(t)
            const Icon = s.Icon
            return (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-line bg-card group">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${s.color} 8%, transparent)` }}>
                  <Icon size={14} style={{ color: s.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink truncate">{t.description}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-bold" style={{ color: s.color }}>{s.label}</span>
                    <span className="text-xs text-muted">·</span>
                    <span className="text-xs text-muted">{t.category}</span>
                    <span className="text-xs text-muted">·</span>
                    <span className="text-xs text-muted">{t.date}</span>
                  </div>
                </div>
                <p className="font-bold tabular-nums text-sm shrink-0" style={{ color: s.color }}>
                  {s.prefix}{$(t.amount)}
                </p>
                {t._src === 'tx' && (
                  <button aria-label="Eliminar" onClick={() => removeTransaction(t.id)}
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-ink-2 hover:text-danger md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-all ml-1">
                    <X size={12} />
                  </button>
                )}
              </div>
            )
          })}
        </motion.div>
      )}
    </motion.div>
  )
}

/* ══════════════════════════════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════════════════════════════ */
export default function FinancePage() {
  const [tab, setTab] = useState<Tab>('Resumen')

  const TAB_ICON: Record<Tab, React.ReactNode> = {
    Resumen:       <LayoutGrid size={13} />,
    Deudas:        <TrendingDown size={13} />,
    Ingresos:      <TrendingUp size={13} />,
    Ahorros:       <PiggyBank size={13} />,
    Presupuesto:   <Target size={13} />,
    Movimientos:   <History size={13} />,
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Page header */}
      <div>
        <p className="text-xs text-brand font-bold mb-0.5">Dinero</p>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <Wallet size={22} className="text-brand" /> Finanzas
        </h1>
      </div>

      {/* Tab navigation */}
      <div className="flex gap-0.5 p-1 rounded-2xl bg-fill border border-line overflow-x-auto scrollbar-none">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex-1 justify-center',
              tab === t ? 'bg-accent text-white' : 'text-muted hover:text-ink-2'
            )}
          >
            {TAB_ICON[t]}
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {tab === 'Resumen'     && <SummaryTab />}
          {tab === 'Deudas'      && <DebtsTab />}
          {tab === 'Ingresos'    && <IncomesTab />}
          {tab === 'Ahorros'     && <SavingsTab />}
          {tab === 'Presupuesto' && <BudgetTab onSavings={() => setTab('Ahorros')} />}
          {tab === 'Movimientos' && <MovementsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
