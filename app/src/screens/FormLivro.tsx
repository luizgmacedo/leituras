import { useEffect, useRef, useState } from 'react'
import type { Go, Route } from '../App'
import { db, type Book, type Status } from '../db'
import { salvarLivro } from '../lib/actions'
import { buscarCapa, todasAsCapas } from '../lib/lookup'
import { Capa } from '../lib/ui'
import { UNIDADES, unidadeDe } from '../domain/unidade'
import type { Unidade } from '../db'

const STATUS: { s: Status; label: string }[] = [
  { s: 'lendo', label: 'Lendo agora' },
  { s: 'quero', label: 'Quero ler' },
  { s: 'lido', label: 'Já li' },
]

export default function FormLivro({ route, go }: { route: Extract<Route, { name: 'form' }>; go: Go }) {
  const [b, setB] = useState<Partial<Book> | null>(route.id ? null : { status: 'lendo', paginaAtual: 0, ...route.info })
  const fileRef = useRef<HTMLInputElement>(null)

  const [capas, setCapas] = useState<string[] | null>(null)
  const [procurando, setProcurando] = useState<'auto' | 'todas' | null>(null)

  useEffect(() => {
    if (route.id) db.books.get(route.id).then((x) => setB(x ?? {}))
  }, [route.id])

  // livro novo vindo da busca: confere a capa e, se não tiver, procura na internet
  useEffect(() => {
    if (route.id || !route.info?.titulo) return
    let vivo = true
    setProcurando('auto')
    buscarCapa(route.info).then((url) => {
      if (!vivo) return
      setB((prev) => (prev ? { ...prev, capaUrl: url } : prev))
      setProcurando(null)
    })
    return () => {
      vivo = false
    }
  }, [route.id, route.info])

  if (!b) return null
  const up = (p: Partial<Book>) => setB((prev) => ({ ...prev, ...p }))

  async function outrasCapas() {
    setProcurando('todas')
    setCapas(await todasAsCapas({ isbn: b!.isbn, titulo: b!.titulo, autor: b!.autor, capaUrl: b!.capaUrl }))
    setProcurando(null)
  }
  const ok = !!b.titulo?.trim()

  async function salvar() {
    const id = await salvarLivro({
      ...(b as Book),
      titulo: b!.titulo!.trim(),
      autor: (b!.autor ?? '').trim(),
      paginas: Number(b!.paginas) || 0,
      paginaAtual: Math.min(Number(b!.paginaAtual) || 0, Number(b!.paginas) || Infinity),
      status: b!.status ?? 'quero',
    })
    go(route.id ? { name: 'livro', id } : b!.status === 'lendo' ? { name: 'hoje' } : { name: 'livro', id })
  }

  return (
    <div className="screen">
      <button className="link muted" onClick={() => go(route.id ? { name: 'livro', id: route.id } : { name: 'adicionar' })}>
        ‹ Voltar
      </button>
      <h1>{route.id ? 'Editar livro' : 'Confirme os dados'}</h1>
      {route.aviso && <div className="banner">{route.aviso}</div>}

      <div className="row gap" style={{ alignItems: 'flex-end', margin: '6px 0' }}>
        <Capa book={{ titulo: b.titulo || '?', capaUrl: b.capaUrl, capaFoto: b.capaFoto }} w={90} />
        <div className="col">
          <button className="btn small" onClick={() => fileRef.current?.click()}>
            {b.capaFoto || b.capaUrl ? 'Trocar capa' : 'Adicionar capa'}
          </button>
          <button className="btn small ghost" disabled={!b.titulo || !!procurando} onClick={outrasCapas}>
            {procurando === 'todas' ? 'Procurando…' : 'Buscar capas na internet'}
          </button>
          {procurando === 'auto' && <span className="small muted">procurando capa…</span>}
          {b.capaFoto && (
            <button className="link muted small" onClick={() => up({ capaFoto: undefined })}>
              remover foto
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) up({ capaFoto: await reduzir(f) })
              e.target.value = ''
            }}
          />
        </div>
      </div>

      {capas && (
        <div className="capas-opcoes">
          {capas.length === 0 && <span className="small muted">Nenhuma capa encontrada. Use uma foto.</span>}
          {capas.map((u) => (
            <button
              key={u}
              className={!b.capaFoto && b.capaUrl === u ? 'on' : ''}
              onClick={() => {
                up({ capaUrl: u, capaFoto: undefined })
                setCapas(null)
              }}
            >
              <img src={u} alt="" referrerPolicy="no-referrer" />
            </button>
          ))}
        </div>
      )}

      <label className="lbl">
        Título
        <input className="field" value={b.titulo ?? ''} onChange={(e) => up({ titulo: e.target.value })} />
      </label>
      <label className="lbl">
        Autor
        <input className="field" value={b.autor ?? ''} onChange={(e) => up({ autor: e.target.value })} />
      </label>
      <div className="row gap">
        <label className="lbl grow">
          {unidadeDe(b).plural[0].toUpperCase() + unidadeDe(b).plural.slice(1)}
          <input className="field" inputMode="numeric" value={b.paginas ?? ''} onChange={(e) => up({ paginas: Number(e.target.value.replace(/\D/g, '')) || undefined })} />
        </label>
        <label className="lbl grow">
          Editora
          <input className="field" value={b.editora ?? ''} onChange={(e) => up({ editora: e.target.value })} />
        </label>
      </div>
      {b.isbn && <div className="small muted">ISBN {b.isbn}</div>}

      <h3>Contar o avanço em</h3>
      <div className="chips">
        {(Object.keys(UNIDADES) as Unidade[]).map((k) => (
          <button key={k} className={`chip${(b.unidade ?? 'paginas') === k ? ' on' : ''}`} onClick={() => up({ unidade: k === 'paginas' ? undefined : k })}>
            {UNIDADES[k].plural[0].toUpperCase() + UNIDADES[k].plural.slice(1)}
          </button>
        ))}
      </div>
      {b.unidade === 'pontos' && <div className="small muted">Para livros numerados em pontos (Caminho, Sulco, Forja…): o total é o número de pontos.</div>}

      <label className="lbl">
        Meta diária deste livro (opcional)
        <div className="row gap">
          <input
            className="field"
            inputMode="numeric"
            placeholder="usar só a meta geral"
            value={b.metaDiaria ?? ''}
            onChange={(e) => up({ metaDiaria: Number(e.target.value.replace(/\D/g, '')) || undefined })}
          />
          <span className="muted">{unidadeDe(b).plural}/dia</span>
        </div>
      </label>

      {!route.id && (
        <>
          <h3>Status</h3>
          <div className="chips">
            {STATUS.map((s) => (
              <button key={s.s} className={`chip${b.status === s.s ? ' on' : ''}`} onClick={() => up({ status: s.s })}>
                {s.label}
              </button>
            ))}
          </div>
        </>
      )}
      {b.status === 'lendo' && (
        <label className="lbl">
          {b.unidade && b.unidade !== 'paginas' ? `Já estou no ${unidadeDe(b).sing}` : 'Já estou na página'}
          <input className="field" inputMode="numeric" value={b.paginaAtual || ''} placeholder="0" onChange={(e) => up({ paginaAtual: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
        </label>
      )}

      <button className="btn primary big-btn bottom" disabled={!ok} onClick={salvar}>
        {route.id ? 'Salvar' : 'Adicionar à estante'}
      </button>
    </div>
  )
}

/** Reduz a foto para ~600px de altura (economiza espaço no aparelho). */
async function reduzir(f: File): Promise<Blob> {
  let img: ImageBitmap | HTMLImageElement
  try {
    img = await createImageBitmap(f)
  } catch {
    // alguns formatos (ex.: HEIC) só decodificam via <img>
    try {
      img = await carregarImg(f)
    } catch {
      return f
    }
  }
  const h = Math.min(600, img.height)
  const w = Math.round((img.width / img.height) * h)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.drawImage(img, 0, 0, w, h)
  return new Promise((res) => c.toBlob((b) => res(b ?? f), 'image/jpeg', 0.82))
}

function carregarImg(f: File): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f)
    const i = new Image()
    i.onload = () => {
      URL.revokeObjectURL(url)
      res(i)
    }
    i.onerror = (e) => {
      URL.revokeObjectURL(url)
      rej(e)
    }
    i.src = url
  })
}
