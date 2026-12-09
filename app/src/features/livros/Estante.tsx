import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Go } from '@/app/rotas'
import { db, type Status } from '@/db/db'
import { pct } from './unidade'
import { Barra } from '@/shared/ui/Barra'
import { Capa } from '@/shared/ui/Capa'


const ABAS: { s: Status; label: string }[] = [
  { s: 'lendo', label: 'Lendo' },
  { s: 'quero', label: 'Quero ler' },
  { s: 'lido', label: 'Lidos' },
  { s: 'abandonado', label: 'Parados' },
]

let abaSalva: Status = 'lendo'

export default function Estante({ go }: { go: Go }) {
  const [aba, setAba] = useState<Status>(abaSalva)
  const books = useLiveQuery(() => db.books.toArray())
  if (!books) return null
  const cont = (s: Status) => books.filter((b) => b.status === s).length
  const lista = books
    .filter((b) => b.status === aba)
    .sort((a, b) => (b.terminadoEm ?? b.iniciadoEm ?? b.adicionadoEm) - (a.terminadoEm ?? a.iniciadoEm ?? a.adicionadoEm))

  return (
    <div className="screen">
      <div className="row between">
        <h1>Estante</h1>
        <button className="btn primary small" onClick={() => go({ name: 'adicionar' })}>
          + Livro
        </button>
      </div>
      <div className="seg">
        {ABAS.filter((a) => a.s !== 'abandonado' || cont('abandonado') > 0).map((a) => (
          <button
            key={a.s}
            className={aba === a.s ? 'on' : ''}
            onClick={() => {
              abaSalva = a.s
              setAba(a.s)
            }}
          >
            {a.label} <span className="muted">{cont(a.s)}</span>
          </button>
        ))}
      </div>

      {lista.length === 0 ? (
        <div className="center-text muted" style={{ padding: '40px 10px' }}>
          {aba === 'quero' ? 'Sua lista de próximas leituras está vazia.' : aba === 'lido' ? 'Os livros que você terminar aparecem aqui.' : 'Nada por aqui.'}
          <br />
          <button className="link" style={{ margin: '10px auto 0', display: 'block' }} onClick={() => go({ name: 'adicionar' })}>
            Adicionar livro
          </button>
        </div>
      ) : (
        <div className="grade">
          {lista.map((b) => (
            <button key={b.id} className="grade-item" onClick={() => go({ name: 'livro', id: b.id! })}>
              <Capa book={b} w={104} />
              {b.status === 'lendo' && <Barra p={pct(b)} />}
              <span className="small grade-titulo">{b.titulo}</span>
              <span className="small muted grade-titulo">{b.status === 'lido' && b.nota ? '★'.repeat(b.nota) : b.autor}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
