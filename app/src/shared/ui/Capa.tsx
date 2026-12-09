import { useState } from 'react'
import type { Book } from '@/db/db'
import { useObjectUrl } from '@/shared/ui/useObjectUrl'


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
