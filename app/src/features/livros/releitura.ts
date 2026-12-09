import { db, type Book, type LeituraCompleta } from '@/db/db'

export const rodadaAtual = (b: Pick<Book, 'releituras'>) => (b.releituras?.length ?? 0) + 1

export async function reler(book: Book) {
  if (!book.terminadoEm) return
  const anterior = { iniciadoEm: book.iniciadoEm, terminadoEm: book.terminadoEm, nota: book.nota }
  await db.books.update(book.id!, {
    releituras: [...(book.releituras ?? []), anterior],
    status: 'lendo',
    paginaAtual: 0,
    iniciadoEm: Date.now(),
    terminadoEm: undefined,
    nota: undefined,
  })
}

export async function cancelarReleitura(book: Book) {
  const rs = book.releituras ?? []
  const ultima = rs.at(-1)
  if (!ultima) return
  const rodada = rs.length + 1
  await db.transaction('rw', db.books, db.leituras, async () => {
    await db.leituras.where('bookId').equals(book.id!).filter((l) => (l.rodada ?? 1) === rodada).delete()
    await db.books.update(book.id!, {
      releituras: rs.slice(0, -1),
      status: 'lido',
      paginaAtual: book.paginas,
      iniciadoEm: ultima.iniciadoEm,
      terminadoEm: ultima.terminadoEm,
      nota: ultima.nota,
    })
  })
}

export function conclusoes(b: Book): (LeituraCompleta & { rodada: number })[] {
  const out = (b.releituras ?? []).map((r, i) => ({ ...r, rodada: i + 1 }))
  if (b.status === 'lido' && b.terminadoEm) out.push({ iniciadoEm: b.iniciadoEm, terminadoEm: b.terminadoEm, nota: b.nota, rodada: out.length + 1 })
  return out
}
