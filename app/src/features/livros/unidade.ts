import type { Book, Unidade } from '@/db/db'

interface InfoUnidade {
  sing: string
  plural: string
  /** prefixo de posição: "p. 34", "ponto 34", "cap. 3" */
  pos: string
  /** sufixo curto para ritmo: "p/dia" */
  curto: string
  passos: number[]
}

export const UNIDADES: Record<Unidade, InfoUnidade> = {
  paginas: { sing: 'página', plural: 'páginas', pos: 'p.', curto: 'p', passos: [5, 10, 20] },
  pontos: { sing: 'ponto', plural: 'pontos', pos: 'ponto', curto: 'pontos', passos: [1, 3, 5] },
  capitulos: { sing: 'capítulo', plural: 'capítulos', pos: 'cap.', curto: 'cap.', passos: [1, 2, 3] },
}

export const unidadeDe = (b: Pick<Book, 'unidade'> | undefined): InfoUnidade => UNIDADES[b?.unidade ?? 'paginas']

export const qtd = (n: number, b: Pick<Book, 'unidade'> | undefined) => {
  const u = unidadeDe(b)
  return `${n} ${n === 1 ? u.sing : u.plural}`
}

/** "p. 10→20" / "ponto 10→20" */
export const faixa = (de: number, ate: number, b: Pick<Book, 'unidade'> | undefined, sep = '→') => `${unidadeDe(b).pos} ${de}${sep}${ate}`

/** Livros cujo avanço não é em páginas: não entram na meta global de páginas. */
export const contaPaginas = (b: Pick<Book, 'unidade'> | undefined) => (b?.unidade ?? 'paginas') === 'paginas'

/** Progresso de 0 a 1 (0 se o total não é conhecido). */
export function pct(b: Pick<Book, 'paginaAtual' | 'paginas'>): number {
  return b.paginas ? b.paginaAtual / b.paginas : 0
}
