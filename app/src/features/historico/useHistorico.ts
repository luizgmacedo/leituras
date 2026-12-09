import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { totaisParaMetaGeral } from '@/features/metas/estatisticas'
import { getMetaDiaria } from '@/features/metas/meta'

export function useHistorico() {
  return useLiveQuery(async () => {
    const [leituras, books, meta] = await Promise.all([db.leituras.toArray(), db.books.toArray(), getMetaDiaria()])
    return { leituras, books, meta, bookBy: new Map(books.map((b) => [b.id!, b])), porDia: totaisParaMetaGeral(books, leituras) }
  })
}
