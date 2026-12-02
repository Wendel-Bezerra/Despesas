import { AppearanceSection } from '../components/AppearanceSection'
import { CardSection } from '../components/CardSection'
import { CategorySection } from '../components/CategorySection'
import { ReminderSection } from '../components/ReminderSection'
import { BudgetSection } from './settings/BudgetSection'
import { DataSection } from './settings/DataSection'
import { IncomeSection } from './settings/IncomeSection'
import { RecurringSection } from './settings/RecurringSection'
import type { SettingsProps } from './settings/shared'

export function SettingsView(props: SettingsProps) {
  return (
    <div className="max-w-[640px] flex flex-col gap-4 animate-fade-up">
      <IncomeSection {...props} />
      <RecurringSection {...props} />
      <ReminderSection data={props.data} />
      <CardSection settings={props.data.settings} actions={props.actions} />
      <CategorySection settings={props.data.settings} actions={props.actions} />
      <BudgetSection {...props} />
      <AppearanceSection />
      <DataSection {...props} />
    </div>
  )
}
