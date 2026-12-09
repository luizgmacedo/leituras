import type { Route } from '@/app/rotas'
import { db } from '@/db/db'
import { buscarPorIsbn } from './busca'

/** Para onde ir depois de ler/digitar um ISBN: o livro que já está na estante, ou o formulário preenchido. */
export async function rotaParaIsbn(isbn: string): Promise<Route> {
  const ja = await db.books.where('isbn').equals(isbn).first()
  if (ja) return { name: 'livro', id: ja.id! }
  const info = await buscarPorIsbn(isbn)
  if (info) return { name: 'form', info }
  return { name: 'form', info: { isbn }, aviso: `Não encontrei o ISBN ${isbn} nas bases. Preencha à mão.` }
}
