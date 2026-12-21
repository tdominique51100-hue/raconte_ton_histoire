import { test, expect, _electron as electron } from '@playwright/test'
import { mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

test('faute soulignée puis corrigée par clic droit', async () => {
  const home = mkdtempSync(join(tmpdir(), 'rth-home-'))
  const app = await electron.launch({ args: ['.', '--no-sandbox'], env: { ...process.env, RTH_DATA_DIR: join(home, 'livres') } })
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Nouveau livre' }).click()
  await win.getByLabel('Titre du livre').fill('Test')
  await win.getByRole('button', { name: 'Créer le livre' }).click()
  await win.getByRole('button', { name: '＋ Texte' }).click()
  await win.locator('[data-el]').first().dblclick()
  const ta = win.locator('textarea[data-editing]')
  await ta.fill('Bonjoure mamie')
  await expect(win.locator('.misspelled')).toHaveText('Bonjoure', { timeout: 15000 })
  await win.screenshot({ path: 'test-results/spell.png' })
  await ta.click({ position: { x: 20, y: 12 }, button: 'right' })
  await win.getByRole('menuitem', { name: 'Bonjour', exact: true }).click()
  await expect(ta).toHaveValue('Bonjour mamie')
  await app.close()
})
