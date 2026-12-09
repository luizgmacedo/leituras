import { useEffect, useState } from 'react'


const KEY = 'leituras:cronometro'
export interface Cronometro {
  bookId: number
  inicio: number
}

let listeners: (() => void)[] = []
const notify = () => listeners.forEach((f) => f())

export function lerCronometro(): Cronometro | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
export function iniciarCronometro(bookId: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ bookId, inicio: Date.now() }))
  } catch {
    /* sem storage: ignora */
  }
  notify()
}
export function pararCronometro(): number {
  const c = lerCronometro()
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* */
  }
  notify()
  return c ? (Date.now() - c.inicio) / 60000 : 0
}

export function useCronometro(): { c: Cronometro | null; seg: number } {
  const [c, setC] = useState(lerCronometro)
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => setC(lerCronometro())
    listeners.push(f)
    const t = setInterval(() => tick((x) => x + 1), 1000)
    return () => {
      listeners = listeners.filter((x) => x !== f)
      clearInterval(t)
    }
  }, [])
  return { c, seg: c ? Math.floor((Date.now() - c.inicio) / 1000) : 0 }
}

export function fmtTempo(seg: number): string {
  const h = Math.floor(seg / 3600)
  const m = Math.floor((seg % 3600) / 60)
  const s = seg % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}
