import { describe, expect, it } from 'vitest'
import type { Book } from '@/db/db'
import { lidosNoAno, resumoMes } from './resumoHistorico'

describe('resumoMes', () => {
  it('soma só o mês pedido e conta dias lidos e dias com meta', () => {
    const porDia = new Map([
      ['2026-12-01', { paginas: 25, minutos: 20 }],
      ['2026-12-02', { paginas: 5, minutos: 0 }],
      ['2026-12-03', { paginas: 0, minutos: 15 }],
      ['2026-11-30', { paginas: 99, minutos: 99 }],
    ])
    expect(resumoMes(porDia, { tipo: 'paginas', valor: 20 }, 2026, 11)).toEqual({ paginas: 30, minutos: 35, diasLendo: 3, diasMeta: 1 })
  })
})

describe('lidosNoAno', () => {
  it('releitura terminada conta de novo; filtra o ano; mais recente primeiro', () => {
    const t = (m: number) => new Date(2026, m, 10).getTime()
    const b: Book = { id: 1, titulo: 'A', autor: '', paginas: 10, paginaAtual: 10, status: 'lido', adicionadoEm: 0, terminadoEm: t(10), releituras: [{ terminadoEm: t(2) }, { terminadoEm: new Date(2025, 5, 1).getTime() }] }
    expect(lidosNoAno([b], 2026).map((c) => c.rodada)).toEqual([3, 1])
  })
})
