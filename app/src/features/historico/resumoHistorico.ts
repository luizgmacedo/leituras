import type { Book, Meta } from '@/db/db'
import { conclusoes } from '@/features/livros/releitura'
import { bateuMeta, type DiaTotal } from '@/features/metas/estatisticas'

/** Totais de um mês (mes 0–11) a partir dos totais por dia. */
export function resumoMes(porDia: Map<string, DiaTotal>, meta: Meta, ano: number, mes: number) {
  const prefixo = `${ano}-${String(mes + 1).padStart(2, '0')}`
  const r = { paginas: 0, minutos: 0, diasLendo: 0, diasMeta: 0 }
  for (const [k, t] of porDia) {
    if (!k.startsWith(prefixo)) continue
    r.paginas += t.paginas
    r.minutos += t.minutos
    if (t.paginas || t.minutos) r.diasLendo++
    if (bateuMeta(t, meta)) r.diasMeta++
  }
  return r
}

/** Cada vez que um livro foi terminado no ano (releituras contam de novo), mais recentes primeiro. */
export function lidosNoAno(books: Book[], ano: number) {
  return books
    .flatMap((b) => conclusoes(b).map((c) => ({ b, ...c })))
    .filter((c) => new Date(c.terminadoEm).getFullYear() === ano)
    .sort((x, y) => y.terminadoEm - x.terminadoEm)
}
