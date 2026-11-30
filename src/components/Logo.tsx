export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`flex-none ${className}`} aria-hidden>
      <rect width="100" height="100" rx="24" fill="#12161c" />
      <g fill="none" strokeWidth="13" strokeLinecap="round" transform="rotate(-90 50 50)">
        <circle cx="50" cy="50" r="34" stroke="#25b06b" strokeDasharray="96 118" />
        <circle cx="50" cy="50" r="34" stroke="#4f7ce6" strokeDasharray="60 154" strokeDashoffset="-104" />
        <circle cx="50" cy="50" r="34" stroke="#e85d54" strokeDasharray="38 176" strokeDashoffset="-172" />
      </g>
    </svg>
  )
}
