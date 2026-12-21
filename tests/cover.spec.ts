import { test, expect, _electron as electron } from '@playwright/test'
import { mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

test('éditer la couverture et voir le titre changer', async () => {
  const home = mkdtempSync(join(tmpdir(), 'rth-home-'))
  const app = await electron.launch({ args: ['.', '--no-sandbox'], env: { ...process.env, RTH_DATA_DIR: join(home, 'livres') } })
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Nouveau livre' }).click()
  await win.getByRole('button', { name: /Vintage/ }).click()
  await win.getByLabel('Titre du livre').fill('Mamie raconte')
  await win.getByRole('button', { name: 'Créer le livre' }).click()
  await win.getByRole('button', { name: 'Couverture' }).click()
  await win.getByLabel('Sous-titre').fill('Souvenirs choisis')
  await win.getByRole('button', { name: 'Arche' }).click()
  await expect(win.locator('[data-role=cover] h1')).toHaveText('Mamie raconte')
  await expect(win.locator('[data-role=cover] h2')).toHaveText('Souvenirs choisis')
  await win.screenshot({ path: 'test-results/cover.png' })
  await app.close()
})
