import { describe, it, expect, beforeEach } from 'vitest'
import { mkdtempSync, writeFileSync, mkdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { listBooks, saveBook, loadBook, importMany } from '../src/main/storage'
import { lockNavigation } from '../src/main/navLock'
import { parseBook } from '../src/shared/serialize'
import { newBook } from '../src/shared/bookOps'

let root: string
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'rth-')) })
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

describe('import de plusieurs photos', () => {
  it('importe les bonnes et explique les mauvaises, sans tout perdre', async () => {
    const book = newBook('A'); await saveBook(root, book)
    const good = join(root, 'ok.png'); writeFileSync(good, Buffer.concat([PNG, Buffer.alloc(40)]))
    const bad = join(root, 'faux.png'); writeFileSync(bad, 'pas une image')
    const r = await importMany(root, book.id, [good, bad, join(root, 'absent.jpg')])
    expect(r.srcs).toHaveLength(1)
    expect(r.errors).toHaveLength(2)
    expect(r.errors[0]).toMatch(/faux\.png/)
    expect(r.errors[1]).toMatch(/absent\.jpg/)
  })
})

describe('liste des livres', () => {
  it('un livre abîmé reste visible, marqué « endommagé », pour pouvoir le supprimer', async () => {
    const book = newBook('Sain'); await saveBook(root, book)
    mkdirSync(join(root, 'casse')); writeFileSync(join(root, 'casse', 'book.json'), '{pas du json')
    const list = await listBooks(root)
    const bad = list.find(b => b.id === 'casse')!
    expect(bad.damaged).toMatch(/illisible/i)
    expect(list.find(b => b.id === book.id)!.damaged).toBeUndefined()
  })
  it('un livre dont il ne reste que la copie .bak est listé avec son titre', async () => {
    const book = newBook('Sauvé'); mkdirSync(join(root, book.id))
    writeFileSync(join(root, book.id, 'book.json.bak'), JSON.stringify(book))
    const l = await listBooks(root)
    expect(l.find(b => b.id === book.id)).toMatchObject({ title: 'Sauvé' })
    expect((await loadBook(root, book.id)).title).toBe('Sauvé')
  })
  it('un dossier sans rapport avec un livre est ignoré', async () => {
    mkdirSync(join(root, 'photos-vacances'))
    expect(await listBooks(root)).toEqual([])
  })
  it('une page sans liste d\'éléments est refusée (la copie de secours prend le relais)', () => {
    const b = newBook('X'); const raw = JSON.parse(JSON.stringify(b)); delete raw.pages[0].elements
    expect(() => parseBook(JSON.stringify(raw))).toThrow()
  })
})

describe('verrou de navigation', () => {
  it('empêche la fenêtre de quitter l\'application (dépôt de fichier) et refuse les nouvelles fenêtres', () => {
    const handlers: Record<string, (e: { preventDefault(): void }, url?: string) => void> = {}
    let open: ((d: { url: string }) => { action: string }) | undefined
    const wc = { on: (n: string, f: any) => { handlers[n] = f }, setWindowOpenHandler: (f: any) => { open = f } }
    lockNavigation(wc as any)
    const e = { preventDefault: () => { e.called = true }, called: false }
    handlers['will-navigate'](e as any, 'file:///C:/photo.jpg')
    expect(e.called).toBe(true)
    expect(open!({ url: 'https://exemple.org' })).toEqual({ action: 'deny' })
  })
})
