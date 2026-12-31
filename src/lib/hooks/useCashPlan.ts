import { useMemo } from 'react'
import { useFinanceStore } from '@/stores/finance.store'
import { simulateCash, type CashFacts } from '@/lib/utils/cashPlan'
import type { DebtStrategy, PlanDebt } from '@/lib/utils/debtPlan'
import { debtPayments } from '@/lib/utils/yearProgress'
import { localDate } from '@/lib/utils/localDate'

/** Debts as the plans read them, and the month-by-month plan with what is already recorded. */
export function useCashPlan() {
  const { debts, creditCards, transactions, fixedCharges, planItems, budgets, savingsGoals, savingsTransactions, cashPlan, debtPlan } = useFinanceStore()
  const month = localDate().slice(0, 7)

  return useMemo(() => {
    const all: PlanDebt[] = [
      ...debts.map(d => ({
        id: d.id, kind: 'debt' as const, name: d.name, balance: d.remaining, apr: d.apr ?? 0, minPayment: d.minPayment,
        loan: d.loan, fee: d.fee, dueDay: d.dueDay, start: d.start, payBy: d.payBy, skip: d.skip,
      })),
      ...creditCards.map(c => ({ id: c.id, kind: 'card' as const, name: c.name, balance: c.balance, apr: c.apr ?? 0, minPayment: c.minPayment ?? 0 })),
    ]
    const facts: CashFacts = {
      month, debts: {}, paid: new Set(),
      savings: savingsGoals.reduce((a, g) => a + g.current, 0),
      savedThisMonth: savingsTransactions.filter(t => t.date.startsWith(month)).reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0),
    }
    debtPayments(transactions).filter(t => t.date.startsWith(month)).forEach(t => {
      const p = facts.debts[t.debtId ?? 'other'] ??= { amount: 0, principal: 0 }
      p.amount += t.amount
      p.principal += t.principal ?? t.amount
    })
    transactions.forEach(t => {
      if (t.planKey?.startsWith(`${month}:`)) facts.paid.add(`item:${t.planKey.slice(8)}`)
      if (t.fixedChargeKey?.startsWith(`${month}:`)) facts.paid.add(`fixed:${t.fixedChargeKey.slice(8)}`)
    })
    const run = (u: { savingsPct?: number; strategy?: DebtStrategy } = {}) => simulateCash({
      config: { ...cashPlan, savingsPct: u.savingsPct ?? cashPlan.savingsPct }, debts: all, fixed: fixedCharges, items: planItems,
      limits: budgets.reduce((a, b) => a + b.limit, 0), strategy: u.strategy ?? debtPlan.strategy, order: debtPlan.order ?? [], facts,
    })
    const result = cashPlan.on ? run() : null
    // Null when the plan is off or has not started
    const current = result?.months[0].month === month ? result.months[0] : null
    const debtGoal = current
      ? current.out.reduce((a, l) => a + (l.type === 'debt' ? l.amount : 0), 0) + current.extra.reduce((a, x) => a + x.amount, 0)
      : 0
    return { all, result, run, month, facts, current, debtGoal }
  }, [debts, creditCards, transactions, fixedCharges, planItems, budgets, savingsGoals, savingsTransactions, cashPlan, debtPlan, month])
}
