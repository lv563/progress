import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { userStorage } from '@/lib/utils/userStorage'
import { useFinanceStore } from './finance.store'
import type { Currency, ParsedExpense } from '@/lib/utils/mailExpense'

/** An expense found in an email. The email itself is never saved. */
export interface MailExpense extends ParsedExpense {
  id: string          // Gmail message id, or paste-… when the text was pasted
  status: 'pending' | 'approved' | 'rejected'
}

interface MailExpensesStore {
  items: MailExpense[]
  currency: Currency
  lastScan: string | null
  setCurrency: (c: Currency) => void
  setLastScan: (iso: string) => void
  /** Adds the ones never seen before, whatever was decided about them. Returns how many. */
  addFound: (found: MailExpense[]) => number
  approve: (id: string, final: { amount: number; date: string; merchant: string; category: string }) => void
  reject: (id: string) => void
  restore: (id: string) => void
  _reset: () => void
}

const initial = { items: [] as MailExpense[], currency: 'DOP' as Currency, lastScan: null }

export const useMailExpensesStore = create<MailExpensesStore>()(
  persist(
    (set, get) => ({
      ...initial,
      setCurrency: (currency) => set({ currency }),
      setLastScan: (lastScan) => set({ lastScan }),
      addFound: (found) => {
        const seen = new Set(get().items.map(i => i.id))
        const fresh = found.filter(f => !seen.has(f.id))
        if (fresh.length) set(s => ({ items: [...s.items, ...fresh] }))
        return fresh.length
      },
      approve: (id, final) => {
        if (get().items.find(i => i.id === id)?.status !== 'pending') return
        const finance = useFinanceStore.getState()
        finance.addTransaction({
          type: 'expense', category: final.category, amount: final.amount, description: final.merchant, date: final.date,
          icon: finance.budgets.find(b => b.category === final.category)?.icon ?? '🧾', emailId: id,
        })
        set(s => ({ items: s.items.map(i => i.id === id ? { ...i, ...final, status: 'approved' } : i) }))
      },
      reject: (id) => set(s => ({ items: s.items.map(i => i.id === id ? { ...i, status: 'rejected' } : i) })),
      restore: (id) => set(s => ({ items: s.items.map(i => i.id === id && i.status === 'rejected' ? { ...i, status: 'pending' } : i) })),
      _reset: () => set(initial),
    }),
    { name: 'kingdom-mail-expenses', storage: userStorage }
  )
)
