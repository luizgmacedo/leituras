import { db, type Book } from '@/db/db'

export async function exportBackup(): Promise<string> {
  const books = await db.books.toArray()
  const comFotos = await Promise.all(
    books.map(async (b) => ({ ...b, capaFoto: b.capaFoto ? await blobToDataUrl(b.capaFoto) : undefined })),
  )
  return JSON.stringify({
    app: 'leituras',
    versao: 1,
    exportadoEm: new Date().toISOString(),
    books: comFotos,
    leituras: await db.leituras.toArray(),
    meta: await db.meta.toArray(),
  })
}

export async function importBackup(json: string) {
  const data = JSON.parse(json)
  if (data.app !== 'leituras') throw new Error('Arquivo não é um backup do Leituras')
  const books = await Promise.all(
    (data.books as (Book & { capaFoto?: string })[]).map(async (b) => ({
      ...b,
      capaFoto: b.capaFoto ? await (await fetch(b.capaFoto)).blob() : undefined,
    })),
  )
  await db.transaction('rw', db.books, db.leituras, db.meta, async () => {
    await Promise.all([db.books.clear(), db.leituras.clear(), db.meta.clear()])
    await db.books.bulkAdd(books)
    await db.leituras.bulkAdd(data.leituras)
    await db.meta.bulkAdd(data.meta)
  })
}

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsDataURL(b)
  })
}
