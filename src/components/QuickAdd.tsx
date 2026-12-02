import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { MoneyInput } from './MoneyInput'
import { toast } from './Toast'
import type { Actions } from '../data/actions'
import { faturaMonth } from '../utils/cards'
import { activeCategories, categoryForType, categoryLabel, normalize, softOf } from '../utils/categories'
import { formatCurrency } from '../utils/format'
import { parseMoney } from '../utils/money'
import { formatMonthLabel } from '../utils/months'
import { PAYMENT_METHODS, isPaymentMethod, paymentInfo } from '../utils/payment'
import { lastUsed, suggestDescriptions } from '../utils/suggest'
import type { AppData, CreditCard, PaymentMethod, Transaction } from '../types'

/* ---------- shared with the full form in ExpensesView ---------- */

/* The last method used is the likeliest next one — remembered per device. */
export const METHOD_KEY = 'saldo:lastMethod'

export const lastMethod = (): PaymentMethod => {
  try {
    const v = window.localStorage.getItem(METHOD_KEY)
    return isPaymentMethod(v) ? v : 'pix'
  } catch {
    return 'pix'
  }
}

export const rememberMethod = (m: PaymentMethod) => {
  try {
    window.localStorage.setItem(METHOD_KEY, m)
  } catch {
    /* Private mode: the choice just isn't remembered. */
  }
}

/* 'YYYY-MM-DD' in local time — `toISOString` would shift the day in UTC-3. */
export const toDateInput = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/* Noon avoids the date drifting a day when the ISO string is read back. */
export const toISO = (dateInput: string): string => new Date(`${dateInput}T12:00:00`).toISOString()

/* A single (not split) expense. On a registered card it carries the month its fatura is due;
   otherwise `addTransaction` stamps the open month. */
export const buildExpense = (f: {
  description: string
  amount: number
  category: string
  method: PaymentMethod
  card?: CreditCard
  /* 'YYYY-MM-DD' */
  date: string
}): Transaction => ({
  id: crypto.randomUUID(),
  kind: 'expense',
  type: categoryLabel(f.category),
  description: f.description.trim(),
  amount: f.amount,
  createdAt: toISO(f.date),
  method: f.method,
  ...(f.card ? { cardId: f.card.id, month: faturaMonth(f.card, f.date) } : {}),
})

export function PaymentChips({
  value,
  onChange,
}: {
  value: PaymentMethod
  onChange: (m: PaymentMethod) => void
}) {
  return (
    <div role="radiogroup" aria-label="Forma de pagamento" className="flex flex-wrap gap-2">
      {PAYMENT_METHODS.map((m) => {
        const active = value === m.key
        return (
          <button
            key={m.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(m.key)}
            className="press flex items-center gap-1.5 rounded-[9px] px-3 py-[7px] text-[12.5px] border"
            style={{
              borderColor: active ? m.color : 'rgb(var(--line-strong))',
              background: active ? softOf(m.color) : 'rgb(var(--surface))',
              color: active ? m.color : 'rgb(var(--ink-muted))',
              fontWeight: active ? 600 : 500,
            }}
          >
            <span aria-hidden>{m.icon}</span>
            {m.label}
          </button>
        )
      })}
    </div>
  )
}

export function CategoryChips({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {activeCategories().map((c) => {
        const active = value === c.key
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onChange(c.key)}
            aria-pressed={active}
            className="press rounded-[9px] px-3 py-[7px] text-[12.5px] border"
            style={{
              borderColor: active ? c.color : 'rgb(var(--line-strong))',
              background: active ? c.soft : 'rgb(var(--surface))',
              color: active ? c.color : 'rgb(var(--ink-muted))',
              fontWeight: active ? 600 : 500,
            }}
          >
            {c.label}
          </button>
        )
      })}
    </div>
  )
}

export interface FillPatch {
  category?: string
  method?: PaymentMethod
  cardId?: string
}

type FillField = 'category' | 'method' | 'card'

/* Fills category / payment / card from the last expense with the same description, but never a
   field the user already chose by hand in this entry. */
export function useSmartFill(
  expenses: Transaction[],
  cards: CreditCard[],
  apply: (patch: FillPatch) => void,
) {
  const touched = useRef<Record<FillField, boolean>>({ category: false, method: false, card: false })
  /* Description already looked up, so blur → submit doesn't apply the same thing twice. */
  const resolved = useRef('')

  return {
    touch(field: FillField) {
      touched.current[field] = true
    },
    reset() {
      touched.current = { category: false, method: false, card: false }
      resolved.current = ''
    },
    /* Returns what it changed: a submit in the same tick can't wait for the state to update. */
    resolve(description: string): FillPatch {
      const key = normalize(description)
      if (!key || key === resolved.current) return {}
      resolved.current = key
      const last = lastUsed(expenses, description)
      if (!last) return {}

      const patch: FillPatch = {}
      if (!touched.current.category) {
        const cat = categoryForType(last.type)
        /* A category hidden since then has no chip to show as selected. */
        if (activeCategories().some((c) => c.key === cat.key)) patch.category = cat.key
      }
      if (!touched.current.method && last.method) patch.method = last.method
      if (!touched.current.card) {
        if (last.cardId && cards.some((c) => c.id === last.cardId)) patch.cardId = last.cardId
        else if (patch.method === 'credito') patch.cardId = ''
      }
      if (Object.keys(patch).length > 0) apply(patch)
      return patch
    },
  }
}

interface DescriptionFieldProps {
  id: string
  value: string
  onChange: (value: string) => void
  /* The description settled: a suggestion was picked or the field was left. */
  onResolve: (description: string) => void
  /* Where the suggestions come from */
  expenses: Transaction[]
  inputRef?: RefObject<HTMLInputElement>
  placeholder?: string
}

/* Description input that suggests what was typed before. Arrows + Enter or a tap pick one. */
export function DescriptionField({
  id,
  value,
  onChange,
  onResolve,
  expenses,
  inputRef,
  placeholder,
}: DescriptionFieldProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()

  const items = useMemo(() => {
    if (!open) return []
    const list = suggestDescriptions(expenses, value)
    /* Offering exactly what is already typed is noise. */
    const only = list.length === 1 && list[0] === value.trim()
    return only
      ? []
      : list.map((label) => {
          const last = lastUsed(expenses, label)
          const hint = last
            ? [categoryForType(last.type).label, last.method ? paymentInfo(last.method).label : '']
                .filter(Boolean)
                .join(' · ')
            : ''
          return { label, hint }
        })
  }, [open, expenses, value])
  const show = items.length > 0

  const pick = (label: string) => {
    onChange(label)
    setOpen(false)
    setActive(-1)
    onResolve(label)
  }

  return (
    <div className="relative">
      <input
        id={id}
        ref={inputRef}
        value={value}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="done"
        placeholder={placeholder}
        className="field"
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onBlur={() => {
          setOpen(false)
          setActive(-1)
          onResolve(value)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!show) {
              if (value.trim()) setOpen(true)
              return
            }
            e.preventDefault()
            const step = e.key === 'ArrowDown' ? 1 : -1
            setActive((a) => (a < 0 && step < 0 ? items.length - 1 : (a + step + items.length) % items.length))
          } else if (e.key === 'Enter' && show && active >= 0) {
            /* Enter picks the highlighted one instead of sending the form. */
            e.preventDefault()
            pick(items[active].label)
          } else if (e.key === 'Escape' && show) {
            /* First Esc only closes the list, not the dialog or the edit around it. */
            e.stopPropagation()
            setOpen(false)
            setActive(-1)
          }
        }}
      />
      {show && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Sugestões"
          className="absolute left-0 right-0 top-full mt-1 z-20 py-1 bg-surface border border-line-strong
                     rounded-[11px] shadow-[0_10px_30px_rgba(0,0,0,0.16)] overflow-hidden animate-fade-up"
        >
          {items.map((it, i) => (
            <li
              key={it.label}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              /* Keeps the focus in the input, so the tap isn't swallowed by its blur. */
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(it.label)}
              onMouseEnter={() => setActive(i)}
              className={`flex items-center justify-between gap-3 px-[13px] py-[10px] cursor-pointer text-sm ${
                i === active ? 'bg-subtle' : ''
              }`}
            >
              <span className="truncate">{it.label}</span>
              {it.hint && <span className="flex-none text-[11.5px] text-ink-faint">{it.hint}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- quick entry ---------- */

const EXIT_MS = 180

/* The sheet/backdrop/fab motion lives in index.css (.sheet-panel, .sheet-backdrop, .fab);
   EXIT_MS must match the exit duration there. */

const isTyping = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement &&
  (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)

interface Props {
  data: AppData
  actions: Actions
  open: boolean
  onOpenChange: (open: boolean) => void
  /* The full form is already on screen — no button, and "n" goes to that form instead. */
  hidden: boolean
  /* "Mais opções": take the user to the Despesas view */
  onMore: () => void
}

export function QuickAdd({ data, actions, open, onOpenChange, hidden, onMore }: Props) {
  /* Stays mounted through the exit animation. */
  const [mounted, setMounted] = useState(open)
  useEffect(() => {
    if (open) {
      setMounted(true)
      return
    }
    const t = window.setTimeout(() => setMounted(false), EXIT_MS)
    return () => window.clearTimeout(t)
  }, [open])

  /* "n" = nova despesa, from anywhere, as long as nobody is typing. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (open || isTyping(e.target) || document.querySelector('[aria-modal="true"]')) return
      /* Otherwise the "n" itself lands in the field that gets the focus. */
      e.preventDefault()
      if (hidden) document.getElementById('desc')?.focus()
      else onOpenChange(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, hidden, onOpenChange])

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        data-hidden={hidden || open}
        tabIndex={hidden || open ? -1 : 0}
        aria-hidden={hidden || open}
        aria-label="Nova despesa rápida"
        title="Nova despesa (atalho: N)"
        /* Above the fixed bottom nav on phones; the nav is hidden from lg up. */
        className="fab fixed z-30 right-4 bottom-[calc(76px+env(safe-area-inset-bottom))]
                   lg:right-8 lg:bottom-8 w-14 h-14 rounded-full bg-money-out hover:bg-money-out/90
                   text-white text-[28px] leading-none flex items-center justify-center
                   shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
      >
        <span aria-hidden className="-mt-0.5">
          +
        </span>
      </button>
      {mounted && (
        <Sheet
          data={data}
          actions={actions}
          closing={!open}
          onClose={() => onOpenChange(false)}
          onMore={onMore}
        />
      )}
    </>
  )
}

interface SheetProps {
  data: AppData
  actions: Actions
  closing: boolean
  onClose: () => void
  onMore: () => void
}

function Sheet({ data, actions, closing, onClose, onMore }: SheetProps) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState(() => {
    const list = activeCategories()
    return (list.find((c) => c.key === 'alimentacao') ?? list[0])?.key ?? 'outros'
  })
  const [method, setMethod] = useState<PaymentMethod>(lastMethod)
  const [cardId, setCardId] = useState('')
  const [shown, setShown] = useState(false)
  const panelRef = useRef<HTMLFormElement>(null)

  const cards = data.settings.cards ?? []
  const activeMonth = data.settings.activeMonth
  const expenses = useMemo(
    () => data.transactions.filter((t) => t.kind === 'expense'),
    [data.transactions],
  )
  const fill = useSmartFill(expenses, cards, (p) => {
    if (p.category !== undefined) setCategory(p.category)
    if (p.method !== undefined) setMethod(p.method)
    if (p.cardId !== undefined) setCardId(p.cardId)
  })

  const today = toDateInput(new Date())
  const card = method === 'credito' ? cards.find((c) => c.id === cardId) : undefined
  const targetMonth = card ? faturaMonth(card, today) : activeMonth
  const parsed = parseMoney(amount)
  const canSubmit = description.trim().length > 0 && parsed > 0

  /* One frame after mounting, so the entrance has a starting point to transition from. */
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  /* Focus goes in when it opens and back to where it was when it closes. */
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    panelRef.current?.querySelector<HTMLInputElement>('#qa-amount')?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      if (before?.isConnected) before.focus()
    }
  }, [])

  /* The phone keyboard covers the bottom of the layout viewport: follow the visible part. */
  const [box, setBox] = useState<CSSProperties>({})
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const sync = () => setBox({ top: vv.offsetTop, height: vv.height, bottom: 'auto' })
    sync()
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
    }
  }, [])

  const submit = () => {
    if (!canSubmit || closing) return
    /* Enter straight from the description: the lookup hasn't run on blur yet. */
    const filled = fill.resolve(description)
    const pay = filled.method ?? method
    const payCard =
      pay === 'credito' ? cards.find((c) => c.id === (filled.cardId ?? cardId)) : undefined
    rememberMethod(pay)
    const t = buildExpense({
      description,
      amount: parsed,
      category: filled.category ?? category,
      method: pay,
      card: payCard,
      date: today,
    })
    actions.addTransaction(t)
    /* A later fatura already gets its own toast from the action; this one would replace it. */
    if (!(t.month && t.month > activeMonth)) {
      toast(`Despesa registrada · ${formatCurrency(parsed)}`)
    }
    onClose()
  }

  const trapFocus = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const els = [
      ...panelRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input, select, [tabindex]:not([tabindex="-1"])',
      ),
    ]
    if (els.length === 0) return
    const first = els[0]
    const last = els[els.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const visible = shown && !closing

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center sm:p-6"
      style={box}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
        trapFocus(e)
      }}
    >
      <div
        className="sheet-backdrop absolute inset-0 bg-black/40"
        data-shown={visible}
        onClick={onClose}
        aria-hidden
      />
      <form
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qa-title"
        data-shown={visible}
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="sheet-panel relative w-full sm:max-w-[420px] max-h-full overflow-y-auto overscroll-contain
                   bg-surface border border-line rounded-t-[22px] sm:rounded-2xl
                   px-5 pt-3 sm:pt-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:pb-5
                   shadow-[0_-8px_40px_rgba(0,0,0,0.18)] sm:shadow-[0_20px_60px_rgba(0,0,0,0.25)]"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-track mx-auto mb-3" aria-hidden />
        <div className="flex items-center justify-between mb-4">
          <h2 id="qa-title" className="card-title">
            Nova despesa
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="press w-9 h-9 -mr-2 rounded-full text-xl leading-none text-ink-faint hover:text-ink hover:bg-track"
          >
            ×
          </button>
        </div>

        <label className="field-label" htmlFor="qa-amount">
          Valor (R$)
        </label>
        <MoneyInput
          id="qa-amount"
          value={amount}
          onChange={setAmount}
          placeholder="0,00"
          className="field !text-[22px] font-display font-semibold !py-[10px]"
        />

        <label className="field-label mt-3.5" htmlFor="qa-desc">
          Descrição
        </label>
        <DescriptionField
          id="qa-desc"
          value={description}
          onChange={setDescription}
          onResolve={fill.resolve}
          expenses={expenses}
          placeholder="Ex: Mercado da semana"
        />

        <label className="field-label mt-3.5">Categoria</label>
        <CategoryChips
          value={category}
          onChange={(k) => {
            fill.touch('category')
            setCategory(k)
          }}
        />

        <label className="field-label mt-3.5">Forma de pagamento</label>
        <PaymentChips
          value={method}
          onChange={(m) => {
            fill.touch('method')
            setMethod(m)
          }}
        />

        {method === 'credito' && cards.length > 0 && (
          <div className="mt-3">
            <label className="field-label" htmlFor="qa-card">
              Qual cartão
            </label>
            <select
              id="qa-card"
              value={cardId}
              onChange={(e) => {
                fill.touch('card')
                setCardId(e.target.value)
              }}
              className="field cursor-pointer"
            >
              <option value="">Outro cartão (sem fatura)</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {card && targetMonth > activeMonth && (
              <p className="text-[12px] text-ink-faint mt-1.5">
                Entra na fatura de {formatMonthLabel(targetMonth)}, que vence dia {card.dueDay}.
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="press w-full mt-5 bg-money-out hover:bg-money-out/90 text-white rounded-[11px] py-[13px]
                     text-sm font-semibold
                     disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-money-out"
        >
          Registrar despesa
        </button>
        <div className="flex items-center justify-between mt-3 text-[12.5px]">
          <span className="text-ink-faint">Entra em {formatMonthLabel(activeMonth)}</span>
          <button
            type="button"
            onClick={onMore}
            className="press font-semibold text-ink-muted hover:text-ink underline underline-offset-2"
          >
            Mais opções
          </button>
        </div>
      </form>
    </div>
  )
}
