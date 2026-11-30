import { describe, expect, it } from 'vitest'
import { guessCategory, parseDate, parseStatement } from './statement'

describe('importar extrato', () => {
  it('lê datas nos formatos comuns', () => {
    expect(parseDate('05/11/2026')).toBe('2026-11-05')
    expect(parseDate('2026-11-05')).toBe('2026-11-05')
    expect(parseDate('20261105120000[-3:BRT]')).toBe('2026-11-05')
    expect(parseDate('5/1/26')).toBe('2026-01-05')
  })

  it('CSV de cartão (Nubank): tudo positivo é gasto', () => {
    const rows = parseStatement('date,title,amount\n2026-11-03,Ifood *Pizzaria,45.90\n2026-11-04,Uber Trip,18.30\n')
    expect(rows).toEqual([
      { date: '2026-11-03', description: 'Ifood *Pizzaria', amount: 45.9, isIncome: false },
      { date: '2026-11-04', description: 'Uber Trip', amount: 18.3, isIncome: false },
    ])
  })

  it('CSV de conta com ; e vírgula decimal: negativo é gasto, positivo é entrada', () => {
    const csv = 'Data;Valor;Identificador;Descrição\n01/11/2026;-1.234,56;a;Aluguel novembro\n02/11/2026;5.000,00;b;Salário\n'
    const rows = parseStatement(csv)
    expect(rows[0]).toMatchObject({ amount: 1234.56, isIncome: false, description: 'Aluguel novembro' })
    expect(rows[1]).toMatchObject({ amount: 5000, isIncome: true })
  })

  it('OFX', () => {
    const ofx = `<OFX><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261110120000[-3:BRT]<TRNAMT>-89.90<MEMO>DROGASIL 123
</STMTTRN><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261111<TRNAMT>150.00<NAME>PIX RECEBIDO
</STMTTRN></BANKTRANLIST></OFX>`
    const rows = parseStatement(ofx, 'extrato.ofx')
    expect(rows).toEqual([
      { date: '2026-11-10', description: 'DROGASIL 123', amount: 89.9, isIncome: false },
      { date: '2026-11-11', description: 'PIX RECEBIDO', amount: 150, isIncome: true },
    ])
  })

  it('arquivo sem colunas reconhecíveis dá erro claro', () => {
    expect(() => parseStatement('a,b\n1,2')).toThrow(/colunas/)
  })

  it('sugere a categoria pelo nome do estabelecimento', () => {
    expect(guessCategory('IFOOD *PIZZARIA')).toBe('alimentacao')
    expect(guessCategory('Uber Trip')).toBe('transporte')
    expect(guessCategory('DROGASIL 123')).toBe('saude')
    expect(guessCategory('Netflix.com')).toBe('lazer')
    expect(guessCategory('Loja qualquer')).toBe('outros')
  })
})
