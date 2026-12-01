import { normalize } from './categories'
import { getTotalValue } from './totals'
import type { Transaction } from '../types'

/* Options offered in the "novo investimento" select. */
export const INVESTMENT_TYPES = [
  'Renda Fixa',
  'Tesouro Direto',
  'Ações',
  'Fundos Imobiliários',
  'Cripto',
  'Poupança',
] as const

const COLORS: Record<string, string> = {
  'renda fixa': 'rgb(var(--invest))',
  'tesouro direto': '#3aa0d9',
  tesouro: '#3aa0d9',
  acoes: '#6a5ae0',
  'fundos imobiliarios': '#2bb0a0',
  fiis: '#2bb0a0',
  cripto: '#e0894f',
  crypto: '#e0894f',
  poupanca: '#8a94a6',
}

const FALLBACK = 'rgb(var(--invest))'

export const investmentColor = (type: string): string =>
  COLORS[normalize(type)] ?? FALLBACK

/*
  What the next turn of the month will credit: the rate applied to what the investment is worth now
  (applied + earlier yields − withdrawals), so yields compound. Rounded to cents, as a bank would.
*/
export const nextYield = (t: Transaction): number => {
  const value = getTotalValue(t)
  if (!t.rate || t.rate <= 0 || value <= 0) return 0
  return Math.round(value * t.rate) / 100
}
