import type { Book } from '@/db/db'
import { Confirmar } from '@/shared/ui/Confirmar'
import { cancelarReleitura } from '../releitura'
import { nomeRodada, type ResumoLivro } from './resumoLivro'

/** Aviso "você está relendo" com Desfazer, e a lista das leituras anteriores. */
export function Releitura({ book, resumo }: { book: Book; resumo: ResumoLivro }) {
  const { rodada, rodadaSemLeituras } = resumo
  return (
    <>
      {book.status !== 'lido' && (
        <div className="banner row between gap">
          <span className="small">
            Você está relendo este livro ({nomeRodada(rodada)}).
            {!rodadaSemLeituras && ' Desfazer apaga as leituras e anotações desta releitura.'}
          </span>
          {rodadaSemLeituras ? (
            <button className="btn small" onClick={() => cancelarReleitura(book)}>
              Desfazer
            </button>
          ) : (
            <Confirmar className="btn small" onConfirm={() => cancelarReleitura(book)}>
              Desfazer
            </Confirmar>
          )}
        </div>
      )}
      <div className="small muted">
        {(book.releituras ?? []).map((r, i) => (
          <div key={i}>
            {nomeRodada(i + 1)}: terminada em {new Date(r.terminadoEm).toLocaleDateString('pt-BR')}
            {r.nota ? ` · ${'★'.repeat(r.nota)}` : ''}
          </div>
        ))}
      </div>
    </>
  )
}
