import { db, type Book, type Leitura } from '@/db/db'
import { rodadaAtual } from '@/features/livros/releitura'
import { dayKey } from '@/shared/datas'

export async function registrarLeitura(
  book: Book,
  { paginaAte, minutos, dia, anotacao }: { paginaAte: number; minutos?: number; dia: Date; anotacao?: string },
): Promise<{ terminou: boolean }> {
  const paginaDe = book.paginaAtual
  const ate = Math.max(paginaDe, Math.min(paginaAte, book.paginas || paginaAte))
  const agora = Date.now()
  const l: Leitura = {
    bookId: book.id!,
    dia: dayKey(dia),
    em: agora,
    paginaDe,
    paginaAte: ate,
    paginas: ate - paginaDe,
    minutos: minutos && minutos > 0 ? Math.round(minutos) : undefined,
    anotacao: anotacao?.trim() || undefined,
    rodada: rodadaAtual(book),
  }
  const terminou = !!book.paginas && ate >= book.paginas && book.status !== 'lido'
  await db.transaction('rw', db.books, db.leituras, async () => {
    await db.leituras.add(l)
    const patch: Partial<Book> = { paginaAtual: ate }
    if (book.status !== 'lendo' && book.status !== 'lido') {
      patch.status = 'lendo'
      patch.iniciadoEm ??= agora
    }
    await db.books.update(book.id!, patch)
  })
  return { terminou }
}

export async function apagarLeitura(l: Leitura) {
  await db.transaction('rw', db.books, db.leituras, async () => {
    await db.leituras.delete(l.id!)
    const book = await db.books.get(l.bookId)
    if (book && book.paginaAtual === l.paginaAte) await db.books.update(book.id!, { paginaAtual: l.paginaDe })
  })
}

export async function salvarAnotacao(leituraId: number, texto: string) {
  await db.leituras.update(leituraId, { anotacao: texto.trim() || undefined })
}
