import { describe, expect, it } from 'vitest'
import type { Book, Leitura } from '@/db/db'
import { painelHoje } from './painelHoje'

const hoje = new Date(2026, 11, 9)
const livro = (id: number, p: Partial<Book> = {}): Book => ({ id, titulo: `L${id}`, autor: '', paginas: 300, status: 'lendo', paginaAtual: 0, adicionadoEm: 0, iniciadoEm: id, ...p })
const l = (bookId: number, dia: string, paginas: number, em = 0, minutos?: number): Leitura => ({ bookId, dia, em, paginaDe: 0, paginaAte: paginas, paginas, minutos })

describe('painelHoje', () => {
  const books = [livro(1), livro(2, { unidade: 'pontos' }), livro(3), livro(4, { status: 'lido' })]
  const leituras = [l(1, '2026-12-08', 20, 10), l(1, '2026-12-09', 12, 30), l(2, '2026-12-09', 5, 40, 10), l(3, '2026-12-07', 30, 5)]
  const p = painelHoje(books, leituras, { tipo: 'paginas', valor: 20 }, hoje)

  it('meta geral não soma pontos; sequência continua de ontem', () => {
    expect(p.feito).toBe(12)
    expect(p.progresso).toBeCloseTo(0.6)
    expect(p.sequencia).toBe(2) // 7 e 8 bateram; hoje ainda não
  })
  it('avanço de hoje por livro, cada um na sua unidade', () => {
    expect(Object.fromEntries(p.hojePorLivro)).toEqual({ 1: 12, 2: 5 })
  })
  it('só livros em leitura, o lido mais recentemente primeiro', () => {
    expect(p.lendo.map((b) => b.id)).toEqual([2, 1, 3])
  })
  it('meta em minutos conta o tempo de todos os livros', () => {
    expect(painelHoje(books, leituras, { tipo: 'minutos', valor: 10 }, hoje).feito).toBe(10)
  })
})
