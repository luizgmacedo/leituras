import { Fragment } from 'react'
import type { Book, Leitura } from '@/db/db'
import { apagarLeitura } from '@/features/leituras/leituras'
import { fmtDia } from '@/shared/datas'
import { Confirmar } from '@/shared/ui/Confirmar'
import { faixa } from '../unidade'
import { EditorAnotacao } from './EditorAnotacao'
import { TituloRodada } from './TituloRodada'

interface Props {
  book: Book
  leituras: Leitura[]
  totalMinutos: number
  relendo: boolean
  editando: number | null
  setEditando: (id: number | null) => void
}

export function ListaLeituras({ book, leituras, totalMinutos, relendo, editando, setEditando }: Props) {
  return (
    <>
      {totalMinutos > 0 && (
        <div className="small muted">
          Tempo total lendo: {Math.floor(totalMinutos / 60)}h{String(totalMinutos % 60).padStart(2, '0')}
        </div>
      )}
      {leituras.length === 0 ? (
        <p className="muted small">Nenhuma leitura registrada ainda.</p>
      ) : (
        <div className="list">
          {leituras.map((l, i) => (
            <Fragment key={l.id}>
              <TituloRodada lista={leituras} i={i} ativo={relendo} />
              <div style={{ flexWrap: 'wrap' }}>
                <span>
                  {fmtDia(l.dia, { weekday: 'short', day: 'numeric', month: 'short' })}
                  <span className="small muted block">
                    {l.paginas ? faixa(l.paginaDe, l.paginaAte, book) : 'só anotação'}
                    {l.minutos ? ` · ${l.minutos} min` : ''}
                    {l.anotacao ? ' · 📝' : ''}
                  </span>
                </span>
                <span>
                  {l.paginas ? <b>+{l.paginas}</b> : null}
                  <br />
                  {!l.anotacao && editando !== l.id && (
                    <>
                      <button className="link muted small" onClick={() => setEditando(l.id!)}>
                        anotar
                      </button>
                      {' · '}
                    </>
                  )}
                  <Confirmar className="link muted small" onConfirm={() => apagarLeitura(l)}>
                    apagar
                  </Confirmar>
                </span>
                {editando === l.id && <EditorAnotacao leitura={l} onClose={() => setEditando(null)} />}
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </>
  )
}
