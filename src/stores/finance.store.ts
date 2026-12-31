import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import { localDate } from '@/lib/utils/localDate'
import type { DebtStrategy } from '@/lib/utils/debtPlan'
import { amountIn, loanCharges, withChange, type CashPlanConfig, type PlanChange, type PlanFile, type PlanItem } from '@/lib/utils/cashPlan'

export type TransactionType = 'income' | 'expense'
export type SavingsTxType   = 'deposit' | 'withdrawal'
export type PaymentMethod   = 'cash' | 'credit'

export interface Transaction {
  id: string
  type: TransactionType
  category: string
  amount: number
  description: string
  date: string
  icon: string
  paymentMethod?: PaymentMethod
  creditCardId?: string
  budgetPaymentKey?: string
  fixedChargeKey?: string
  /** Debt or credit card this payment was applied to */
  debtId?: string
  /** Part of a loan payment that lowered the debt; the rest was interest and charges */
  principal?: number
  /** `${month}:${id}` of the plan income or expense it settles */
  planKey?: string
  /** Email it was approved from */
  emailId?: string
}

export interface SavingsTransaction {
  id: string
  goalId: string
  type: SavingsTxType
  amount: number
  description: string
  date: string
}

export interface Budget {
  category: string
  limit: number
  icon: string
  color: string
}

export interface SavingsGoal {
  id: string
  name: string
  target: number
  current: number
  icon: string
  color: string
  deadline?: string
  /** What they decided to put in each month */
  monthly?: number
}

export interface CreditCard {
  id: string
  name: string
  limit: number
  balance: number
  color: string
  apr?: number          // annual interest rate, %
  minPayment?: number
}

export interface Debt {
  id: string
  name: string
  icon: string
  totalOriginal: number
  remaining: number
  minPayment: number
  color: string
  dueDay?: number
  deadline?: string
  note?: string
  apr?: number          // annual interest rate, %
  /** Fixed-payment loan: each payment covers interest and charges first */
  loan?: boolean
  fee?: number          // insurance and charges inside the payment
  start?: string        // first month it gets paid, yyyy-MM
  payBy?: string        // month it gets paid in full, yyyy-MM
  skip?: boolean        // left out of the plan
}

export interface DebtPlanConfig {
  strategy: DebtStrategy
  monthlyBudget: number   // total per month for all debts
  order?: string[]        // debt ids, for the custom strategy
}

export interface FixedCharge {
  id: string
  creditCardId?: string
  name: string
  amount: number
  icon: string
  billingDay?: number
  paymentMethod?: 'cash' | 'credit'
  changes?: PlanChange[]
}

export interface FinancialConfig {
  monthlyIncome: number
  fixedExpenses: number
  autoSavings: number
  safetyZone: number
  creditCardLimit: number
}

const DEFAULT_CONFIG: FinancialConfig = {
  monthlyIncome: 0,
  fixedExpenses: 0,
  autoSavings: 0,
  safetyZone: 5000,
  creditCardLimit: 0,
}

const DEFAULT_DEBT_PLAN: DebtPlanConfig = { strategy: 'snowball', monthlyBudget: 0 }

const DEFAULT_CASH_PLAN: CashPlanConfig = { on: false, start: '', savingsPct: 20, usdRate: 1 }

const DEFAULT_BUDGETS: Budget[] = [
  { category: 'Alimentación',    limit: 0, icon: '🍽️', color: '#F59E0B' },
  { category: 'Transporte',      limit: 0, icon: '🚗',  color: '#06B6D4' },
  { category: 'Vivienda',        limit: 0, icon: '🏠',  color: '#10B981' },
  { category: 'Entretenimiento', limit: 0, icon: '🎬',  color: '#EC4899' },
  { category: 'Educación',       limit: 0, icon: '📚',  color: '#7C3AED' },
  { category: 'Salud',           limit: 0, icon: '💊',  color: '#EF4444' },
  { category: 'Compras',         limit: 0, icon: '🛍️', color: '#F97316' },
  { category: 'Otros',           limit: 0, icon: '📦',  color: '#9CA3AF' },
]

interface FinanceStore {
  transactions: Transaction[]
  savingsTransactions: SavingsTransaction[]
  budgets: Budget[]
  savingsGoals: SavingsGoal[]
  creditCards: CreditCard[]
  debts: Debt[]
  config: FinancialConfig
  fixedCharges: FixedCharge[]
  debtPlan: DebtPlanConfig
  planItems: PlanItem[]
  cashPlan: CashPlanConfig

  updateCashPlan: (updates: Partial<CashPlanConfig>) => void
  addPlanItem: (i: Omit<PlanItem, 'id'>) => void
  updatePlanItem: (id: string, updates: Partial<PlanItem>) => void
  removePlanItem: (id: string) => void
  /** Record it as received or paid this month, or undo it */
  togglePlanItem: (id: string) => void
  changePlanAmount: (type: 'item' | 'fixed', id: string, change: PlanChange) => void
  importPlan: (plan: PlanFile) => void

  updateDebtPlan: (updates: Partial<DebtPlanConfig>) => void

  addTransaction: (t: Omit<Transaction, 'id'>) => void
  removeTransaction: (id: string) => void

  addCreditCard: (c: Omit<CreditCard, 'id'>) => void
  updateCreditCard: (id: string, updates: Partial<CreditCard>) => void
  removeCreditCard: (id: string) => void
  payCard: (id: string, amount: number, date?: string) => void

  addDebt: (d: Omit<Debt, 'id'>) => void
  updateDebt: (id: string, updates: Partial<Debt>) => void
  removeDebt: (id: string) => void
  payDebt: (id: string, amount: number, note?: string, date?: string) => void

  updateConfig: (updates: Partial<FinancialConfig>) => void

  addFixedCharge: (c: Omit<FixedCharge, 'id'>) => void
  removeFixedCharge: (id: string) => void
  updateFixedCharge: (id: string, updates: Partial<FixedCharge>) => void
  isFixedChargePaid: (id: string, month?: string) => boolean
  payFixedCharge: (id: string) => void
  unpayFixedCharge: (id: string) => void
  getCardFixedCharges: (cardId: string) => FixedCharge[]

  isBudgetPaid: (category: string, month?: string) => boolean
  markBudgetPaid: (category: string, amount?: number) => void
  unmarkBudgetPaid: (category: string) => void

  addSavingsGoal: (g: Omit<SavingsGoal, 'id'>) => void
  updateSavingsGoal: (id: string, updates: Partial<Omit<SavingsGoal, 'id' | 'current'>>) => void
  removeSavingsGoal: (id: string) => void
  addSavingsTransaction: (t: Omit<SavingsTransaction, 'id'>) => void
  removeSavingsTransaction: (id: string) => void
  getGoalTransactions: (goalId: string) => SavingsTransaction[]

  addBudget: (b: Budget) => void
  updateBudget: (category: string, limit: number) => void
  removeBudget: (category: string) => void

  getMonthlyIncome: (month?: string) => number
  getMonthlyExpenses: (month?: string) => number
  getMonthlyBalance: (month?: string) => number
  getExpensesByCategory: (month?: string) => Record<string, number>
  getSpentOnCategory: (category: string, month?: string) => number
  getCreditExpenses: (month?: string) => number
  getCashExpenses: (month?: string) => number
  getMonthlySavings: (month?: string) => number
  getTotalDebt: () => number
  getAvailableMoney: () => number
  getDaysMoneyWillLast: () => number
  getProjectedEndBalance: () => number
  getFinancialScore: () => number

  _reset: () => void
}

const currentMonth = () => localDate().slice(0, 7)
const today        = () => localDate()
const genId        = () => Math.random().toString(36).slice(2, 9)

export const useFinanceStore = create<FinanceStore>()(
  persist(
    (set, get) => ({
      transactions: [],
      savingsTransactions: [],
      budgets: DEFAULT_BUDGETS,
      savingsGoals: [],
      creditCards: [],
      debts: [],
      config: DEFAULT_CONFIG,
      fixedCharges: [],
      debtPlan: DEFAULT_DEBT_PLAN,
      planItems: [],
      cashPlan: DEFAULT_CASH_PLAN,

      updateCashPlan: (updates) => set(s => ({ cashPlan: { ...s.cashPlan, ...updates } })),
      addPlanItem: (i) => set(s => ({ planItems: [...s.planItems, { ...i, id: genId() }] })),
      updatePlanItem: (id, updates) => set(s => ({ planItems: s.planItems.map(i => i.id === id ? { ...i, ...updates } : i) })),
      removePlanItem: (id) => set(s => ({ planItems: s.planItems.filter(i => i.id !== id) })),
      togglePlanItem: (id) => set(s => {
        const item = s.planItems.find(i => i.id === id)
        if (!item) return {}
        const planKey = `${currentMonth()}:${id}`
        if (s.transactions.some(t => t.planKey === planKey)) return { transactions: s.transactions.filter(t => t.planKey !== planKey) }
        const amount = Math.round(amountIn(item, currentMonth()) * (item.usd ? s.cashPlan.usdRate : 1) * 100) / 100
        return {
          transactions: [{
            id: genId(), type: item.kind === 'in' ? 'income' as const : 'expense' as const, category: item.kind === 'in' ? item.category ?? 'Otros' : 'Fijo',
            amount, description: item.name, date: today(), icon: item.kind === 'in' ? '💵' : '📌', planKey,
          }, ...s.transactions],
        }
      }),
      changePlanAmount: (type, id, change) => set(s => type === 'item'
        ? { planItems: s.planItems.map(i => i.id === id ? { ...i, changes: withChange(i.changes, change) } : i) }
        : { fixedCharges: s.fixedCharges.map(c => c.id === id ? { ...c, changes: withChange(c.changes, change) } : c) }),
      // Same name means the same debt or bill: it is updated, never duplicated
      importPlan: (plan) => set(s => {
        const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
        const debts = [...s.debts], fixedCharges = [...s.fixedCharges], planItems = [...s.planItems], order: string[] = []
        for (const d of plan.debts) {
          const i = debts.findIndex(x => same(x.name, d.name))
          const data = {
            totalOriginal: d.original, remaining: d.balance, minPayment: d.payment ?? 0, apr: d.apr, loan: d.loan, fee: d.fee,
            dueDay: d.dueDay, start: d.start, payBy: d.payBy, skip: d.skip,
          }
          if (i >= 0) debts[i] = { ...debts[i], ...data }
          else debts.push({ id: genId(), name: d.name, icon: '💳', color: 'var(--brand)', ...data })
          order.push((i >= 0 ? debts[i] : debts.at(-1)!).id)
        }
        for (const f of plan.fixed) {
          const i = fixedCharges.findIndex(x => same(x.name, f.name))
          if (i >= 0) fixedCharges[i] = { ...fixedCharges[i], amount: f.amount, billingDay: f.day, changes: undefined }
          else fixedCharges.push({ id: genId(), name: f.name, amount: f.amount, icon: '📌', billingDay: f.day, paymentMethod: 'cash' })
        }
        for (const x of plan.items) {
          const i = planItems.findIndex(y => y.kind === x.kind && same(y.name, x.name))
          if (i >= 0) planItems[i] = { ...x, id: planItems[i].id }
          else planItems.push({ ...x, id: genId() })
        }
        return {
          debts, fixedCharges, planItems, debtPlan: { ...s.debtPlan, strategy: 'custom', order },
          cashPlan: { ...s.cashPlan, on: true, start: plan.start, savingsPct: plan.savingsPct, usdRate: plan.usdRate },
        }
      }),

      updateDebtPlan: (updates) => set(s => ({ debtPlan: { ...s.debtPlan, ...updates } })),

      _reset: () => set({
        transactions: [], savingsTransactions: [], budgets: DEFAULT_BUDGETS,
        savingsGoals: [], creditCards: [], debts: [], config: DEFAULT_CONFIG, fixedCharges: [],
        debtPlan: DEFAULT_DEBT_PLAN, planItems: [], cashPlan: DEFAULT_CASH_PLAN,
      }),

      addTransaction: (t) => set(s => ({ transactions: [{ ...t, id: genId() }, ...s.transactions] })),
      // Deleting a debt payment gives the amount back to the debt it was applied to
      removeTransaction: (id) => set(s => {
        const tx = s.transactions.find(t => t.id === id)
        const transactions = s.transactions.filter(t => t.id !== id)
        if (!tx?.debtId) return { transactions }
        const amount = tx.principal ?? tx.amount
        return {
          transactions,
          debts: s.debts.map(d => d.id === tx.debtId ? { ...d, remaining: d.remaining + amount } : d),
          creditCards: s.creditCards.map(c => c.id === tx.debtId ? { ...c, balance: c.balance + amount } : c),
        }
      }),

      addCreditCard: (c) => set(s => ({ creditCards: [...s.creditCards, { ...c, id: genId() }] })),
      updateCreditCard: (id, updates) => set(s => ({
        creditCards: s.creditCards.map(c => c.id === id ? { ...c, ...updates } : c),
      })),
      removeCreditCard: (id) => set(s => ({ creditCards: s.creditCards.filter(c => c.id !== id) })),
      payCard: (id, requested, date) => {
        const card = get().creditCards.find(c => c.id === id)
        if (!card) return
        const amount = Math.min(requested, card.balance)
        if (!(amount > 0)) return
        set(s => ({
          creditCards: s.creditCards.map(c => c.id === id ? { ...c, balance: Math.max(0, c.balance - amount) } : c),
          transactions: [{
            id: genId(), type: 'expense', category: 'Deuda', amount,
            description: `Pago tarjeta — ${card.name}`, date: date || today(), icon: '💳', debtId: id,
          }, ...s.transactions],
        }))
      },

      addDebt: (d) => set(s => ({ debts: [...s.debts, { ...d, id: genId() }] })),
      updateDebt: (id, updates) => set(s => ({
        debts: s.debts.map(d => d.id === id ? { ...d, ...updates } : d),
      })),
      removeDebt: (id) => set(s => ({ debts: s.debts.filter(d => d.id !== id) })),
      payDebt: (id, requested, note, date) => {
        const debt = get().debts.find(d => d.id === id)
        if (!debt) return
        const month = (date || today()).slice(0, 7)
        const before = get().transactions.filter(t => t.debtId === id && t.date.startsWith(month))
          .reduce((a, t) => ({ amount: a.amount + t.amount, principal: a.principal + (t.principal ?? t.amount) }), { amount: 0, principal: 0 })
        const charges = debt.loan ? loanCharges({ balance: debt.remaining, apr: debt.apr ?? 0, fee: debt.fee }, before) : 0
        // Never record more than what is owed
        const amount = Math.min(requested, debt.remaining + charges)
        if (!(amount > 0)) return
        const principal = Math.max(0, amount - charges)
        set(s => ({
          debts: s.debts.map(d => d.id === id ? { ...d, remaining: Math.max(0, d.remaining - principal) } : d),
          transactions: [{
            id: genId(), type: 'expense', category: 'Deuda', amount,
            description: note ? `${debt.name} — ${note}` : `Abono — ${debt.name}`,
            date: date || today(), icon: '💳', debtId: id, ...(debt.loan && { principal }),
          }, ...s.transactions],
        }))
      },

      updateConfig: (updates) => set(s => ({ config: { ...s.config, ...updates } })),

      addFixedCharge: (c) => set(s => ({ fixedCharges: [...s.fixedCharges, { ...c, id: genId() }] })),
      // Payments already recorded are real expenses: they stay in the history
      removeFixedCharge: (id) => set(s => ({ fixedCharges: s.fixedCharges.filter(c => c.id !== id) })),
      updateFixedCharge: (id, updates) => set(s => ({
        fixedCharges: s.fixedCharges.map(c => c.id === id ? { ...c, ...updates } : c),
      })),
      isFixedChargePaid: (id, month) => {
        const key = `${month ?? currentMonth()}:${id}`
        return get().transactions.some(t => t.fixedChargeKey === key)
      },
      payFixedCharge: (id) => {
        const charge = get().fixedCharges.find(c => c.id === id)
        if (!charge) return
        const key = `${currentMonth()}:${id}`
        if (get().transactions.some(t => t.fixedChargeKey === key)) return
        const isCash = charge.paymentMethod === 'cash'
        set(s => ({
          transactions: [{
            id: genId(), type: 'expense', category: 'Fijo',
            amount: amountIn(charge, currentMonth()), description: `${charge.icon} ${charge.name}`,
            date: today(), icon: charge.icon,
            paymentMethod: isCash ? 'cash' : 'credit',
            ...(isCash ? {} : { creditCardId: charge.creditCardId }),
            fixedChargeKey: key,
          }, ...s.transactions],
          creditCards: isCash ? s.creditCards : s.creditCards.map(c =>
            c.id === charge.creditCardId ? { ...c, balance: c.balance + amountIn(charge, currentMonth()) } : c
          ),
        }))
      },
      unpayFixedCharge: (id) => {
        const key = `${currentMonth()}:${id}`
        const tx = get().transactions.find(t => t.fixedChargeKey === key)
        if (!tx) return
        const charge = get().fixedCharges.find(c => c.id === id)
        set(s => ({
          transactions: s.transactions.filter(t => t.fixedChargeKey !== key),
          creditCards: charge ? s.creditCards.map(c =>
            c.id === charge.creditCardId ? { ...c, balance: Math.max(0, c.balance - tx.amount) } : c
          ) : s.creditCards,
        }))
      },
      getCardFixedCharges: (cardId) => get().fixedCharges.filter(c => c.creditCardId === cardId),

      isBudgetPaid: (category, month) => {
        const key = `${month ?? currentMonth()}:${category}`
        return get().transactions.some(t => t.budgetPaymentKey === key)
      },
      markBudgetPaid: (category, amount) => {
        const budget = get().budgets.find(b => b.category === category)
        if (!budget) return
        const month = currentMonth()
        const key = `${month}:${category}`
        if (get().transactions.some(t => t.budgetPaymentKey === key)) return
        set(s => ({
          transactions: [{
            id: genId(), type: 'expense', category, amount: amount ?? budget.limit,
            description: `${budget.icon} Pago — ${category}`, date: today(), icon: budget.icon,
            budgetPaymentKey: key,
          }, ...s.transactions],
        }))
      },
      unmarkBudgetPaid: (category) => {
        const key = `${currentMonth()}:${category}`
        set(s => ({ transactions: s.transactions.filter(t => t.budgetPaymentKey !== key) }))
      },

      addSavingsGoal: (g) => set(s => ({ savingsGoals: [...s.savingsGoals, { ...g, id: genId() }] })),
      updateSavingsGoal: (id, updates) => set(s => ({
        savingsGoals: s.savingsGoals.map(g => g.id === id ? { ...g, ...updates } : g),
      })),
      removeSavingsGoal: (id) => set(s => ({
        savingsGoals: s.savingsGoals.filter(g => g.id !== id),
        savingsTransactions: s.savingsTransactions.filter(t => t.goalId !== id),
      })),
      addSavingsTransaction: (t) => {
        const id = genId()
        set(s => {
          const delta = t.type === 'deposit' ? t.amount : -t.amount
          return {
            savingsTransactions: [{ ...t, id }, ...s.savingsTransactions],
            savingsGoals: s.savingsGoals.map(g =>
              g.id === t.goalId ? { ...g, current: Math.max(0, g.current + delta) } : g
            ),
          }
        })
      },
      removeSavingsTransaction: (id) => {
        const tx = get().savingsTransactions.find(t => t.id === id)
        if (!tx) return
        const delta = tx.type === 'deposit' ? -tx.amount : tx.amount
        set(s => ({
          savingsTransactions: s.savingsTransactions.filter(t => t.id !== id),
          savingsGoals: s.savingsGoals.map(g =>
            g.id === tx.goalId ? { ...g, current: Math.max(0, g.current + delta) } : g
          ),
        }))
      },
      getGoalTransactions: (goalId) => get().savingsTransactions.filter(t => t.goalId === goalId),

      addBudget: (b) => set(s => ({ budgets: [...s.budgets, b] })),
      updateBudget: (category, limit) => set(s => ({
        budgets: s.budgets.map(b => b.category === category ? { ...b, limit } : b),
      })),
      removeBudget: (category) => set(s => ({ budgets: s.budgets.filter(b => b.category !== category) })),

      getMonthlyIncome: (month) => {
        const m = month ?? currentMonth()
        return get().transactions.filter(t => t.type === 'income' && t.date.startsWith(m)).reduce((a, t) => a + t.amount, 0)
      },
      getMonthlyExpenses: (month) => {
        const m = month ?? currentMonth()
        return get().transactions.filter(t => t.type === 'expense' && t.date.startsWith(m)).reduce((a, t) => a + t.amount, 0)
      },
      getMonthlyBalance: (month) => get().getMonthlyIncome(month) - get().getMonthlyExpenses(month),
      getExpensesByCategory: (month) => {
        const m = month ?? currentMonth()
        return get().transactions
          .filter(t => t.type === 'expense' && t.date.startsWith(m))
          .reduce((acc, t) => { acc[t.category] = (acc[t.category] ?? 0) + t.amount; return acc }, {} as Record<string, number>)
      },
      getSpentOnCategory: (category, month) => {
        const m = month ?? currentMonth()
        return get().transactions
          .filter(t => t.type === 'expense' && t.category === category && t.date.startsWith(m))
          .reduce((a, t) => a + t.amount, 0)
      },
      getCreditExpenses: (month) => {
        const m = month ?? currentMonth()
        return get().transactions
          .filter(t => t.type === 'expense' && t.paymentMethod === 'credit' && t.date.startsWith(m))
          .reduce((a, t) => a + t.amount, 0)
      },
      getCashExpenses: (month) => {
        const m = month ?? currentMonth()
        return get().transactions
          .filter(t => t.type === 'expense' && t.paymentMethod !== 'credit' && t.date.startsWith(m))
          .reduce((a, t) => a + t.amount, 0)
      },
      getMonthlySavings: (month) => {
        const m = month ?? currentMonth()
        return get().savingsTransactions.filter(t => t.date.startsWith(m)).reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0)
      },
      getTotalDebt: () =>
        get().debts.reduce((a, d) => a + d.remaining, 0) +
        get().creditCards.reduce((a, c) => a + c.balance, 0),

      getAvailableMoney: () => {
        const { config, debts } = get()
        const minPayments = debts.reduce((a, d) => a + d.minPayment, 0)
        return config.monthlyIncome - config.fixedExpenses - minPayments - config.autoSavings
      },

      getDaysMoneyWillLast: () => {
        const day = new Date().getDate()
        if (day === 0) return 30
        const expenses = get().getMonthlyExpenses()
        const income = get().getMonthlyIncome() || get().config.monthlyIncome
        if (expenses === 0 || income === 0) return 30
        const currentBalance = income - expenses
        if (currentBalance <= 0) return 0
        const dailyBurn = expenses / day
        if (dailyBurn === 0) return 30
        return Math.max(0, Math.round(currentBalance / dailyBurn))
      },

      getProjectedEndBalance: () => {
        const now = new Date()
        const day = now.getDate()
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
        const expenses = get().getMonthlyExpenses()
        const income = get().getMonthlyIncome() || get().config.monthlyIncome
        if (day === 0 || expenses === 0) return income
        const projected = (expenses / day) * daysInMonth
        return income - projected
      },

      getFinancialScore: () => {
        const income = get().config.monthlyIncome || get().getMonthlyIncome()
        if (income === 0) return 0
        const expenses = get().getMonthlyExpenses()
        const savingsRate = Math.max(0, (income - expenses) / income)
        const savingsScore = Math.min(40, savingsRate * 200)
        const budgets = get().budgets
        const over = budgets.filter(b => b.limit > 0 && get().getSpentOnCategory(b.category) > b.limit).length
        const budgetScore = budgets.length > 0 ? ((budgets.length - over) / budgets.length) * 30 : 15
        const totalDebt = get().getTotalDebt()
        const debtRatio = Math.min(1, totalDebt / (income * 6))
        const debtScore = (1 - debtRatio) * 30
        return Math.min(100, Math.max(0, Math.round(savingsScore + budgetScore + debtScore)))
      },
    }),
    { name: 'kingdom-finance', storage: userStorage }
  )
)
