import type { Book } from '@/db/db'
import { Barra } from '@/shared/ui/Barra'
import { qtd } from '../unidade'
import type { ResumoLivro } from './resumoLivro'

/** Meta diária própria do livro: progresso de hoje e sequência. */
export function CardMetaLivro({ book, meta, resumo }: { book: Book; meta: number; resumo: ResumoLivro }) {
  const { hoje, sequenciaMeta: seq, restantes, previsao } = resumo
  const bateu = hoje >= meta
  return (
    <div className="card soft">
      <div className="row between small">
        <span>
          Meta deste livro: <b>{qtd(meta, book)}/dia</b>
        </span>
        <b className={bateu ? 'streak' : ''}>{bateu ? '✓ hoje' : `${hoje}/${meta} hoje`}</b>
      </div>
      <Barra p={Math.min(1, hoje / meta)} />
      <div className="small muted">
        {seq > 0 ? `🔥 ${seq} dia${seq === 1 ? '' : 's'} seguido${seq === 1 ? '' : 's'} batendo a meta deste livro` : 'Bata a meta hoje para começar uma sequência'}
        {restantes > 0 && !previsao ? ` · nesse passo, termina em ~${Math.ceil(restantes / meta)} dias` : ''}
      </div>
    </div>
  )
}
