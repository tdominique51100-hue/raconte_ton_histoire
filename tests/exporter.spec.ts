import { test, expect, _electron as electron } from '@playwright/test'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, statSync, readdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { newBook, addPage, addElement } from '../src/shared/bookOps'
import { serializeBook } from '../src/shared/serialize'
import { defaultTextStyle } from '../src/shared/model'
import type { Book } from '../src/shared/model'

const pdfPages = (file: string): number => (readFileSync(file, 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length

async function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'rth-exp-'))
  const root = join(dir, 'livres é')
  mkdirSync(root, { recursive: true })
  const app = await electron.launch({ args: ['.', '--no-sandbox'], env: { ...process.env, RTH_DATA_DIR: root, RTH_TEST_HOOKS: '1' } })
  await app.firstWindow()
  const save = (b: Book) => { mkdirSync(join(root, b.id, 'images'), { recursive: true }); writeFileSync(join(root, b.id, 'book.json'), serializeBook(b)) }
  const exportPdf = (b: Book, out: string) => app.evaluate((_, a) => (globalThis as any).__rth.exportPdf(a.b, a.root, a.out), { b, root, out })
  const exportPng = (b: Book, out: string) => app.evaluate((_, a) => (globalThis as any).__rth.exportPng(a.b, a.root, a.out), { b, root, out })
  return { dir, root, app, save, exportPdf, exportPng }
}
const text = (t: string) => ({ id: crypto.randomUUID(), type: 'text' as const, x: 40, y: 40, w: 300, h: 80, rotation: 0, z: 1, text: t, style: defaultTextStyle() })

test('livre vide → PDF valide (couverture + 1 page)', async () => {
  const { dir, app, save, exportPdf } = await setup()
  const b = newBook('Vide'); save(b)
  const out = join(dir, 'sortie é', 'vide.pdf'); mkdirSync(join(dir, 'sortie é'))
  const r = await exportPdf(b, out)
  expect(readFileSync(out).subarray(0, 4).toString()).toBe('%PDF')
  expect(pdfPages(out)).toBe(2)
  expect(r.warnings).toEqual([])
  await app.close()
})

test('livre de 3 pages → PDF de 4 pages', async () => {
  const { dir, app, save, exportPdf } = await setup()
  let b = addPage(addPage(newBook('Trois'))); b = addElement(b, b.pages[0].id, text('Il était une fois'))
  save(b)
  const out = join(dir, 'trois.pdf')
  await exportPdf(b, out)
  expect(pdfPages(out)).toBe(4)
  await app.close()
})

test('photo manquante → export réussi avec avertissement', async () => {
  const { dir, app, save, exportPdf } = await setup()
  let b = newBook('Manquante')
  b = addElement(b, b.pages[0].id, { id: 'i', type: 'image', src: 'images/disparue.png', frame: 'rect', border: { width: 0, color: '#fff' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 20, y: 20, w: 200, h: 150, rotation: 0, z: 0 })
  save(b)
  const out = join(dir, 'm.pdf')
  const r = await exportPdf(b, out)
  expect(existsSync(out)).toBe(true)
  expect(r.warnings.join(' ')).toContain('disparue.png')
  await app.close()
})

test('PNG : une image par page + couverture, non vides', async () => {
  const { dir, app, save, exportPng } = await setup()
  const b = addPage(newBook('Images')); save(b)
  const out = join(dir, 'png é'); mkdirSync(out)
  const r = await exportPng(b, out)
  expect(r.files).toHaveLength(3)
  for (const f of r.files) { expect(statSync(f).size).toBeGreaterThan(1000); expect(readFileSync(f).subarray(1, 4).toString()).toBe('PNG') }
  expect(readdirSync(out)).toHaveLength(3)
  await app.close()
})
