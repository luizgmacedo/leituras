/** Normaliza e valida um ISBN; devolve sempre ISBN-13 ou null. */
export function normalizarIsbn(raw: string): string | null {
  const s = raw.replace(/[^0-9Xx]/g, '').toUpperCase()
  if (s.length === 13 && /^\d{13}$/.test(s)) return isbn13Valido(s) && /^97[89]/.test(s) ? s : null
  if (s.length === 10 && /^\d{9}[\dX]$/.test(s)) return isbn10Valido(s) ? isbn10para13(s) : null
  return null
}

function isbn13Valido(s: string): boolean {
  const soma = [...s].reduce((acc, c, i) => acc + Number(c) * (i % 2 ? 3 : 1), 0)
  return soma % 10 === 0
}

function isbn10Valido(s: string): boolean {
  const soma = [...s].reduce((acc, c, i) => acc + (c === 'X' ? 10 : Number(c)) * (10 - i), 0)
  return soma % 11 === 0
}

function isbn10para13(s: string): string {
  const base = '978' + s.slice(0, 9)
  const soma = [...base].reduce((acc, c, i) => acc + Number(c) * (i % 2 ? 3 : 1), 0)
  return base + ((10 - (soma % 10)) % 10)
}
