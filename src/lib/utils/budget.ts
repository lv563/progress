import type { SavingsGoal, SavingsTransaction } from '@/stores/finance.store'

const DAY = 86400000
const at = (day: string) => new Date(`${day}T12:00:00`)
const monthIndex = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1
const monthOf = (index: number) => `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`

export const money = (n: number) =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('es-MX', { maximumFractionDigits: 0 })}`
export const previousMonth = (day: string) => monthOf(monthIndex(day) - 1)
/** Days left in the month, counting today. */
export const daysLeft = (day: string) => {
  const d = at(day)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1
}

export interface GoalPlan {
  remaining: number
  saved: number             // deposits minus withdrawals this month
  needed: number | null     // per month to make the date
  perMonth: number          // what they chose, or what is needed
  leftThisMonth: number
  finish: string | null     // yyyy-MM at that pace
  overdue: boolean
}

export function goalPlan(goal: SavingsGoal, txs: Pick<SavingsTransaction, 'goalId' | 'type' | 'amount' | 'date'>[], today: string): GoalPlan {
  const month = today.slice(0, 7)
  const saved = txs.filter(t => t.goalId === goal.id && t.date.startsWith(month))
    .reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0)
  const already = Math.max(0, saved)
  const remaining = Math.max(0, goal.target - goal.current)
  const overdue = !!goal.deadline && goal.deadline < today && remaining > 0

  let needed: number | null = null
  if (goal.deadline && !overdue && remaining > 0) {
    // This month counts as a full payment once they saved in it; before that, count the time really left
    const months = already > 0
      ? monthIndex(goal.deadline) - monthIndex(today) + 1
      : Math.max(1, Math.round((at(goal.deadline).getTime() - at(today).getTime()) / DAY / 30.44))
    needed = Math.ceil((remaining + already) / months)
  }
  const perMonth = goal.monthly || needed || 0
  const leftThisMonth = Math.max(0, Math.min(remaining, perMonth - already))
  const finish = remaining > 0 && perMonth > 0
    ? monthOf(monthIndex(today) + Math.ceil((remaining - leftThisMonth) / perMonth))
    : null
  return { remaining, saved, needed, perMonth, leftThisMonth, finish, overdue }
}

/** What a goal takes from this month's income: the plan, or what they already put in if it was more. */
export const goalShare = (p: GoalPlan) => Math.max(0, p.saved, p.saved > 0 ? p.saved + p.leftThisMonth : p.leftThisMonth)

export function debtShare(balances: { balance: number; min: number }[], planned: number, paid: number) {
  const open = balances.filter(d => d.balance > 0)
  const total = open.reduce((a, d) => a + d.balance, 0)
  const minimum = open.reduce((a, d) => a + Math.min(d.min, d.balance), 0)
  return Math.max(paid, Math.min(total + paid, Math.max(planned, minimum)))
}
