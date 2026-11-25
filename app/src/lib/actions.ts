import { db, getMeta, META_PADRAO, setMeta, type Book, type Leitura, type LeituraCompleta, type Meta, type Status } from '../db'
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

export async function apagarLivro(id: number) {
  await db.transaction('rw', db.books, db.leituras, async () => {
    await db.leituras.where('bookId').equals(id).delete()
    await db.books.delete(id)
  })
}

export async function salvarAnotacao(leituraId: number, texto: string) {
  await db.leituras.update(leituraId, { anotacao: texto.trim() || undefined })
}

export const rodadaAtual = (b: Pick<Book, 'releituras'>) => (b.releituras?.length ?? 0) + 1

/** Guarda a leitura terminada no histórico do livro e começa de novo da página 0. */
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

/** Desfaz uma releitura: volta o livro para "lido" como estava e apaga as leituras desta rodada. */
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

/** Todas as vezes que o livro foi terminado (anteriores + atual). */
export function conclusoes(b: Book): (LeituraCompleta & { rodada: number })[] {
  const out = (b.releituras ?? []).map((r, i) => ({ ...r, rodada: i + 1 }))
  if (b.status === 'lido' && b.terminadoEm) out.push({ iniciadoEm: b.iniciadoEm, terminadoEm: b.terminadoEm, nota: b.nota, rodada: out.length + 1 })
  return out
}
