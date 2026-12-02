import { useEffect, useState } from 'react'
import { MoneyInput } from '../../components/MoneyInput'
import { activeCategories, categoryForType } from '../../utils/categories'
import { formatCurrencyShort } from '../../utils/format'
import { formatMoneyInput, parseMoney } from '../../utils/money'
import { sectionHint, sectionTitle, type SettingsProps } from './shared'

function BudgetRow({
  categoryKey,
  limit,
  onSave,
}: {
  categoryKey: string
  limit: number
  onSave: (v: number) => void
}) {
  const cat = categoryForType(categoryKey)
  const [value, setValue] = useState(limit > 0 ? formatMoneyInput(limit) : '')
  useEffect(() => setValue(limit > 0 ? formatMoneyInput(limit) : ''), [limit])

  const commit = () => {
    const n = value.trim() === '' ? 0 : parseMoney(value)
    if (!Number.isFinite(n) || n === limit) return
    onSave(Math.max(0, n))
  }

  return (
    <label className="flex items-center gap-3">
      <span className="w-2.5 h-2.5 rounded-[3px] flex-none" style={{ background: cat.color }} />
      <span className="flex-1 text-sm">{cat.label}</span>
      <MoneyInput
        value={value}
        onChange={setValue}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
        placeholder="sem limite"
        aria-label={`Limite mensal de ${cat.label}`}
        className="field !w-[132px] !py-2 text-right"
      />
    </label>
  )
}

export function BudgetSection({ data, actions }: SettingsProps) {
  const total = Object.values(data.settings.budgets).reduce((s, v) => s + v, 0)
  return (
    <section className="card p-5 sm:p-[26px]">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={sectionTitle}>Orçamento por categoria</h3>
        {total > 0 && (
          <span className="text-[13px] text-ink-muted tabular-nums">{formatCurrencyShort(total)}/mês</span>
        )}
      </div>
      <p className={sectionHint}>
        Defina um limite mensal. O resumo avisa quando passar de 80% e quando estourar.
      </p>
      <div className="flex flex-col gap-2.5">
        {activeCategories().map((c) => (
          <BudgetRow
            key={c.key}
            categoryKey={c.key}
            limit={data.settings.budgets[c.key] ?? 0}
            onSave={(v) => actions.setBudget(c.key, v)}
          />
        ))}
      </div>
    </section>
  )
}
