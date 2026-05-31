import { useEffect, useMemo, useState } from 'react'
import { Header } from './components/Header'
import { Tabs } from './components/Tabs'
import { SummaryCard } from './components/SummaryCard'
import { CategoryChart } from './components/CategoryChart'
import { ExpenseForm } from './components/ExpenseForm'
import { ExpenseList } from './components/ExpenseList'
import { ExportButton } from './components/ExportButton'
import { MonthSwitcher } from './components/MonthSwitcher'
import { useLocalStorage } from './hooks/useLocalStorage'
import { sumTotalValue, sumYields } from './utils/totals'
import {
  currentMonthKey,
  formatMonthLabel,
  getTransactionMonth,
  nextMonthKey,
  type MonthKey,
} from './utils/months'
import type { Transaction, TransactionKind, YieldEntry } from './types'

const STORAGE_KEY = 'expense-tracker:transactions'
const ACTIVE_MONTH_KEY = 'expense-tracker:active-month'
const LEGACY_EXPENSES_KEY = 'expense-tracker:expenses'

interface TabConfig {
  formTitle: string
  typeLabel: string
  typePlaceholder: string
  totalLabel: string
  listTitle: string
  emptyMessage: string
  emptySubtitle: string
  countLabel: (n: number) => string
  exportPrefix: string
  suggestions: string[]
  chartTitle: string
}

const TAB_CONFIG: Record<TransactionKind, TabConfig> = {
  expense: {
    formTitle: 'Nova despesa',
    typeLabel: 'Tipo de despesa',
    typePlaceholder: 'Ex: Alimentação',
    totalLabel: 'Total gasto',
    listTitle: 'Despesas',
    emptyMessage: 'Nenhuma despesa registrada',
    emptySubtitle: 'Use o formulário acima para adicionar sua primeira despesa.',
    countLabel: (n) => `${n} ${n === 1 ? 'despesa neste mês' : 'despesas neste mês'}`,
    exportPrefix: 'despesas',
    suggestions: ['Alimentação', 'Transporte', 'Lazer', 'Moradia', 'Saúde', 'Educação', 'Itens'],
    chartTitle: 'Gastos por categoria',
  },
  investment: {
    formTitle: 'Novo investimento',
    typeLabel: 'Tipo de investimento',
    typePlaceholder: 'Ex: Ações',
    totalLabel: 'Total investido',
    listTitle: 'Investimentos',
    emptyMessage: 'Nenhum investimento registrado',
    emptySubtitle: 'Use o formulário acima para adicionar seu primeiro investimento.',
    countLabel: (n) => `${n} ${n === 1 ? 'investimento registrado' : 'investimentos registrados'}`,
    exportPrefix: 'investimentos',
    suggestions: ['Ações', 'Renda Fixa', 'Tesouro Direto', 'Fundos Imobiliários', 'Cripto', 'Crypto', 'Poupança'],
    chartTitle: 'Carteira por categoria',
  },
}

export default function App() {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(STORAGE_KEY, [])
  const [activeMonth, setActiveMonth] = useLocalStorage<MonthKey>(
    ACTIVE_MONTH_KEY,
    currentMonthKey(),
  )
  const [activeTab, setActiveTab] = useState<TransactionKind>('expense')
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

  /* Expenses for the currently selected month only — investments are cumulative */
  const expensesForSelectedMonth = useMemo(
    () => expenses.filter((t) => getTransactionMonth(t) === selectedMonth),
    [expenses, selectedMonth],
  )

  const isExpenseTab = activeTab === 'expense'
  const currentItems = isExpenseTab ? expensesForSelectedMonth : investments
  const config = TAB_CONFIG[activeTab]
  const isViewingActiveMonth = selectedMonth === activeMonth

  const total = useMemo(() => sumTotalValue(currentItems), [currentItems])
  const yieldsTotal = useMemo(
    () => (activeTab === 'investment' ? sumYields(currentItems) : undefined),
    [currentItems, activeTab],
  )

  const sortedItems = useMemo(
    () => [...currentItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [currentItems],
  )

  /* Stamp new expenses with the active month so they stay grouped after closing */
  const addTransaction = (t: Transaction) => {
    const stamped =
      t.kind === 'expense' ? { ...t, month: activeMonth } : t
    setTransactions((prev) => [stamped, ...prev])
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
      prev.map((t) =>
        t.id === id ? { ...t, yields: [...(t.yields ?? []), entry] } : t,
      ),
    )
  }

  const closeMonth = () => {
    const next = nextMonthKey(activeMonth)
    setActiveMonth(next)
    setSelectedMonth(next)
  }

  /* Contextual empty message for past months */
  const emptyMessage = isExpenseTab
    ? isViewingActiveMonth
      ? config.emptyMessage
      : `Nenhuma despesa em ${formatMonthLabel(selectedMonth)}`
    : config.emptyMessage

  const emptySubtitle = isExpenseTab && !isViewingActiveMonth
    ? 'Este mês está fechado.'
    : config.emptySubtitle

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Header />

        <Tabs
          active={activeTab}
          onChange={(kind) => {
            setActiveTab(kind)
            if (kind === 'expense') setSelectedMonth(activeMonth)
          }}
          counts={{ expense: expenses.length, investment: investments.length }}
        />

        {isExpenseTab && (
          <MonthSwitcher
            selectedMonth={selectedMonth}
            activeMonth={activeMonth}
            onSelect={setSelectedMonth}
            onCloseMonth={closeMonth}
          />
        )}

        <SummaryCard
          total={total}
          count={currentItems.length}
          totalLabel={config.totalLabel}
          countLabel={config.countLabel}
          yieldsTotal={yieldsTotal}
        />

        <CategoryChart items={currentItems} title={config.chartTitle} />

        {isExpenseTab && !isViewingActiveMonth ? (
          <div className="card mb-8 px-5 py-4 flex items-center gap-3 bg-amber/[0.04]">
            <div className="w-10 h-10 rounded-lg bg-amber/10 border border-amber/25 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                   stroke="#E0B583" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                   className="w-5 h-5">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-amber">
                {formatMonthLabel(selectedMonth)} está fechado
              </p>
              <p className="text-xs text-amber/60 mt-0.5">
                Volte para {formatMonthLabel(activeMonth)} para adicionar novas despesas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMonth(activeMonth)}
              className="ml-auto text-xs font-medium text-amber/80 hover:text-amber underline-offset-2 hover:underline transition-colors duration-150"
            >
              Ir para mês ativo
            </button>
          </div>
        ) : (
          <ExpenseForm
            kind={activeTab}
            title={config.formTitle}
            typeLabel={config.typeLabel}
            typePlaceholder={config.typePlaceholder}
            suggestions={config.suggestions}
            showDescription={isExpenseTab}
            onAdd={addTransaction}
          />
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-sm uppercase tracking-widest text-amber/60">Histórico</h2>
          <ExportButton items={currentItems} filenamePrefix={config.exportPrefix} />
        </div>

        <ExpenseList
          items={sortedItems}
          title={config.listTitle}
          emptyMessage={emptyMessage}
          emptySubtitle={emptySubtitle}
          onRemove={removeTransaction}
          onAddYield={activeTab === 'investment' ? addYield : undefined}
        />

        <footer className="mt-10 text-center text-xs text-amber/40">
          Dados armazenados localmente no seu navegador (localStorage).
        </footer>
      </div>
    </div>
  )
}
