import { useEffect, useRef, useState } from 'react'
import type { Go } from '../App'
import { normalizarIsbn } from '../domain/isbn'
import { abrirIsbn } from './Adicionar'

export default function Scanner({ go }: { go: Go }) {
  const video = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<'abrindo' | 'lendo' | 'buscando' | 'erro'>('abrindo')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let stream: MediaStream | undefined
    let vivo = true
    let timer: ReturnType<typeof setTimeout>
    let ultimoInvalido = ''

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        if (!vivo) return stream.getTracks().forEach((t) => t.stop())
        const v = video.current!
        v.srcObject = stream
        await v.play()
        const { criarDetector } = await import('../lib/scanner')
        const det = criarDetector()
        setEstado('lendo')
        const loop = async () => {
          if (!vivo) return
          try {
            if (v.readyState >= 2) {
              const codes = await det.detect(v)
              for (const c of codes) {
                const isbn = normalizarIsbn(c.rawValue)
                if (isbn) {
                  vivo = false
                  stream?.getTracks().forEach((t) => t.stop())
                  navigator.vibrate?.(80)
                  setEstado('buscando')
                  setMsg(isbn)
                  await abrirIsbn(isbn, go)
                  return
                }
                if (c.rawValue !== ultimoInvalido) {
                  ultimoInvalido = c.rawValue
                  setMsg('Esse código não é de livro. Procure o código que começa com 978 ou 979.')
                }
              }
            }
          } catch {
            /* frame ruim: tenta de novo */
          }
          timer = setTimeout(loop, 150)
        }
        loop()
      } catch (e) {
        setEstado('erro')
        setMsg(
          (e as Error)?.name === 'NotAllowedError'
            ? 'Sem permissão para usar a câmera. Libere em Ajustes do iPhone › Safari › Câmera, ou digite o ISBN.'
            : 'Não consegui abrir a câmera neste aparelho. Digite o ISBN ou busque pelo título.',
        )
      }
    }
    start()
    return () => {
      vivo = false
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [go])

  return (
    <div className="scanner">
      <video ref={video} playsInline muted />
      <div className="scan-mira" />
      <div className="scan-topo">
        <button className="btn small scan-btn" onClick={() => go({ name: 'adicionar' })}>
          Cancelar
        </button>
      </div>
      <div className="scan-msg">
        {estado === 'abrindo' && 'Abrindo a câmera…'}
        {estado === 'lendo' && (msg || 'Aponte para o código de barras na contracapa do livro')}
        {estado === 'buscando' && `ISBN ${msg} — buscando o livro…`}
        {estado === 'erro' && msg}
      </div>
    </div>
  )
}
