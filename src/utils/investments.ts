import { normalize } from './categories'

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

/* Monthly return projected from the stored rate (% per month). */
export const monthlyReturn = (amount: number, rate?: number): number =>
  amount * ((rate ?? 0) / 100)
