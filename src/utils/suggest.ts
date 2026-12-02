import { normalize } from './categories'
import { paymentOf } from './payment'
import type { PaymentMethod, Transaction } from '../types'

const MONTH_MS = 30 * 24 * 60 * 60 * 1000

const timeOf = (t: Transaction): number => {
  const n = Date.parse(t.createdAt)
  return Number.isFinite(n) ? n : 0
}

const described = (t: Transaction): string =>
  t.kind === 'expense' ? (t.description ?? '').trim() : ''

/* Past descriptions that contain what was typed, ignoring accents and case.
   Each use counts less the older it is, so a habit from last week beats one from last year;
   matches at the start of a word come before matches in the middle of one. */
export const suggestDescriptions = (
  transactions: Transaction[],
  typed: string,
  limit = 5,
): string[] => {
  const q = normalize(typed)
  if (!q) return []

  const groups = new Map<string, { label: string; last: number; times: number[] }>()
  let newest = 0
  for (const t of transactions) {
    const d = described(t)
    if (!d) continue
    const key = normalize(d)
    if (!key.includes(q)) continue
    const at = timeOf(t)
    if (at > newest) newest = at
    const g = groups.get(key)
    if (!g) groups.set(key, { label: d, last: at, times: [at] })
    else {
      g.times.push(at)
      /* Show it the way it was written the last time. */
      if (at >= g.last) {
        g.last = at
        g.label = d
      }
    }
  }

  return [...groups.entries()]
    .map(([key, g]) => ({
      label: g.label,
      last: g.last,
      atWordStart: key.startsWith(q) || key.includes(` ${q}`),
      score: g.times.reduce((s, at) => s + 1 / (1 + (newest - at) / MONTH_MS), 0),
    }))
    .sort(
      (a, b) =>
        Number(b.atWordStart) - Number(a.atWordStart) ||
        b.score - a.score ||
        b.last - a.last ||
        a.label.localeCompare(b.label),
    )
    .slice(0, limit)
    .map((g) => g.label)
}

export interface LastUsed {
  /* Category label, as stored in Transaction.type */
  type: string
  method?: PaymentMethod
  cardId?: string
}

/* How the most recent expense with exactly this description (accents and case aside) was filed. */
export const lastUsed = (transactions: Transaction[], description: string): LastUsed | undefined => {
  const key = normalize(description)
  if (!key) return undefined
  let found: Transaction | undefined
  for (const t of transactions) {
    const d = described(t)
    if (!d || normalize(d) !== key) continue
    if (!found || timeOf(t) >= timeOf(found)) found = t
  }
  if (!found) return undefined
  return { type: found.type, method: paymentOf(found), cardId: found.cardId }
}
