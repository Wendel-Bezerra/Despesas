import { useState } from 'react'
import { getTheme, setTheme, type ThemeChoice } from '../utils/theme'

const OPTIONS: Array<{ value: ThemeChoice; label: string; icon: string }> = [
  { value: 'system', label: 'Sistema', icon: '◐' },
  { value: 'light', label: 'Claro', icon: '☀' },
  { value: 'dark', label: 'Escuro', icon: '☾' },
]

export function AppearanceSection() {
  const [choice, setChoice] = useState<ThemeChoice>(getTheme)
  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className="font-display text-[17px] font-semibold">Aparência</h3>
      <p className="text-[13.5px] text-ink-muted mt-1.5 mb-4">
        Vale só para este aparelho. "Sistema" acompanha o modo claro/escuro do celular ou computador.
      </p>
      <div role="radiogroup" aria-label="Tema" className="inline-flex gap-1 bg-track rounded-[11px] p-1">
        {OPTIONS.map((o) => {
          const active = choice === o.value
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setTheme(o.value)
                setChoice(o.value)
              }}
              className={`press flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium ${
                active ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span aria-hidden>{o.icon}</span>
              {o.label}
            </button>
          )
        })}
      </div>
    </section>
  )
}
