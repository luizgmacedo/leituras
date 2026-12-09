import type { Book } from '@/db/db'
import { Barra } from '@/shared/ui/Barra'
import { pct, qtd, unidadeDe } from '../unidade'
import type { ResumoLivro } from './resumoLivro'

export function CardProgresso({ book, resumo }: { book: Book; resumo: ResumoLivro }) {
  const u = unidadeDe(book)
  const { restantes, previsao } = resumo
  let rodape = `Faltam ${qtd(restantes, book)}`
  if (book.status === 'lido' && book.terminadoEm) {
    const dias = book.iniciadoEm ? ` · ${Math.max(1, Math.round((book.terminadoEm - book.iniciadoEm) / 864e5))} dias` : ''
    rodape = `Terminado em ${new Date(book.terminadoEm).toLocaleDateString('pt-BR')}${dias}`
  } else if (previsao) {
    const ritmo = previsao.ritmo.toFixed(previsao.ritmo < 10 ? 1 : 0)
    rodape += ` — no seu ritmo (${ritmo} ${u.curto}/dia), termina em ~${previsao.diasRestantes} dia${previsao.diasRestantes === 1 ? '' : 's'}`
  }
  return (
    <div className="card soft">
      <div className="row between small">
        <span>
          {u.pos} {book.paginaAtual} de {book.paginas}
        </span>
        <b>{Math.round(pct(book) * 100)}%</b>
      </div>
      <Barra p={pct(book)} />
      <div className="small muted">{rodape}</div>
    </div>
  )
}
