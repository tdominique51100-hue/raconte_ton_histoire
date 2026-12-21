import { describe, it, expect, beforeEach } from 'vitest'
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { listBooks, loadBook, saveBook, importImage, deleteBook } from '../src/main/storage'
import { newBook } from '../src/shared/bookOps'
import { createBookStore } from '../src/renderer/store/useBook'

let root: string
beforeEach(() => { root = join(mkdtempSync(join(tmpdir(), 'rth-')), 'Dossier é avec espace') })

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

describe('stockage', () => {
  it('save puis list/load identique', async () => {
    const b = newBook('Ma vie')
    await saveBook(root, b)
    expect((await listBooks(root)).map(x => x.title)).toEqual(['Ma vie'])
    expect(await loadBook(root, b.id)).toEqual(b)
  })
  it('book.json corrompu → retombe sur .bak', async () => {
    const b = newBook('Ma vie')
    await saveBook(root, b)
    await saveBook(root, { ...b, title: 'V2' })
    writeFileSync(join(root, b.id, 'book.json'), '{corrompu')
    expect((await loadBook(root, b.id)).title).toBe('Ma vie')
  })
  it('corrompu sans .bak → erreur française', async () => {
    const b = newBook('x')
    await saveBook(root, b)
    writeFileSync(join(root, b.id, 'book.json'), '{corrompu')
    await expect(loadBook(root, b.id)).rejects.toThrow(/illisible/)
  })
  it('importImage rejette un faux png', async () => {
    const b = newBook('x'); await saveBook(root, b)
    const f = join(root, 'faux.png'); writeFileSync(f, 'ceci est du texte')
    await expect(importImage(root, b.id, f)).rejects.toThrow(/image/)
  })
  it('importImage rejette > 40 Mo', async () => {
    const b = newBook('x'); await saveBook(root, b)
    const f = join(root, 'gros.png'); writeFileSync(f, Buffer.concat([PNG, Buffer.alloc(41 * 1024 * 1024)]))
    await expect(importImage(root, b.id, f)).rejects.toThrow(/volumineuse/)
  })
  it('importImage copie une vraie image et renvoie un chemin relatif', async () => {
    const b = newBook('x'); await saveBook(root, b)
    const f = join(root, 'photo é.png'); writeFileSync(f, PNG)
    const rel = await importImage(root, b.id, f)
    expect(rel.startsWith('images/')).toBe(true)
    expect(existsSync(join(root, b.id, rel))).toBe(true)
    expect(readFileSync(join(root, b.id, rel))).toEqual(PNG)
  })
  it('deleteBook supprime le dossier', async () => {
    const b = newBook('x'); await saveBook(root, b)
    await deleteBook(root, b.id)
    expect(await listBooks(root)).toEqual([])
  })
})

describe('store avec annuler/rétablir', () => {
  it('apply puis undo restaure, redo rejoue', () => {
    const s = createBookStore(async () => {})
    const b = newBook('A'); s.getState().open(b)
    s.getState().apply(x => ({ ...x, title: 'B' }))
    expect(s.getState().book!.title).toBe('B')
    s.getState().undo(); expect(s.getState().book!.title).toBe('A')
    s.getState().redo(); expect(s.getState().book!.title).toBe('B')
  })
  it('garde 50 niveaux d\'historique', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('0'))
    for (let i = 1; i <= 60; i++) s.getState().apply(x => ({ ...x, title: String(i) }))
    for (let i = 0; i < 100; i++) s.getState().undo()
    expect(s.getState().book!.title).toBe('10')
  })
})

describe('modification en direct (glisser)', () => {
  it('plusieurs applyLive puis commit = une seule étape annulable', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('A'))
    s.getState().begin()
    for (const t of ['B', 'C', 'D']) s.getState().applyLive(x => ({ ...x, title: t }))
    s.getState().commit()
    expect(s.getState().book!.title).toBe('D')
    s.getState().undo()
    expect(s.getState().book!.title).toBe('A')
  })
  it('commit sans changement n\'ajoute pas d\'étape', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('A'))
    s.getState().begin(); s.getState().commit()
    expect(s.getState().past).toHaveLength(0)
  })
})
