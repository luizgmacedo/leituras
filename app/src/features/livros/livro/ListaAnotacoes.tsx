import { Fragment } from 'react'
import type { Book, Leitura } from '@/db/db'
import { fmtDia } from '@/shared/datas'
import { faixa, unidadeDe } from '../unidade'
import { EditorAnotacao } from './EditorAnotacao'
import { TituloRodada } from './TituloRodada'

interface Props {
  book: Book
  anotadas: Leitura[]
  relendo: boolean
  editando: number | null
  setEditando: (id: number | null) => void
}

export function ListaAnotacoes({ book, anotadas, relendo, editando, setEditando }: Props) {
  if (anotadas.length === 0)
    return (
      <p className="muted small">
        Nenhuma anotação ainda. Ao registrar uma leitura (ou parar o “Ler agora”), escreva no campo Anotações — ou toque em “anotar” numa leitura antiga.
      </p>
    )
  return (
    <div className="anotacoes">
      {anotadas.map((l, i) => (
        <Fragment key={l.id}>
          <TituloRodada lista={anotadas} i={i} ativo={relendo} />
          <div className="anotacao">
            <div className="small muted row between">
              <span>
                {fmtDia(l.dia, { day: 'numeric', month: 'short', year: 'numeric' })}
                {l.paginas ? ` · ${faixa(l.paginaDe, l.paginaAte, book, '–')}` : ` · ${unidadeDe(book).pos} ${l.paginaAte}`}
              </span>
              {editando !== l.id && (
                <button className="link muted small" style={{ padding: 0 }} onClick={() => setEditando(l.id!)}>
                  editar
                </button>
              )}
            </div>
            {editando === l.id ? <EditorAnotacao leitura={l} onClose={() => setEditando(null)} /> : <p>{l.anotacao}</p>}
          </div>
        </Fragment>
      ))}
    </div>
  )
}
