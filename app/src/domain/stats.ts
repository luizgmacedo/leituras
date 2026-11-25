import type { Leitura, Meta } from '../db'

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

export interface DiaTotal {
  paginas: number
  minutos: number
}

/** `semPaginas`: livros contados em pontos/capítulos — só os minutos deles entram no total. */
export function totaisPorDia(leituras: Pick<Leitura, 'dia' | 'paginas' | 'minutos' | 'bookId'>[], semPaginas?: Set<number>): Map<string, DiaTotal> {
  const m = new Map<string, DiaTotal>()
  for (const l of leituras) {
    const t = m.get(l.dia) ?? { paginas: 0, minutos: 0 }
    if (!semPaginas?.has(l.bookId)) t.paginas += l.paginas
    t.minutos += l.minutos ?? 0
    m.set(l.dia, t)
  }
  return m
}

export function valorDoDia(t: DiaTotal | undefined, meta: Meta): number {
  if (!t) return 0
  return meta.tipo === 'paginas' ? t.paginas : t.minutos
}

export function bateuMeta(t: DiaTotal | undefined, meta: Meta): boolean {
  return valorDoDia(t, meta) >= meta.valor
}

/**
 * Dias seguidos batendo a meta. Se hoje ainda não bateu, a sequência
 * continua valendo a partir de ontem (não zera antes do fim do dia).
 */
export function sequencia(porDia: Map<string, DiaTotal>, meta: Meta, hoje: Date): number {
  let d = bateuMeta(porDia.get(dayKey(hoje)), meta) ? hoje : addDays(hoje, -1)
  let n = 0
  while (bateuMeta(porDia.get(dayKey(d)), meta)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function melhorSequencia(porDia: Map<string, DiaTotal>, meta: Meta): number {
  const dias = [...porDia.keys()].filter((k) => bateuMeta(porDia.get(k), meta)).sort()
  let best = 0
  let cur = 0
  let prev: string | null = null
  for (const k of dias) {
    const [y, m, d] = k.split('-').map(Number)
    const ontem = dayKey(addDays(new Date(y, m - 1, d), -1))
    cur = prev === ontem ? cur + 1 : 1
    best = Math.max(best, cur)
    prev = k
  }
  return best
}

/** Dias do mês em semanas de segunda a domingo (null = célula vazia). */
export function monthGrid(ano: number, mes: number): (Date | null)[][] {
  const first = new Date(ano, mes, 1)
  const offset = (first.getDay() + 6) % 7
  const dias = new Date(ano, mes + 1, 0).getDate()
  const cells: (Date | null)[] = Array(offset).fill(null)
  for (let d = 1; d <= dias; d++) cells.push(new Date(ano, mes, d))
  while (cells.length % 7) cells.push(null)
  const weeks: (Date | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

function diaParaData(k: string): Date {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Previsão de término no ritmo deste livro: páginas lidas dividido pelos dias
 * desde que você começou (no máximo os últimos 14). Hoje só entra na conta
 * se já houve leitura hoje — o dia ainda não acabou.
 */
export function previsaoTermino(
  restantes: number,
  leiturasDoLivro: Pick<Leitura, 'dia' | 'paginas'>[],
  hoje: Date,
): { diasRestantes: number; ritmo: number } | null {
  if (restantes <= 0) return null
  const comPaginas = leiturasDoLivro.filter((l) => l.paginas > 0)
  if (comPaginas.length === 0) return null
  const kHoje = dayKey(hoje)
  const fim = comPaginas.some((l) => l.dia === kHoje) ? hoje : addDays(hoje, -1)
  const primeiro = comPaginas.map((l) => l.dia).sort()[0]
  const limite = addDays(fim, -13)
  const inicio = diaParaData(primeiro) > limite ? diaParaData(primeiro) : limite
  const dias = Math.round((fim.getTime() - inicio.getTime()) / 864e5) + 1
  if (dias <= 0) return null
  const kInicio = dayKey(inicio)
  const kFim = dayKey(fim)
  const soma = comPaginas.filter((l) => l.dia >= kInicio && l.dia <= kFim).reduce((a, l) => a + l.paginas, 0)
  const ritmo = soma / dias
  if (ritmo <= 0) return null
  return { diasRestantes: Math.ceil(restantes / ritmo), ritmo }
}
