import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Go } from '@/app/rotas'
import { db } from '@/db/db'
import { conclusoes } from '@/features/livros/releitura'
import { contaPaginas, faixa } from '@/features/livros/unidade'
import { bateuMeta, melhorSequencia, sequencia, totaisPorDia, valorDoDia } from '@/features/metas/estatisticas'
import { getMetaDiaria } from '@/features/metas/meta'
import { dayKey, monthGrid, cap } from '@/shared/datas'
import { Capa } from '@/shared/ui/Capa'


const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

export default function Historico({ go }: { go: Go }) {
  const hoje = new Date()
  const [mes, setMes] = useState({ ano: hoje.getFullYear(), mes: hoje.getMonth() })
  const [sel, setSel] = useState(dayKey(hoje))
  const data = useLiveQuery(async () => {
    const [leituras, books, meta] = await Promise.all([db.leituras.toArray(), db.books.toArray(), getMetaDiaria()])
    return { leituras, books, meta }
  })
  if (!data) return null
  const { leituras, books, meta } = data
  const bookBy = new Map(books.map((b) => [b.id!, b]))
  const porDia = totaisPorDia(leituras, new Set(books.filter((b) => !contaPaginas(b)).map((b) => b.id!)))
  const grid = monthGrid(mes.ano, mes.mes)
  const prefixo = `${mes.ano}-${String(mes.mes + 1).padStart(2, '0')}`

  let pagMes = 0
  let minMes = 0
  let diasLendo = 0
  let diasMeta = 0
  for (const [k, t] of porDia) {
    if (!k.startsWith(prefixo)) continue
    pagMes += t.paginas
    minMes += t.minutos
    if (t.paginas || t.minutos) diasLendo++
    if (bateuMeta(t, meta)) diasMeta++
  }
  const lidosAno = books
    .flatMap((b) => conclusoes(b).map((c) => ({ b, ...c })))
    .filter((c) => new Date(c.terminadoEm).getFullYear() === mes.ano)
    .sort((x, y) => y.terminadoEm - x.terminadoEm)
  const doDia = leituras.filter((l) => l.dia === sel).sort((a, b) => a.em - b.em)
  const totSel = porDia.get(sel)

  function mudarMes(delta: number) {
    const d = new Date(mes.ano, mes.mes + delta, 1)
    setMes({ ano: d.getFullYear(), mes: d.getMonth() })
  }

  return (
    <div className="screen">
      <h1>Histórico</h1>

      <div className="stats">
        <div>
          <b>{sequencia(porDia, meta, hoje)}</b>
          <span>sequência</span>
        </div>
        <div>
          <b>{melhorSequencia(porDia, meta)}</b>
          <span>melhor</span>
        </div>
        <div>
          <b>{lidosAno.length}</b>
          <span>lidos em {mes.ano}</span>
        </div>
      </div>

      <div className="cal">
        <div className="row between">
          <button className="chip" onClick={() => mudarMes(-1)} aria-label="mês anterior">
            ‹
          </button>
          <b className="cal-title">
            {MESES[mes.mes]} {mes.ano}
          </b>
          <button className="chip" onClick={() => mudarMes(1)} aria-label="próximo mês">
            ›
          </button>
        </div>
        <div className="small muted center-text" style={{ padding: '2px 0 6px' }}>
          {pagMes} páginas{minMes ? ` · ${Math.floor(minMes / 60)}h${String(minMes % 60).padStart(2, '0')}` : ''} · meta em {diasMeta} de {diasLendo} dias lidos
        </div>
        <div className="cal-grid">
          {SEMANA.map((d, i) => (
            <div key={i} className="cal-head">
              {d}
            </div>
          ))}
          {grid.flat().map((d, i) => {
            if (!d) return <div key={i} />
            const k = dayKey(d)
            const t = porDia.get(k)
            const st = bateuMeta(t, meta) ? 'meta' : valorDoDia(t, meta) > 0 || t?.paginas ? 'parcial' : d > hoje ? 'futuro' : ''
            return (
              <button key={i} className={`cal-day ${st}${k === dayKey(hoje) ? ' hoje' : ''}${k === sel ? ' sel' : ''}`} onClick={() => setSel(k)}>
                {d.getDate()}
              </button>
            )
          })}
        </div>
        <div className="cal-legend small muted">
          <span>
            <i className="dot meta" /> bateu a meta
          </span>
          <span>
            <i className="dot parcial" /> leu um pouco
          </span>
        </div>

        <div className="card cal-detail">
          <div className="small muted">
            {(() => {
              const [y, m, d] = sel.split('-').map(Number)
              return cap(new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))
            })()}
          </div>
          {doDia.length === 0 ? (
            <div style={{ paddingTop: 4 }}>Sem leitura neste dia</div>
          ) : (
            <>
              {doDia.map((l) => {
                const b = bookBy.get(l.bookId)
                return (
                  <button key={l.id} className="list-row" onClick={() => b && go({ name: 'livro', id: b.id! })}>
                    <span>
                      <b>{b?.titulo ?? 'Livro removido'}</b>
                      <span className="small muted block">
                        {faixa(l.paginaDe, l.paginaAte, b)}
                        {l.minutos ? ` · ${l.minutos} min` : ''}
                      </span>
                      {l.anotacao && <span className="small block nota-dia">“{l.anotacao.length > 120 ? l.anotacao.slice(0, 120) + '…' : l.anotacao}”</span>}
                    </span>
                    <span>+{l.paginas}{b && !contaPaginas(b) ? ` ${b.unidade === 'pontos' ? 'pt' : 'cap'}` : ''} ›</span>
                  </button>
                )
              })}
              <div className="small" style={{ paddingTop: 6 }}>
                Total: {totSel?.paginas ?? 0} páginas{totSel?.minutos ? ` · ${totSel.minutos} min` : ''} — {bateuMeta(totSel, meta) ? 'meta batida ✓' : `meta de ${meta.valor} ${meta.tipo === 'paginas' ? 'páginas' : 'min'} não batida`}
              </div>
            </>
          )}
        </div>
      </div>

      <h3>Lidos em {mes.ano}</h3>
      {lidosAno.length === 0 ? (
        <p className="muted small">Nenhum livro terminado neste ano ainda.</p>
      ) : (
        <div className="grade">
          {lidosAno.map(({ b, terminadoEm, rodada }) => (
            <button key={`${b.id}-${rodada}`} className="grade-item" onClick={() => go({ name: 'livro', id: b.id! })}>
              <Capa book={b} w={104} />
              <span className="small grade-titulo">{b.titulo}</span>
              <span className="small muted">
                {new Date(terminadoEm).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                {rodada > 1 ? ` · ${rodada}ª leitura` : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
