import { test, expect, _electron as electron } from '@playwright/test'
import { mkdtempSync, readdirSync, readFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

test('fermer la fenêtre en pleine saisie enregistre le texte tapé', async () => {
  const home = mkdtempSync(join(tmpdir(), 'rth-home-'))
  const dir = join(home, 'livres')
  const app = await electron.launch({ args: ['.', '--no-sandbox'], env: { ...process.env, RTH_DATA_DIR: dir } })
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Nouveau livre' }).click()
  await win.getByLabel('Titre du livre').fill('Ma vie')
  await win.getByRole('button', { name: 'Créer le livre' }).click()
  await win.getByRole('button', { name: '＋ Texte' }).click()
  await win.locator('[data-el]').first().dblclick()
  const ta = win.locator('textarea[data-editing]')
  await ta.fill('Je suis née en 1948, un matin de printemps.')
  // on ferme tout de suite, sans quitter le champ ni attendre l'enregistrement automatique
  await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].close() }) // équivaut au clic sur la croix
  await app.waitForEvent('close', { timeout: 10000 }).catch(() => {})
  const id = readdirSync(dir)[0]
  const book = JSON.parse(readFileSync(join(dir, id, 'book.json'), 'utf8'))
  expect(JSON.stringify(book)).toContain('née en 1948')
})
