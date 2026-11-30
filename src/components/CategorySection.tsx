import { useState } from 'react'
import type { Actions } from '../data/actions'
import { CATEGORIES, CUSTOM_COLORS, normalize, slugify, softOf } from '../utils/categories'
import type { Settings } from '../types'

const ghost =
  'press border border-line-strong rounded-[9px] px-3 py-[7px] text-[12.5px] font-medium ' +
  'text-ink-muted bg-white hover:text-ink hover:border-[#d8d7d0]'

const ICONS = ['★', '♥', '♣', '☂', '✈', '♪', '⚑', '☕', '✿', '⚙', '⌘', '☀']

interface Props {
  settings: Settings
  actions: Actions
}

/* Create your own categories and hide the built-ins you never use. */
export function CategorySection({ settings, actions }: Props) {
  const custom = settings.customCategories ?? []
  const hidden = new Set(settings.hiddenCategories ?? [])
  const [label, setLabel] = useState('')
  const [color, setColor] = useState(CUSTOM_COLORS[custom.length % CUSTOM_COLORS.length])
  const [icon, setIcon] = useState(ICONS[0])

  const taken = new Set([
    ...CATEGORIES.map((c) => normalize(c.label)),
    ...custom.map((c) => normalize(c.label)),
  ])
  const clash = label.trim() !== '' && taken.has(normalize(label))
  const canAdd = label.trim().length > 0 && !clash

  const add = () => {
    if (!canAdd) return
    const keys = new Set([...CATEGORIES.map((c) => c.key), ...custom.map((c) => c.key)])
    let key = slugify(label)
    for (let i = 2; keys.has(key); i++) key = `${slugify(label)}-${i}`
    actions.saveCategory({ key, label: label.trim(), color, icon })
    setLabel('')
    setColor(CUSTOM_COLORS[(custom.length + 1) % CUSTOM_COLORS.length])
  }

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className="font-display text-[17px] font-semibold">Categorias</h3>
      <p className="text-[13.5px] text-[#797e88] mt-1.5 mb-5">
        Crie as suas (pets, assinaturas, presentes…) e oculte as que você não usa. Ocultar não apaga
        nada: os lançamentos antigos continuam com a mesma cor.
      </p>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.filter((c) => c.key !== 'outros').map((c) => {
          const off = hidden.has(c.key)
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => actions.toggleCategoryHidden(c.key)}
              aria-pressed={!off}
              title={off ? 'Mostrar nos formulários' : 'Ocultar dos formulários'}
              className="press rounded-[9px] px-3 py-[7px] text-[12.5px] border flex items-center gap-1.5"
              style={{
                borderColor: off ? '#e6e5df' : c.color,
                background: off ? '#fff' : c.soft,
                color: off ? '#a9adb5' : c.color,
                textDecoration: off ? 'line-through' : 'none',
                fontWeight: 600,
              }}
            >
              <span aria-hidden>{c.icon}</span>
              {c.label}
            </button>
          )
        })}
        {custom.map((c) => (
          <span
            key={c.key}
            className="rounded-[9px] pl-3 pr-1 py-[3px] text-[12.5px] border flex items-center gap-1.5 font-semibold"
            style={{ borderColor: c.color, background: softOf(c.color), color: c.color }}
          >
            <span aria-hidden>{c.icon}</span>
            {c.label}
            <button
              type="button"
              onClick={() => actions.removeCategory(c.key)}
              aria-label={`Remover a categoria ${c.label}`}
              className="press text-base leading-none px-1.5 py-1 opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
        className="mt-5 flex flex-col gap-3"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Nova categoria, ex: Pets"
            aria-label="Nome da nova categoria"
            maxLength={24}
            className="field sm:flex-1"
          />
          <button type="submit" disabled={!canAdd} className={`${ghost} disabled:opacity-40`}>
            Criar categoria
          </button>
        </div>
        {clash && <p className="text-[12px] text-money-out">Já existe uma categoria com esse nome.</p>}
        <div className="flex flex-wrap items-center gap-1.5">
          {CUSTOM_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Cor ${c}`}
              aria-pressed={color === c}
              className="press w-7 h-7 rounded-full border-2"
              style={{ background: c, borderColor: color === c ? '#1b1e24' : 'transparent' }}
            />
          ))}
          <span className="w-px h-5 bg-line-strong mx-1.5" />
          {ICONS.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIcon(i)}
              aria-label={`Ícone ${i}`}
              aria-pressed={icon === i}
              className="press w-7 h-7 rounded-lg text-[13px] flex items-center justify-center"
              style={{
                background: icon === i ? softOf(color) : 'transparent',
                color: icon === i ? color : '#9297a1',
              }}
            >
              {i}
            </button>
          ))}
        </div>
      </form>
    </section>
  )
}
