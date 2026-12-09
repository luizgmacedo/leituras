import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { exportBackup, importBackup } from '@/db/backup'
import type { TipoMeta } from '@/db/db'
import { getMetaDiaria, setMetaDiaria } from '@/features/metas/meta'


const PASSO: Record<TipoMeta, number> = { paginas: 5, minutos: 5 }

export default function Ajustes() {
  const meta = useLiveQuery(getMetaDiaria)
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  if (!meta) return null

  async function exportar() {
    const json = await exportBackup()
    const blob = new Blob([json], { type: 'application/json' })
    const nome = `leituras-backup-${new Date().toISOString().slice(0, 10)}.json`
    const file = new File([blob], nome, { type: 'application/json' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return
      } catch {
        /* cancelado: cai no download */
      }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = nome
    a.click()
  }

  return (
    <div className="screen">
      <h1>Ajustes</h1>

      <h3>Meta diária</h3>
      <div className="card">
        <div className="chips">
          <button className={`chip${meta.tipo === 'paginas' ? ' on' : ''}`} onClick={() => setMetaDiaria({ tipo: 'paginas', valor: meta.tipo === 'paginas' ? meta.valor : 20 })}>
            Páginas
          </button>
          <button className={`chip${meta.tipo === 'minutos' ? ' on' : ''}`} onClick={() => setMetaDiaria({ tipo: 'minutos', valor: meta.tipo === 'minutos' ? meta.valor : 30 })}>
            Minutos
          </button>
        </div>
        <div className="stepper" style={{ marginTop: 8 }}>
          <button className="round sm" onClick={() => setMetaDiaria({ ...meta, valor: Math.max(PASSO[meta.tipo], meta.valor - PASSO[meta.tipo]) })} aria-label="diminuir meta">
            −
          </button>
          <div className="center-text">
            <div className="huge" style={{ fontSize: 52 }}>
              {meta.valor}
            </div>
            <div className="muted small">{meta.tipo === 'paginas' ? 'páginas por dia' : 'minutos por dia'}</div>
          </div>
          <button className="round sm" onClick={() => setMetaDiaria({ ...meta, valor: meta.valor + PASSO[meta.tipo] })} aria-label="aumentar meta">
            +
          </button>
        </div>
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          {meta.tipo === 'minutos'
            ? 'Conta o tempo do cronômetro “Ler agora” ou os minutos que você anotar ao registrar.'
            : 'Conta as páginas que você avança em qualquer livro no dia. Livros contados em pontos ou capítulos têm meta própria (em Editar livro).'}
        </p>
      </div>

      <h3>Backup</h3>
      <p className="small muted" style={{ margin: 0 }}>
        Seus dados ficam só neste aparelho. Exporte de vez em quando para não perder nada.
      </p>
      <div className="row gap">
        <button className="btn small grow" onClick={exportar}>
          Exportar
        </button>
        <button className="btn small grow" onClick={() => fileRef.current?.click()}>
          Importar
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            try {
              await importBackup(await f.text())
              setMsg('Backup importado ✓')
            } catch (err) {
              setMsg(`Erro: ${(err as Error).message}`)
            }
          }}
        />
      </div>
      {msg && <div className="small">{msg}</div>}

      <p className="small muted" style={{ marginTop: 30 }}>
        Dados dos livros: CBL via BrasilAPI, Open Library e Google Books.
      </p>
    </div>
  )
}
