import { db, type Book, type Status } from '@/db/db'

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

export async function apagarLivro(id: number) {
  await db.transaction('rw', db.books, db.leituras, async () => {
    await db.leituras.where('bookId').equals(id).delete()
    await db.books.delete(id)
  })
}
