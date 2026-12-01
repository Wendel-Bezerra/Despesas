import { useMemo, useRef, useState } from 'react'
import { LoginScreen } from './components/LoginScreen'
import { MobileNav } from './components/MobileNav'
import { Sidebar } from './components/Sidebar'
import { Toaster } from './components/Toast'
import { TopBar } from './components/TopBar'
import { createActions } from './data/actions'
import { changesFor, hasContent } from './data/changes'
import { readLocalData } from './data/localRepository'
import type { Repository } from './data/repository'
import { useRepoState, useSession, type CloudUser } from './data/useSession'
import { registerCategories } from './utils/categories'
import { summarizeMonth } from './utils/finance'
import { DashboardView } from './views/DashboardView'
import { ExpensesView } from './views/ExpensesView'
import { GoalsView } from './views/GoalsView'
import { InvestmentsView } from './views/InvestmentsView'
import { ReportsView } from './views/ReportsView'
import { SettingsView } from './views/SettingsView'
import type { AppData, MonthKey, View } from './types'

export default function App() {
  const session = useSession()
  return (
    <>
      {session.status === 'loading' && <Splash />}
      {session.status === 'signed-out' && <LoginScreen />}
      {session.status === 'ready' && <Main repo={session.repo} user={session.user} />}
      <Toaster />
    </>
  )
}

function Splash() {
  return (
    <div className="min-h-screen grid place-items-center text-sm text-ink-faint animate-fade-up">
      Carregando…
    </div>
  )
}

function Main({ repo, user }: { repo: Repository; user?: CloudUser }) {
  const state = useRepoState(repo)
  if (!state?.ready) return <Splash />
  return (
    <Shell
      repo={repo}
      user={user}
      data={state.data}
      synced={state.synced}
      pendingWrites={state.pendingWrites}
    />
  )
}

interface ShellProps {
  repo: Repository
  user?: CloudUser
  data: AppData
  synced: boolean
  pendingWrites: boolean
}

function Shell({ repo, user, data, synced, pendingWrites }: ShellProps) {
  /* Before any child renders: every categoryForType below sees the user's categories. */
  registerCategories(data.settings.customCategories, data.settings.hiddenCategories)
  const dataRef = useRef(data)
  dataRef.current = data
  const actions = useMemo(() => createActions(repo, () => dataRef.current), [repo])

  const [view, setView] = useState<View>('dashboard')
  /* null = follow the open month, so closing a month moves the view along with it. */
  const [pickedMonth, setPickedMonth] = useState<MonthKey | null>(null)

  const activeMonth = data.settings.activeMonth
  const selectedMonth = pickedMonth ?? activeMonth
  const isMonthOpen = selectedMonth === activeMonth
  const summary = useMemo(() => summarizeMonth(data, selectedMonth), [data, selectedMonth])
  const activeSummary = useMemo(() => summarizeMonth(data, activeMonth), [data, activeMonth])

  const expenses = useMemo(() => data.transactions.filter((t) => t.kind === 'expense'), [data])

  /* Cloud is empty but this browser still has the old local data — offer to move it. */
  const localToImport = useMemo(() => {
    if (repo.mode !== 'cloud' || !synced || hasContent(data)) return null
    const local = readLocalData()
    return local && hasContent(local) ? local : null
  }, [repo.mode, synced, data])

  const selectMonth = (m: MonthKey) => setPickedMonth(m === activeMonth ? null : m)
  const goToActiveMonth = () => setPickedMonth(null)

  return (
    <div className="flex min-h-screen w-full bg-canvas">
      <Sidebar
        view={view}
        onNavigate={setView}
        income={summary.income}
        balance={summary.balance}
        invested={summary.investedToDate}
      />

      <main className="flex-1 min-w-0 flex flex-col">
        <TopBar
          view={view}
          selectedMonth={selectedMonth}
          activeMonth={activeMonth}
          onSelectMonth={selectMonth}
          onCloseMonth={actions.closeMonth}
          onNewExpense={() => {
            goToActiveMonth()
            setView('despesas')
          }}
        />

        {/* pb leaves room for the fixed bottom nav on mobile */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-28 lg:pb-14">
          {localToImport && (
            <div className="card max-w-[1120px] mb-4 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-3 border-money-invest-line bg-money-invest-soft animate-fade-up">
              <div className="flex-1 text-[13.5px]">
                <div className="font-semibold">Encontramos dados salvos neste navegador</div>
                <div className="text-ink-muted mt-0.5">
                  {localToImport.transactions.length} lançamentos. Envie para a nuvem para vê-los
                  em qualquer aparelho.
                </div>
              </div>
              <button
                type="button"
                onClick={() => repo.apply(changesFor(localToImport))}
                className="press bg-money-invest hover:bg-money-invest/90 text-white rounded-[11px] px-4 py-2.5 text-[13.5px] font-semibold"
              >
                Enviar para a nuvem
              </button>
            </div>
          )}

          {view === 'dashboard' && (
            <DashboardView
              data={data}
              selectedMonth={selectedMonth}
              summary={summary}
              isMonthOpen={isMonthOpen}
              actions={actions}
              onNavigate={setView}
            />
          )}

          {view === 'despesas' && (
            <ExpensesView
              data={data}
              expenses={summary.expenses}
              budgets={data.settings.budgets}
              selectedMonth={selectedMonth}
              activeMonth={activeMonth}
              isMonthOpen={isMonthOpen}
              actions={actions}
              onGoToActiveMonth={goToActiveMonth}
            />
          )}

          {view === 'investimentos' && (
            <InvestmentsView
              investments={summary.investmentsToDate}
              investedThisMonth={summary.investedThisMonth}
              goals={data.goals}
              selectedMonth={selectedMonth}
              activeMonth={activeMonth}
              isMonthOpen={isMonthOpen}
              actions={actions}
              onGoToActiveMonth={goToActiveMonth}
            />
          )}

          {view === 'metas' && <GoalsView data={data} actions={actions} />}

          {view === 'relatorios' && (
            <ReportsView
              data={data}
              summary={summary}
              allExpenses={expenses}
              selectedMonth={selectedMonth}
            />
          )}

          {view === 'ajustes' && (
            <SettingsView
              data={data}
              activeSummary={activeSummary}
              actions={actions}
              mode={repo.mode}
              user={user}
              synced={synced}
              pendingWrites={pendingWrites}
            />
          )}
        </div>
      </main>

      <MobileNav view={view} onNavigate={setView} />
    </div>
  )
}
