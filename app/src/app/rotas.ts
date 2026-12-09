import type { BookInfo } from '@/features/catalogo/busca'

export type Route =
  | { name: 'hoje' }
  | { name: 'estante' }
  | { name: 'livro'; id: number }
  | { name: 'adicionar' }
  | { name: 'scanner' }
  | { name: 'form'; info?: Partial<BookInfo>; id?: number; aviso?: string }
  | { name: 'registrar'; id: number; minutos?: number }
  | { name: 'historico' }
  | { name: 'ajustes' }

export type Go = (r: Route) => void
