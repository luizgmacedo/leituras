import { useState } from 'react'
import type { Go } from '../App'
import { db } from '../db'
import { normalizarIsbn } from '../domain/isbn'
import { buscarPorIsbn, buscarPorTexto, type BookInfo } from '../lib/lookup'
import { Capa } from '../lib/ui'

/** Busca o ISBN e abre o formulário já preenchido (ou o livro, se já estiver na estante). */
export async function abrirIsbn(isbn: string, go: Go) {
  const ja = await db.books.where('isbn').equals(isbn).first()
  if (ja) return go({ name: 'livro', id: ja.id! })
  const info = await buscarPorIsbn(isbn)
  if (info) go({ name: 'form', info })
  else go({ name: 'form', info: { isbn }, aviso: `Não encontrei o ISBN ${isbn} nas bases. Preencha à mão.` })
}

export default function Adicionar({ go }: { go: Go }) {
  const [isbn, setIsbn] = useState('')
  const [q, setQ] = useState('')
  const [buscando, setBuscando] = useState<'isbn' | 'texto' | null>(null)
  const [erro, setErro] = useState('')
  const [res, setRes] = useState<BookInfo[] | null>(null)

  async function porIsbn() {
    const n = normalizarIsbn(isbn)
    if (!n) return setErro('ISBN inválido. Confira os 13 números (ou 10) da contracapa.')
    setErro('')
    setBuscando('isbn')
    await abrirIsbn(n, go)
    setBuscando(null)
  }

  async function porTexto() {
    if (q.trim().length < 2) return
    setBuscando('texto')
    setRes(await buscarPorTexto(q.trim()))
    setBuscando(null)
  }

  return (
    <div className="screen">
      <button className="link muted" onClick={() => go({ name: 'estante' })}>
        ‹ Estante
      </button>
      <h1>Adicionar livro</h1>

      <button className="btn primary big-btn" onClick={() => go({ name: 'scanner' })}>
        📷 Escanear código de barras
      </button>
      <p className="small muted" style={{ margin: '2px 0 0' }}>
        Fica na contracapa — o número começa com 978 ou 979.
      </p>

      <h3>Ou digite o ISBN</h3>
      <form
        className="row gap"
        onSubmit={(e) => {
          e.preventDefault()
          porIsbn()
        }}
      >
        <input className="field grow" inputMode="numeric" placeholder="978…" value={isbn} onChange={(e) => setIsbn(e.target.value)} />
        <button className="btn small" disabled={!isbn || buscando === 'isbn'}>
          {buscando === 'isbn' ? '…' : 'Buscar'}
        </button>
      </form>
      {erro && <div className="small danger">{erro}</div>}

      <h3>Ou busque pelo título</h3>
      <form
        className="row gap"
        onSubmit={(e) => {
          e.preventDefault()
          porTexto()
        }}
      >
        <input className="field grow" placeholder="título ou autor" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" />
        <button className="btn small" disabled={q.trim().length < 2 || buscando === 'texto'}>
          {buscando === 'texto' ? '…' : 'Buscar'}
        </button>
      </form>
      {res && (
        <div className="list">
          {res.length === 0 && <p className="muted small">Nada encontrado.</p>}
          {res.map((b, i) => (
            <button key={i} className="list-row" onClick={() => go({ name: 'form', info: b })}>
              <span className="row gap" style={{ alignItems: 'flex-start' }}>
                <Capa book={b} w={36} />
                <span>
                  <b>{b.titulo}</b>
                  <span className="small muted block">
                    {[b.autor, b.ano, b.paginas && `${b.paginas} p.`].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </span>
              <span className="muted">›</span>
            </button>
          ))}
        </div>
      )}

      <button className="link muted" style={{ marginTop: 16 }} onClick={() => go({ name: 'form' })}>
        Cadastrar à mão
      </button>
    </div>
  )
}
