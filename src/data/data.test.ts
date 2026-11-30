import { describe, expect, it } from 'vitest'
import { parseBackup, serializeBackup } from './backup'
import { applyChanges, changesFor, emptyData } from './changes'
import { LEGACY_KEYS, STORE_KEY, loadLocal, migrateLegacy } from './migrate'
import type { Transaction } from '../types'

const storage = (entries: Record<string, unknown>) => (key: string) =>
  key in entries ? JSON.stringify(entries[key]) : null

const t = (id: string, month: string): Transaction => ({
  id,
  kind: 'expense',
  type: 'Lazer',
  amount: 10,
  createdAt: `${month}-05T12:00:00Z`,
  month,
})

describe('migração do localStorage antigo', () => {
  it('congela o salário antigo nos meses passados e mantém o mês aberto', () => {
    const d = migrateLegacy(
      storage({
        [LEGACY_KEYS.transactions]: [t('a', '2026-09'), t('b', '2026-10'), t('c', '2026-11')],
        [LEGACY_KEYS.salary]: 4200,
        [LEGACY_KEYS.activeMonth]: '2026-11',
      }),
    )!
    expect(d.settings).toMatchObject({ activeMonth: '2026-11', defaultSalary: 4200 })
    expect(d.transactions).toHaveLength(3)
    expect(Object.keys(d.months).sort()).toEqual(['2026-09', '2026-10'])
    expect(d.months['2026-09'].salary).toBe(4200)
  })

  it('aceita o formato mais antigo (só despesas, sem kind)', () => {
    const d = migrateLegacy(storage({ [LEGACY_KEYS.expenses]: [{ id: 'x', type: 'Lazer', amount: 5, createdAt: '2026-01-01T12:00:00Z' }] }))!
    expect(d.transactions[0].kind).toBe('expense')
  })

  it('sem nada salvo, não inventa dados', () => {
    expect(loadLocal(storage({}))).toBeNull()
  })

  it('o store novo tem prioridade sobre as chaves antigas', () => {
    const v2 = { ...emptyData(), transactions: [t('novo', '2026-11')] }
    const d = loadLocal(storage({ [STORE_KEY]: v2, [LEGACY_KEYS.transactions]: [t('velho', '2026-11')] }))!
    expect(d.transactions.map((x) => x.id)).toEqual(['novo'])
  })
})

describe('changes', () => {
  it('put substitui pelo id, delete remove', () => {
    let d = applyChanges(emptyData(), [
      { op: 'putTransaction', value: t('a', '2026-11') },
      { op: 'putTransaction', value: { ...t('a', '2026-11'), amount: 99 } },
      { op: 'putMonth', key: '2026-11', value: { salary: 1 } },
    ])
    expect(d.transactions).toHaveLength(1)
    expect(d.transactions[0].amount).toBe(99)
    d = applyChanges(d, [{ op: 'deleteTransaction', id: 'a' }, { op: 'deleteMonth', key: '2026-11' }])
    expect(d.transactions).toHaveLength(0)
    expect(d.months).toEqual({})
  })

  it('changesFor reconstrói os mesmos dados a partir do vazio', () => {
    const src = {
      ...emptyData(),
      transactions: [t('a', '2026-10')],
      months: { '2026-10': { salary: 3000 } },
      recurring: [{ id: 'r', description: 'Net', type: 'Moradia', amount: 100, active: true, createdAt: '' }],
    }
    expect(applyChanges(emptyData(), changesFor(src))).toEqual(src)
  })
})

describe('backup', () => {
  it('ida e volta sem perder nada', () => {
    const src = { ...emptyData(), transactions: [t('a', '2026-10')], months: { '2026-10': { salary: 3000 } } }
    expect(parseBackup(serializeBackup(src))).toEqual(src)
  })

  it('aceita a exportação JSON antiga (lista de lançamentos)', () => {
    expect(parseBackup(JSON.stringify([t('a', '2026-10')])).transactions).toHaveLength(1)
  })

  it('recusa arquivo que não é do Saldo', () => {
    expect(() => parseBackup('{"foo":1}')).toThrow('Não é um backup do Saldo')
  })
})
