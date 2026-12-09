import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Go } from '@/app/rotas'
import { db } from '@/db/db'
import { registrarLeitura } from './leituras'
import { mudarStatus } from '@/features/livros/livros'
import { qtd, unidadeDe } from '@/features/livros/unidade'
import { addDays, dayKey } from '@/shared/datas'
import { Capa } from '@/shared/ui/Capa'


export default function Registrar({ id, minutos: minIni, go }: { id: number; minutos?: number; go: Go }) {
  const book = useLiveQuery(() => db.books.get(id), [id])
  const jaHoje = useLiveQuery(async () => {
    const hoje = dayKey(new Date())
    return (await db.leituras.where('bookId').equals(id).toArray()).filter((l) => l.dia === hoje).reduce((a, l) => a + l.paginas, 0)
  }, [id])
  const [pagina, setPagina] = useState<number | null>(null)
  const [minutos, setMinutos] = useState(minIni ? String(Math.max(1, Math.round(minIni))) : '')
  const [ontem, setOntem] = useState(false)
  const [anotacao, setAnotacao] = useState('')
  const [terminou, setTerminou] = useState(false)

  useEffect(() => {
    if (book && pagina === null) setPagina(book.paginaAtual)
  }, [book, pagina])

  if (!book || pagina === null) return null
  const u = unidadeDe(book)
  const lidas = Math.max(0, pagina - book.paginaAtual)
  const max = book.paginas || 99999
  const set = (n: number) => setPagina(Math.max(book.paginaAtual, Math.min(max, n)))

  async function salvar() {
    const r = await registrarLeitura(book!, { paginaAte: pagina!, minutos: Number(minutos) || undefined, anotacao, dia: ontem ? addDays(new Date(), -1) : new Date() })
    if (r.terminou) setTerminou(true)
    else go({ name: 'hoje' })
  }

  if (terminou)
    return (
      <div className="screen center">
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Capa book={book} w={110} />
        </div>
        <h2>Chegou no fim!</h2>
        <p className="muted">Marcar “{book.titulo}” como lido?</p>
        <button
          className="btn primary big-btn"
          onClick={async () => {
            await mudarStatus(book, 'lido')
            go({ name: 'livro', id })
          }}
        >
          Terminei o livro 🎉
        </button>
        <button className="link muted center-text" onClick={() => go({ name: 'hoje' })}>
          Ainda não
        </button>
      </div>
    )

  return (
    <div className="screen">
      <button className="link muted" onClick={() => go({ name: 'hoje' })}>
        ‹ Voltar
      </button>
      <div className="row gap">
        <Capa book={book} w={44} />
        <div>
          <b>{book.titulo}</b>
          <div className="small muted">
            estava em {u.pos} {book.paginaAtual}
            {book.paginas ? ` de ${book.paginas}` : ''}
          </div>
        </div>
      </div>

      <h3>Parei {book.unidade === 'paginas' || !book.unidade ? 'na página' : `no ${u.sing}`}</h3>
      <div className="stepper">
        <button className="round" onClick={() => set(pagina - 1)} aria-label="menos um">
          −
        </button>
        <input
          className="huge num-input"
          inputMode="numeric"
          value={pagina}
          onChange={(e) => setPagina(Number(e.target.value.replace(/\D/g, '')) || 0)}
          onBlur={() => set(pagina)}
          aria-label={u.sing}
        />
        <button className="round" onClick={() => set(pagina + 1)} aria-label="mais um">
          +
        </button>
      </div>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {u.passos.map((n) => (
          <button key={n} className="chip" onClick={() => set(pagina + n)}>
            +{n}
          </button>
        ))}
        {book.paginas > 0 && (
          <button className="chip" onClick={() => set(book.paginas)}>
            fim
          </button>
        )}
      </div>
      <div className="center-text muted small" style={{ padding: 2 }}>
        {lidas > 0 ? `+${qtd(lidas, book)}` : 'nada novo ainda'}
        {book.metaDiaria && !ontem ? ` · meta do livro: ${Math.min((jaHoje ?? 0) + lidas, 9999)}/${book.metaDiaria} hoje${(jaHoje ?? 0) + lidas >= book.metaDiaria ? ' ✓' : ''}` : ''}
      </div>

      <h3>Tempo lendo</h3>
      <div className="row gap">
        <input className="field" inputMode="numeric" placeholder="minutos (opcional)" value={minutos} onChange={(e) => setMinutos(e.target.value.replace(/\D/g, ''))} />
        <span className="muted">min</span>
      </div>
      <div className="chips">
        {[10, 15, 20, 30].map((n) => (
          <button key={n} className={`chip${minutos === String(n) ? ' on' : ''}`} onClick={() => setMinutos(String(n))}>
            {n}
          </button>
        ))}
      </div>

      <h3>Anotações</h3>
      <textarea
        className="anotacao-campo"
        placeholder="O que você leu, trechos marcantes, ideias… (opcional)"
        value={anotacao}
        onChange={(e) => setAnotacao(e.target.value)}
      />

      <h3>Quando</h3>
      <div className="chips">
        <button className={`chip${!ontem ? ' on' : ''}`} onClick={() => setOntem(false)}>
          Hoje
        </button>
        <button className={`chip${ontem ? ' on' : ''}`} onClick={() => setOntem(true)}>
          Ontem
        </button>
      </div>

      <button className="btn primary big-btn bottom" disabled={lidas === 0 && !Number(minutos) && !anotacao.trim()} onClick={salvar}>
        Salvar leitura
      </button>
    </div>
  )
}
