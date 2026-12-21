import { describe, it, expect } from 'vitest'
import { pageSize, moveBy, resizeBy, snap } from '../src/shared/geometry'
import type { Element } from '../src/shared/model'

const box = (o: Partial<Element> = {}): Element => ({
  id: 'e', type: 'shape', shape: 'rect', fill: '#000', stroke: '#000', strokeWidth: 0,
  x: 100, y: 100, w: 200, h: 100, rotation: 0, z: 0, ...o
} as Element)

describe('géométrie', () => {
  it('tailles de page', () => {
    expect(pageSize('A5')).toEqual({ w: 559, h: 794 })
    expect(pageSize('A4')).toEqual({ w: 794, h: 1123 })
    expect(pageSize('square')).toEqual({ w: 794, h: 794 })
  })
  it('moveBy ne sort jamais de la page', () => {
    const page = pageSize('A5')
    const a = moveBy(box(), -5000, -5000, page)
    expect([a.x, a.y]).toEqual([0, 0])
    const b = moveBy(box(), 5000, 5000, page)
    expect([b.x + b.w, b.y + b.h]).toEqual([page.w, page.h])
  })
  it('resizeBy ne passe pas sous 20 px', () => {
    const r = resizeBy(box(), 'se', -5000, -5000)
    expect([r.w, r.h]).toEqual([20, 20])
  })
  it('resizeBy depuis le coin nw déplace l\'origine', () => {
    const r = resizeBy(box(), 'nw', 10, 20)
    expect([r.x, r.y, r.w, r.h]).toEqual([110, 120, 190, 80])
  })
  it('snap arrondit à la grille de 8', () => {
    expect(snap(13)).toBe(16)
    expect(snap(11)).toBe(8)
  })
})
