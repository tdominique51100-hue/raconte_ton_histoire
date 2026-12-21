import { describe, it, expect, vi } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { openTutorial } from '../src/main/help'

const SECTIONS = [
  '1. Installer et démarrer', '2. Créer un livre et choisir un style', '3. Écrire avec les chapitres guidés',
  '4. Ajouter des textes, des photos et des formes', '5. Tous les réglages', '6. Les mises en page toutes prêtes',
  '7. Chercher des images sur le web', '8. Concevoir la couverture', '9. Le correcteur d\'orthographe et de grammaire',
  '10. Annuler, rétablir et sauvegarde automatique', '11. Exporter le livre et l\'imprimer', '12. Questions fréquentes'
]
const html = (): string => readFileSync('docs/tutoriel/tutoriel.html', 'utf8')

describe('tutoriel PDF', () => {
  it('le tutoriel contient les 12 sections', () => {
    const h = html()
    for (const s of SECTIONS) expect(h, s).toContain(s)
  })
  it('chaque image référencée existe', () => {
    const srcs = [...html().matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1])
    expect(srcs.length).toBeGreaterThanOrEqual(10)
    for (const s of srcs) expect(existsSync(join('docs/tutoriel', s)), s).toBe(true)
  })
  it('chaque image a un texte alternatif', () => {
    for (const m of html().matchAll(/<img[^>]*>/g)) expect(m[0]).toMatch(/alt="[^"]+"/)
  })
  it('le PDF généré est valide et fait au moins 12 pages', () => {
    const buf = readFileSync('resources/tutoriel.pdf')
    expect(buf.subarray(0, 4).toString()).toBe('%PDF')
    const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
    expect(pages).toBeGreaterThanOrEqual(12)
  })
})

describe('ouverture du tutoriel', () => {
  it('ouvre le PDF avec le lecteur du système', async () => {
    const open = vi.fn(async () => '')
    await openTutorial('resources/tutoriel.pdf', open)
    expect(open).toHaveBeenCalledWith('resources/tutoriel.pdf')
  })
  it('fichier absent → « Tutoriel introuvable. »', async () => {
    await expect(openTutorial(join('nulle-part', 'x.pdf'), vi.fn(async () => ''))).rejects.toThrow('Tutoriel introuvable.')
  })
  it('le système n\'arrive pas à ouvrir → message français', async () => {
    await expect(openTutorial('resources/tutoriel.pdf', vi.fn(async () => 'erreur'))).rejects.toThrow(/lecteur PDF/)
  })
})
