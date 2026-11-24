export interface BookInfo {
  isbn?: string
  titulo: string
  autor: string
  editora?: string
  ano?: number
  paginas?: number
  capaUrl?: string
}

async function getJson(url: string, ms = 8000): Promise<any | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms) })
    return r.ok ? await r.json() : null
  } catch {
    return null
  }
}

const MINUSCULAS = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'na', 'no', 'para', 'por', 'com', 'um', 'uma', 'the', 'of', 'and'])
/** CBL às vezes devolve títulos em CAIXA ALTA. */
function arrumarCaixa(s: string): string {
  if (!s || s !== s.toUpperCase() || !/[A-ZÀ-Ý]/.test(s)) return s
  return s
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && MINUSCULAS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

function https(url?: string): string | undefined {
  return url?.replace(/^http:/, 'https:')
}

async function brasilApi(isbn: string): Promise<Partial<BookInfo> | null> {
  const d = await getJson(`https://brasilapi.com.br/api/isbn/v1/${isbn}`)
  if (!d?.title) return null
  return {
    titulo: arrumarCaixa(d.subtitle ? `${d.title}: ${d.subtitle}` : d.title),
    autor: arrumarCaixa(d.authors?.[0] ?? ''),
    editora: d.publisher ?? undefined,
    ano: d.year ?? undefined,
    paginas: d.page_count ?? undefined,
    capaUrl: https(d.cover_url ?? undefined),
  }
}

async function openLibrary(isbn: string): Promise<Partial<BookInfo> | null> {
  const d = await getJson(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`)
  const b = d?.[`ISBN:${isbn}`]
  if (!b) return null
  const ano = Number(String(b.publish_date ?? '').match(/\d{4}/)?.[0])
  return {
    titulo: b.subtitle ? `${b.title}: ${b.subtitle}` : b.title,
    autor: b.authors?.[0]?.name ?? '',
    editora: b.publishers?.[0]?.name,
    ano: ano || undefined,
    paginas: b.number_of_pages,
    capaUrl: https(b.cover?.medium ?? b.cover?.large),
  }
}

function fromGoogle(v: any, isbn?: string): Partial<BookInfo> {
  const i = v.volumeInfo ?? {}
  const isbn13 = (i.industryIdentifiers ?? []).find((x: any) => x.type === 'ISBN_13')?.identifier
  return {
    isbn: isbn ?? isbn13,
    titulo: i.subtitle ? `${i.title}: ${i.subtitle}` : i.title,
    autor: i.authors?.[0] ?? '',
    editora: i.publisher,
    ano: Number(String(i.publishedDate ?? '').slice(0, 4)) || undefined,
    paginas: i.pageCount || undefined,
    capaUrl: https(i.imageLinks?.thumbnail?.replace('&edge=curl', '')),
  }
}

async function googleBooks(isbn: string): Promise<Partial<BookInfo> | null> {
  const d = await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`)
  const v = d?.items?.[0]
  return v ? fromGoogle(v, isbn) : null
}

/** Busca dados do livro pelo ISBN em várias fontes e junta o melhor de cada. */
export async function buscarPorIsbn(isbn: string): Promise<BookInfo | null> {
  const [br, ol, gb] = await Promise.all([brasilApi(isbn), openLibrary(isbn), googleBooks(isbn)])
  if (!br && !ol && !gb) return null
  const fontes = [gb, br, ol].filter(Boolean) as Partial<BookInfo>[]
  const pick = <K extends keyof BookInfo>(k: K, ordem = fontes) => ordem.map((f) => f[k]).find((v) => v != null && v !== '')
  return {
    isbn,
    // título/editora: CBL (BrasilAPI) é a fonte oficial para livros brasileiros
    titulo: (pick('titulo', [br, gb, ol].filter(Boolean) as Partial<BookInfo>[]) as string) ?? '',
    // autor: CBL lista tradutores junto; Google/Open Library costumam trazer só o autor
    autor: (pick('autor', [gb, ol, br].filter(Boolean) as Partial<BookInfo>[]) as string) ?? '',
    editora: pick('editora', [br, gb, ol].filter(Boolean) as Partial<BookInfo>[]) as string | undefined,
    ano: pick('ano') as number | undefined,
    paginas: pick('paginas', [br, ol, gb].filter(Boolean) as Partial<BookInfo>[]) as number | undefined,
    capaUrl: (pick('capaUrl') as string | undefined) ?? (await capaOpenLibrary(isbn)),
  }
}

async function capaOpenLibrary(isbn: string): Promise<string | undefined> {
  const url = `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`
  try {
    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(5000) })
    return r.ok ? url.replace('?default=false', '') : undefined
  } catch {
    return undefined
  }
}

/** Busca por título/autor, para livros sem código de barras. */
export async function buscarPorTexto(q: string): Promise<BookInfo[]> {
  const enc = encodeURIComponent(q)
  const [gb, ol] = await Promise.all([
    getJson(`https://www.googleapis.com/books/v1/volumes?q=${enc}&maxResults=10&printType=books`),
    getJson(`https://openlibrary.org/search.json?q=${enc}&limit=10&fields=title,author_name,first_publish_year,number_of_pages_median,cover_i,isbn,publisher`),
  ])
  const out: BookInfo[] = []
  for (const v of gb?.items ?? []) {
    const b = fromGoogle(v)
    if (b.titulo) out.push(b as BookInfo)
  }
  for (const d of ol?.docs ?? []) {
    out.push({
      titulo: d.title,
      autor: d.author_name?.[0] ?? '',
      ano: d.first_publish_year,
      paginas: d.number_of_pages_median,
      capaUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : undefined,
      isbn: d.isbn?.find((x: string) => x.length === 13),
      editora: d.publisher?.[0],
    })
  }
  const vistos = new Set<string>()
  return out.filter((b) => {
    const k = `${b.titulo}|${b.autor}`.toLowerCase()
    if (vistos.has(k)) return false
    vistos.add(k)
    return true
  })
}
