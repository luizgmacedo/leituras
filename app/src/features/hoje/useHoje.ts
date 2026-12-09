import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { getMetaDiaria } from '@/features/metas/meta'
import { addDays, dayKey } from '@/shared/datas'
import { painelHoje } from './painelHoje'

/** Dados da tela Hoje (últimos ~13 meses de leituras bastam para sequências). */
export function useHoje() {
  return useLiveQuery(async () => {
    const hoje = new Date()
    const desde = dayKey(addDays(hoje, -400))
    const [books, leituras, meta] = await Promise.all([db.books.toArray(), db.leituras.where('dia').aboveOrEqual(desde).toArray(), getMetaDiaria()])
    return { meta, ...painelHoje(books, leituras, meta, hoje) }
  })
}
