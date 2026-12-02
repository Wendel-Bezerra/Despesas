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

/* Effective monthly rates have many decimals; two are enough to read. 0.9489 → '0,95%' */
export const formatRate2 = (rate: number): string =>
  `${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
