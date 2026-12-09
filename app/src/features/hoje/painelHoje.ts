import type { Book, Leitura, Meta } from '@/db/db'
import { sequencia, totaisParaMetaGeral, valorDoDia } from '@/features/metas/estatisticas'
import { dayKey } from '@/shared/datas'

/** O que a tela Hoje mostra: progresso da meta geral, sequência e os livros em leitura. */
export function painelHoje(books: Book[], leituras: Leitura[], meta: Meta, hoje: Date) {
  const kHoje = dayKey(hoje)
  const porDia = totaisParaMetaGeral(books, leituras)

  const hojePorLivro = new Map<number, number>()
  const ultimaLeitura = new Map<number, number>()
  for (const l of leituras) {
    if (l.dia === kHoje) hojePorLivro.set(l.bookId, (hojePorLivro.get(l.bookId) ?? 0) + l.paginas)
    ultimaLeitura.set(l.bookId, Math.max(ultimaLeitura.get(l.bookId) ?? 0, l.em))
  }
  const recencia = (b: Book) => ultimaLeitura.get(b.id!) ?? b.iniciadoEm ?? 0
  // livro lido mais recentemente primeiro
  const lendo = books.filter((b) => b.status === 'lendo').sort((a, b) => recencia(b) - recencia(a))

  const feito = valorDoDia(porDia.get(kHoje), meta)
  return {
    lendo,
    porDia,
    /** avanço de hoje em cada livro, na unidade do livro */
    hojePorLivro,
    feito,
    progresso: Math.min(1, feito / meta.valor),
    sequencia: sequencia(porDia, meta, hoje),
  }
}
