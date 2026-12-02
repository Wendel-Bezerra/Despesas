import type { Actions } from '../../data/actions'
import type { CloudUser } from '../../data/useSession'
import type { MonthSummary } from '../../utils/finance'
import type { AppData } from '../../types'

/* Every section takes the view's props whole and picks what it needs. */
export interface SettingsProps {
  data: AppData
  activeSummary: MonthSummary
  actions: Actions
  mode: 'local' | 'cloud'
  user?: CloudUser
  synced: boolean
  pendingWrites: boolean
}

export const sectionTitle = 'font-display text-[17px] font-semibold'
export const sectionHint = 'text-[13.5px] text-ink-muted mt-1.5 mb-5'
export const ghostButton =
  'press border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px] font-medium ' +
  'text-ink-muted bg-surface hover:text-ink hover:border-line-hover'
