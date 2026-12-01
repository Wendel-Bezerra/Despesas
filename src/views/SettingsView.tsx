import { useEffect, useRef, useState } from 'react'
import { AppearanceSection } from '../components/AppearanceSection'
import { CardSection } from '../components/CardSection'
import { CategorySection } from '../components/CategorySection'
import { ExportButton } from '../components/ExportButton'
import { MoneyInput } from '../components/MoneyInput'
import { toast } from '../components/Toast'
import type { Actions } from '../data/actions'
import { parseBackup, serializeBackup } from '../data/backup'
import { loadCloud } from '../data/config'
import type { CloudUser } from '../data/useSession'
import { activeCategories, categoryForType, categoryLabel } from '../utils/categories'
import { downloadFile } from '../utils/export'
import type { MonthSummary } from '../utils/finance'
import { formatCurrencyShort } from '../utils/format'
import { formatMoneyInput, parseMoney } from '../utils/money'
import { formatMonthLabel } from '../utils/months'
import { PAYMENT_METHODS, paymentInfo } from '../utils/payment'
import type { AppData, PaymentMethod } from '../types'

interface Props {
  data: AppData
  activeSummary: MonthSummary
  actions: Actions
  mode: 'local' | 'cloud'
  user?: CloudUser
  synced: boolean
  pendingWrites: boolean
}

const sectionTitle = 'font-display text-[17px] font-semibold'
const sectionHint = 'text-[13.5px] text-ink-muted mt-1.5 mb-5'
const ghostButton =
  'press border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px] font-medium ' +
  'text-ink-muted bg-surface hover:text-ink hover:border-line-hover'

export function SettingsView(props: Props) {
  return (
    <div className="max-w-[640px] flex flex-col gap-4 animate-fade-up">
      <IncomeSection {...props} />
      <RecurringSection {...props} />
      <CardSection settings={props.data.settings} actions={props.actions} />
      <CategorySection settings={props.data.settings} actions={props.actions} />
      <BudgetSection {...props} />
      <AppearanceSection />
      <DataSection {...props} />
    </div>
  )
}

function IncomeSection({ data, activeSummary, actions }: Props) {
  const month = data.settings.activeMonth
  const salary = activeSummary.salary
  const [value, setValue] = useState(salary > 0 ? formatMoneyInput(salary) : '')
  const [saved, setSaved] = useState(false)
  const [extraDesc, setExtraDesc] = useState('')
  const [extraAmount, setExtraAmount] = useState('')

  /* Reflect an external change (another device, a fresh load) without clobbering typing. */
  useEffect(() => {
    setValue(salary > 0 ? formatMoneyInput(salary) : '')
  }, [salary])

  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 1800)
    return () => clearTimeout(t)
  }, [saved])

  const parsed = parseMoney(value)
  const canSave = Number.isFinite(parsed) && parsed >= 0
  const extraParsed = parseMoney(extraAmount)
  const canAddExtra = extraDesc.trim().length > 0 && extraParsed > 0
  const extras = data.months[month]?.extras ?? []

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className={sectionTitle}>Renda de {formatMonthLabel(month)}</h3>
      <p className={sectionHint}>
        O salário vale para este mês e os próximos. Meses já fechados guardam o valor da época.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!canSave) return
          actions.saveSalary(parsed)
          setSaved(true)
        }}
      >
        <label className="field-label" htmlFor="salary">
          Salário (R$)
        </label>
        <div className="flex gap-2.5">
          <MoneyInput
            id="salary"
            value={value}
            onChange={setValue}
            placeholder="0,00"
            className="field flex-1 !py-[13px] text-[15px]"
          />
          <button
            type="submit"
            disabled={!canSave}
            className="press bg-money-in hover:bg-money-in/90 text-white rounded-[11px] px-[22px] py-[13px]
                       text-sm font-semibold whitespace-nowrap min-w-[96px]
                       disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-in"
          >
            {/* key swap re-runs the blur-in so the label change reads as one motion */}
            <span key={saved ? 'saved' : 'idle'} className="swap-in inline-block">
              {saved ? 'Salvo ✓' : 'Salvar'}
            </span>
          </button>
        </div>
      </form>

      <div className="mt-6">
        <div className="field-label">Rendas extras deste mês</div>
        {extras.length > 0 && (
          <div className="flex flex-col mb-2.5">
            {extras.map((e) => (
              <div key={e.id} className="flex items-center gap-3 py-2 border-b border-line-soft last:border-0">
                <span className="flex-1 text-sm truncate">{e.description}</span>
                <span className="text-sm font-semibold text-money-in tabular-nums">
                  +{formatCurrencyShort(e.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => actions.removeExtraIncome(e.id)}
                  aria-label={`Remover ${e.description}`}
                  className="press text-ink-ghost hover:text-money-out text-lg leading-none px-1.5"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!canAddExtra) return
            actions.addExtraIncome(extraDesc.trim(), extraParsed)
            setExtraDesc('')
            setExtraAmount('')
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            value={extraDesc}
            onChange={(e) => setExtraDesc(e.target.value)}
            placeholder="Ex: 13º, freela, reembolso"
            aria-label="Descrição da renda extra"
            className="field sm:flex-[1.4]"
          />
          <MoneyInput
            value={extraAmount}
            onChange={setExtraAmount}
            placeholder="R$"
            aria-label="Valor da renda extra"
            className="field sm:flex-1"
          />
          <button type="submit" disabled={!canAddExtra} className={`${ghostButton} disabled:opacity-40`}>
            Adicionar
          </button>
        </form>
      </div>

      <div className="mt-6 px-[18px] py-4 bg-subtle rounded-xl flex justify-between items-center gap-3">
        <div>
          <div className="text-[12.5px] text-ink-muted">Saldo livre de {formatMonthLabel(month)}</div>
          <div className="text-xs text-ink-faint mt-0.5">Renda − despesas − investimentos</div>
        </div>
        <span
          className="font-display font-semibold text-[22px] tabular-nums"
          style={{ color: activeSummary.balance >= 0 ? 'rgb(var(--in))' : 'rgb(var(--out))' }}
        >
          {formatCurrencyShort(activeSummary.balance)}
        </span>
      </div>
    </section>
  )
}

function RecurringSection({ data, actions }: Props) {
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('moradia')
  const [dueDay, setDueDay] = useState('')
  const [method, setMethod] = useState<PaymentMethod | ''>('')
  const [launchNow, setLaunchNow] = useState(true)
  const month = data.settings.activeMonth
  const applied = new Set(data.months[month]?.recurringApplied ?? [])

  const parsed = parseMoney(amount)
  const canAdd = description.trim().length > 0 && parsed > 0
  const total = data.recurring.filter((r) => r.active).reduce((s, r) => s + r.amount, 0)

  return (
    <section className="card p-5 sm:p-[26px]">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={sectionTitle}>Despesas fixas</h3>
        {total > 0 && (
          <span className="text-[13px] text-money-out font-semibold tabular-nums">
            {formatCurrencyShort(total)}/mês
          </span>
        )}
      </div>
      <p className={sectionHint}>
        Aluguel, internet, assinaturas… São lançadas sozinhas toda vez que um mês abre. Com o dia de
        vencimento, viram contas a pagar no Resumo.
      </p>

      {data.recurring.length > 0 && (
        <div className="flex flex-col mb-4">
          {data.recurring.map((r) => {
            const cat = categoryForType(r.type)
            return (
              <div key={r.id} className="flex items-center gap-3 py-2.5 border-b border-line-soft last:border-0">
                <span
                  className="w-8 h-8 rounded-[10px] flex-none flex items-center justify-center text-sm"
                  style={{ background: cat.soft, color: cat.color, opacity: r.active ? 1 : 0.45 }}
                >
                  {cat.icon}
                </span>
                <div className={`flex-1 min-w-0 ${r.active ? '' : 'opacity-50'}`}>
                  <div className="text-sm font-medium truncate">{r.description}</div>
                  <div className="text-xs text-ink-faint">
                    {cat.label}
                    {r.method ? ` · ${paymentInfo(r.method).label}` : ''}
                    {r.dueDay ? ` · vence dia ${r.dueDay}` : ''}
                    {r.active && applied.has(r.id) ? ' · lançada neste mês' : ''}
                    {!r.active ? ' · pausada' : ''}
                  </div>
                </div>
                <span className="text-sm font-semibold tabular-nums">{formatCurrencyShort(r.amount)}</span>
                <button
                  type="button"
                  onClick={() => actions.saveRecurring({ ...r, active: !r.active }, false)}
                  className={ghostButton}
                >
                  {r.active ? 'Pausar' : 'Retomar'}
                </button>
                <button
                  type="button"
                  onClick={() => actions.removeRecurring(r.id)}
                  aria-label={`Remover ${r.description}`}
                  className="press text-ink-ghost hover:text-money-out text-lg leading-none px-1.5"
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!canAdd) return
          actions.saveRecurring(
            {
              id: crypto.randomUUID(),
              description: description.trim(),
              type: categoryLabel(category),
              amount: parsed,
              active: true,
              createdAt: new Date().toISOString(),
              ...(Number(dueDay) >= 1 ? { dueDay: Math.min(31, Number(dueDay)) } : {}),
              ...(method ? { method } : {}),
            },
            launchNow,
          )
          setDescription('')
          setAmount('')
          setDueDay('')
        }}
        className="flex flex-col gap-2"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Aluguel"
            aria-label="Descrição da despesa fixa"
            className="field sm:flex-[1.4]"
          />
          <MoneyInput
            value={amount}
            onChange={setAmount}
            placeholder="R$"
            aria-label="Valor mensal"
            className="field sm:flex-1"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Categoria"
            className="field sm:flex-1 cursor-pointer"
          >
            {activeCategories().map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod | '')}
            aria-label="Forma de pagamento (opcional)"
            className="field sm:!w-[124px] cursor-pointer"
          >
            <option value="">Pagamento</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            inputMode="numeric"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
            placeholder="Vence dia"
            aria-label="Dia de vencimento (opcional)"
            title="Opcional: com o dia de vencimento, a despesa vira uma conta a pagar"
            className="field sm:!w-[104px]"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-[13px] text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={launchNow}
              onChange={(e) => setLaunchNow(e.target.checked)}
              className="w-4 h-4 accent-night"
            />
            Lançar também em {formatMonthLabel(month)}
          </label>
          <button type="submit" disabled={!canAdd} className={`${ghostButton} disabled:opacity-40`}>
            Adicionar
          </button>
        </div>
      </form>
    </section>
  )
}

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

function BudgetSection({ data, actions }: Props) {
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

function DataSection({ data, actions, mode, user, synced, pendingWrites }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmRestore, setConfirmRestore] = useState<AppData | null>(null)

  const status =
    mode === 'local'
      ? { dot: 'rgb(var(--ink-ghost))', text: 'Somente neste navegador' }
      : pendingWrites
        ? { dot: '#ef8f4a', text: synced ? 'Enviando alterações…' : 'Sem internet — salvo no aparelho, envia ao reconectar' }
        : synced
          ? { dot: 'rgb(var(--in-bright))', text: 'Sincronizado na nuvem' }
          : { dot: '#ef8f4a', text: 'Sem internet — mostrando a cópia do aparelho' }

  const onFile = async (file: File) => {
    try {
      setConfirmRestore(parseBackup(await file.text()))
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Arquivo inválido', { tone: 'error' })
    }
  }

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className={sectionTitle}>Seus dados</h3>
      <div className="flex items-center gap-2 mt-2 text-[13.5px]">
        <span className="w-2 h-2 rounded-full flex-none" style={{ background: status.dot }} />
        <span>{status.text}</span>
      </div>
      {user && <p className="text-[12.5px] text-ink-faint mt-1">Conectado como {user.email}</p>}
      {mode === 'local' && (
        <p className="text-[12.5px] text-ink-faint mt-1">
          Configure o Firebase (veja o README) para acessar de qualquer aparelho.
        </p>
      )}

      <div className="mt-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13.5px] text-ink-muted">
            {data.transactions.length}{' '}
            {data.transactions.length === 1 ? 'lançamento' : 'lançamentos'} · planilha
          </span>
          <ExportButton items={data.transactions} filenamePrefix="saldo-lancamentos" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13.5px] text-ink-muted">Backup completo (renda, fixas, orçamento)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  serializeBackup(data),
                  `saldo-backup-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json;charset=utf-8',
                )
              }
              className={ghostButton}
            >
              Baixar
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className={ghostButton}>
              Restaurar
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void onFile(f)
                e.target.value = ''
              }}
            />
          </div>
        </div>
      </div>

      {confirmRestore && (
        <div className="mt-4 p-4 rounded-xl bg-money-out-soft border border-money-out-line animate-fade-up">
          <p className="text-[13.5px]">
            Substituir tudo por este backup ({confirmRestore.transactions.length} lançamentos)? Os
            dados atuais serão apagados.
          </p>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                actions.replaceAll(confirmRestore)
                setConfirmRestore(null)
                toast('Backup restaurado')
              }}
              className="press bg-money-out hover:bg-money-out/90 text-white rounded-[9px] px-3 py-[7px] text-[12.5px] font-semibold"
            >
              Substituir
            </button>
            <button type="button" onClick={() => setConfirmRestore(null)} className={ghostButton}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {mode === 'cloud' && (
        <button
          type="button"
          onClick={() => void loadCloud().then((c) => c.signOutCloud())}
          className="press mt-5 text-[13px] font-medium text-ink-muted hover:text-money-out"
        >
          Sair da conta
        </button>
      )}
    </section>
  )
}
