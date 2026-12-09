import { describe, expect, it } from 'vitest'
import type { Book, Leitura } from '@/db/db'
import { iniciaRodada, resumoLivro } from './resumoLivro'

const agora = new Date(2026, 11, 9)
const book: Book = { id: 1, titulo: 'Sulco', autor: 'S. Josemaria', paginas: 1000, unidade: 'pontos', metaDiaria: 5, status: 'lendo', paginaAtual: 15, adicionadoEm: 0 }
const l = (dia: string, paginas: number, extra: Partial<Leitura> = {}): Leitura => ({ bookId: 1, dia, em: Date.parse(dia), paginaDe: 0, paginaAte: 0, paginas, ...extra })

describe('resumoLivro', () => {
  const leituras = [l('2026-12-09', 5, { minutos: 10 }), l('2026-12-08', 5, { anotacao: 'b' }), l('2026-12-07', 5, { anotacao: 'a', minutos: 5 }), l('2026-12-07', 0, { anotacao: 'só nota' })]
  const r = resumoLivro(book, leituras, agora)
  it('avanço de hoje, sequência da meta do livro e tempo total', () => {
    expect(r.hoje).toBe(5)
    expect(r.sequenciaMeta).toBe(3)
    expect(r.totalMinutos).toBe(15)
    expect(r.restantes).toBe(985)
  })
  it('previsão pelo ritmo do livro (5/dia)', () => {
    expect(r.previsao).toEqual({ diasRestantes: 197, ritmo: 5 })
  })
  it('conta leituras sem as só-anotação; anotações da mais antiga para a mais nova', () => {
    expect(r.numLeituras).toBe(3)
    expect(r.anotadas.map((x) => x.anotacao)).toEqual(['a', 'só nota', 'b'])
  })
  it('sem meta própria → sequência 0; livro lido → sem previsão', () => {
    expect(resumoLivro({ ...book, metaDiaria: undefined }, leituras, agora).sequenciaMeta).toBe(0)
    expect(resumoLivro({ ...book, status: 'lido' }, leituras, agora).previsao).toBeNull()
  })
  it('releitura: rodada 2, sem leituras ainda; previsão só com a rodada atual', () => {
    const relendo = { ...book, releituras: [{ terminadoEm: 1 }] }
    const x = resumoLivro(relendo, leituras, agora)
    expect([x.rodada, x.relendo, x.rodadaSemLeituras, x.previsao]).toEqual([2, true, true, null])
  })
})

describe('iniciaRodada', () => {
  it('marca o primeiro item de cada rodada', () => {
    const lista = [l('a', 1, { rodada: 2 }), l('b', 1, { rodada: 2 }), l('c', 1), l('d', 1, { rodada: 1 })]
    expect(lista.map((_, i) => iniciaRodada(lista, i))).toEqual([2, null, 1, null])
  })
})
