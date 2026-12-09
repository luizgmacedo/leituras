import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Go } from '@/app/rotas'
import { db, type Leitura, type Status } from '@/db/db'
import { apagarLeitura, salvarAnotacao } from '@/features/leituras/leituras'
import { apagarLivro, mudarStatus } from './livros'
import { cancelarReleitura, reler, rodadaAtual } from './releitura'
import { faixa, qtd, unidadeDe, pct } from './unidade'
import { previsaoTermino, sequencia, totaisPorDia } from '@/features/metas/estatisticas'
import { dayKey } from '@/shared/datas'
import { Barra } from '@/shared/ui/Barra'
import { Capa } from '@/shared/ui/Capa'
import { Confirmar } from '@/shared/ui/Confirmar'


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

let abaSalva: 'leituras' | 'anotacoes' = 'leituras'

function EditorAnotacao({ l, onClose }: { l: Leitura; onClose: () => void }) {
  const [txt, setTxt] = useState(l.anotacao ?? '')
  return (
    <div className="col" style={{ alignItems: 'stretch', width: '100%' }}>
      <textarea className="anotacao-campo" autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Sua anotação…" />
      <div className="row gap">
        <button
          className="btn primary small"
          onClick={async () => {
            await salvarAnotacao(l.id!, txt)
            onClose()
          }}
        >
          Salvar
        </button>
        <button className="link muted" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

export default function Livro({ id, go }: { id: number; go: Go }) {
  const [aba, setAba] = useState(abaSalva)
  const [editando, setEditando] = useState<number | null>(null)
  const data = useLiveQuery(async () => {
    const book = await db.books.get(id)
    const leituras = await db.leituras.where('bookId').equals(id).reverse().sortBy('em')
    return { book, leituras }
  }, [id])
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

  const restantes = book.paginas - book.paginaAtual
  const prev = book.status === 'lendo' && book.paginas ? previsaoTermino(restantes, leituras.filter((l) => (l.rodada ?? 1) === rodadaAtual(book)), new Date()) : null
  const u = unidadeDe(book)
  const kHoje = dayKey(new Date())
  const hojeLivro = leituras.filter((l) => l.dia === kHoje).reduce((a, l) => a + l.paginas, 0)
  const seqLivro = book.metaDiaria ? sequencia(totaisPorDia(leituras), { tipo: 'paginas', valor: book.metaDiaria }, new Date()) : 0
  const totalMin = leituras.reduce((a, l) => a + (l.minutos ?? 0), 0)
  // anotações em ordem de leitura (mais antigas primeiro)
  const anotadas = leituras.filter((l) => l.anotacao).sort((a, b) => a.em - b.em)
  const rodada = rodadaAtual(book)
  const variasRodadas = rodada > 1
  const rot = (n: number) => `${n}ª leitura`
  const cabecalho = (lista: Leitura[], i: number) => {
    if (!variasRodadas) return null
    const r = lista[i].rodada ?? 1
    if (i > 0 && (lista[i - 1].rodada ?? 1) === r) return null
    return (
      <div key={`h${i}`} className="rodada-titulo">
        {rot(r)}
      </div>
    )
  }
  const semLeiturasNaRodada = !leituras.some((l) => (l.rodada ?? 1) === rodada)

  return (
    <div className="screen">
      <button className="link muted" onClick={() => go({ name: 'estante' })}>
        ‹ Estante
      </button>
      <div className="row gap" style={{ alignItems: 'flex-start' }}>
        <Capa book={book} w={100} />
        <div className="grow">
          <h2 style={{ marginTop: 0 }}>{book.titulo}</h2>
          {variasRodadas && <span className="chip on" style={{ fontSize: 12, minHeight: 0, padding: '2px 8px' }}>{rot(rodada)}</span>}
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

      {book.paginas > 0 && (
        <div className="card soft">
          <div className="row between small">
            <span>
              {u.pos} {book.paginaAtual} de {book.paginas}
            </span>
            <b>{Math.round(pct(book) * 100)}%</b>
          </div>
          <Barra p={pct(book)} />
          <div className="small muted">
            {book.status === 'lido' && book.terminadoEm
              ? `Terminado em ${new Date(book.terminadoEm).toLocaleDateString('pt-BR')}${book.iniciadoEm ? ` · ${Math.max(1, Math.round((book.terminadoEm - book.iniciadoEm) / 864e5))} dias` : ''}`
              : prev
                ? `Faltam ${qtd(restantes, book)} — no seu ritmo (${prev.ritmo.toFixed(prev.ritmo < 10 ? 1 : 0)} ${u.curto}/dia), termina em ~${prev.diasRestantes} dia${prev.diasRestantes === 1 ? '' : 's'}`
                : `Faltam ${qtd(restantes, book)}`}
          </div>
        </div>
      )}

      {book.metaDiaria && book.status === 'lendo' ? (
        <div className="card soft">
          <div className="row between small">
            <span>
              Meta deste livro: <b>{qtd(book.metaDiaria, book)}/dia</b>
            </span>
            <b className={hojeLivro >= book.metaDiaria ? 'streak' : ''}>{hojeLivro >= book.metaDiaria ? '✓ hoje' : `${hojeLivro}/${book.metaDiaria} hoje`}</b>
          </div>
          <Barra p={Math.min(1, hojeLivro / book.metaDiaria)} />
          <div className="small muted">
            {seqLivro > 0 ? `🔥 ${seqLivro} dia${seqLivro === 1 ? '' : 's'} seguido${seqLivro === 1 ? '' : 's'} batendo a meta deste livro` : 'Bata a meta hoje para começar uma sequência'}
            {restantes > 0 && !prev ? ` · nesse passo, termina em ~${Math.ceil(restantes / book.metaDiaria)} dias` : ''}
          </div>
        </div>
      ) : null}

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
      {variasRodadas && book.status !== 'lido' && (
        <div className="banner row between gap">
          <span className="small">
            Você está relendo este livro ({rot(rodada)}).
            {!semLeiturasNaRodada && ' Desfazer apaga as leituras e anotações desta releitura.'}
          </span>
          {semLeiturasNaRodada ? (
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
      {variasRodadas && (
        <div className="small muted">
          {(book.releituras ?? []).map((r, i) => (
            <div key={i}>
              {rot(i + 1)}: terminada em {new Date(r.terminadoEm).toLocaleDateString('pt-BR')}
              {r.nota ? ` · ${'★'.repeat(r.nota)}` : ''}
            </div>
          ))}
        </div>
      )}

      <div className="seg" style={{ marginTop: 18 }}>
        {(['leituras', 'anotacoes'] as const).map((a) => (
          <button
            key={a}
            className={aba === a ? 'on' : ''}
            onClick={() => {
              abaSalva = a
              setAba(a)
              setEditando(null)
            }}
          >
            {a === 'leituras' ? 'Leituras' : 'Anotações'} <span className="muted">{a === 'leituras' ? leituras.filter((l) => l.paginas || l.minutos).length : anotadas.length}</span>
          </button>
        ))}
      </div>

      {aba === 'leituras' && (
        <>
          {totalMin > 0 && (
            <div className="small muted">
              Tempo total lendo: {Math.floor(totalMin / 60)}h{String(totalMin % 60).padStart(2, '0')}
            </div>
          )}
          {leituras.length === 0 ? (
            <p className="muted small">Nenhuma leitura registrada ainda.</p>
          ) : (
            <div className="list">
              {leituras.map((l, i) => [
                cabecalho(leituras, i),
                <div key={l.id} style={{ flexWrap: 'wrap' }}>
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
                  {editando === l.id && <EditorAnotacao l={l} onClose={() => setEditando(null)} />}
                </div>,
              ])}
            </div>
          )}
        </>
      )}

      {aba === 'anotacoes' &&
        (anotadas.length === 0 ? (
          <p className="muted small">
            Nenhuma anotação ainda. Ao registrar uma leitura (ou parar o “Ler agora”), escreva no campo Anotações — ou toque em “anotar” numa leitura
            antiga.
          </p>
        ) : (
          <div className="anotacoes">
            {anotadas.map((l, i) => [
              cabecalho(anotadas, i),
              <div key={l.id} className="anotacao">
                <div className="small muted row between">
                  <span>
                    {fmtDia(l.dia, { day: 'numeric', month: 'short', year: 'numeric' })}
                    {l.paginas ? ` · ${faixa(l.paginaDe, l.paginaAte, book, '–')}` : ` · ${u.pos} ${l.paginaAte}`}
                  </span>
                  {editando !== l.id && (
                    <button className="link muted small" style={{ padding: 0 }} onClick={() => setEditando(l.id!)}>
                      editar
                    </button>
                  )}
                </div>
                {editando === l.id ? <EditorAnotacao l={l} onClose={() => setEditando(null)} /> : <p>{l.anotacao}</p>}
              </div>,
            ])}
          </div>
        ))}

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
