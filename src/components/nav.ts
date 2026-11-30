import type { View } from '../types'

export const NAV_ITEMS: Array<{ key: View; label: string; short: string; icon: string }> = [
  { key: 'dashboard', label: 'Resumo', short: 'Resumo', icon: '▣' },
  { key: 'despesas', label: 'Despesas', short: 'Despesas', icon: '−' },
  { key: 'investimentos', label: 'Investimentos', short: 'Invest.', icon: '▲' },
  { key: 'metas', label: 'Metas', short: 'Metas', icon: '◎' },
  { key: 'relatorios', label: 'Relatórios', short: 'Relat.', icon: '≡' },
  { key: 'ajustes', label: 'Ajustes', short: 'Ajustes', icon: '⚙' },
]
