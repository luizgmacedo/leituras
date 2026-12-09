import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, importBackup } from '@/db/backup'
import { db, type Book } from '@/db/db'
import { apagarLeitura, registrarLeitura, salvarAnotacao } from '@/features/leituras/leituras'
import { apagarLivro, mudarStatus, salvarLivro } from './livros'
import { cancelarReleitura, reler } from './releitura'
import { getMetaDiaria, setMetaDiaria } from '@/features/metas/meta'


const livro = (p: Partial<Book> = {}) =>
  salvarLivro({ titulo: 'Dom Casmurro', autor: 'Machado', paginas: 100, status: 'lendo', paginaAtual: 0, ...p })
const get = async (id: number) => (await db.books.get(id))!
const hoje = new Date(2026, 11, 9)

beforeEach(async () => {
  await Promise.all([db.books.clear(), db.leituras.clear(), db.meta.clear()])
})

describe('livros', () => {
  it('salvar como lendo marca início; como lido marca fim e vai para a última página', async () => {
    const a = await get(await livro())
    expect(a.iniciadoEm).toBeTypeOf('number')
    const b = await get(await livro({ status: 'lido', paginaAtual: 3 }))
    expect(b.terminadoEm).toBeTypeOf('number')
    expect(b.paginaAtual).toBe(100)
  })
  it('mudarStatus para lido completa; para outro status limpa terminadoEm', async () => {
    const id = await livro({ paginaAtual: 30 })
    await mudarStatus(await get(id), 'lido')
    expect((await get(id)).paginaAtual).toBe(100)
    await mudarStatus(await get(id), 'abandonado')
    expect((await get(id)).terminadoEm).toBeUndefined()
  })
  it('apagarLivro remove as leituras junto', async () => {
    const id = await livro()
    await registrarLeitura(await get(id), { paginaAte: 10, dia: hoje })
    await apagarLivro(id)
    expect(await db.leituras.count()).toBe(0)
  })
})

describe('registrar leitura', () => {
  it('grava faixa, páginas, minutos, anotação e rodada; avança o livro', async () => {
    const id = await livro({ paginaAtual: 10 })
    const r = await registrarLeitura(await get(id), { paginaAte: 30, minutos: 14.6, anotacao: '  boa parte  ', dia: hoje })
    expect(r.terminou).toBe(false)
    const [l] = await db.leituras.toArray()
    expect(l).toMatchObject({ bookId: id, dia: '2026-12-09', paginaDe: 10, paginaAte: 30, paginas: 20, minutos: 15, anotacao: 'boa parte', rodada: 1 })
    expect((await get(id)).paginaAtual).toBe(30)
  })
  it('não passa do total e avisa quando termina', async () => {
    const id = await livro({ paginaAtual: 90 })
    const r = await registrarLeitura(await get(id), { paginaAte: 150, dia: hoje })
    expect(r.terminou).toBe(true)
    expect((await get(id)).paginaAtual).toBe(100)
  })
  it('registrar num livro "quero ler" passa para lendo', async () => {
    const id = await livro({ status: 'quero' })
    await registrarLeitura(await get(id), { paginaAte: 5, dia: hoje })
    expect((await get(id)).status).toBe('lendo')
  })
  it('apagar a última leitura volta a página; anotação vazia vira undefined', async () => {
    const id = await livro({ paginaAtual: 10 })
    await registrarLeitura(await get(id), { paginaAte: 25, dia: hoje })
    const [l] = await db.leituras.toArray()
    await salvarAnotacao(l.id!, '   ')
    expect((await db.leituras.get(l.id!))!.anotacao).toBeUndefined()
    await apagarLeitura(l)
    expect((await get(id)).paginaAtual).toBe(10)
  })
})

describe('releitura', () => {
  it('reler guarda a leitura anterior e recomeça; cancelar desfaz e apaga as leituras da rodada', async () => {
    const id = await livro({ status: 'lido', nota: 4 })
    const antes = await get(id)
    await reler(antes)
    const relendo = await get(id)
    expect(relendo).toMatchObject({ status: 'lendo', paginaAtual: 0 })
    expect(relendo.nota).toBeUndefined()
    expect(relendo.terminadoEm).toBeUndefined()
    expect(relendo.releituras).toHaveLength(1)
    await registrarLeitura(relendo, { paginaAte: 20, dia: hoje })
    expect((await db.leituras.toArray())[0].rodada).toBe(2)
    await cancelarReleitura(await get(id))
    expect(await get(id)).toMatchObject({ status: 'lido', paginaAtual: 100, nota: 4, terminadoEm: antes.terminadoEm, releituras: [] })
    expect(await db.leituras.count()).toBe(0)
  })
})

describe('meta e backup', () => {
  it('meta padrão é 20 páginas e pode ser trocada', async () => {
    expect(await getMetaDiaria()).toEqual({ tipo: 'paginas', valor: 20 })
    await setMetaDiaria({ tipo: 'minutos', valor: 30 })
    expect(await getMetaDiaria()).toEqual({ tipo: 'minutos', valor: 30 })
  })
  it('exportar e importar devolve os mesmos dados', async () => {
    const id = await livro({ unidade: 'pontos', metaDiaria: 5 })
    await registrarLeitura(await get(id), { paginaAte: 5, dia: hoje })
    const json = await exportBackup()
    await Promise.all([db.books.clear(), db.leituras.clear()])
    await importBackup(json)
    expect(await get(id)).toMatchObject({ unidade: 'pontos', metaDiaria: 5, paginaAtual: 5 })
    expect(await db.leituras.count()).toBe(1)
  })
})
