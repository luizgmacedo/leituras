import { describe, expect, it } from 'vitest'
import { isbn13para10, normalizarIsbn } from '@/features/catalogo/isbn'
import { melhorSequencia, previsaoTermino, sequencia, totaisPorDia } from './estatisticas'
import { monthGrid } from '@/shared/datas'


const meta = { tipo: 'paginas' as const, valor: 20 }
const hoje = new Date(2026, 10, 24)
const l = (dia: string, paginas: number, minutos?: number, bookId = 1) => ({ dia, paginas, minutos, bookId })

describe('totais e meta', () => {
  it('soma páginas e minutos do mesmo dia', () => {
    const m = totaisPorDia([l('2026-11-24', 10, 15), l('2026-11-24', 12)])
    expect(m.get('2026-11-24')).toEqual({ paginas: 22, minutos: 15 })
  })
  it('livro em pontos não soma páginas na meta global, só minutos', () => {
    const m = totaisPorDia([l('2026-11-24', 10, 15, 1), l('2026-11-24', 5, 10, 2)], new Set([2]))
    expect(m.get('2026-11-24')).toEqual({ paginas: 10, minutos: 25 })
  })
})

describe('sequencia', () => {
  it('conta dias seguidos até hoje', () => {
    const m = totaisPorDia([l('2026-11-22', 20), l('2026-11-23', 30), l('2026-11-24', 25)])
    expect(sequencia(m, meta, hoje)).toBe(3)
  })
  it('hoje ainda sem meta não zera a sequência de ontem', () => {
    const m = totaisPorDia([l('2026-11-22', 20), l('2026-11-23', 30), l('2026-11-24', 5)])
    expect(sequencia(m, meta, hoje)).toBe(2)
  })
  it('dia sem meta no meio quebra', () => {
    const m = totaisPorDia([l('2026-11-21', 20), l('2026-11-22', 10), l('2026-11-23', 30)])
    expect(sequencia(m, meta, hoje)).toBe(1)
  })
  it('meta em minutos usa minutos', () => {
    const m = totaisPorDia([l('2026-11-24', 50, 10)])
    expect(sequencia(m, { tipo: 'minutos', valor: 15 }, hoje)).toBe(0)
  })
  it('melhor sequência atravessa virada de mês', () => {
    const m = totaisPorDia([l('2026-10-30', 20), l('2026-10-31', 20), l('2026-11-01', 20), l('2026-11-05', 20)])
    expect(melhorSequencia(m, meta)).toBe(3)
  })
})

describe('outros', () => {
  it('monthGrid de novembro/2026 começa no domingo', () => {
    const g = monthGrid(2026, 10)
    expect(g[0][6]?.getDate()).toBe(1)
    expect(g.flat().filter(Boolean)).toHaveLength(30)
  })
  it('previsão: 20 p/dia desde que começou (não divide por 14 fixo)', () => {
    const ls = [l('2026-11-22', 20), l('2026-11-23', 20), l('2026-11-24', 20)]
    expect(previsaoTermino(271, ls, hoje)).toEqual({ diasRestantes: 14, ritmo: 20 })
  })
  it('previsão: começou ontem e ainda não leu hoje → ritmo de ontem', () => {
    expect(previsaoTermino(311, [l('2026-11-23', 20)], hoje)).toEqual({ diasRestantes: 16, ritmo: 20 })
  })
  it('previsão: dias sem leitura no meio baixam o ritmo', () => {
    const ls = [l('2026-11-21', 20), l('2026-11-24', 20)] // 40 páginas em 4 dias
    expect(previsaoTermino(100, ls, hoje)?.ritmo).toBe(10)
  })
  it('previsão: usa no máximo os últimos 14 dias', () => {
    const ls = [l('2026-10-01', 300), l('2026-11-24', 28)]
    expect(previsaoTermino(100, ls, hoje)?.ritmo).toBe(2)
  })
  it('ISBN: valida 13, converte 10 e rejeita inválidos', () => {
    expect(normalizarIsbn('978-85-359-1484-9')).toBe('9788535914849')
    expect(normalizarIsbn('8535914846')).toBe('9788535914849')
    expect(normalizarIsbn('9788535914848')).toBeNull()
    expect(normalizarIsbn('7891234567895')).toBeNull() // EAN que não é livro
    expect(isbn13para10('9788535914849')).toBe('8535914846')
    expect(isbn13para10('9798535914849')).toBeNull()
  })
})
