import { describe, expect, it } from 'vitest'
import type { Book } from '@/db/db'
import { conclusoes, rodadaAtual } from './releitura'


const base: Book = { titulo: 'X', autor: 'Y', paginas: 100, status: 'lido', paginaAtual: 100, adicionadoEm: 0, iniciadoEm: 1, terminadoEm: 10, nota: 4 }

describe('releitura', () => {
  it('livro lido uma vez = 1 conclusão; rodada 1', () => {
    expect(conclusoes(base)).toEqual([{ iniciadoEm: 1, terminadoEm: 10, nota: 4, rodada: 1 }])
    expect(rodadaAtual(base)).toBe(1)
  })
  it('relendo: conta só as anteriores, rodada 2', () => {
    const b: Book = { ...base, status: 'lendo', paginaAtual: 30, terminadoEm: undefined, nota: undefined, releituras: [{ iniciadoEm: 1, terminadoEm: 10, nota: 4 }] }
    expect(conclusoes(b).map((c) => c.rodada)).toEqual([1])
    expect(rodadaAtual(b)).toBe(2)
  })
  it('relido e terminado de novo = 2 conclusões', () => {
    const b: Book = { ...base, terminadoEm: 50, releituras: [{ terminadoEm: 10 }] }
    expect(conclusoes(b).map((c) => [c.rodada, c.terminadoEm])).toEqual([[1, 10], [2, 50]])
  })
})
