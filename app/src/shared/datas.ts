/** Datas como "dia local" (YYYY-MM-DD), sem fuso: é assim que as leituras são agrupadas. */

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

export function diaParaData(k: string): Date {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function fmtDia(dia: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return diaParaData(dia).toLocaleDateString('pt-BR', opts)
}

/** Primeira letra maiúscula (o toLocaleDateString devolve tudo minúsculo). */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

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
