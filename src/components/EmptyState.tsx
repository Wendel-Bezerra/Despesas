interface Props {
  title: string
  subtitle: string
}

export function EmptyState({ title, subtitle }: Props) {
  return (
    <div className="py-12 text-center">
      <p className="text-sm font-medium text-ink-muted">{title}</p>
      <p className="text-[12.5px] text-ink-faint mt-1">{subtitle}</p>
    </div>
  )
}
