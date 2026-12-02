import { billStatus } from '../../utils/finance'
import { formatDateShort } from '../../utils/format'
import type { Transaction } from '../../types'

const BILL_TONE = {
  paid: { text: 'paga', color: 'rgb(var(--in))', bg: 'rgb(var(--in-soft))' },
  overdue: { text: 'atrasada', color: 'rgb(var(--out))', bg: 'rgb(var(--out-soft))' },
  today: { text: 'vence hoje', color: 'rgb(var(--warn))', bg: 'color-mix(in srgb, rgb(var(--warn)) 16%, rgb(var(--surface)))' },
  soon: { text: '', color: 'rgb(var(--warn))', bg: 'color-mix(in srgb, rgb(var(--warn)) 16%, rgb(var(--surface)))' },
  later: { text: '', color: 'rgb(var(--ink-muted))', bg: 'rgb(var(--track))' },
} as const

/* A bill: shows when it's due and flips between "a pagar" and "paga" on tap. */
export function PaidToggle({
  t,
  today,
  onToggle,
}: {
  t: Transaction
  today: string
  onToggle: (id: string) => void
}) {
  const bill = billStatus(t, today)
  const tone = BILL_TONE[bill.status]
  const label = tone.text || `vence ${formatDateShort(`${t.dueDate}T12:00:00`)}`
  return (
    <button
      type="button"
      onClick={() => onToggle(t.id)}
      aria-pressed={!!t.paid}
      title={t.paid ? 'Marcar como não paga' : 'Marcar como paga'}
      className="press flex-none flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
      style={{ color: tone.color, background: tone.bg }}
    >
      <span
        className="w-3.5 h-3.5 rounded-full border-[1.5px] flex items-center justify-center text-[9px] leading-none"
        style={{ borderColor: tone.color, background: t.paid ? tone.color : 'transparent', color: 'rgb(var(--surface))' }}
      >
        {t.paid ? '✓' : ''}
      </span>
      {label}
    </button>
  )
}
