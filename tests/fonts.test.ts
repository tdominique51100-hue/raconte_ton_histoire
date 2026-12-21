import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { fonts } from '../src/renderer/fonts'

describe('catalogue de polices', () => {
  it('au moins 25 polices, familles uniques', () => {
    expect(fonts.length).toBeGreaterThanOrEqual(25)
    expect(new Set(fonts.map(f => f.family)).size).toBe(fonts.length)
  })
  it('chaque police a ses fichiers embarqués', () => {
    for (const f of fonts) expect(existsSync(`node_modules/@fontsource/${f.id}/400.css`), f.family).toBe(true)
  })
  it('catégories valides, dont au moins 5 manuscrites', () => {
    for (const f of fonts) expect(['serif', 'manuscrite', 'sans', 'fantaisie']).toContain(f.category)
    expect(fonts.filter(f => f.category === 'manuscrite').length).toBeGreaterThanOrEqual(5)
  })
  it('les polices des modèles existent dans le catalogue', () => {
    for (const fam of ['Lora', 'Playfair Display', 'Montserrat']) expect(fonts.map(f => f.family)).toContain(fam)
  })
})
