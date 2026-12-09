import type { Leitura } from '@/db/db'
import { iniciaRodada, nomeRodada } from './resumoLivro'

/** "Nª leitura" antes do primeiro item de cada rodada — só aparece em livros relidos. */
export function TituloRodada({ lista, i, ativo }: { lista: Leitura[]; i: number; ativo: boolean }) {
  const r = ativo ? iniciaRodada(lista, i) : null
  return r ? <div className="rodada-titulo">{nomeRodada(r)}</div> : null
}
