import type { Book, Leitura } from '@/db/db'
import { previsaoTermino, sequencia, totaisPorDia } from '@/features/metas/estatisticas'
import { dayKey } from '@/shared/datas'
import { rodadaAtual } from '../releitura'

export interface ResumoLivro {
  restantes: number
  previsao: ReturnType<typeof previsaoTermino>
  /** quanto avançou hoje, na unidade do livro */
  hoje: number
  /** dias seguidos batendo a meta própria do livro (0 se não tem meta) */
  sequenciaMeta: number
  totalMinutos: number
  /** leituras com avanço ou tempo (sem contar as que só têm anotação) */
  numLeituras: number
  /** anotações, das mais antigas para as mais novas */
  anotadas: Leitura[]
  rodada: number
  relendo: boolean
  rodadaSemLeituras: boolean
}

/** Tudo que a tela do livro mostra, calculado a partir do livro e das leituras dele. */
export function resumoLivro(book: Book, leituras: Leitura[], agora: Date): ResumoLivro {
  const rodada = rodadaAtual(book)
  const daRodada = leituras.filter((l) => (l.rodada ?? 1) === rodada)
  const restantes = book.paginas - book.paginaAtual
  const kHoje = dayKey(agora)
  return {
    restantes,
    previsao: book.status === 'lendo' && book.paginas ? previsaoTermino(restantes, daRodada, agora) : null,
    hoje: leituras.filter((l) => l.dia === kHoje).reduce((a, l) => a + l.paginas, 0),
    sequenciaMeta: book.metaDiaria ? sequencia(totaisPorDia(leituras), { tipo: 'paginas', valor: book.metaDiaria }, agora) : 0,
    totalMinutos: leituras.reduce((a, l) => a + (l.minutos ?? 0), 0),
    numLeituras: leituras.filter((l) => l.paginas || l.minutos).length,
    anotadas: leituras.filter((l) => l.anotacao).sort((a, b) => a.em - b.em),
    rodada,
    relendo: rodada > 1,
    rodadaSemLeituras: daRodada.length === 0,
  }
}

export const nomeRodada = (n: number) => `${n}ª leitura`

/** Mostra o título "Nª leitura" antes do primeiro item de cada rodada (só quando o livro foi relido). */
export function iniciaRodada(lista: Leitura[], i: number): number | null {
  const r = lista[i].rodada ?? 1
  return i === 0 || (lista[i - 1].rodada ?? 1) !== r ? r : null
}
