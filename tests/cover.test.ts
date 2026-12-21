import { describe, it, expect } from 'vitest'
import { coverStyle } from '../src/shared/coverRender'
import { patterns } from '../src/shared/patterns'
import { coverHtml } from '../src/shared/render'
import { newBook } from '../src/shared/bookOps'

describe('couverture', () => {
  it('forme arrondie → rayon > 0', () => {
    const b = newBook('x')
    const s = coverStyle({ ...b.cover, shape: 'rounded' }, 'A5')
    expect(String(s.borderRadius)).not.toMatch(/^0/)
    expect(String(s.borderRadius)).toMatch(/\d/)
  })
  it('forme arche → arrondi haut en pourcentage', () => {
    const b = newBook('x')
    expect(String(coverStyle({ ...b.cover, shape: 'arch' }, 'A5').borderRadius)).toContain('50%')
  })
  it('forme rectangle → coins quasi droits, taille du format', () => {
    const b = newBook('x')
    const s = coverStyle({ ...b.cover, shape: 'rect' }, 'A4')
    expect([s.width, s.height]).toEqual([794, 1123])
  })
  it('au moins 8 motifs, chacun renvoie un SVG valide contenant la couleur', () => {
    expect(patterns.length).toBeGreaterThanOrEqual(8)
    expect(new Set(patterns.map(p => p.id)).size).toBe(patterns.length)
    for (const p of patterns) {
      const svg = p.svg('#123456')
      expect(svg.startsWith('<svg'), p.id).toBe(true)
      expect(svg.endsWith('</svg>'), p.id).toBe(true)
      expect(svg, p.id).toContain('#123456')
    }
  })
  it('le motif choisi apparaît dans le style de fond', () => {
    const b = newBook('x')
    const s = coverStyle({ ...b.cover, pattern: 'pois' }, 'A5')
    expect(String(s.backgroundImage)).toContain('data:image/svg+xml')
  })
  it('motif inconnu ou « aucun » → pas d\'image de fond, pas de crash', () => {
    const b = newBook('x')
    expect(coverStyle({ ...b.cover, pattern: 'aucun' }, 'A5').backgroundImage).toBeUndefined()
    expect(coverStyle({ ...b.cover, pattern: 'zzz' }, 'A5').backgroundImage).toBeUndefined()
  })
  it('placement du titre en bas', () => {
    const b = newBook('x')
    expect(coverHtml({ ...b, cover: { ...b.cover, titlePlacement: 'bottom' } }, 559, 794)).toContain('justify-content:flex-end')
  })
  it('titre de couverture échappé', () => {
    const b = newBook('x')
    const html = coverHtml({ ...b, cover: { ...b.cover, title: '<b>Gras</b> & "co"' } }, 559, 794)
    expect(html).not.toContain('<b>Gras')
    expect(html).toContain('&lt;b&gt;')
  })
})
