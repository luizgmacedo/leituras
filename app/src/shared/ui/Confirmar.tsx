import { useEffect, useState } from 'react'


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
