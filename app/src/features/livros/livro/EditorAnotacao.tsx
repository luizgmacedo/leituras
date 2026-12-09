import { useState } from 'react'
import type { Leitura } from '@/db/db'
import { salvarAnotacao } from '@/features/leituras/leituras'

export function EditorAnotacao({ leitura, onClose }: { leitura: Leitura; onClose: () => void }) {
  const [txt, setTxt] = useState(leitura.anotacao ?? '')
  return (
    <div className="col" style={{ alignItems: 'stretch', width: '100%' }}>
      <textarea className="anotacao-campo" autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Sua anotação…" />
      <div className="row gap">
        <button
          className="btn primary small"
          onClick={async () => {
            await salvarAnotacao(leitura.id!, txt)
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
