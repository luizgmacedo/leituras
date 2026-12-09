import Dexie, { type EntityTable } from 'dexie'

export type Status = 'lendo' | 'quero' | 'lido' | 'abandonado'
/** em que o livro é contado: páginas (padrão), pontos (ex.: Sulco, Caminho) ou capítulos */
export type Unidade = 'paginas' | 'pontos' | 'capitulos'

export interface Book {
  id?: number
  isbn?: string
  titulo: string
  autor: string
  editora?: string
  ano?: number
  /** total na unidade do livro (páginas, pontos ou capítulos) */
  paginas: number
  unidade?: Unidade
  /** meta diária própria deste livro, na unidade dele */
  metaDiaria?: number
  capaUrl?: string
  capaFoto?: Blob
  status: Status
  paginaAtual: number
  adicionadoEm: number
  iniciadoEm?: number
  terminadoEm?: number
  nota?: number // 1–5
  /** leituras completas anteriores (quando o livro é relido) */
  releituras?: LeituraCompleta[]
}

export interface LeituraCompleta {
  iniciadoEm?: number
  terminadoEm: number
  nota?: number
}

export interface Leitura {
  id?: number
  bookId: number
  dia: string // YYYY-MM-DD (dia local)
  em: number
  paginaDe: number
  paginaAte: number
  paginas: number
  minutos?: number
  anotacao?: string
  /** 1 = primeira leitura do livro, 2 = releitura… */
  rodada?: number
}

export type TipoMeta = 'paginas' | 'minutos'
export interface Meta {
  tipo: TipoMeta
  valor: number
}

export const db = new Dexie('leituras') as Dexie & {
  books: EntityTable<Book, 'id'>
  leituras: EntityTable<Leitura, 'id'>
  meta: EntityTable<{ key: string; value: unknown }, 'key'>
}

db.version(1).stores({
  books: '++id, isbn, status, adicionadoEm',
  leituras: '++id, bookId, dia, em',
  meta: 'key',
})

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value })
}

export const META_PADRAO: Meta = { tipo: 'paginas', valor: 20 }
