import { useEffect, useState } from 'react'
import type { Book } from '../db'

export function useObjectUrl(b?: Blob): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!b) return setUrl(undefined)
    const u = URL.createObjectURL(b)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [b])
  return url
}

const TONS = ['#c9b79c', '#9fb4a6', '#a9a3c4', '#c4a3a3', '#a3b8c4', '#c4bb8f']

export function Capa({ book, w = 56 }: { book: Pick<Book, 'titulo' | 'capaUrl' | 'capaFoto'>; w?: number }) {
  const foto = useObjectUrl(book.capaFoto)
  const [erro, setErro] = useState(false)
  const src = foto ?? (erro ? undefined : book.capaUrl)
  const style = { width: w, height: Math.round(w * 1.5) }
  if (src)
    return <img className="capa" style={style} src={src} alt="" referrerPolicy="no-referrer" onError={() => setErro(true)} />
  const tom = TONS[[...book.titulo].reduce((a, c) => a + c.charCodeAt(0), 0) % TONS.length]
  return (
    <div className="capa vazia" style={{ ...style, background: tom, fontSize: Math.max(9, w / 7) }}>
      {book.titulo}
    </div>
  )
}

export function Barra({ p }: { p: number }) {
  return (
    <div className="barra">
      <div style={{ width: `${Math.min(100, Math.max(0, p * 100))}%` }} />
    </div>
  )
}

export function pct(b: Pick<Book, 'paginaAtual' | 'paginas'>): number {
  return b.paginas ? b.paginaAtual / b.paginas : 0
}

/** Botão que pede um segundo toque para confirmar. */
export function Confirmar({ children, onConfirm, className = 'link danger' }: { children: string; onConfirm: () => void; className?: string }) {
  const [armado, setArmado] = useState(false)
  useEffect(() => {
    if (!armado) return
    const t = setTimeout(() => setArmado(false), 3000)
    return () => clearTimeout(t)
  }, [armado])
  return (
    <button className={className} onClick={() => (armado ? onConfirm() : setArmado(true))}>
      {armado ? 'Toque de novo para confirmar' : children}
    </button>
  )
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
