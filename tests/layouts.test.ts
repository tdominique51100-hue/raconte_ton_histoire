import { describe, it, expect } from 'vitest'
import { layouts, applyLayout } from '../src/shared/layouts'
import { chapters, addChapter } from '../src/shared/chapters'
import { pageSize } from '../src/shared/geometry'
import { newBook, addElement } from '../src/shared/bookOps'
import { defaultTextStyle } from '../src/shared/model'
import type { Format, Element, Book } from '../src/shared/model'

const formats: Format[] = ['A5', 'A4', 'square']

const withText = (b: Book, text: string, id: string): Book =>
  addElement(b, b.pages[0].id, { id, type: 'text', x: 50, y: 50, w: 200, h: 80, rotation: 0, z: 1, text, style: defaultTextStyle() })
const withImage = (b: Book, src: string, id: string): Book =>
  addElement(b, b.pages[0].id, { id, type: 'image', src, frame: 'rect', border: { width: 0, color: '#fff' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 20, y: 20, w: 100, h: 100, rotation: 0, z: 0 })
const texts = (b: Book): string[] => b.pages[0].elements.filter(e => e.type === 'text').map(e => (e as any).text)
const imgs = (b: Book): string[] => b.pages[0].elements.filter(e => e.type === 'image').map(e => (e as any).src)

describe('mises en page', () => {
  it('au moins 8 mises en page, ids uniques', () => {
    expect(layouts.length).toBeGreaterThanOrEqual(8)
    expect(new Set(layouts.map(l => l.id)).size).toBe(layouts.length)
  })
  it('chaque mise en page tient dans chaque format', () => {
    for (const l of layouts) for (const f of formats) {
      const { w, h } = pageSize(f)
      for (const e of l.build(f)) {
        expect(e.x, `${l.id}/${f}`).toBeGreaterThanOrEqual(0)
        expect(e.y, `${l.id}/${f}`).toBeGreaterThanOrEqual(0)
        expect(e.x + e.w, `${l.id}/${f}`).toBeLessThanOrEqual(w)
        expect(e.y + e.h, `${l.id}/${f}`).toBeLessThanOrEqual(h)
      }
    }
  })
  it('applyLayout conserve un texte saisi', () => {
    const b = withText(newBook('x'), 'Mon souvenir', 't1')
    expect(texts(applyLayout(b, b.pages[0].id, 'citation'))).toContain('Mon souvenir')
  })
  it('applyLayout conserve une photo', () => {
    const b = withImage(newBook('x'), 'images/a.png', 'i1')
    expect(imgs(applyLayout(b, b.pages[0].id, 'photo-texte'))).toContain('images/a.png')
  })
  it('applyLayout ne perd rien quand il y a plus de contenu que de cases', () => {
    let b = withText(newBook('x'), 'un', 't1'); b = withText(b, 'deux', 't2')
    const out = applyLayout(b, b.pages[0].id, 'texte')
    expect(texts(out)).toEqual(expect.arrayContaining(['un', 'deux']))
    const ids = out.pages[0].elements.map((e: Element) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('applyLayout sur un id inconnu laisse le livre intact', () => {
    const b = newBook('x')
    expect(applyLayout(b, b.pages[0].id, 'inconnu')).toEqual(b)
  })
})

describe('chapitres guidés', () => {
  it('au moins 10 chapitres, 5 questions chacun, aucune vide ni dupliquée', () => {
    expect(chapters.length).toBeGreaterThanOrEqual(10)
    const all: string[] = []
    for (const c of chapters) {
      expect(c.questions.length, c.id).toBeGreaterThanOrEqual(5)
      for (const q of c.questions) { expect(q.trim()).not.toBe(''); all.push(q) }
    }
    expect(new Set(all).size).toBe(all.length)
  })
  it('addChapter ajoute exactement 2 pages, la 1re avec le titre', () => {
    const b = newBook('x')
    const out = addChapter(b, 'enfance')
    expect(out.pages).toHaveLength(b.pages.length + 2)
    const title = out.pages[out.pages.length - 2].elements.find(e => e.type === 'text') as any
    expect(title.text).toBe(chapters.find(c => c.id === 'enfance')!.title)
  })
  it('addChapter inconnu laisse le livre intact', () => {
    const b = newBook('x')
    expect(addChapter(b, 'nimporte')).toEqual(b)
  })
})
