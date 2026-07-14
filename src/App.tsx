import { useEffect, useMemo, useState } from 'react'
import { MobileNav } from './components/MobileNav'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { DashboardView } from './views/DashboardView'
import { ExpensesView } from './views/ExpensesView'
import { InvestmentsView } from './views/InvestmentsView'
import { ReportsView } from './views/ReportsView'
import { SettingsView } from './views/SettingsView'
import { useLocalStorage } from './hooks/useLocalStorage'
import { sumAmount, sumTotalValue } from './utils/totals'
import {
  currentMonthKey,
  getTransactionMonth,
  nextMonthKey,
  type MonthKey,
} from './utils/months'
import type { Transaction, View, YieldEntry } from './types'

const STORAGE_KEY = 'expense-tracker:transactions'
const ACTIVE_MONTH_KEY = 'expense-tracker:active-month'
const SALARY_KEY = 'expense-tracker:salary'
const LEGACY_EXPENSES_KEY = 'expense-tracker:expenses'

export default function App() {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(STORAGE_KEY, [])
  const [activeMonth, setActiveMonth] = useLocalStorage<MonthKey>(
    ACTIVE_MONTH_KEY,
    currentMonthKey(),
  )
  const [salary, setSalary] = useLocalStorage<number>(SALARY_KEY, 0)

  const [view, setView] = useState<View>('dashboard')
  const [selectedMonth, setSelectedMonth] = useState<MonthKey>(activeMonth)

  /* One-time migration from the previous schema. */
  useEffect(() => {
    if (transactions.length > 0) return
    try {
      const legacy = window.localStorage.getItem(LEGACY_EXPENSES_KEY)
      if (!legacy) return
      const parsed = JSON.parse(legacy) as Array<Omit<Transaction, 'kind'>>
      if (Array.isArray(parsed) && parsed.length > 0) {
        setTransactions(parsed.map((t) => ({ ...t, kind: 'expense' })))
        window.localStorage.removeItem(LEGACY_EXPENSES_KEY)
      }
    } catch {
      /* best effort */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const expenses = useMemo(
    () => transactions.filter((t) => t.kind === 'expense'),
    [transactions],
  )
  const investments = useMemo(
    () => transactions.filter((t) => t.kind === 'investment'),
    [transactions],
  )

  /* Both kinds belong to the month whose salary paid for them. */
  const expensesForSelectedMonth = useMemo(
    () => expenses.filter((t) => getTransactionMonth(t) === selectedMonth),
    [expenses, selectedMonth],
  )

  /* Applied in this month — comes out of this month's salary. */
  const investmentsForSelectedMonth = useMemo(
    () => investments.filter((t) => getTransactionMonth(t) === selectedMonth),
    [investments, selectedMonth],
  )

  /* Everything applied up to and including this month — the carteira carries over. */
  const investmentsToDate = useMemo(
    () => investments.filter((t) => getTransactionMonth(t) <= selectedMonth),
    [investments, selectedMonth],
  )

  const isMonthOpen = selectedMonth === activeMonth

  const totalExpenses = sumTotalValue(expensesForSelectedMonth)
  /* Principal only — the yields never came out of the salary. */
  const investedThisMonth = sumAmount(investmentsForSelectedMonth)
  /* The salary pays for what you spent AND what you put away. */
  const balance = salary - totalExpenses - investedThisMonth
  /* Accumulated invested balance: principal + yields, growing every month. */
  const investedToDate = sumTotalValue(investmentsToDate)

  /* New records are stamped with the open month so they stay grouped after it closes. */
  const addTransaction = (t: Transaction) => {
    setTransactions((prev) => [{ ...t, month: activeMonth }, ...prev])
  }

  const removeTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id))
  }

  const addYield = (id: string, amount: number) => {
    const entry: YieldEntry = {
      id: crypto.randomUUID(),
      amount,
      createdAt: new Date().toISOString(),
    }
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, yields: [...(t.yields ?? []), entry] } : t)),
    )
  }

  const closeMonth = () => {
    const next = nextMonthKey(activeMonth)
    setActiveMonth(next)
    setSelectedMonth(next)
  }

  const goToActiveMonth = () => setSelectedMonth(activeMonth)

  const newExpense = () => {
    setSelectedMonth(activeMonth)
    setView('despesas')
  }

  return (
    <div className="flex min-h-screen w-full bg-canvas">
      <Sidebar
        view={view}
        onNavigate={setView}
        salary={salary}
        balance={balance}
        invested={investedToDate}
      />

      <main className="flex-1 min-w-0 flex flex-col">
        <TopBar
          view={view}
          selectedMonth={selectedMonth}
          activeMonth={activeMonth}
          onSelectMonth={setSelectedMonth}
          onCloseMonth={closeMonth}
          onNewExpense={newExpense}
        />

        {/* pb leaves room for the fixed bottom nav on mobile */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-28 lg:pb-14">
          {view === 'dashboard' && (
            <DashboardView
              expenses={expensesForSelectedMonth}
              investments={investmentsToDate}
              investedThisMonth={investedThisMonth}
              salary={salary}
              balance={balance}
              onNavigate={setView}
            />
          )}

          {view === 'despesas' && (
            <ExpensesView
              expenses={expensesForSelectedMonth}
              selectedMonth={selectedMonth}
              activeMonth={activeMonth}
              isMonthOpen={isMonthOpen}
              onAdd={addTransaction}
              onRemove={removeTransaction}
              onGoToActiveMonth={goToActiveMonth}
            />
          )}

          {view === 'investimentos' && (
            <InvestmentsView
              investments={investmentsToDate}
              investedThisMonth={investedThisMonth}
              selectedMonth={selectedMonth}
              activeMonth={activeMonth}
              isMonthOpen={isMonthOpen}
              onAdd={addTransaction}
              onRemove={removeTransaction}
              onAddYield={addYield}
              onGoToActiveMonth={goToActiveMonth}
            />
          )}

          {view === 'relatorios' && (
            <ReportsView
              expensesForMonth={expensesForSelectedMonth}
              allExpenses={expenses}
              investedThisMonth={investedThisMonth}
              investedToDate={investedToDate}
              salary={salary}
              balance={balance}
              selectedMonth={selectedMonth}
            />
          )}

          {view === 'ajustes' && (
            <SettingsView
              salary={salary}
              balance={balance}
              investedThisMonth={investedThisMonth}
              investedToDate={investedToDate}
              selectedMonth={selectedMonth}
              allTransactions={transactions}
              onSaveSalary={setSalary}
            />
          )}
        </div>
      </main>

      <MobileNav view={view} onNavigate={setView} />
    </div>
  )
}
