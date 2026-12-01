interface Props {
  label: string
  value: string
  sub: string
  valueColor?: string
  tag?: string
  tagColor?: string
  tagBg?: string
}

export function StatCard({ label, value, sub, valueColor, tag, tagColor, tagBg }: Props) {
  return (
    <div className="card px-[21px] py-5">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] text-ink-muted font-medium">{label}</span>
        {tag && (
          <span
            className="text-[11px] font-semibold px-[9px] py-[3px] rounded-full"
            style={{ color: tagColor, background: tagBg }}
          >
            {tag}
          </span>
        )}
      </div>
      <div
        className="stat-value text-[27px] mt-3"
        style={{ color: valueColor ?? 'rgb(var(--ink))' }}
      >
        {value}
      </div>
      <div className="text-xs text-ink-faint mt-[5px]">{sub}</div>
    </div>
  )
}
