export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)

/* Rounded to whole reais — used on cards and charts where cents are noise. */
export const formatCurrencyShort = (value: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value)

export const formatDate = (iso: string): string =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))

/* '11 jul' — compact form used in lists */
export const formatDateShort = (iso: string): string =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
    .format(new Date(iso))
    .replace('.', '')

export const formatPercent = (value: number): string =>
  `${value.toFixed(0)}%`

/* 1.4 → '1,4%' */
export const formatRate = (rate: number): string =>
  `${rate.toString().replace('.', ',')}%`
