import { useMemo, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { MoneyInput } from '../components/MoneyInput'
import type { Actions } from '../data/actions'
import {
  EMERGENCY_MONTHS,
  typicalMonthlyExpenses,
  goalProgress,
  type GoalProgress,
} from '../utils/finance'
import { formatCurrency, formatCurrencyShort, formatPercent } from '../utils/format'
import { formatMoneyInput, parseMoney } from '../utils/money'
import { formatMonthLabel } from '../utils/months'
import type { AppData, Goal } from '../types'

interface Props {
  data: AppData
  actions: Actions
}

const ghost =
  'press border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px] font-medium ' +
  'text-ink-muted bg-surface hover:text-ink hover:border-line-hover'

export function GoalsView({ data, actions }: Props) {
  const progress = useMemo(() => data.goals.map((g) => goalProgress(g, data)), [data])
  const emergency = progress.find((p) => p.goal.kind === 'emergency')
  const custom = progress.filter((p) => p.goal.kind === 'custom')
  const avg = useMemo(
    () => typicalMonthlyExpenses(data),
    [data],
  )
  const [editing, setEditing] = useState<Goal | null>(null)

  return (
    <div className="flex flex-col gap-4 max-w-[1120px] stagger">
      {emergency ? (
        <GoalCard p={emergency} actions={actions} highlight onEdit={setEditing} avg={avg} />
      ) : (
        <EmergencyInvite avg={avg} actions={actions} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start">
        <div className="flex flex-col gap-4">
          {custom.length === 0 ? (
            <div className="card p-5 sm:p-6">
              <EmptyState
                title="Nenhuma meta ainda"
                subtitle="Viagem, carro, troca de celular… Crie uma meta ao lado e acompanhe quanto falta."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-rows">
              {custom.map((p) => (
                <GoalCard key={p.goal.id} p={p} actions={actions} onEdit={setEditing} />
              ))}
            </div>
          )}
        </div>

        <GoalForm
          key={editing?.id ?? 'new'}
          editing={editing}
          activeMonth={data.settings.activeMonth}
          onCancel={() => setEditing(null)}
          onSave={(g) => {
            actions.saveGoal(g)
            setEditing(null)
          }}
        />
      </div>
    </div>
  )
}

function EmergencyInvite({ avg, actions }: { avg: number; actions: Actions }) {
  const [months, setMonths] = useState(EMERGENCY_MONTHS)
  return (
    <div className="card p-5 sm:p-6 border-money-invest-line bg-money-invest-soft">
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1">
          <h3 className="card-title">Reserva de emergência</h3>
          <p className="text-[13.5px] text-ink-muted mt-1.5 max-w-[560px]">
            É o primeiro objetivo recomendado: um valor guardado, fácil de resgatar, que cobre alguns
            meses de gastos se a renda parar.{' '}
            {avg > 0
              ? `Pela sua média de ${formatCurrencyShort(avg)}/mês, ${months} meses dão ${formatCurrencyShort(avg * months)}.`
              : 'A meta acompanha a sua média de gastos assim que houver despesas registradas.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            aria-label="Meses de gastos a cobrir"
            className="field !w-auto cursor-pointer"
          >
            {[3, 6, 9, 12].map((n) => (
              <option key={n} value={n}>
                {n} meses
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              actions.saveGoal({
                id: crypto.randomUUID(),
                name: 'Reserva de emergência',
                kind: 'emergency',
                months,
                target: avg > 0 ? avg * months : 0,
                createdAt: new Date().toISOString(),
              })
            }
            className="press bg-money-invest hover:bg-money-invest/90 text-white rounded-[11px] px-4 py-2.5 text-[13.5px] font-semibold whitespace-nowrap"
          >
            Criar reserva
          </button>
        </div>
      </div>
    </div>
  )
}

function GoalCard({
  p,
  actions,
  onEdit,
  highlight = false,
  avg,
}: {
  p: GoalProgress
  actions: Actions
  onEdit: (g: Goal) => void
  highlight?: boolean
  avg?: number
}) {
  const [saving, setSaving] = useState(false)
  const [value, setValue] = useState('')
  const parsed = parseMoney(value)
  const { goal, saved, target, ratio, perMonth, monthsLeft, done } = p
  const color = done ? 'rgb(var(--in))' : 'rgb(var(--invest))'

  const save = () => {
    if (!(parsed > 0)) return
    actions.addTransaction({
      id: crypto.randomUUID(),
      kind: 'investment',
      type: 'Renda Fixa',
      description: goal.name,
      amount: parsed,
      createdAt: new Date().toISOString(),
      goalId: goal.id,
    })
    setValue('')
    setSaving(false)
  }

  return (
    <div className={`card p-5 sm:p-6 ${highlight ? 'border-money-invest-line' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="card-title truncate">{goal.name}</h3>
          <p className="text-[12.5px] text-ink-faint mt-1">
            {goal.kind === 'emergency'
              ? `${goal.months ?? EMERGENCY_MONTHS} meses de gastos${avg ? ` · média ${formatCurrencyShort(avg)}/mês` : ''}`
              : goal.deadline
                ? `até ${formatMonthLabel(goal.deadline)}`
                : 'sem prazo'}
          </p>
        </div>
        <span
          className="text-[11px] font-semibold px-[9px] py-[3px] rounded-full whitespace-nowrap"
          style={{ color, background: done ? 'rgb(var(--in-soft))' : 'rgb(var(--invest-soft))' }}
        >
          {done ? 'concluída 🎉' : formatPercent(ratio * 100)}
        </span>
      </div>

      <div className="flex items-baseline gap-2 mt-4 tabular-nums">
        <span className="stat-value text-[24px]" style={{ color }}>
          {formatCurrencyShort(saved)}
        </span>
        <span className="text-[13px] text-ink-faint">de {formatCurrencyShort(target)}</span>
      </div>

      <div className="h-2.5 bg-track rounded-md overflow-hidden mt-2.5">
        <div
          className="bar-grow h-full w-full rounded-md origin-left transition-transform duration-300"
          style={{
            transform: `scaleX(${ratio})`,
            background: color,
            transitionTimingFunction: 'var(--ease-out)',
          }}
        />
      </div>

      <p className="text-[12.5px] text-ink-muted mt-2.5">
        {done
          ? 'Meta atingida. O dinheiro continua na carteira de investimentos.'
          : perMonth !== null
            ? monthsLeft === 0
              ? `O prazo passou. Faltam ${formatCurrencyShort(target - saved)}.`
              : `Guarde ${formatCurrency(perMonth)}/mês por ${monthsLeft} ${monthsLeft === 1 ? 'mês' : 'meses'} para chegar lá.`
            : target > 0
              ? `Faltam ${formatCurrencyShort(target - saved)}.`
              : 'Registre despesas para calcular o valor da reserva.'}
      </p>

      {saving ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
          onKeyDown={(e) => e.key === 'Escape' && setSaving(false)}
          className="flex gap-2 mt-4 animate-fade-up"
        >
          <MoneyInput
            autoFocus
            value={value}
            onChange={setValue}
            placeholder="Quanto guardar? R$"
            aria-label={`Valor para ${goal.name}`}
            className="field flex-1 !py-2"
          />
          <button
            type="submit"
            disabled={!(parsed > 0)}
            className="press bg-money-invest text-white rounded-[10px] px-4 text-[13px] font-semibold disabled:opacity-40"
          >
            Guardar
          </button>
          <button type="button" onClick={() => setSaving(false)} className={ghost}>
            ×
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            type="button"
            onClick={() => setSaving(true)}
            className="press bg-money-invest hover:bg-money-invest/90 text-white rounded-[10px] px-3.5 py-[7px] text-[12.5px] font-semibold"
          >
            + Guardar dinheiro
          </button>
          <button type="button" onClick={() => onEdit(goal)} className={ghost}>
            Editar
          </button>
          <button
            type="button"
            onClick={() => actions.removeGoal(goal.id)}
            className="press ml-auto text-[12.5px] font-medium text-ink-faint hover:text-money-out"
          >
            Remover
          </button>
        </div>
      )}
      <p className="text-[11.5px] text-ink-faint mt-3">
        O valor guardado vira um aporte em Investimentos e sai do saldo do mês aberto.
      </p>
    </div>
  )
}

function GoalForm({
  editing,
  activeMonth,
  onSave,
  onCancel,
}: {
  editing: Goal | null
  activeMonth: string
  onSave: (g: Goal) => void
  onCancel: () => void
}) {
  const isEmergency = editing?.kind === 'emergency'
  const [name, setName] = useState(editing?.name ?? '')
  const [target, setTarget] = useState(
    editing && editing.target > 0 && !isEmergency ? formatMoneyInput(editing.target) : '',
  )
  const [deadline, setDeadline] = useState(editing?.deadline ?? '')
  const [months, setMonths] = useState(editing?.months ?? EMERGENCY_MONTHS)

  const parsed = parseMoney(target)
  const canSave = name.trim().length > 0 && (isEmergency || parsed > 0)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!canSave) return
        onSave({
          id: editing?.id ?? crypto.randomUUID(),
          kind: editing?.kind ?? 'custom',
          name: name.trim(),
          target: isEmergency ? (editing?.target ?? 0) : parsed,
          ...(isEmergency ? { months } : {}),
          ...(deadline && !isEmergency ? { deadline } : {}),
          createdAt: editing?.createdAt ?? new Date().toISOString(),
        })
        if (!editing) {
          setName('')
          setTarget('')
          setDeadline('')
        }
      }}
      onKeyDown={(e) => e.key === 'Escape' && editing && onCancel()}
      className="card p-5 sm:p-6 lg:sticky lg:top-0"
    >
      <div className="flex items-baseline justify-between mb-[18px]">
        <h3 className="card-title">{editing ? 'Editar meta' : 'Nova meta'}</h3>
        {editing && (
          <button
            type="button"
            onClick={onCancel}
            className="press text-[12.5px] font-semibold text-ink-muted hover:text-ink"
          >
            Cancelar
          </button>
        )}
      </div>

      <label className="field-label" htmlFor="goal-name">
        Nome
      </label>
      <input
        id="goal-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ex: Viagem de férias"
        className="field"
      />

      {isEmergency ? (
        <>
          <label className="field-label mt-3.5" htmlFor="goal-months">
            Meses de gastos a cobrir
          </label>
          <select
            id="goal-months"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="field cursor-pointer"
          >
            {[3, 6, 9, 12].map((n) => (
              <option key={n} value={n}>
                {n} meses
              </option>
            ))}
          </select>
        </>
      ) : (
        <div className="flex gap-2.5 mt-3.5">
          <div className="flex-1 min-w-0">
            <label className="field-label" htmlFor="goal-target">
              Valor (R$)
            </label>
            <MoneyInput id="goal-target" value={target} onChange={setTarget} placeholder="0,00" />
          </div>
          <div className="flex-1 min-w-0">
            <label className="field-label" htmlFor="goal-deadline">
              Prazo (opcional)
            </label>
            <input
              id="goal-deadline"
              type="month"
              min={activeMonth}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="field"
            />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={!canSave}
        className="press w-full mt-5 bg-night hover:bg-night-hover text-white rounded-[11px] py-[13px]
                   text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {editing ? 'Salvar meta' : 'Criar meta'}
      </button>
    </form>
  )
}
