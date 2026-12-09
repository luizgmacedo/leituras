import { useLiveQuery } from 'dexie-react-hooks'
import type { Go } from '@/app/rotas'
import { db } from '@/db/db'
import { fmtTempo, iniciarCronometro, pararCronometro, useCronometro } from '@/features/leituras/cronometro'
import { pct, contaPaginas, qtd, unidadeDe } from '@/features/livros/unidade'
import { bateuMeta, sequencia, totaisPorDia, valorDoDia } from '@/features/metas/estatisticas'
import { getMetaDiaria } from '@/features/metas/meta'
import { addDays, dayKey, cap } from '@/shared/datas'
import { Barra } from '@/shared/ui/Barra'
import { Capa } from '@/shared/ui/Capa'


const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

export default function Hoje({ go }: { go: Go }) {
  const hoje = new Date()
  const data = useLiveQuery(async () => {
    const desde = dayKey(addDays(hoje, -400))
    const [books, leituras, meta] = await Promise.all([db.books.toArray(), db.leituras.where('dia').aboveOrEqual(desde).toArray(), getMetaDiaria()])
    const lendo = books.filter((b) => b.status === 'lendo')
    const semPaginas = new Set(books.filter((b) => !contaPaginas(b)).map((b) => b.id!))
    const kHoje = dayKey(hoje)
    const hojePorLivro = new Map<number, number>()
    for (const l of leituras) if (l.dia === kHoje) hojePorLivro.set(l.bookId, (hojePorLivro.get(l.bookId) ?? 0) + l.paginas)
    const ultima = new Map<number, number>()
    for (const l of leituras) ultima.set(l.bookId, Math.max(ultima.get(l.bookId) ?? 0, l.em))
    lendo.sort((a, b) => (ultima.get(b.id!) ?? b.iniciadoEm ?? 0) - (ultima.get(a.id!) ?? a.iniciadoEm ?? 0))
    return { lendo, porDia: totaisPorDia(leituras, semPaginas), meta, hojePorLivro }
  })
  const { c: crono, seg } = useCronometro()
  if (!data) return null
  const { lendo, porDia, meta, hojePorLivro } = data

  const feito = valorDoDia(porDia.get(dayKey(hoje)), meta)
  const p = Math.min(1, feito / meta.valor)
  const unidade = meta.tipo === 'paginas' ? 'páginas' : 'minutos'
  const seq = sequencia(porDia, meta, hoje)
  const seg0 = addDays(hoje, -((hoje.getDay() + 6) % 7))
  const livroCrono = crono ? lendo.find((b) => b.id === crono.bookId) : undefined

  function parar() {
    if (!crono) return
    const min = pararCronometro()
    go({ name: 'registrar', id: crono.bookId, minutos: min })
  }

  return (
    <div className="screen">
      <div className="row between">
        <h1>Hoje</h1>
        <span className="muted small">
          {cap(hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' }))}
        </span>
      </div>

      {crono && (
        <div className="banner row between">
          <span>
            Lendo{livroCrono ? ` ${livroCrono.titulo}` : ''}
            <br />
            <b className="tabular" style={{ fontSize: 26 }}>
              {fmtTempo(seg)}
            </b>
          </span>
          <button className="btn primary small" onClick={parar}>
            Parar e registrar
          </button>
        </div>
      )}

      <div className="ring" style={{ ['--p' as string]: p }}>
        <div>
          <div className="huge">{feito}</div>
          <div className="muted small">
            de {meta.valor} {unidade}
          </div>
          <div className="small" style={{ marginTop: 6, fontWeight: 700 }}>
            {feito >= meta.valor ? 'Meta batida ✓' : `faltam ${meta.valor - feito}`}
          </div>
        </div>
      </div>

      <div className="center-text small" style={{ padding: 0 }}>
        {seq > 0 ? (
          <span className="streak">
            🔥 {seq} dia{seq === 1 ? '' : 's'} seguido{seq === 1 ? '' : 's'}
          </span>
        ) : (
          <span className="muted">Bata a meta hoje para começar uma sequência</span>
        )}
      </div>

      <div className="week">
        {DIAS.map((d, i) => {
          const dia = addDays(seg0, i)
          const k = dayKey(dia)
          const t = porDia.get(k)
          const ok = bateuMeta(t, meta)
          const parcial = !ok && valorDoDia(t, meta) > 0
          return (
            <div key={i} className={`day${k === dayKey(hoje) ? ' today' : ''}${ok ? ' done' : ''}${parcial ? ' part' : ''}`}>
              {d}
              <b>{ok ? '✓' : dia.getDate()}</b>
            </div>
          )
        })}
      </div>

      <h3>Lendo agora</h3>
      {lendo.length === 0 && (
        <div className="card soft">
          <p style={{ margin: '0 0 10px' }}>Nenhum livro em leitura.</p>
          <button className="btn primary" onClick={() => go({ name: 'adicionar' })}>
            Adicionar livro
          </button>
        </div>
      )}
      {lendo.map((b) => {
        const u = unidadeDe(b)
        const hojeLivro = hojePorLivro.get(b.id!) ?? 0
        return (
        <div key={b.id} className="card livro-card">
          <button className="row gap" style={{ textAlign: 'left', alignItems: 'flex-start' }} onClick={() => go({ name: 'livro', id: b.id! })}>
            <Capa book={b} w={52} />
            <span className="grow">
              <b className="titulo-livro">{b.titulo}</b>
              <span className="muted small block">
                {b.autor}
                {b.releituras?.length ? ` · relendo (${b.releituras.length + 1}ª vez)` : ''}
              </span>
              <Barra p={pct(b)} />
              <span className="small muted">
                {u.pos} {b.paginaAtual}
                {b.paginas ? ` de ${b.paginas} · ${Math.round(pct(b) * 100)}%` : ''}
              </span>
              {b.metaDiaria ? (
                <span className={`small block meta-livro${hojeLivro >= b.metaDiaria ? ' ok' : ''}`}>
                  {hojeLivro >= b.metaDiaria
                    ? `✓ meta do livro batida (${qtd(hojeLivro, b)} hoje)`
                    : `Meta do livro: ${hojeLivro}/${qtd(b.metaDiaria, b)} hoje`}
                </span>
              ) : null}
            </span>
          </button>
          <div className="row gap" style={{ marginTop: 10 }}>
            <button className="btn small grow" onClick={() => go({ name: 'registrar', id: b.id! })}>
              Registrar {u.sing}
            </button>
            {crono?.bookId === b.id ? (
              <button className="btn primary small grow" onClick={parar}>
                ■ Parar {fmtTempo(seg)}
              </button>
            ) : (
              <button className="btn primary small grow" disabled={!!crono} onClick={() => iniciarCronometro(b.id!)}>
                ▶ Ler agora
              </button>
            )}
          </div>
        </div>
        )
      })}
    </div>
  )
}
