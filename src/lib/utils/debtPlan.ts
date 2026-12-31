export type DebtStrategy = 'snowball' | 'avalanche' | 'custom'

export interface PlanDebt {
  id: string
  kind: 'debt' | 'card'
  name: string
  balance: number
  apr: number          // annual %, 0 when unknown
  minPayment: number
  /** Fixed-payment loan: each payment covers interest and charges first */
  loan?: boolean
  fee?: number         // insurance and charges inside the payment
  dueDay?: number
  start?: string       // first month it gets paid, yyyy-MM
  payBy?: string       // month it gets paid in full
  skip?: boolean       // left out of the plan
}

export interface PlanMonth {
  index: number                        // 0 = current month
  payments: Record<string, number>     // debt id → amount
  interest: number
  balance: number                      // total owed at month end
}

export interface PlanResult {
  status: 'ok' | 'no-debt' | 'no-budget' | 'below-minimum' | 'never'
  order: string[]                      // debt ids, in the order they get attacked
  months: PlanMonth[]
  payoffMonth: Record<string, number>  // debt id → month index
  totalInterest: number
}

const MAX_MONTHS = 600
const CENT = 0.005

export function sortDebts(debts: PlanDebt[], strategy: DebtStrategy, order: string[] = []): PlanDebt[] {
  if (strategy === 'custom') {
    const place = (d: PlanDebt) => { const i = order.indexOf(d.id); return i < 0 ? order.length : i }
    return [...debts].sort((a, b) => place(a) - place(b))
  }
  return [...debts].sort((a, b) =>
    strategy === 'snowball'
      ? a.balance - b.balance || b.apr - a.apr
      : b.apr - a.apr || a.balance - b.balance
  )
}

/**
 * Month-by-month payoff with a fixed total budget: every debt gets its minimum and
 * whatever is left goes to the first debt in the order. When one is cleared its
 * payment rolls into the next. Interest accrues on what remains after paying.
 * `paidThisMonth` (debt id → amount) is discounted from the first month.
 */
export function simulatePlan(
  debts: PlanDebt[],
  budget: number,
  strategy: DebtStrategy,
  paidThisMonth: Record<string, number> = {},
  order: string[] = [],
): PlanResult {
  const ordered = sortDebts(debts.filter(d => d.balance > CENT && !d.skip), strategy, order)
  const result: PlanResult = {
    status: 'ok', order: ordered.map(d => d.id), months: [], payoffMonth: {}, totalInterest: 0,
  }
  if (!ordered.length) return { ...result, status: 'no-debt' }
  if (!(budget > 0)) return { ...result, status: 'no-budget' }

  const minimums = ordered.reduce((a, d) => a + Math.min(d.minPayment, d.balance), 0)
  if (budget + CENT < minimums) return { ...result, status: 'below-minimum' }

  const balance = new Map(ordered.map(d => [d.id, d.balance]))
  const alreadyPaid = Object.values(paidThisMonth).reduce((a, n) => a + n, 0)

  for (let index = 0; index < MAX_MONTHS; index++) {
    let left = index === 0 ? Math.max(0, budget - alreadyPaid) : budget
    const payments: Record<string, number> = {}
    const pay = (id: string, wanted: number) => {
      const amount = Math.min(wanted, balance.get(id)!, left)
      if (amount <= 0) return
      balance.set(id, balance.get(id)! - amount)
      payments[id] = (payments[id] ?? 0) + amount
      left -= amount
    }

    for (const d of ordered) {
      pay(d.id, index === 0 ? Math.max(0, d.minPayment - (paidThisMonth[d.id] ?? 0)) : d.minPayment)
    }
    for (const d of ordered) pay(d.id, left)

    let interest = 0
    for (const d of ordered) {
      const remaining = balance.get(d.id)!
      if (remaining <= CENT) {
        balance.set(d.id, 0)
        result.payoffMonth[d.id] ??= index
        continue
      }
      const accrued = remaining * d.apr / 1200
      balance.set(d.id, remaining + accrued)
      interest += accrued
    }

    const total = [...balance.values()].reduce((a, n) => a + n, 0)
    result.totalInterest += interest
    result.months.push({ index, payments, interest, balance: total })
    if (total <= CENT) return result
  }
  return { ...result, status: 'never', months: [], payoffMonth: {}, totalInterest: 0 }
}
