import { sortDebts, type DebtStrategy, type PlanDebt } from './debtPlan'

/** An amount that is different in one month, or from that month on. */
export interface PlanChange { month: string; amount: number; onward: boolean }

/** Money that comes in, or an expense that ends (a course, for example). Monthly bills live in fixedCharges. */
export interface PlanItem {
  id: string
  kind: 'in' | 'out'
  name: string
  amount: number
  day?: number
  from: string            // yyyy-MM
  to?: string
  usd?: boolean
  category?: string
  changes?: PlanChange[]
}

export interface CashPlanConfig {
  on: boolean
  start: string           // first month of the plan, yyyy-MM
  savingsPct: number      // of what is left; the rest pays debts
  usdRate: number
  goals?: Record<string, number>   // what each month asked to pay in debts, for the progress history
}

export interface PlanLine {
  type: 'item' | 'fixed' | 'debt' | 'limits'
  id: string
  name: string
  amount: number
  day?: number
  done: boolean
  pending: number         // what is still to pay this month
  note?: string
}

export interface CashMonth {
  month: string
  income: PlanLine[]
  out: PlanLine[]
  incomeTotal: number
  outTotal: number
  free: number
  saved: number                                                    // of what is left, to savings
  extra: { id: string; name: string; amount: number; pending: number; clears: boolean }[]   // and to debts
  fromSavings: number
  uncovered: number
  savings: number
  debt: number
  interest: number
  balances: Record<string, number>
}

export interface CashResult {
  months: CashMonth[]
  order: string[]
  payoff: Record<string, string>   // debt id → yyyy-MM
  finish: string | null            // null when it does not end in 10 years
}

/** What is already recorded for the current month. */
export interface CashFacts {
  month: string
  debts: Record<string, { amount: number; principal: number }>
  paid: Set<string>                // `fixed:id` and `item:id`
  savings: number                  // total saved today
  savedThisMonth: number
}

interface CashInput {
  config: CashPlanConfig
  debts: PlanDebt[]
  fixed: { id: string; name: string; amount: number; billingDay?: number; changes?: PlanChange[] }[]
  items: PlanItem[]
  limits: number
  strategy: DebtStrategy
  order: string[]
  facts: CashFacts
}

const MAX_MONTHS = 120
const SHOWN = 13
const CENT = 0.005

export const addMonth = (month: string, n: number) => {
  const i = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n
  return `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`
}
export const monthsBetween = (a: string, b: string) =>
  (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7))

export function amountIn(item: { amount: number; changes?: PlanChange[] }, month: string): number {
  const once = item.changes?.find(c => !c.onward && c.month === month)
  if (once) return once.amount
  const onward = item.changes?.filter(c => c.onward && c.month <= month).sort((a, b) => b.month.localeCompare(a.month))[0]
  return onward?.amount ?? item.amount
}

export const withChange = (changes: PlanChange[] = [], change: PlanChange): PlanChange[] =>
  [...changes.filter(c => change.onward ? c.month < change.month : c.onward || c.month !== change.month), change]

/**
 * Interest and charges of a fixed-payment loan still due this month. A payment covers them first and the rest lowers the debt.
 * `paid` is what was already recorded in the month.
 */
export function loanCharges(d: { balance: number; apr: number; fee?: number }, paid = { amount: 0, principal: 0 }) {
  const opening = d.balance + paid.principal
  return Math.max(0, opening * d.apr / 1200 + (d.fee ?? 0) - (paid.amount - paid.principal))
}

/** Every month: what comes in, what is due, and how the rest is split between savings and debts. */
export function simulateCash({ config, debts, fixed, items, limits, strategy, order, facts }: CashInput): CashResult {
  const none = { amount: 0, principal: 0 }
  const inPlan = debts.filter(d => !d.skip && (d.balance > CENT || facts.debts[d.id]))
  const queue = sortDebts(inPlan, strategy, order)
  const balance = new Map(inPlan.map(d => [d.id, d.balance]))
  const first = config.start > facts.month ? config.start : facts.month
  const result: CashResult = { months: [], order: queue.map(d => d.id), payoff: {}, finish: null }
  let savings = Math.max(0, facts.savings - facts.savedThisMonth)
  let carry = 0

  for (let i = 0; i < MAX_MONTHS; i++) {
    const month = addMonth(first, i)
    const now = month === facts.month
    const line = (type: 'item' | 'fixed', id: string, name: string, amount: number, day?: number, note?: string): PlanLine => {
      const done = now && facts.paid.has(`${type}:${id}`)
      return { type, id, name, amount, day, done, pending: done ? 0 : amount, note }
    }
    const active = items.filter(x => x.from <= month && (!x.to || x.to >= month))
    const itemLine = (x: PlanItem) => {
      const amount = amountIn(x, month)
      return line('item', x.id, x.name, amount * (x.usd ? config.usdRate : 1), x.day, x.usd ? `US$${amount.toLocaleString('es-MX')}` : undefined)
    }
    const income = active.filter(x => x.kind === 'in').map(itemLine).sort((a, b) => (a.day ?? 31) - (b.day ?? 31))
    const out = [
      ...fixed.map(c => line('fixed', c.id, c.name, amountIn(c, month), c.billingDay)),
      ...active.filter(x => x.kind === 'out').map(itemLine),
    ]
    if (limits > 0) out.push({ type: 'limits', id: 'limits', name: 'Límites del presupuesto', amount: limits, done: false, pending: limits })

    let interest = 0
    const alreadyExtra = new Map<string, number>()
    for (const d of queue) {
      const b = balance.get(d.id)!
      const paid = (now && facts.debts[d.id]) || none
      const opening = b + paid.principal
      if (opening <= CENT) continue
      const whole = !!d.payBy && d.payBy <= month
      const started = !d.start || d.start <= month
      const charges = d.loan && started ? opening * d.apr / 1200 + (d.fee ?? 0) : 0
      const due = whole ? opening + charges : started ? Math.min(d.minPayment, opening + charges) : 0
      const pending = Math.max(0, due - paid.amount)
      const chargesLeft = pending > 0 ? Math.max(0, charges - (paid.amount - paid.principal)) : 0
      balance.set(d.id, Math.max(0, b - (pending - chargesLeft)))
      interest += charges
      if (paid.amount > due) alreadyExtra.set(d.id, paid.amount - due)
      if (due > 0) out.push({
        type: 'debt', id: d.id, name: d.name, amount: due, day: d.dueDay, pending, done: pending <= CENT,
        note: whole ? 'La pagas completa' : d.loan ? 'Cuota' : 'Pago del mes',
      })
    }

    const incomeTotal = income.reduce((a, l) => a + l.amount, 0)
    const outTotal = out.reduce((a, l) => a + l.amount, 0)
    const free = incomeTotal - outTotal
    // Extra payments and savings already recorded this month come out of what is left first
    const given = [...alreadyExtra.values()].reduce((a, n) => a + n, 0)
    const put = now ? Math.max(0, facts.savedThisMonth) : 0
    const available = free + carry - given
    const extra: CashMonth['extra'] = []
    let saved = 0, fromSavings = 0
    carry = 0
    if (available < 0) {
      savings += put
      fromSavings = Math.min(savings, -available)
      savings -= fromSavings
      carry = Math.min(0, available + fromSavings)
    } else {
      saved = Math.min(Math.max((available + given) * config.savingsPct / 100, put), available)
      let pool = available - saved
      for (const d of queue) {
        const pay = Math.max(0, Math.min(balance.get(d.id)!, pool))
        balance.set(d.id, balance.get(d.id)! - pay)
        pool -= pay
        if (pay > CENT) extra.push({ id: d.id, name: d.name, amount: pay, pending: pay, clears: balance.get(d.id)! <= CENT })
      }
      saved += Math.max(0, pool)
      savings += saved
    }

    for (const [id, amount] of alreadyExtra) {
      const x = extra.find(e => e.id === id)
      if (x) x.amount += amount
      else extra.unshift({ id, name: inPlan.find(d => d.id === id)!.name, amount, pending: 0, clears: balance.get(id)! <= CENT })
    }

    for (const d of queue) {
      const b = balance.get(d.id)!
      if (b <= CENT) { balance.set(d.id, 0); result.payoff[d.id] ??= month; continue }
      // Cards and open debts: interest grows on what stays unpaid
      if (!d.loan && d.apr > 0) {
        balance.set(d.id, b + b * d.apr / 1200)
        interest += b * d.apr / 1200
      }
    }

    const debt = [...balance.values()].reduce((a, n) => a + n, 0)
    result.months.push({
      month, income, out, incomeTotal, outTotal, free, saved, extra, fromSavings, uncovered: -carry, savings, debt, interest,
      balances: Object.fromEntries(balance),
    })
    if (debt <= CENT) result.finish ??= month
    if (result.finish && i >= SHOWN - 1) break
  }
  return result
}

export interface Payday { day: number; names: string[]; total: number; lines: PlanLine[] }

/** Which payday covers each bill. Bills due before the money comes in are returned apart. */
export function splitByPayday({ income, out }: CashMonth): { before: PlanLine[]; paydays: Payday[] } {
  const paydays: (Payday & { left: number })[] = []
  for (const l of income) {
    const day = l.day ?? 31
    let p = paydays.find(x => x.day === day)
    if (!p) paydays.push(p = { day, names: [], total: 0, left: 0, lines: [] })
    p.names.push(l.name); p.total += l.amount; p.left += l.amount
  }
  paydays.sort((a, b) => a.day - b.day)
  const rank = { debt: 1, fixed: 2, item: 3, limits: 4 }
  const before: PlanLine[] = []
  const last = paydays.at(-1)
  const sorted = out.filter(l => l.amount > 0).sort((a, b) =>
    (a.day ?? 99) - (b.day ?? 99) || rank[a.type] - rank[b.type])
  for (const l of sorted) {
    const p = paydays.find(x => (!l.day || x.day <= l.day) && (x.left + CENT >= l.amount || (x === last)))
    if (p) { p.left -= l.amount; p.lines.push(l) } else before.push(l)
  }
  return { before, paydays: paydays.map(({ day, names, total, lines }) => ({ day, names, total, lines })) }
}

// ── Import ───────────────────────────────────────────────────────────────────

export interface PlanFile {
  debts: { name: string; original: number; balance: number; apr?: number; payment?: number; loan?: boolean; fee?: number; dueDay?: number; start?: string; payBy?: string; skip?: boolean }[]   // in payment order
  fixed: { name: string; amount: number; day?: number }[]
  items: Omit<PlanItem, 'id'>[]
  start: string
  savingsPct: number
  usdRate: number
}

const FORMAT = 'plan-de-deudas'
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** Read a plan file. Throws a message meant for the user when it is not valid. */
export function readPlanFile(text: string): PlanFile {
  let raw: Record<string, unknown>
  try { raw = JSON.parse(text) } catch { throw new Error('El texto está incompleto o no es un plan. Cópialo entero.') }
  if (raw?.format !== FORMAT) throw new Error('Este archivo no es un plan de deudas.')
  const list = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[]
  const name = (v: unknown) => {
    const s = typeof v === 'string' ? v.trim().slice(0, 80) : ''
    if (!s) throw new Error('Hay un elemento sin nombre en el plan.')
    return s
  }
  const num = (v: unknown, label: string, max = 1e9) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) throw new Error(`Hay un número que no es válido en “${label}”.`)
    return v
  }
  const opt = (v: unknown, label: string, max?: number) => v === undefined || v === null ? undefined : num(v, label, max)
  const month = (v: unknown, label: string) => {
    if (typeof v !== 'string' || !MONTH.test(v)) throw new Error(`Hay un mes que no es válido en “${label}”.`)
    return v
  }
  const optMonth = (v: unknown, label: string) => v === undefined || v === null ? undefined : month(v, label)

  const plan: PlanFile = {
    debts: list(raw.debts).map(d => {
      const n = name(d.name), balance = num(d.balance, n)
      return {
        name: n, balance, original: Math.max(balance, num(d.original ?? balance, n)), apr: opt(d.apr, n, 1000), payment: opt(d.payment, n),
        loan: d.loan === true, fee: opt(d.fee, n), dueDay: opt(d.dueDay, n, 31), start: optMonth(d.start, n), payBy: optMonth(d.payBy, n), skip: d.skip === true,
      }
    }),
    fixed: list(raw.fixed).map(f => { const n = name(f.name); return { name: n, amount: num(f.amount, n), day: opt(f.day, n, 31) } }),
    items: list(raw.items).map(x => {
      const n = name(x.name)
      return {
        kind: x.kind === 'in' ? 'in' as const : 'out' as const, name: n, amount: num(x.amount, n), day: opt(x.day, n, 31),
        from: month(x.from, n), to: optMonth(x.to, n), usd: x.usd === true || undefined, category: typeof x.category === 'string' ? x.category.slice(0, 40) : undefined,
        changes: list(x.changes).map(c => ({ month: month(c.month, n), amount: num(c.amount, n), onward: c.onward === true })),
      }
    }),
    start: month(raw.start, 'inicio del plan'),
    savingsPct: num(raw.savingsPct ?? 20, 'ahorro', 100),
    usdRate: num(raw.usdRate ?? 1, 'dólar', 1e5) || 1,
  }
  if (!plan.debts.length && !plan.items.length) throw new Error('El plan está vacío.')
  return plan
}
