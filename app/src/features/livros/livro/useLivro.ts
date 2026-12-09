import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'

/** Livro + leituras dele (mais recentes primeiro), atualizando ao vivo. `undefined` enquanto carrega. */
export function useLivro(id: number) {
  return useLiveQuery(async () => {
    const book = await db.books.get(id)
    const leituras = await db.leituras.where('bookId').equals(id).reverse().sortBy('em')
    return { book, leituras }
  }, [id])
}
