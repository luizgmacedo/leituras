import { getMeta, META_PADRAO, setMeta, type Meta } from '@/db/db'

/** Meta diária geral (vale para todos os livros contados em páginas, ou em minutos). */
export async function getMetaDiaria(): Promise<Meta> {
  return (await getMeta<Meta>('metaDiaria')) ?? META_PADRAO
}

export const setMetaDiaria = (m: Meta) => setMeta('metaDiaria', m)
