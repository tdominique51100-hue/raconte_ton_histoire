import { describe, it, expect } from 'vitest'
import { changeFormat, newBook, addElement } from '../src/shared/bookOps'
import { pageSize } from '../src/shared/geometry'
import { defaultTextStyle } from '../src/shared/model'
import type { Book } from '../src/shared/model'

const withContent = (): Book => {
  const b = newBook('x')
  const id = b.pages[0].id
  return addElement(addElement(b, id, { id: 't', type: 'text', x: 40, y: 60, w: 400, h: 100, rotation: 0, z: 1, text: 'Bonjour', style: { ...defaultTextStyle(), fontSize: 20 } }),
    id, { id: 'i', type: 'image', src: 'images/a.png', frame: 'rect', border: { width: 0, color: '#fff' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 40, y: 200, w: 300, h: 200, rotation: 0, z: 0 })
}

describe('changement de format', () => {
  it('même format → livre inchangé', () => {
    const b = withContent()
    expect(changeFormat(b, 'A5')).toEqual(b)
  })
  it('A5 → A4 : tout reste dans la page, proportions conservées', () => {
    const out = changeFormat(withContent(), 'A4')
    const { w, h } = pageSize('A4')
    expect(out.format).toBe('A4')
    for (const e of out.pages[0].elements) {
      expect(e.x).toBeGreaterThanOrEqual(0); expect(e.y).toBeGreaterThanOrEqual(0)
      expect(e.x + e.w).toBeLessThanOrEqual(w + 0.5); expect(e.y + e.h).toBeLessThanOrEqual(h + 0.5)
    }
    const img = out.pages[0].elements.find(e => e.id === 'i')!
    expect(img.w / img.h).toBeCloseTo(300 / 200, 2)
  })
  it('la taille de police suit l\'échelle', () => {
    const out = changeFormat(withContent(), 'A4')
    const t = out.pages[0].elements.find(e => e.id === 't') as any
    expect(t.style.fontSize).toBeGreaterThan(20)
  })
  it('A5 → carré → A5 garde le contenu dans la page', () => {
    const out = changeFormat(changeFormat(withContent(), 'square'), 'A5')
    const { w, h } = pageSize('A5')
    for (const e of out.pages[0].elements) { expect(e.x + e.w).toBeLessThanOrEqual(w + 1); expect(e.y + e.h).toBeLessThanOrEqual(h + 1) }
  })
  it('ne mute pas le livre d\'origine', () => {
    const b = withContent(); const copy = structuredClone(b)
    changeFormat(b, 'A4')
    expect(b).toEqual(copy)
  })
})
