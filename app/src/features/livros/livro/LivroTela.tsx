import { useState } from 'react'
import type { Go } from '@/app/rotas'
import { db, type Status } from '@/db/db'
import { Capa } from '@/shared/ui/Capa'
import { Confirmar } from '@/shared/ui/Confirmar'
import { apagarLivro, mudarStatus } from '../livros'
import { reler } from '../releitura'
import { qtd } from '../unidade'
import { CardMetaLivro } from './CardMetaLivro'
import { CardProgresso } from './CardProgresso'
import { ListaAnotacoes } from './ListaAnotacoes'
import { ListaLeituras } from './ListaLeituras'
import { Releitura } from './Releitura'
import { nomeRodada, resumoLivro } from './resumoLivro'
import { useLivro } from './useLivro'

const STATUS: { s: Status; label: string }[] = [
  { s: 'quero', label: 'Quero ler' },
  { s: 'lendo', label: 'Lendo' },
  { s: 'lido', label: 'Lido' },
  { s: 'abandonado', label: 'Parado' },
]

type Aba = 'leituras' | 'anotacoes'
/** lembra a aba escolhida enquanto o app está aberto */
let abaSalva: Aba = 'leituras'

export default function LivroTela({ id, go }: { id: number; go: Go }) {
  const [aba, setAba] = useState(abaSalva)
  const [editando, setEditando] = useState<number | null>(null)
  const data = useLivro(id)
  if (!data) return null
  const { book, leituras } = data
  if (!book)
    return (
      <div className="screen">
        <button className="link muted" onClick={() => go({ name: 'estante' })}>
          ‹ Estante
        </button>
        <p className="muted">Livro não encontrado.</p>
      </div>
    )

  const resumo = resumoLivro(book, leituras, new Date())
  const trocarAba = (a: Aba) => {
    abaSalva = a
    setAba(a)
    setEditando(null)
  }

  return (
    <div className="screen">
      <button className="link muted" onClick={() => go({ name: 'estante' })}>
        ‹ Estante
      </button>
      <div className="row gap" style={{ alignItems: 'flex-start' }}>
        <Capa book={book} w={100} />
        <div className="grow">
          <h2 style={{ marginTop: 0 }}>{book.titulo}</h2>
          {resumo.relendo && (
            <span className="chip on" style={{ fontSize: 12, minHeight: 0, padding: '2px 8px' }}>
              {nomeRodada(resumo.rodada)}
            </span>
          )}
          <div>{book.autor}</div>
          <div className="small muted">{[book.editora, book.ano, book.paginas && qtd(book.paginas, book)].filter(Boolean).join(' · ')}</div>
        </div>
      </div>

      <div className="chips" style={{ marginTop: 8 }}>
        {STATUS.map((s) => (
          <button key={s.s} className={`chip${book.status === s.s ? ' on' : ''}`} onClick={() => mudarStatus(book, s.s)}>
            {s.label}
          </button>
        ))}
      </div>

      {book.status === 'lido' && (
        <div className="row gap-s estrelas">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={n <= (book.nota ?? 0) ? 'on' : ''} onClick={() => db.books.update(id, { nota: book.nota === n ? undefined : n })} aria-label={`${n} estrelas`}>
              ★
            </button>
          ))}
        </div>
      )}

      {book.paginas > 0 && <CardProgresso book={book} resumo={resumo} />}
      {book.metaDiaria && book.status === 'lendo' ? <CardMetaLivro book={book} meta={book.metaDiaria} resumo={resumo} /> : null}

      {book.status !== 'lido' && (
        <button className="btn primary" onClick={() => go({ name: 'registrar', id })}>
          Registrar leitura
        </button>
      )}
      {book.status === 'lido' && book.terminadoEm && (
        <button className="btn" onClick={() => reler(book)}>
          ↻ Reler este livro
        </button>
      )}
      {resumo.relendo && <Releitura book={book} resumo={resumo} />}

      <div className="seg" style={{ marginTop: 18 }}>
        <button className={aba === 'leituras' ? 'on' : ''} onClick={() => trocarAba('leituras')}>
          Leituras <span className="muted">{resumo.numLeituras}</span>
        </button>
        <button className={aba === 'anotacoes' ? 'on' : ''} onClick={() => trocarAba('anotacoes')}>
          Anotações <span className="muted">{resumo.anotadas.length}</span>
        </button>
      </div>

      {aba === 'leituras' ? (
        <ListaLeituras book={book} leituras={leituras} totalMinutos={resumo.totalMinutos} relendo={resumo.relendo} editando={editando} setEditando={setEditando} />
      ) : (
        <ListaAnotacoes book={book} anotadas={resumo.anotadas} relendo={resumo.relendo} editando={editando} setEditando={setEditando} />
      )}

      <div className="row between" style={{ marginTop: 18 }}>
        <button className="link" onClick={() => go({ name: 'form', id })}>
          Editar dados
        </button>
        <Confirmar
          onConfirm={async () => {
            await apagarLivro(id)
            go({ name: 'estante' })
          }}
        >
          Remover da estante
        </Confirmar>
      </div>
      {book.isbn && <div className="small muted">ISBN {book.isbn}</div>}
    </div>
  )
}
