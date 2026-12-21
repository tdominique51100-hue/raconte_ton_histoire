import { describe, it, expect, beforeAll } from 'vitest'
import { createSpeller } from '../src/main/spell'

let speller: Awaited<ReturnType<typeof createSpeller>>
beforeAll(async () => { speller = await createSpeller(['Léontine']) }, 30000)

describe('orthographe hors ligne', () => {
  it('texte correct → aucune erreur', () => {
    expect(speller.check('Bonjour mamie')).toEqual([])
  })
  it('faute détectée aux bons indices', () => {
    const errs = speller.check('Bonjoure mamie')
    expect(errs).toEqual([{ start: 0, end: 8, word: 'Bonjoure' }])
  })
  it('suggestions contiennent la bonne forme', () => {
    expect(speller.suggest('Bonjoure')).toContain('Bonjour')
  })
  it('mots du dictionnaire personnel acceptés', () => {
    expect(speller.check('Léontine')).toEqual([])
  })
  it('apostrophes droites et courbes, accents : aucune fausse erreur', () => {
    expect(speller.check("Quand j'étais à l'école, aujourd'hui encore")).toEqual([])
    expect(speller.check('Quand j’étais à l’école, aujourd’hui encore')).toEqual([])
    expect(speller.check('Été déjà vécu, où êtes-vous ? crème brûlée')).toEqual([])
  })
  it('nombres, 1 lettre et ponctuation ignorés', () => {
    expect(speller.check('En 1950, à 3h, le 2ème jour : 100 % !')).toEqual([])
  })
  it('texte de 20 000 caractères vérifié en moins d\'une seconde', () => {
    const text = 'Bonjour mamie, comment allez-vous aujourd\'hui ? '.repeat(420)
    const t = Date.now()
    speller.check(text)
    expect(Date.now() - t).toBeLessThan(1000)
  })
  it('ajouter un mot à la volée', () => {
    expect(speller.check('Zorgblatz').length).toBe(1)
    speller.add('Zorgblatz')
    expect(speller.check('Zorgblatz')).toEqual([])
  })
  it('texte vide → []', () => {
    expect(speller.check('')).toEqual([])
  })
})
