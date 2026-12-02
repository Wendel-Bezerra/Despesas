import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Actions } from '../data/actions'
import { faturaMonth } from '../utils/cards'
import { activeCategories, categoryLabel, normalize } from '../utils/categories'
import { formatCurrency, formatDateShort } from '../utils/format'
import { formatMonthLabel } from '../utils/months'
import { guessCategory, parseStatement, type StatementRow } from '../utils/statement'
import { PAYMENT_METHODS, guessPayment } from '../utils/payment'
import type { AppData, PaymentMethod, Transaction } from '../types'

interface Row extends StatementRow {
  key: string
  include: boolean
  category: string
  duplicate: boolean
  /* '' = não informado */
  method: PaymentMethod | ''
}

interface Props {
  data: AppData
  actions: Actions
  onClose: () => void
}

/* Same day, same value, same text: almost certainly already registered. */
const fingerprint = (date: string, amount: number, description: string) =>
  `${date}|${amount.toFixed(2)}|${normalize(description)}`

/* Matches the .sheet-panel exit in index.css. */
const EXIT_MS = 180

export function ImportDialog({ data, actions, onClose: onClosed }: Props) {
  /* The parent unmounts this the moment it is told to close, so the exit plays first and the
     parent hears about it afterwards. */
  const [shown, setShown] = useState(false)
  const [closing, setClosing] = useState(false)
  const closeTimer = useRef<number>()
  const onClosedRef = useRef(onClosed)
  onClosedRef.current = onClosed
  const onClose = useCallback(() => {
    if (closeTimer.current !== undefined) return
    setClosing(true)
    closeTimer.current = window.setTimeout(() => onClosedRef.current(), EXIT_MS)
  }, [])

  /* One frame after mounting, so the entrance has a starting point to transition from. */
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true))
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(closeTimer.current)
    }
  }, [])
  const visible = shown && !closing

  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [income, setIncome] = useState(0)
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')
  const [cardId, setCardId] = useState('')
  const cards = data.settings.cards ?? []
  const card = cards.find((c) => c.id === cardId)
  const active = data.settings.activeMonth
  const categories = activeCategories()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const existing = useMemo(
    () =>
      new Set(
        data.transactions
          .filter((t) => t.kind === 'expense')
          .map((t) => fingerprint(t.createdAt.slice(0, 10), t.amount, t.description ?? '')),
      ),
    [data.transactions],
  )

  const load = async (file: File) => {
    setError('')
    setFileName(file.name)
    try {
      const parsed = parseStatement(await file.text(), file.name)
      const expenses = parsed.filter((r) => !r.isIncome)
      setIncome(parsed.length - expenses.length)
      setRows(
        expenses.map((r, i) => {
          const duplicate = existing.has(fingerprint(r.date, r.amount, r.description))
          return {
            ...r,
            key: `${i}`,
            include: !duplicate,
            category: guessCategory(r.description),
            duplicate,
            method: guessPayment(r.description) ?? '',
          }
        }),
      )
    } catch (err) {
      setRows(null)
      setError(err instanceof Error ? err.message : 'Não consegui ler o arquivo')
    }
  }

  /* Bank lines land in their own month (never after the open one); card lines in their fatura. */
  const monthFor = (date: string) => {
    if (card) return faturaMonth(card, date)
    const m = date.slice(0, 7)
    return m > active ? active : m
  }

  const chosen = rows?.filter((r) => r.include) ?? []
  const total = chosen.reduce((s, r) => s + r.amount, 0)
  const months = [...new Set(chosen.map((r) => monthFor(r.date)))].sort()

  const confirm = () => {
    /* A second Enter during the exit must not import the same rows twice. */
    if (closing) return
    const list: Transaction[] = chosen.map((r) => ({
      id: crypto.randomUUID(),
      kind: 'expense',
      type: categoryLabel(r.category),
      description: r.description,
      amount: r.amount,
      createdAt: new Date(`${r.date}T12:00:00`).toISOString(),
      month: monthFor(r.date),
      ...(card ? { cardId: card.id, method: 'credito' as const } : r.method ? { method: r.method } : {}),
    }))
    actions.importTransactions(list)
    onClose()
  }

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? null)

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="presentation"
    >
      <div
        className="sheet-backdrop absolute inset-0 bg-black/30"
        data-shown={visible}
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        data-shown={visible}
        className="sheet-panel relative card w-full sm:max-w-[760px] max-h-[92vh] sm:max-h-[85vh] flex flex-col rounded-b-none sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 p-5 sm:p-6 border-b border-line-soft">
          <div>
            <h3 id="import-title" className="card-title">
              Importar extrato
            </h3>
            <p className="text-[12.5px] text-ink-faint mt-1">
              CSV ou OFX do banco ou do cartão. Você revisa tudo antes de lançar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="press text-ink-faint hover:text-ink text-2xl leading-none px-1"
          >
            ×
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="press bg-night hover:bg-night-hover text-white rounded-[11px] px-4 py-2.5 text-[13.5px] font-semibold"
            >
              {fileName ? 'Trocar arquivo' : 'Escolher arquivo'}
            </button>
            <span className="text-[12.5px] text-ink-muted truncate flex-1">
              {fileName || 'Nenhum arquivo escolhido'}
            </span>
            {cards.length > 0 && (
              <select
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                aria-label="De onde é este extrato"
                className="field sm:!w-auto cursor-pointer"
              >
                <option value="">Extrato da conta</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    Fatura do cartão {c.name}
                  </option>
                ))}
              </select>
            )}
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.ofx,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void load(f)
                e.target.value = ''
              }}
            />
          </div>

          {error && <p className="text-[13px] text-money-out mt-4">{error}</p>}

          {rows && (
            <>
              <p className="text-[12.5px] text-ink-faint mt-4">
                {rows.length} gastos encontrados
                {income > 0 ? ` · ${income} entradas ignoradas (lance como renda extra se quiser)` : ''}
                {rows.some((r) => r.duplicate) ? ' · os já lançados vêm desmarcados' : ''}
              </p>
              <div className="flex flex-col mt-2">
                {rows.map((r) => (
                  <label
                    key={r.key}
                    className={`flex items-center gap-3 py-2 border-b border-line-soft last:border-0 ${
                      r.include ? '' : 'opacity-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={r.include}
                      onChange={(e) => update(r.key, { include: e.target.checked })}
                      className="w-4 h-4 accent-night flex-none"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] truncate">{r.description}</span>
                      <span className="block text-[11.5px] text-ink-faint">
                        {formatDateShort(`${r.date}T12:00:00`)}
                        {r.duplicate ? ' · parece já lançado' : ''}
                      </span>
                    </span>
                    <span className="flex flex-col sm:flex-row gap-1.5 flex-none">
                      <select
                        value={r.category}
                        onChange={(e) => update(r.key, { category: e.target.value })}
                        aria-label={`Categoria de ${r.description}`}
                        className="field !w-[124px] !py-1.5 !px-2 text-[12.5px] cursor-pointer"
                      >
                        {categories.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {!card && (
                        <select
                          value={r.method}
                          onChange={(e) => update(r.key, { method: e.target.value as PaymentMethod | '' })}
                          aria-label={`Forma de pagamento de ${r.description}`}
                          className="field !w-[124px] !py-1.5 !px-2 text-[12.5px] cursor-pointer"
                        >
                          <option value="">Pagamento?</option>
                          {PAYMENT_METHODS.map((m) => (
                            <option key={m.key} value={m.key}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums text-money-out w-[88px] text-right">
                      −{formatCurrency(r.amount)}
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>

        {rows && (
          <div className="p-4 sm:px-6 border-t border-line-soft flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-[12.5px] text-ink-muted flex-1">
              {chosen.length} lançamentos · {formatCurrency(total)}
              {months.length > 0 &&
                ` · em ${months.map((m) => formatMonthLabel(m)).join(', ')}`}
            </span>
            <button
              type="button"
              onClick={confirm}
              disabled={chosen.length === 0}
              className="press bg-money-out hover:bg-money-out/90 text-white rounded-[11px] px-5 py-2.5 text-[13.5px] font-semibold disabled:opacity-40"
            >
              Importar {chosen.length}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

