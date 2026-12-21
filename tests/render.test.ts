import { describe, it, expect } from 'vitest'
import { elementStyle, renderBookToHtml, backgroundStyle } from '../src/shared/render'
import { newBook, addElement } from '../src/shared/bookOps'
import { defaultTextStyle } from '../src/shared/model'
import type { Element } from '../src/shared/model'

const text = (o: Partial<Element> & { style?: any } = {}): Element => ({
  id: 't', type: 'text', x: 10, y: 20, w: 100, h: 50, rotation: 15, z: 3, text: (o as any).text ?? 'Bonjour',
  style: { ...defaultTextStyle(), ...(o.style ?? {}) }
} as Element)

describe('elementStyle', () => {
  it('gras → fontWeight 700', () => {
    expect(elementStyle(text({ style: { bold: true } })).fontWeight).toBe(700)
  })
  it('ombre → textShadow', () => {
    const s = elementStyle(text({ style: { shadow: { x: 1, y: 2, blur: 3, color: '#000' } } }))
    expect(s.textShadow).toBe('1px 2px 3px #000')
  })
  it('position, rotation et z-index', () => {
    const s = elementStyle(text())
    expect([s.left, s.top, s.width, s.height, s.zIndex]).toEqual([10, 20, 100, 50, 3])
    expect(s.transform).toBe('rotate(15deg)')
  })
  it('cadre round → borderRadius 50%', () => {
    const img = { id: 'i', type: 'image', src: 'a.png', frame: 'round', border: { width: 0, color: '#000' },
      filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 0, y: 0, w: 10, h: 10, rotation: 0, z: 0 } as Element
    expect(elementStyle(img).borderRadius).toBe('50%')
  })
  it('cœur → clipPath polygon', () => {
    const img = { id: 'i', type: 'image', src: 'a.png', frame: 'heart', border: { width: 0, color: '#000' },
      filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 0, y: 0, w: 10, h: 10, rotation: 0, z: 0 } as Element
    expect(String(elementStyle(img).clipPath)).toMatch(/^polygon\(/)
  })
  it('fond dégradé', () => {
    const s = backgroundStyle({ kind: 'gradient', from: '#fff', to: '#000', angle: 90 })
    expect(String(s.background)).toContain('linear-gradient(90deg')
  })
})

describe('renderBookToHtml', () => {
  it('livre vide : couverture + au moins une page', () => {
    const html = renderBookToHtml(newBook('Ma vie'), 'rth://book/x/')
    expect(html).toContain('data-role="cover"')
    expect((html.match(/data-role="page"/g) ?? []).length).toBeGreaterThanOrEqual(1)
    expect(html).toContain('Ma vie')
  })
  it('échappe le HTML dans les textes', () => {
    let b = newBook('x')
    b = addElement(b, b.pages[0].id, text({ text: '<script>alert(1)</script>' } as any))
    const html = renderBookToHtml(b, '')
    expect(html).not.toContain('<script>alert')
    expect(html).toContain('&lt;script&gt;')
  })
  it('couverture sans titre → « Sans titre »', () => {
    const b = newBook('')
    expect(renderBookToHtml(b, '')).toContain('Sans titre')
  })
  it('une image déjà absolue (data:, https:, rth:) n\'est pas préfixée', () => {
    let b = newBook('x')
    const img = { id: 'i', type: 'image', src: 'data:image/png;base64,AAAA', frame: 'rect', border: { width: 0, color: '#000' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 0, y: 0, w: 10, h: 10, rotation: 0, z: 0 } as Element
    b = addElement(b, b.pages[0].id, img)
    const html = renderBookToHtml(b, 'rth://book/x/')
    expect(html).toContain('src="data:image/png;base64,AAAA"')
    expect(html).not.toContain('rth://book/x/data:')
  })
  it('une image relative est préfixée par la base', () => {
    let b = newBook('x')
    const img = { id: 'i', type: 'image', src: 'images/a.png', frame: 'rect', border: { width: 0, color: '#000' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 0, y: 0, w: 10, h: 10, rotation: 0, z: 0 } as Element
    b = addElement(b, b.pages[0].id, img)
    expect(renderBookToHtml(b, 'rth://book/x/')).toContain('src="rth://book/x/images/a.png"')
  })
  it('« only » ne rend qu\'une section (0 = couverture, 1 = page 1)', () => {
    let b = newBook('x'); b = { ...b, pages: [...b.pages, { ...b.pages[0], id: 'p2' }] }
    expect(renderBookToHtml(b, '', 0)).toContain('data-role="cover"')
    expect(renderBookToHtml(b, '', 0)).not.toContain('data-role="page"')
    const only2 = renderBookToHtml(b, '', 2)
    expect((only2.match(/data-role="page"/g) ?? []).length).toBe(1)
    expect(only2).not.toContain('data-role="cover"')
  })
})
