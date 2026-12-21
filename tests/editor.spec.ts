import { test, expect, _electron as electron } from '@playwright/test'
import { mkdtempSync, readdirSync, readFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

test('créer un livre, ajouter un texte, le déplacer, annuler', async () => {
  const home = mkdtempSync(join(tmpdir(), 'rth-home-'))
  const app = await electron.launch({ args: ['.', '--no-sandbox'], env: { ...process.env, RTH_DATA_DIR: join(home, 'livres') } })
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Nouveau livre' }).click()
  await win.getByLabel('Titre du livre').fill('Ma vie')
  await win.getByRole('button', { name: 'Créer le livre' }).click()
  await win.getByRole('button', { name: '＋ Texte' }).click()
  const el = win.locator('[data-el]').first()
  await expect(el).toBeVisible()
  const before = await el.boundingBox()
  await win.mouse.move(before!.x + 40, before!.y + 40)
  await win.mouse.down(); await win.mouse.move(before!.x + 140, before!.y + 100, { steps: 5 }); await win.mouse.up()
  const after = await el.boundingBox()
  expect(after!.x).toBeGreaterThan(before!.x + 50)
  await win.screenshot({ path: 'test-results/editor.png' })
  await win.getByRole('button', { name: /Annuler/ }).click()
  const undone = await el.boundingBox()
  expect(Math.abs(undone!.x - before!.x)).toBeLessThan(2)
  await expect(win.getByText('✓ Tout est enregistré')).toBeVisible({ timeout: 5000 })
  const dir = join(home, 'livres')
  const id = readdirSync(dir)[0]
  expect(JSON.parse(readFileSync(join(dir, id, 'book.json'), 'utf8')).pages[0].elements).toHaveLength(1)
  await app.close()
})
