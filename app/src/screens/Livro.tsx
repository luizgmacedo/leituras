import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Status } from '../db'
import type { Go } from '../App'
import { previsaoTermino, totaisPorDia } from '../domain/stats'
import { apagarLeitura, apagarLivro, mudarStatus } from '../lib/actions'
import { Barra, Capa, Confirmar, pct } from '../lib/ui'

const STATUS: { s: Status; label: string }[] = [
  { s: 'quero', label: 'Quero ler' },
  { s: 'lendo', label: 'Lendo' },
  { s: 'lido', label: 'Lido' },
  { s: 'abandonado', label: 'Parado' },
]

export function fmtDia(dia: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  const [y, m, d] = dia.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', opts)
}

export default function Livro({ id, go }: { id: number; go: Go }) {
  const data = useLiveQuery(async () => {
    const book = await db.books.get(id)
    const leituras = await db.leituras.where('bookId').equals(id).reverse().sortBy('em')
    const todas = await db.leituras.toArray()
    return { book, leituras, porDia: totaisPorDia(todas) }
  }, [id])
  if (!data) return null
  const { book, leituras, porDia } = data
  if (!book)
    return (
      <div className="screen">
        <button className="link muted" onClick={() => go({ name: 'estante' })}>
          ‹ Estante
        </button>
        <p className="muted">Livro não encontrado.</p>
      </div>
    )

  const restantes = book.paginas - book.paginaAtual
  const prev = book.status === 'lendo' && book.paginas ? previsaoTermino(restantes, porDia, new Date()) : null
  const totalMin = leituras.reduce((a, l) => a + (l.minutos ?? 0), 0)

  return (
    <div className="screen">
      <button className="link muted" onClick={() => go({ name: 'estante' })}>
        ‹ Estante
      </button>
      <div className="row gap" style={{ alignItems: 'flex-start' }}>
        <Capa book={book} w={100} />
        <div className="grow">
          <h2 style={{ marginTop: 0 }}>{book.titulo}</h2>
          <div>{book.autor}</div>
          <div className="small muted">{[book.editora, book.ano, book.paginas && `${book.paginas} páginas`].filter(Boolean).join(' · ')}</div>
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

      {book.paginas > 0 && (
        <div className="card soft">
          <div className="row between small">
            <span>
              p. {book.paginaAtual} de {book.paginas}
            </span>
            <b>{Math.round(pct(book) * 100)}%</b>
          </div>
          <Barra p={pct(book)} />
          <div className="small muted">
            {book.status === 'lido' && book.terminadoEm
              ? `Terminado em ${new Date(book.terminadoEm).toLocaleDateString('pt-BR')}${book.iniciadoEm ? ` · ${Math.max(1, Math.round((book.terminadoEm - book.iniciadoEm) / 864e5))} dias` : ''}`
              : prev
                ? `Faltam ${restantes} páginas — no seu ritmo (${prev.ritmo.toFixed(prev.ritmo < 10 ? 1 : 0)} p/dia), termina em ~${prev.diasRestantes} dia${prev.diasRestantes === 1 ? '' : 's'}`
                : `Faltam ${restantes} páginas`}
          </div>
        </div>
      )}

      {book.status !== 'lido' && (
        <button className="btn primary" onClick={() => go({ name: 'registrar', id })}>
          Registrar leitura
        </button>
      )}

      <h3>
        Leituras{leituras.length ? ` · ${leituras.length}` : ''}
        {totalMin ? ` · ${Math.floor(totalMin / 60)}h${String(totalMin % 60).padStart(2, '0')}` : ''}
      </h3>
      {leituras.length === 0 ? (
        <p className="muted small">Nenhuma leitura registrada ainda.</p>
      ) : (
        <div className="list">
          {leituras.map((l) => (
            <div key={l.id}>
              <span>
                {fmtDia(l.dia, { weekday: 'short', day: 'numeric', month: 'short' })}
                <span className="small muted block">
                  p. {l.paginaDe}→{l.paginaAte}
                  {l.minutos ? ` · ${l.minutos} min` : ''}
                </span>
              </span>
              <span>
                <b>+{l.paginas}</b>
                <br />
                <Confirmar className="link muted small" onConfirm={() => apagarLeitura(l)}>
                  apagar
                </Confirmar>
              </span>
            </div>
          ))}
        </div>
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
