import { formatMoneyInput, parseMoney, sanitizeMoneyTyping } from '../utils/money'

interface Props {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onBlur?: () => void
  'aria-label'?: string
}

/* Text field with the decimal keypad on phones; tidies to '1.234,56' when you leave it. */
export function MoneyInput({ value, onChange, onBlur, className = 'field', ...rest }: Props) {
  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => onChange(sanitizeMoneyTyping(e.target.value))}
      onBlur={() => {
        const n = parseMoney(value)
        if (Number.isFinite(n)) onChange(formatMoneyInput(n))
        onBlur?.()
      }}
      className={`${className} tabular-nums`}
    />
  )
}
