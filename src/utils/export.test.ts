import { describe, expect, it } from 'vitest'
import { toCSV } from './export'

describe('CSV pt-BR', () => {
  it('usa ; como separador, vírgula decimal e escapa aspas', () => {
    const csv = toCSV([
      {
        id: '1',
        kind: 'expense',
        type: 'Lazer',
        description: 'Show "da banda"',
        amount: 45.9,
        createdAt: '2026-01-05T12:00:00Z',
      },
    ])
    const lines = csv.split('\r\n')
    expect(lines[0]).toBe('sep=;')
    expect(lines[2]).toBe('"1";"expense";"Lazer";"Show ""da banda""";45,90;0,00;45,90;"2026-01-05T12:00:00Z";""')
  })
})
