/* Form pieces shared by the quick entry sheet and the full form in ExpensesView. */
import { useId, useMemo, useRef, useState, type RefObject } from 'react'
import { activeCategories, categoryForType, normalize, softOf } from '../utils/categories'
import { PAYMENT_METHODS, paymentInfo } from '../utils/payment'
import { lastUsed, suggestDescriptions } from '../utils/suggest'
import type { CreditCard, PaymentMethod, Transaction } from '../types'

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
