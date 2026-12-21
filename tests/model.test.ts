import { describe, it, expect } from 'vitest'
import { newBook, addPage, removePage, movePage, addElement, updateElement, removeElement, bringToFront } from '../src/shared/bookOps'
import { serializeBook, parseBook, BookFormatError } from '../src/shared/serialize'
import type { Element } from '../src/shared/model'

const txt = (id: string, z = 0): Element => ({
  id, type: 'text', x: 10, y: 10, w: 100, h: 40, rotation: 0, z, text: 'Bonjour',
  style: { fontFamily: 'Lora', fontSize: 18, color: '#333', bold: false, italic: false, underline: false, lineHeight: 1.4, letterSpacing: 0, align: 'left' }
})

describe('modèle de livre', () => {
  it('newBook crée une page et une couverture avec le titre', () => {
    const b = newBook('Ma vie')
    expect(b.pages).toHaveLength(1)
    expect(b.cover.title).toBe('Ma vie')
    expect(b.version).toBe(1)
  })
  it('addPage à l\'index 0 insère en tête', () => {
    const b = newBook('x'); const first = b.pages[0].id
    const b2 = addPage(b, 0)
    expect(b2.pages).toHaveLength(2)
    expect(b2.pages[1].id).toBe(first)
  })
  it('removePage retire la page', () => {
    const b = addPage(newBook('x')); const id = b.pages[0].id
    expect(removePage(b, id).pages.map(p => p.id)).not.toContain(id)
  })
  it('movePage échange deux pages', () => {
    const b = addPage(newBook('x')); const [a, c] = b.pages.map(p => p.id)
    expect(movePage(b, 0, 1).pages.map(p => p.id)).toEqual([c, a])
  })
  it('updateElement ne mute pas l\'entrée', () => {
    let b = newBook('x'); const pid = b.pages[0].id
    b = addElement(b, pid, txt('e1'))
    const copy = structuredClone(b)
    const b2 = updateElement(b, pid, 'e1', { x: 99 })
    expect(b).toEqual(copy)
    expect(b2.pages[0].elements[0].x).toBe(99)
  })
  it('removeElement retire l\'élément', () => {
    let b = newBook('x'); const pid = b.pages[0].id
    b = removeElement(addElement(b, pid, txt('e1')), pid, 'e1')
    expect(b.pages[0].elements).toHaveLength(0)
  })
  it('bringToFront donne le z max + 1', () => {
    let b = newBook('x'); const pid = b.pages[0].id
    b = addElement(addElement(b, pid, txt('a', 1)), pid, txt('b', 5))
    const z = bringToFront(b, pid, 'a').pages[0].elements.find(e => e.id === 'a')!.z
    expect(z).toBe(6)
  })
})

describe('sérialisation', () => {
  it('aller-retour identique', () => {
    const b = newBook('Ma vie')
    expect(parseBook(serializeBook(b))).toEqual(b)
  })
  it('JSON invalide → BookFormatError', () => {
    expect(() => parseBook('{')).toThrow(BookFormatError)
  })
  it('version inconnue → BookFormatError', () => {
    expect(() => parseBook('{"version":99}')).toThrow(BookFormatError)
  })
})
