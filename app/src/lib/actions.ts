import { db, getMeta, META_PADRAO, setMeta, type Book, type Leitura, type Meta, type Status } from '../db'
import { dayKey } from '../domain/stats'

export async function getMetaDiaria(): Promise<Meta> {
  return (await getMeta<Meta>('metaDiaria')) ?? META_PADRAO
}
export const setMetaDiaria = (m: Meta) => setMeta('metaDiaria', m)

export async function salvarLivro(b: Omit<Book, 'id' | 'adicionadoEm'> & { id?: number; adicionadoEm?: number }): Promise<number> {
  const agora = Date.now()
  const book: Book = { ...b, adicionadoEm: b.adicionadoEm ?? agora }
  if (book.status === 'lendo' && !book.iniciadoEm) book.iniciadoEm = agora
  if (book.status === 'lido') {
    book.terminadoEm ??= agora
    if (book.paginas) book.paginaAtual = book.paginas
  }
  return (await db.books.put(book)) as number
}

export async function mudarStatus(book: Book, status: Status) {
  const patch: Partial<Book> = { status }
  if (status === 'lendo' && !book.iniciadoEm) patch.iniciadoEm = Date.now()
  if (status === 'lido') {
    patch.terminadoEm = Date.now()
    if (book.paginas) patch.paginaAtual = book.paginas
  } else patch.terminadoEm = undefined
  await db.books.update(book.id!, patch)
}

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

export async function apagarLivro(id: number) {
  await db.transaction('rw', db.books, db.leituras, async () => {
    await db.leituras.where('bookId').equals(id).delete()
    await db.books.delete(id)
  })
}

export async function salvarAnotacao(leituraId: number, texto: string) {
  await db.leituras.update(leituraId, { anotacao: texto.trim() || undefined })
}
